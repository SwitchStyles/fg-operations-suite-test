(() => {
  const root=new URL(document.querySelector('link[rel=manifest]').href); const base=new URL('./',root);
  const status=document.getElementById('suite-update-status'), button=document.getElementById('suite-update');
  if(!('serviceWorker' in navigator)){status.textContent='Offline installation unavailable';return}
  let reg;
  const check=()=>{if(reg?.waiting){status.textContent='Verified TEST update available';button.hidden=false;}};
  navigator.serviceWorker.register(new URL('sw.js',base),{scope:base.pathname,updateViaCache:'none'}).then(r=>{
    reg=r;check();r.addEventListener('updatefound',()=>r.installing?.addEventListener('statechange',check));
    navigator.serviceWorker.ready.then(()=>{if(!reg.waiting)status.textContent='Offline assets ready'});
    const poll=()=>{if(navigator.onLine)reg.update().catch(()=>{})};window.addEventListener('online',poll);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});setInterval(poll,300000);
  }).catch(e=>{status.textContent='Offline setup failed: '+e.message});
  button.onclick=async()=>{if(!reg?.waiting)return;try{if(window.suiteStorage?.pending)await window.suiteStorage.flush();await window.suiteStorage?.flush();if(!confirm('Apply the verified TEST update now? Saved data is retained.'))return;
    reg.waiting.postMessage({type:'SKIP_WAITING'});navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});
  }catch{status.textContent='Update deferred: unsaved data'}};
})();
