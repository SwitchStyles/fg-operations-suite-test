(async()=>{
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('fg-suite-test-v1',1);r.onupgradeneeded=()=>{for(const n of ['inventory','order','preferences','migration','recovery','metadata'])r.result.createObjectStore(n)};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 const pref=(key,value)=>new Promise((resolve,reject)=>{const t=db.transaction('preferences',value===undefined?'readonly':'readwrite'),s=t.objectStore('preferences'),r=value===undefined?s.get(key):s.put(value,key);let result;r.onsuccess=()=>{result=r.result};t.oncomplete=()=>resolve(result);t.onabort=()=>reject(t.error)});
 const developer=document.getElementById('developer-mode'),theme=document.getElementById('suite-theme');
 function show(on){for(const e of document.querySelectorAll('[data-developer]'))e.hidden=!on;if(developer)developer.checked=!!on}
 function appearance(t){document.documentElement.dataset.suiteTheme=t;if(theme)theme.value=t}
 show(await pref('developer-mode')===true);appearance(await pref('suite-theme')??'system');
 let pending=null;
 const status=document.getElementById('preference-status');
 function report(message){if(status)status.textContent=message}
 function save(key,value,apply,revert,control){
  control.disabled=true;report('Saving preference…');
  const op=pref(key,value).then(()=>{apply(value);report('Preference saved')},e=>{revert();report('Preference save failed: '+e.message);throw e});
  pending=op;op.catch(()=>{}).finally(()=>{if(pending===op)pending=null;control.disabled=false});
  return op;
 }
 // Use the transactional commit boundary before navigating or activating an update.
 window.suitePreferencesFlush=async()=>{if(pending)await pending};
 if(developer||theme){
  document.addEventListener('click',async e=>{
   const a=e.target.closest('a[href]');if(!a||!pending||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   e.preventDefault();try{await window.suitePreferencesFlush();location.assign(a.href)}catch{report('Navigation blocked: preference not saved')}
  },true);
  window.addEventListener('beforeunload',e=>{if(pending){e.preventDefault();e.returnValue=''}});
 }
 developer?.addEventListener('change',()=>{const value=developer.checked;save('developer-mode',value,show,()=>show(!value),developer).catch(()=>{})});
 if(developer)developer.disabled=false;
 theme?.addEventListener('change',()=>{const value=theme.value,previous=document.documentElement.dataset.suiteTheme;save('suite-theme',value,appearance,()=>appearance(previous),theme).catch(()=>{})});
 if(theme)theme.disabled=false;
 window.addEventListener('pageshow',async()=>show(await pref('developer-mode')===true));
})().catch(e=>{console.error('Preferences unavailable',e)});
