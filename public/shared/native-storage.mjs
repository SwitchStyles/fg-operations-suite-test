export const dbName=(id,environment='suite-test')=>{
 if(!/^[a-z][a-z0-9-]{1,47}$/.test(id)||!['suite-test','standalone-test'].includes(environment))throw Error('Invalid storage namespace');
 return 'fg-'+environment+'-module-'+id;
};
export function encodeBackup(descriptor,data,validate){return {format:'fg-calculator-backup',module:descriptor.id,schema:descriptor.backupSchema,data:validate(data)}}
export function decodeBackup(descriptor,v,validate){
 if(!v||Object.keys(v).sort().join(',')!=='data,format,module,schema'||v.format!=='fg-calculator-backup'||v.module!==descriptor.id||v.schema!==descriptor.backupSchema)throw Error('Incompatible backup');
 return validate(v.data);
}
const req=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
const open=name=>new Promise((resolve,reject)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>{r.result.createObjectStore('records')};r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();resolve(r.result)};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Storage blocked'))});
export async function createStorage(descriptor,{initial,validate,environment='suite-test'}){
 const name=dbName(descriptor.id,environment);const db=await open(name),key=name+':pending';
 const read=key=>req(db.transaction('records').objectStore('records').get(key));
 let current=await read('state')??{rev:0,data:validate(initial())},tail=Promise.resolve(),failure=null,pending=0;
 const writer=crypto.randomUUID();
 const commit=(data,restore=false)=>{
  data=validate(data);pending++;
  const op=tail.then(async()=>{
   if(failure)throw failure;
   const base=current.rev,next={rev:base+1,data,writer};
   // The journal records the exact base revision. Never overwrite a newer revision.
   sessionStorage.setItem(key,JSON.stringify({base,next,restore}));
   await new Promise((resolve,reject)=>{
    const tx=db.transaction('records','readwrite'),s=tx.objectStore('records'),r=s.get('state');let reason;
    r.onsuccess=()=>{if((r.result?.rev??0)!==base){reason=Error('Newer data exists in another window');tx.abort();return}
     if(restore){if(JSON.stringify(current.data)===JSON.stringify(data)){reason=Error('Backup already imported');tx.abort();return} s.put(current,'recovery')}
     s.put(next,'state');
    };tx.oncomplete=resolve;tx.onabort=()=>reject(reason??tx.error??Error('Save aborted'));
   });
   const check=await read('state');
   if(check.rev!==next.rev||check.writer!==writer||JSON.stringify(check.data)!==JSON.stringify(data))throw Error('Save verification failed');
   current=check;sessionStorage.removeItem(key);return structuredClone(current.data);
  });
  tail=op.catch(e=>{if(e.message==='Backup already imported'){sessionStorage.removeItem(key)}else failure=e}).finally(()=>pending--);
  return op;
 };
 const saved=sessionStorage.getItem(key);
 if(saved){const j=JSON.parse(saved);if(current.rev===j.next.rev&&current.writer===j.next.writer&&JSON.stringify(current.data)===JSON.stringify(j.next.data))sessionStorage.removeItem(key);else{if(current.rev!==j.base)throw Error('Pending save conflicts with newer data');await commit(j.next.data,j.restore)}}
 return {get data(){return structuredClone(current.data)},get pending(){return pending},save:data=>commit(data),restore:backup=>commit(decodeBackup(descriptor,backup,validate),true),backup:()=>encodeBackup(descriptor,current.data,validate),recovery:()=>read('recovery'),flush:async()=>{await tail;if(failure)throw failure},close:()=>db.close()};
}
