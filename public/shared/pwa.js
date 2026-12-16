(() => {
  const root=new URL(document.querySelector('link[rel=manifest]').href); const base=new URL('./',root);
  const status=document.getElementById('suite-update-status'), button=document.getElementById('suite-update');
  if(!('serviceWorker' in navigator)){status.textContent='Offline installation unavailable';return}
  let reg;
  const check=()=>{if(reg?.waiting){status.textContent='Verified TEST update available';button.hidden=false;}};
  const workerURL=()=>new URL('sw.js',base);
  const watch=r=>{reg=r;check();r.installing?.addEventListener('statechange',check);r.addEventListener('updatefound',()=>r.installing?.addEventListener('statechange',check))};
  navigator.serviceWorker.getRegistration(base.pathname).then(existing=>{const active=existing?.active?.scriptURL;const url=workerURL();if(active&&new URL(active).searchParams.get('physical')==='2')url.searchParams.set('physical','2');return navigator.serviceWorker.register(url,{scope:base.pathname,updateViaCache:'none'})}).then(r=>{
    watch(r);
    navigator.serviceWorker.ready.then(()=>{if(!reg.waiting)status.textContent='Offline assets ready'});
    const poll=()=>{if(navigator.onLine)reg.update().catch(()=>{})};window.addEventListener('online',poll);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});setInterval(poll,300000);
  }).catch(e=>{status.textContent='Offline setup failed: '+e.message});
  const physical=document.getElementById('physical-update');
  if(physical)physical.onclick=async()=>{try{if(!reg?.active)throw Error('Wait for offline assets');if(reg.waiting||reg.installing)throw Error('A candidate is already preparing');const url=workerURL();if(new URL(reg.active.scriptURL).searchParams.get('physical')!=='2')url.searchParams.set('physical','2');watch(await navigator.serviceWorker.register(url,{scope:base.pathname,updateViaCache:'none'}));status.textContent='Preparing controlled TEST update…';check()}catch(e){status.textContent=e.message}};
  button.onclick=async()=>{if(!reg?.waiting)return;try{if(window.suiteStorage?.pending)await window.suiteStorage.flush();await window.suiteStorage?.flush();if(!confirm('Apply the verified TEST update now? Saved data is retained.'))return;
    reg.waiting.postMessage({type:'SKIP_WAITING'});navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});
  }catch{status.textContent='Update deferred: unsaved data'}};
})();
