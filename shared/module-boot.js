(async()=>{
  try{
    await suiteStorage.ready;
    const s=document.createElement('script');s.src='./app.js';s.onerror=()=>{document.getElementById('suite-storage-status').textContent='Calculator failed to load';};document.body.append(s);
    const button=document.createElement('button');button.textContent='Download pre-import snapshot';button.hidden=true;document.querySelector('.suite-bar').append(button);
    const show=async()=>{const r=await suiteStorage.recovery();button.hidden=!r||!Object.keys(r.values).length;return r};
    button.onclick=async()=>{const r=await show();const key=location.pathname.includes('/inventory/')?'fg-inventory-v1':'fg-order-v1';if(!r?.values[key])return;let payload=r.values[key];if(key==='fg-inventory-v1'){const snapshot=JSON.parse(payload);if(snapshot.entries.some(e=>e.containers?.length))payload=JSON.stringify({...snapshot,version:2,format:'fg-inventory-multi-container'});}const url=URL.createObjectURL(new Blob([payload],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='suite-test-pre-import-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
    await show();document.addEventListener('suite-migration-committed',show);
  }catch{document.querySelector('main')?.setAttribute('inert','');}
})();
