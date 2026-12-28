import {normalizeModuleLinks} from './icon-links.mjs';
import {transformPrep,descriptor as prepDescriptor} from './prep.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {applications,upstream,native,externalNative,byId,verifyNative,offlineAssets,nav,moduleBar,cards,htmlEscape,registry,contract} from './registry.mjs';
const lock=JSON.parse(fs.readFileSync('module-lock.json'));
export const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
export function replaceOnce(source,before,after){assert.equal(source.split(before).length,2,'Adapter conflict: '+before.slice(0,90));return source.replace(before,()=>after)}

// Header presentation is now part of the certified standalone source.
export function standardizeLegacyHeader(html,module){
 assert.ok(html.includes('src="./icon-192.png"')&&html.includes('id="network"'));
 assert.ok(html.includes('v'+lock.modules[module].version));
 return html;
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
    code=replaceOnce(code,"let s=decodeFullBackup(JSON.parse(await e.target.files[0].text()));if(!validate(s))","let s=decodeFullBackup(JSON.parse(await e.target.files[0].text()));if(!validate(s))");
    code=replaceOnce(code,"if(confirm('Replace current inventory, calibration and history with this backup?'))","if(confirm('Replace current inventory, calibration and history with this backup?'))");
  }else if(descriptor.adapter==='order'){
    code=replaceOnce(code,'function commitData(next){','async function commitData(next,migration=false){');
    code=replaceOnce(code,"try{suiteStorage.setItem('fg-order-v1',JSON.stringify(next))}","try{await suiteStorage.durable('fg-order-v1',JSON.stringify(next),migration)}");
    code=replaceOnce(code,'function saveRecord(status){','async function saveRecord(status){');
    code=replaceOnce(code,'function deleteRecord(i){','async function deleteRecord(i){');
    code=code.replaceAll('if(commitData(','if(await commitData(').replace('if(added&&!commitData(','if(added&&!await commitData(').replace('&&commitData(v))','&&await commitData(v,true))');
    // The Hub durable write can complete after the user has opened History.
    code=replaceOnce(code,"resetFilters();status.textContent='Saved to Order History.'","resetFilters();status.textContent='Saved to Order History.';if(tab==='Order History')render()");
  }
  assert.ok(!/navigator\.serviceWorker|\blocalStorage\b/.test(code),'Forbidden legacy storage/SW');
  code+="\nwindow.suiteModuleReady=true;";
  new vm.Script(code);
  markup=normalizeModuleLinks(markup,module);
  markup=standardizeLegacyHeader(markup,module);
  markup=markup.replace('</style>','</style><link rel="stylesheet" href="../shared/suite.css">');
  const bar=moduleBar(module);
  markup=module==='inventory'?replaceOnce(markup,'<main>',bar+'<main>'):replaceOnce(markup,'<body>','<body>'+bar);
  markup=markup.replaceAll('Local storage','Suite storage').replace('Saved on this device when browser storage is available.','Saved in isolated Suite TEST storage.');
  return {html:markup+'<script src="../shared/storage.js"></script><script src="../shared/pwa.js"></script><script src="../shared/preferences.js"></script><script src="../shared/module-boot.js"></script>'+ending,code};
}
// Approved v1.0.2 TEST scope exception. This is not a runtime, test, or
// deployment artifact. Bind the one omitted historical note to its immutable
// upstream commit and digest; retain its entry in the complete upstream lock.
const historicalMetadataException=Object.freeze({
  module:'order',
  commit:'c6dd9b06c374113debd1084ca8738f0c81c10548',
  path:'docs/header-standardization-r1-release.md',
  sha256:'875c80979c7ba683b227e3fdfe5328fb0e85dcb578d87130a4a6987bb29e3672',
  scope:'Non-runtime historical release note omitted from TEST checkout; original source digest retained; not evidence of Hub physical verification.'
});
export function verifySource(module,sourceLock=lock){
  const dir='upstream/'+module;
  const exception=sourceLock.historicalMetadataException;
  if(sourceLock.modules.order.commit===historicalMetadataException.commit){
    assert.deepEqual(exception,historicalMetadataException,'Historical metadata exception differs from approved scope');
    assert.equal(sourceLock.modules.order.files[exception.path],exception.sha256,'Original upstream digest must remain pinned');
    assert.equal(fs.existsSync('upstream/order/'+exception.path),false,'Historical metadata must not be copied into this TEST revision');
  }else assert.equal(exception,undefined,'Historical metadata exception cannot apply to another Order release');
  for(const [file,hash] of Object.entries(sourceLock.modules[module].files)){
    if(exception&&module===exception.module&&file===exception.path)continue;
    assert.equal(sha(fs.readFileSync(dir+'/'+file)),hash,module+'/'+file);
  }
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
    const bar=moduleBar(m.id);
    const transformed=transformPrep(dir,bar),dest='public/'+m.route;fs.mkdirSync(dest,{recursive:true});
    for(const f of m.assets){if(f in transformed)fs.writeFileSync(dest+f,transformed[f]);else fs.copyFileSync(dir+'/public/'+f,dest+f)}
  }
  for(const f of fs.readdirSync('shared'))fs.copyFileSync('shared/'+f,'public/shared/'+f);
  fs.writeFileSync('public/index.html',fs.readFileSync('templates/dashboard.html','utf8').replace('<!-- CONFIGURED_MODULES -->',cards()).replace('<!-- SUITE_NAV -->',nav('./','hub')));
  for(const [route,template] of [['migration','migration'],['settings','settings']])fs.writeFileSync('public/'+route+'/index.html',fs.readFileSync('templates/'+template+'.html','utf8').replace('<!-- SUITE_NAV -->',nav('../',route)));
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
  // Browser favicons are separate from the single installed Hub identity. Copy the exact pinned module artwork.
  for(const m of applications.filter(m=>m.visibility==='public'))fs.copyFileSync('public/'+m.icon,'public/'+m.id+'-hub-test-favicon-r1.png');
  fs.writeFileSync('public/application-registry.json',JSON.stringify(registry,null,2));
  for(const m of applications){assert.ok(fs.existsSync('public/'+m.icon));for(const f of m.assets)assert.ok(fs.statSync('public/'+m.route+f).isFile());}
  fs.writeFileSync('public/version.json',JSON.stringify({...lock,commit:'__BUILD_SHA__',built:'__BUILD_TIME__',phase:'expandable-architecture',revision:'multi-container-r1'},null,2));
  fs.writeFileSync('public/sw.js',fs.readFileSync('templates/sw.js','utf8').replace('__OFFLINE_ASSETS__',JSON.stringify(offlineAssets())));
}
export function renderTemplate(m,{standalone=false}={}){
  return fs.readFileSync('templates/calculator/index.html','utf8').replaceAll('__MODULE_NAME__',htmlEscape(m.name)).replaceAll('__BASE__',standalone?'./':'../').replace('__NAV__',standalone?'':nav('../',m.id)).replace('__ENVIRONMENT__',standalone?'standalone-test':'suite-test');
}
if(process.argv[1]&&path.resolve(process.argv[1])===new URL(import.meta.url).pathname)generate();
