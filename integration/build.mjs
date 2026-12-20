import {transformPrep,descriptor as prepDescriptor} from './prep.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {applications,upstream,native,externalNative,byId,verifyNative,offlineAssets,nav,cards,htmlEscape,registry,contract} from './registry.mjs';
const lock=JSON.parse(fs.readFileSync('module-lock.json'));
export const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
export function replaceOnce(source,before,after){assert.equal(source.split(before).length,2,'Adapter conflict: '+before.slice(0,90));return source.replace(before,()=>after)}

// Header standardization overlay; certified upstream bytes and module version pins stay unchanged.
const headerStatus="<div class=\"header-status\"><span id=\"network\" role=\"status\" aria-live=\"polite\" title=\"Browser-reported network connectivity\">Online</span></div>";
const headerNetwork="function updateHeaderNetwork(){const el=document.getElementById('network');if(!el)return;el.textContent=navigator.onLine?'Online':'Offline';el.dataset.online=String(navigator.onLine)}updateHeaderNetwork();window.addEventListener('online',updateHeaderNetwork);window.addEventListener('offline',updateHeaderNetwork);";
const headerCss="\n/* Certified header presentation only; preserve navigation and storage. */\n.app-mark{width:44px;height:44px;border-radius:12px;object-fit:contain;display:block;flex:none;background:transparent}\n.brand-row{gap:11px}.brand-name{overflow-wrap:anywhere}.brand-meta{line-height:1.3}.header-status{display:flex;justify-content:flex-end;margin-top:6px}#network{font-size:11px;line-height:1.2;border:1px solid var(--stroke);border-radius:8px;padding:3px 7px;color:var(--ink);background:var(--surface-soft)}#network[data-online=\"true\"]{color:#17673e}#network[data-online=\"false\"]{color:#875100}\nhtml[data-theme=dark] #network[data-online=\"true\"],body.dark #network[data-online=\"true\"]{color:#83dba5}html[data-theme=dark] #network[data-online=\"false\"],body.dark #network[data-online=\"false\"]{color:#ffcf66}\n#themeToggle{width:44px;height:44px;min-width:44px;min-height:44px;padding:4px;line-height:1;display:grid;place-items:center}\n@media(max-width:360px){.brand-name{font-size:17px}.brand-row{gap:10px}}\n";
export function standardizeLegacyHeader(html,module){
 const title=module==='inventory'?'Inventory Calculator':'Order Calculator';
 const version=lock.modules[module].version;
 const out=html.replace(/<div class="app-mark"><svg[\s\S]*?<\/svg><\/div>/,'<img class="app-mark" src="./icon-192.png" width="44" height="44" alt="">').replace(/<h1 class="brand-name">[^<]+<\/h1>/,'<h1 class="brand-name">'+title+'</h1>').replace(/(<(?:div|small) class="brand-meta">)[^<]+(<\/(?:div|small)>)/,'$1v'+version+'$2').replace(/(<button[^>]*id="themeToggle"[^>]*>[^<]+<\/button><\/div>)/,'$1'+headerStatus).replace('</style>',headerCss+'</style>');
 assert.ok(out.includes(headerStatus)&&out.includes('src="./icon-192.png"'));return out;
}

export function transform(module,html){
  const split=html.split('<script>');assert.equal(split.length,2,'Expected one classic script');
  let [markup,rest]=split;const [script,ending]=rest.split('</script>');assert.ok(ending!==undefined);
  const descriptor=byId(module);assert.equal(descriptor.source.kind,'upstream');
  let code=script;
  // Remove standalone SW bootstrap, preserve the application's init and rendering.
  const marker="if('serviceWorker'in navigator&&location.protocol==='https:')";
  assert.equal(code.split(marker).length,2,'Standalone SW adapter conflict');code=code.split(marker)[0];
  code=code.replaceAll('localStorage','suiteStorage');
  if(descriptor.adapter==='inventory'){
    code=replaceOnce(code,"state=s;render();notice('Backup restored.')","await suiteStorage.durable(key,JSON.stringify(s),true);state=s;render();notice('Backup restored.')");
    code=replaceOnce(code,"let s=JSON.parse(await e.target.files[0].text());if(!validate(migrate(s)))","let s=JSON.parse(await e.target.files[0].text());if(!validate(migrate(s)))");
    code=replaceOnce(code,"if(confirm('Replace current inventory, calibration and history with this backup?'))","if(confirm('Replace current inventory, calibration and history with this backup?'))");
  }else if(descriptor.adapter==='order'){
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
  markup=standardizeLegacyHeader(markup,module);
  markup=markup.replace('</style>','</style><link rel="stylesheet" href="../shared/suite.css">');
  const bar='<div class="suite-bar">'+nav()+'<span class="test">TEST · synthetic data only</span><span class="suite-status" id="suite-storage-status">Preparing storage…</span><span id="suite-update-status" role="status"></span><button id="suite-update" hidden>Update TEST</button></div>';
  markup=module==='inventory'?replaceOnce(markup,'<main>',bar+'<main>'):replaceOnce(markup,'<body>','<body>'+bar);
  markup=markup.replaceAll('Local storage','Suite storage').replace('Saved on this device when browser storage is available.','Saved in isolated Suite TEST storage.');
  return {html:markup+'<script src="../shared/storage.js"></script><script src="../shared/pwa.js"></script><script src="../shared/preferences.js"></script><script src="../shared/module-boot.js"></script>'+'<script>'+headerNetwork+'</script>'+ending,code};
}
export function verifySource(module){
  const dir='upstream/'+module;
  for(const [file,hash] of Object.entries(lock.modules[module].files))assert.equal(sha(fs.readFileSync(dir+'/'+file)),hash,module+'/'+file);
}
export function generate(){
  const knownDirectories=new Set(['shared','fixtures','migration','settings',...applications.map(m=>m.id)]);
  for(const entry of fs.readdirSync('public',{withFileTypes:true}))if(entry.isDirectory())assert.ok(knownDirectories.has(entry.name),'Unregistered public route: '+entry.name);
  for(const m of applications){const dir='public/'+m.route;if(fs.existsSync(dir))for(const f of fs.readdirSync(dir,{recursive:true}).filter(f=>fs.statSync(dir+f).isFile()))assert.ok(m.assets.includes(f),'Unregistered module asset: '+m.id+'/'+f)}

  for(const m of upstream){
    const module=m.id;
    verifySource(module);
    const {html,code}=transform(module,fs.readFileSync('upstream/'+module+'/index.html','utf8'));
    fs.mkdirSync('public/'+module,{recursive:true});fs.writeFileSync('public/'+module+'/index.html',html);fs.writeFileSync('public/'+module+'/app.js',code);
    const icon=m.icon.slice(m.route.length);
    const source='upstream/'+module+'/'+icon;
    assert.equal(sha(fs.readFileSync(source)),lock.modules[module].files[icon],'Dashboard artwork must be pinned');
    fs.copyFileSync(source,'public/'+m.icon);
  }
  for(const m of externalNative){
    verifySource(m.id);
    const pin=lock.modules[m.id],dir='upstream/'+m.id,d=prepDescriptor(dir);
    assert.equal(pin.repository,m.source.repository);assert.match(pin.commit,/^[a-f0-9]{40}$/);
    for(const k of ['version','storageSchema','backupSchema'])assert.equal(pin[k],d[k]);
    assert.equal(d.contract,contract.version);assert.deepEqual(d.capabilities,m.capabilities);
    const bar='<div class="suite-bar">'+nav()+'<span class="test">TEST · synthetic data only</span><span id="suite-storage-status" class="suite-status">Preparing storage…</span><span id="suite-update-status" role="status"></span><button id="suite-update" hidden>Update TEST</button></div>';
    const transformed=transformPrep(dir,bar),dest='public/'+m.route;fs.mkdirSync(dest,{recursive:true});
    for(const f of m.assets){if(f in transformed)fs.writeFileSync(dest+f,transformed[f]);else fs.copyFileSync(dir+'/public/'+f,dest+f)}
  }
  for(const f of fs.readdirSync('shared'))fs.copyFileSync('shared/'+f,'public/shared/'+f);
  fs.writeFileSync('public/index.html',fs.readFileSync('templates/dashboard.html','utf8').replace('<!-- CONFIGURED_MODULES -->',cards()));
  for(const m of native){
    verifyNative(m,lock);
    const descriptorSource=fs.readFileSync(m.source.directory+'/module.mjs','utf8');
    const descriptor=JSON.parse(JSON.stringify(vm.runInNewContext(descriptorSource.replace('export default',''),{})));
    assert.equal(descriptor.id,m.id);assert.equal(descriptor.version,lock.modules[m.id].version);assert.equal(descriptor.contract,contract.version);assert.equal(descriptor.storageSchema,m.storage.schema);assert.equal(descriptor.backupSchema,m.storage.backup);assert.deepEqual(descriptor.capabilities,m.capabilities);
    assert.doesNotMatch(fs.readFileSync(m.source.directory+'/calculator.mjs','utf8'),/localStorage|indexedDB|serviceWorker|https?:\/\//,'Native calculator must use shared services');
    const dest='public/'+m.route;fs.mkdirSync(dest,{recursive:true});
    fs.writeFileSync(dest+'index.html',renderTemplate(m));
    for(const f of m.assets.filter(f=>f!=='index.html'))fs.copyFileSync(m.source.directory+'/'+f,dest+f);
  }
  fs.writeFileSync('public/application-registry.json',JSON.stringify(registry,null,2));
  for(const m of applications){assert.ok(fs.existsSync('public/'+m.icon));for(const f of m.assets)assert.ok(fs.statSync('public/'+m.route+f).isFile());}
  fs.writeFileSync('public/version.json',JSON.stringify({...lock,commit:'__BUILD_SHA__',built:'__BUILD_TIME__',phase:'expandable-architecture',revision:'header-standardization-r1'},null,2));
  fs.writeFileSync('public/sw.js',fs.readFileSync('templates/sw.js','utf8').replace('__OFFLINE_ASSETS__',JSON.stringify(offlineAssets())));
}
export function renderTemplate(m,{standalone=false}={}){
  return fs.readFileSync('templates/calculator/index.html','utf8').replaceAll('__MODULE_NAME__',htmlEscape(m.name)).replaceAll('__BASE__',standalone?'./':'../').replace('__NAV__',standalone?'':nav()).replace('__ENVIRONMENT__',standalone?'standalone-test':'suite-test');
}
if(process.argv[1]&&path.resolve(process.argv[1])===new URL(import.meta.url).pathname)generate();
