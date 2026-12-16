/* TEST only: no reads/writes to original application storage keys. */
(() => {
  const DB='fg-suite-test-v1', names=['inventory','order','preferences','migration','recovery','metadata'];
  const module=location.pathname.includes('/inventory/')?'inventory':location.pathname.includes('/order/')?'order':null;
  const keys={inventory:['fg-inventory-v1','fg-inventory-appearance','fg-inventory-quick-v1'],order:['fg-order-v1']};
  const req=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  const open=()=>new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);
    r.onupgradeneeded=()=>{for(const name of names)r.result.createObjectStore(name)};
    r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();resolve(r.result)};
    r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Storage upgrade blocked; close other Suite windows.'));
  });
  let db, values={}, rev=0, tail=Promise.resolve(), pending=0, failed=null, busy=false;
  const journalKey='fg-suite-test-v1:pending:'+module, writer=crypto.randomUUID();
  let journal=null;
  function status(message){const s=document.getElementById('suite-storage-status');if(s)s.textContent=message}
  function report(e){failed=e;status('Not saved — '+e.message+'. Export a backup before closing.');console.error(e)}
  const ready=(async()=>{db=await open();if(module){const r=await req(db.transaction(module).objectStore(module).get('state'));if(r){values=r.values;rev=r.rev;}
      // A per-tab write-ahead journal protects autosaves interrupted by reload. It never bypasses the revision check.
      const saved=sessionStorage.getItem(journalKey);if(saved){const j=JSON.parse(saved);if(canonical(values)===canonical(j.values)){sessionStorage.removeItem(journalKey)}else{if(rev!==j.base&&!(r?.writer===j.writer&&rev>j.base&&rev<=j.base+j.count))throw Error('Pending save conflicts with newer data');journal={...j,writer,base:rev,count:1,token:crypto.randomUUID()};sessionStorage.setItem(journalKey,JSON.stringify(journal));values=j.values;await commit(values,{journalToken:journal.token});}}
    }status('Saved on this device')})().catch(e=>{report(e);throw e});
  const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
  function check(k){if(!module||!keys[module].includes(k))throw Error('Unknown Suite data key')}
  function commit(snapshot,{migration=false,journalToken=null}={}){
    if(failed)return Promise.reject(failed);
    pending++;status('Saving…');
    const run=()=>new Promise((resolve,reject)=>{
      const t=db.transaction(migration?[module,'migration','recovery']:[module],'readwrite');
      const store=t.objectStore(module), get=store.get('state');
      let reason, nextRev=rev+1;
      get.onsuccess=()=>{
        const current=get.result;
        if((current?.rev??0)!==rev){reason=Error('Another Suite window saved newer data');t.abort();return;}
        if(migration){
          const meta=t.objectStore('migration'), recover=t.objectStore('recovery');
          const fingerprint=canonical(snapshot), prior=meta.get(module);
          prior.onsuccess=()=>{
            if(prior.result===fingerprint&&canonical(current?.values)===fingerprint){reason=Error('This fixture was already imported');t.abort();return;}
            recover.put(current??{rev:0,values:{}},module);
            meta.put(fingerprint,module);
            store.put({rev:nextRev,values:snapshot,writer},'state');
          };
        }else store.put({rev:nextRev,values:snapshot,writer},'state');
      };
      t.oncomplete=()=>{rev=nextRev;resolve()};
      t.onabort=()=>reject(reason??t.error??Error('Storage transaction aborted'));
      t.onerror=()=>{};
    });
    const op=tail.then(run).then(()=>{if(migration){values=snapshot}const verify=db.transaction(module).objectStore(module).get('state');return req(verify).then(record=>{if(record.rev!==rev||canonical(record.values)!==canonical(snapshot))throw Error('Saved data verification failed');if(journal&&journal.token===journalToken){sessionStorage.removeItem(journalKey);journal=null}})});
    tail=op.catch(e=>{if(!migration||!String(e.message).includes('already imported'))report(e)}).finally(()=>{pending--;if(!pending&&!failed)status('Saved on this device')});
    return op;
  }
  const api={
    ready,getItem(k){check(k);return values[k]??null},
    setItem(k,v){check(k);if(failed)throw failed;v=String(v);if(values[k]===v)return;const next={...values,[k]:v};try{journal={writer,base:journal?.base??rev,count:(journal?.count??0)+1,token:crypto.randomUUID(),values:next};sessionStorage.setItem(journalKey,JSON.stringify(journal))}catch(e){journal=null;report(e);throw e}values=next;commit({...values},{journalToken:journal.token}).catch(()=>{});},
    async durable(k,v, migration=false){check(k);if(busy)throw Error('Another write is being committed');busy=true;const main=document.querySelector('main');const wasInert=main?.inert;if(main)main.inert=true;try{await this.flush();const next={...values,[k]:String(v)};await commit(next,{migration});values=next;if(migration)document.dispatchEvent(new Event('suite-migration-committed'));}finally{busy=false;if(main)main.inert=!!wasInert;}},
    async flush(){await tail;if(failed)throw failed},
    get pending(){return pending+(busy?1:0)},get failed(){return !!failed},
    async recovery(){await ready;return req(db.transaction('recovery').objectStore('recovery').get(module))}
  };
  window.suiteStorage=api;
  document.addEventListener('click',async e=>{const a=e.target.closest('a[data-suite-nav]');if(!a)return;e.preventDefault();try{await api.flush();location.href=a.href}catch{}});
  window.addEventListener('beforeunload',e=>{if(pending||failed){e.preventDefault();e.returnValue=''}});
})();
