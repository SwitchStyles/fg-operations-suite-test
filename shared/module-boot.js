(async()=>{
  try{await suiteStorage.ready;const s=document.createElement('script');s.src='./app.js';s.onerror=()=>{document.getElementById('suite-storage-status').textContent='Calculator failed to load';};document.body.append(s);}
  catch{document.querySelector('main')?.setAttribute('inert','');}
})();
