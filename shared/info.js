(async()=>{
 const root=new URL('./',document.querySelector('link[rel=manifest]').href);
 async function metadata(n,value){
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('fg-suite-test-v1',1);r.onupgradeneeded=()=>{for(const name of ['inventory','order','preferences','migration','recovery','metadata'])r.result.createObjectStore(name)};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  try{return await new Promise((resolve,reject)=>{const tx=db.transaction('metadata',value?'readwrite':'readonly'),s=tx.objectStore('metadata');let result;const r=value?s.put(value,n):s.get(n);r.onsuccess=()=>{result=r.result};tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error)})}finally{db.close()}
 }
 async function observed(n,source){
   try{const r=await fetch(new URL('../'+source.pages+(source.stamp==='prep'?'/version.json':'/')+'?suite-observe='+Date.now(),root),{cache:'no-store',signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error('Unavailable');const html=await r.text();const version=source.stamp==='prep'?JSON.parse(html).version:html.match(/Version (\d+\.\d+\.\d+)/)?.[1],commit=source.stamp==='prep'?JSON.parse(html).sha:source.stamp==='inventory'?html.match(/data-build="([a-f0-9]{40})"/)?.[1]:html.match(/id="buildCommit">([a-f0-9]{40})</)?.[1];if(!version||!commit)throw Error('Not stamped');const data={version,commit,checked:new Date().toISOString()};await metadata(n,data);return data}
   catch{try{const data=await metadata(n);return data?{...data,cached:true}:null}catch{return null}}
 }
 async function refresh(){
   try {
     const v=await (await fetch(new URL('version.json',root),{cache:'no-store'})).json();
     const registry=await (await fetch(new URL('application-registry.json',root),{cache:'no-store'})).json();
     for(const [n,m] of Object.entries(v.modules)){const label=document.getElementById(n+'-version');if(label)label.textContent='Integrated v'+m.version;}
     const d=document.getElementById('diagnostics');if(d){d.replaceChildren();const line=t=>{let p=document.createElement('p');p.textContent=t;d.append(p)};line('Suite v'+v.suiteVersion+' '+v.environment);line('Build '+v.commit);line('Storage schema '+v.storageSchema);for(const [n,m] of Object.entries(v.modules)){line(n+' v'+m.version+' · '+(m.commit??m.sourceDigest));const entry=registry.applications.find(x=>x.id===n);if(entry?.source.kind==='native'){line('Native module · pinned content digest · synthetic only');continue}if(!entry)throw Error('Unregistered module');line('Upstream status: pinned verified source; eligibility detection runs in GitHub Actions');const p=document.createElement('p');p.textContent='Checking observed upstream '+n+'…';d.append(p);observed(n,entry.source).then(o=>{p.textContent=o?'Observed upstream v'+o.version+' · '+o.commit.slice(0,12)+' · '+(o.commit===m.commit?'matches integrated source':'new revision observed — not yet integrated')+(o.cached?' (cached)':'')+' · '+o.checked:'Live upstream information unavailable; using integrated version.'})}}
   }catch(e){const d=document.getElementById('diagnostics');if(d)d.textContent='Version information unavailable: '+e.message}
 }
 document.getElementById('refresh')?.addEventListener('click',refresh);await refresh();
})();
