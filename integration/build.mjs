import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const lock=JSON.parse(fs.readFileSync('module-lock.json'));
export const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
export function replaceOnce(source,before,after){assert.equal(source.split(before).length,2,'Adapter conflict: '+before.slice(0,90));return source.replace(before,()=>after)}
export function transform(module,html){
  const split=html.split('<script>');assert.equal(split.length,2,'Expected one classic script');
  let [markup,rest]=split;const [script,ending]=rest.split('</script>');assert.ok(ending!==undefined);
  let code=script;
  // Remove standalone SW bootstrap, preserve the application's init and rendering.
  const marker="if('serviceWorker'in navigator&&location.protocol==='https:')";
  assert.equal(code.split(marker).length,2,'Standalone SW adapter conflict');code=code.split(marker)[0];
  code=code.replaceAll('localStorage','suiteStorage');
  if(module==='inventory'){
    code=replaceOnce(code,"state=s;render();notice('Backup restored.')","await suiteStorage.durable(key,JSON.stringify(s),true);state=s;render();notice('Backup restored.')");
    code=replaceOnce(code,"let s=JSON.parse(await e.target.files[0].text());if(!validate(migrate(s)))","let s=JSON.parse(await e.target.files[0].text());if(!validate(migrate(s)))");
    code=replaceOnce(code,"if(confirm('Replace current inventory, calibration and history with this backup?'))","if(confirm('Replace current inventory, calibration and history with this backup?'))");
  }else{
    code=replaceOnce(code,'function commitData(next){','async function commitData(next,migration=false){');
    code=replaceOnce(code,"try{suiteStorage.setItem('fg-order-v1',JSON.stringify(next))}","try{await suiteStorage.durable('fg-order-v1',JSON.stringify(next),migration)}");
    code=replaceOnce(code,'function saveRecord(status){','async function saveRecord(status){');
    code=replaceOnce(code,'function deleteRecord(i){','async function deleteRecord(i){');
    code=code.replaceAll('if(commitData(','if(await commitData(').replace('if(added&&!commitData(','if(added&&!await commitData(').replace('&&commitData(v))','&&await commitData(v,true))');
  }
  assert.ok(!/navigator\.serviceWorker|\blocalStorage\b/.test(code),'Forbidden legacy storage/SW');
  code+="\nwindow.suiteModuleReady=true;";
  new vm.Script(code);
  markup=markup.replace(/href="(?:\.\/)?manifest\.json"/,'href="../manifest.json"').replace(/href="(?:\.\/)?icon-\d+\.png"/g,'href="../icon-192.png"');
  markup=markup.replace('</style>','</style><link rel="stylesheet" href="../shared/suite.css">');
  const bar='<div class="suite-bar"><a data-suite-nav href="../">Operations Hub</a><a data-suite-nav href="../inventory/">Inventory</a><a data-suite-nav href="../order/">Order</a><a data-suite-nav href="../migration/">Migration</a><span class="test">TEST · synthetic data only</span><span class="suite-status" id="suite-storage-status">Preparing storage…</span><span id="suite-update-status" role="status"></span><button id="suite-update" hidden>Update TEST</button></div>';
  markup=module==='inventory'?replaceOnce(markup,'<main>',bar+'<main>'):replaceOnce(markup,'<body>','<body>'+bar);
  markup=markup.replaceAll('Local storage','Suite storage').replace('Saved on this device when browser storage is available.','Saved in isolated Suite TEST storage.');
  return {html:markup+'<script src="../shared/storage.js"></script><script src="../shared/pwa.js"></script><script src="../shared/module-boot.js"></script>'+ending,code};
}
export function verifySource(module){
  const dir='upstream/'+module;
  for(const [file,hash] of Object.entries(lock.modules[module].files))assert.equal(sha(fs.readFileSync(dir+'/'+file)),hash,module+'/'+file);
}
export function generate(){
  for(const module of ['inventory','order']){
    verifySource(module);
    const {html,code}=transform(module,fs.readFileSync('upstream/'+module+'/index.html','utf8'));
    fs.mkdirSync('public/'+module,{recursive:true});fs.writeFileSync('public/'+module+'/index.html',html);fs.writeFileSync('public/'+module+'/app.js',code);
  }
  for(const f of fs.readdirSync('shared'))fs.copyFileSync('shared/'+f,'public/shared/'+f);
  fs.writeFileSync('public/version.json',JSON.stringify({...lock,commit:'__BUILD_SHA__',built:'__BUILD_TIME__',phase:'feasibility'},null,2));
}
if(process.argv[1]&&path.resolve(process.argv[1])===new URL(import.meta.url).pathname)generate();
