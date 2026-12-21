(() => {
  const base=new URL('./',document.querySelector('link[rel=manifest]').href);
  const status=document.getElementById('suite-update-status'),button=document.getElementById('suite-update');
  if(!('serviceWorker' in navigator)){status.textContent='Offline installation unavailable';return}
  const sw=navigator.serviceWorker,workerURL=()=>new URL('sw.js',base);
  let reg,deferred=false,applying=false,preparing=false,expectedURL=null,initializing=false;
  const waiting=()=>{const w=reg?.waiting,c=sw.controller;return w&&c&&c.state==='activated'&&w!==c&&w.state==='installed'&&(!expectedURL||w.scriptURL===expectedURL)?w:null};
  const check=()=>{if(applying)return;const w=waiting();button.hidden=!w;if(w&&!deferred)status.textContent='Verified TEST update available';else if(!w&&!preparing&&!deferred&&sw.controller?.state==='activated'&&!reg?.installing)status.textContent='Offline assets ready'};
  const watch=r=>{if(reg===r){check();return}reg=r;check();r.installing?.addEventListener('statechange',check);r.addEventListener('updatefound',()=>r.installing?.addEventListener('statechange',check))};
  sw.addEventListener('controllerchange',check);
  // The waiting property may lag the installing worker's statechange on some engines.
  setInterval(check,250);
  // A fast navigation can land in an uncontrolled document while the first
  // worker activates. Recover control without reloading user data, promoting
  // a waiting build, or weakening the verified installation boundary.
  const ensureControl=async()=>{
    if(initializing||applying||preparing||(sw.controller&&reg))return;
    initializing=true;
    try{
      let r=await sw.getRegistration(base.pathname);
      if(!r||(!r.active&&!r.installing&&!r.waiting)){
        if(!navigator.onLine)return;
        r=await sw.register(workerURL(),{scope:base.pathname,updateViaCache:'none'});
      }
      watch(r);
      if(!sw.controller&&r.active?.state==='activated'){
        r.active.postMessage({type:'CLAIM_CLIENTS'});
      }
    }catch(e){status.textContent='Offline setup failed: '+e.message}
    finally{initializing=false}
  };
  if(!status.textContent)status.textContent='Preparing offline assets…';
  ensureControl();
  setInterval(ensureControl,750);
  const poll=()=>{if(navigator.onLine&&reg&&!reg.installing&&!reg.waiting&&!applying&&!preparing)reg.update().then(check).catch(()=>{})};
  window.addEventListener('online',()=>{ensureControl();poll()});
  window.addEventListener('pageshow',ensureControl);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){ensureControl();poll()}});
  setInterval(poll,300000);
  window.suiteCheckUpdate=async()=>{
    if(!reg)throw Error('Offline worker is not ready');
    await reg.update();
    const i=reg.installing;if(i)await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Update installation timed out')),15000);
      const done=()=>{if(['installed','activated','redundant'].includes(i.state)){clearTimeout(timer);i.removeEventListener('statechange',done);i.state==='redundant'?reject(Error('Update installation failed')):resolve()}};
      i.addEventListener('statechange',done);done();
    });
    check();return !!waiting();
  };
  const physical=document.getElementById('physical-update');
  if(physical)physical.onclick=async()=>{
    if(preparing||applying)return;preparing=true;button.hidden=true;
    try{
      const until=Date.now()+10000;
      while(sw.controller?.state!=='activated'&&Date.now()<until)await new Promise(r=>setTimeout(r,100));
      reg=await sw.getRegistration(base.pathname);
      if(!reg?.active||sw.controller?.state!=='activated')throw Error('Wait for offline assets');
      if(reg.waiting||reg.installing)throw Error('A candidate is already preparing');
      const url=workerURL();if(new URL(reg.active.scriptURL).searchParams.get('physical')!=='2')url.searchParams.set('physical','2');
      expectedURL=url.href;deferred=false;status.textContent='Preparing controlled TEST update…';
      watch(await sw.register(url,{scope:base.pathname,updateViaCache:'none'}));
    }catch(e){expectedURL=null;deferred=true;status.textContent=e.message}finally{preparing=false;check()}
  };
  button.onclick=async()=>{
    if(applying)return;deferred=false;
    try{
      reg=await sw.getRegistration(base.pathname);
      const worker=waiting();
      if(!worker){check();return}
      await window.suitePreferencesFlush?.();if(window.suiteStorage?.pending)await window.suiteStorage.flush();await window.suiteStorage?.flush();
      if(!confirm('Apply the verified TEST update now? Saved data is retained.'))return;
      applying=true;button.disabled=true;status.textContent='Activating verified TEST update…';
      let reloading=false;const activated=()=>{if(!reloading&&worker.state==='activated'&&sw.controller?.scriptURL===worker.scriptURL){reloading=true;location.reload()}};
      sw.addEventListener('controllerchange',activated);worker.addEventListener('statechange',activated);
      worker.postMessage({type:'SKIP_WAITING'});
      const timer=setInterval(()=>{activated();if(reloading)clearInterval(timer)},250);
      setTimeout(()=>{clearInterval(timer);if(!reloading){applying=false;button.disabled=false;deferred=true;status.textContent='Activation not confirmed — retry the TEST update'}},15000);
      activated();
    }catch{applying=false;button.disabled=false;deferred=true;status.textContent='Update deferred: unsaved data'}
  };
})();
