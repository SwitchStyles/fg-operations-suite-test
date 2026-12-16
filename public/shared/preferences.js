(async()=>{
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('fg-suite-test-v1',1);r.onupgradeneeded=()=>{for(const n of ['inventory','order','preferences','migration','recovery','metadata'])r.result.createObjectStore(n)};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 const pref=(key,value)=>new Promise((resolve,reject)=>{const t=db.transaction('preferences',value===undefined?'readonly':'readwrite'),s=t.objectStore('preferences'),r=value===undefined?s.get(key):s.put(value,key);let result;r.onsuccess=()=>{result=r.result};t.oncomplete=()=>resolve(result);t.onabort=()=>reject(t.error)});
 const developer=document.getElementById('developer-mode'),theme=document.getElementById('suite-theme');
 function show(on){for(const e of document.querySelectorAll('[data-developer]'))e.hidden=!on;if(developer)developer.checked=!!on}
 function appearance(t){document.documentElement.dataset.suiteTheme=t;if(theme)theme.value=t}
 show(await pref('developer-mode')===true);appearance(await pref('suite-theme')??'system');
 developer?.addEventListener('change',async()=>{const value=developer.checked;developer.disabled=true;try{await pref('developer-mode',value);show(value)}catch{show(!value)}finally{developer.disabled=false}});
 if(developer)developer.disabled=false;
 theme?.addEventListener('change',async()=>{const value=theme.value;theme.disabled=true;try{await pref('suite-theme',value);appearance(value)}finally{theme.disabled=false}});
 if(theme)theme.disabled=false;
 window.addEventListener('pageshow',async()=>show(await pref('developer-mode')===true));
})().catch(e=>{console.error('Preferences unavailable',e)});
