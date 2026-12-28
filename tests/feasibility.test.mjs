import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {transform,verifySource,generate,sha,replaceOnce} from '../integration/build.mjs';
import {eligible,compatibility,candidateBranch,plan,validateFile,productionAllowed,candidateAllowed,repositories,scope} from '../integration/release.mjs';
const read=f=>fs.readFileSync(f,'utf8'),json=f=>JSON.parse(read(f)), lock=json('module-lock.json');
const src=n=>read('upstream/'+n+'/index.html'), fixture=n=>json('public/fixtures/'+n+'.json');
function inv(v){const c=vm.createContext({suiteStorage:{getItem:()=>null},v});const s=transform('inventory',src('inventory')).code;vm.runInContext(s.slice(s.indexOf('const data='),s.indexOf('function refreshProgress')),c);return vm.runInContext('validate(migrate(v))',c)}
function ord(v){const c=vm.createContext({suiteStorage:{getItem:()=>null},v});const s=transform('order',src('order')).code;vm.runInContext(s.slice(0,s.indexOf('const buildCommit=')),c);return vm.runInContext('validateInputs(v);v.history.forEach(validateRecord);true',c)}
const approvedPin=(n,initial)=>process.env.APPROVED_MODULE===n?process.env.APPROVED_COMMIT:initial;
const candidate=(n,over={})=>({repository:repositories[n],commit:'a'.repeat(40),version:'2.1.0',regression:'success',pages:'success',liveCommit:'a'.repeat(40),...over});
test('pinned Inventory source identity',()=>{assert.equal(lock.modules.inventory.commit,approvedPin('inventory','3e7f08630fec633edaa2956d1dc941ffadcf7580'));verifySource('inventory')});
test('pinned Order source identity',()=>{assert.equal(lock.modules.order.commit,approvedPin('order','c6dd9b06c374113debd1084ca8738f0c81c10548'));verifySource('order')});
test('manifest scope and path',()=>{let m=json('public/manifest.json');assert.equal(m.scope,'./');assert.equal(m.start_url,'./');assert.equal(m.id,'./');assert.equal(scope,'/fg-operations-suite-test/')});
test('namespace isolation',()=>{assert.match(read('shared/storage.js'),/fg-suite-test-v1/);assert.doesNotMatch(read('shared/storage.js'),/localStorage|fg-suite-prod/);assert.match(read('public/sw.js'),/fg-suite-test-v1-/)});
test('Inventory fixture valid',()=>assert.equal(inv(fixture('inventory')),true));
test('Order fixture valid',()=>assert.equal(ord(fixture('order')),true));
test('wrong application rejected',()=>{assert.equal(inv(fixture('order')),false);assert.throws(()=>ord(fixture('inventory')))});
test('malformed JSON rejected',()=>assert.throws(()=>JSON.parse('{"entries":')));
test('missing fields rejected',()=>{let v=fixture('inventory');delete v.entries;assert.equal(inv(v),false);let o=fixture('order');delete o.products;assert.throws(()=>ord(o))});
test('unsupported Inventory version rejected',()=>{let v=fixture('inventory');v.version=99;assert.equal(inv(v),false)});
test('invalid calibration rejected',()=>{let v=fixture('inventory');v.entries[0].factor=0;assert.equal(inv(v),false)});
test('invalid yields and safety rejected',()=>{let v=fixture('order');v.products[0][2]=0;assert.throws(()=>ord(v));v=fixture('order');v.safety.preferences['Ground Beef'].value=-1;assert.throws(()=>ord(v))});
test('legacy Inventory length normalized',()=>{let v=fixture('inventory');v.entries.pop();assert.equal(inv(v),true);assert.equal(v.entries.length,39);assert.equal(v.entries[0].tare,9)});
test('duplicate migration guard uses committed fingerprint',()=>{let s=read('shared/storage.js');assert.match(s,/prior\.result===fingerprint/);assert.match(s,/t\.abort\(\)/)});
test('recovery snapshot part of same transaction',()=>{let s=read('shared/storage.js');assert.match(s,/\[module,'migration','recovery'\]/);assert.match(s,/recover\.put\(current/);assert.match(s,/store\.put\(\{rev:nextRev,values:snapshot,writer\}/)});
test('metadata schema',()=>{let v=json('public/version.json');assert.equal(v.storageSchema,1);assert.deepEqual(v.modules,lock.modules);assert.equal(v.environment,'TEST')});
test('stamp inputs include every generated module and version',()=>{for(const f of ['inventory/index.html','order/index.html','version.json','index.html','sw.js'])assert.match(read('public/'+f),/__BUILD_SHA__/);assert.match(read('scripts/stamp.mjs'),/asset-manifest\.json/)});
test('legacy storage and cache deletion forbidden',()=>{for(const n of ['inventory','order'])assert.doesNotMatch(transform(n,src(n)).code,/localStorage|navigator\.serviceWorker/);assert.doesNotMatch(read('public/sw.js'),/caches\.keys\(/)});
test('detect Inventory release',()=>assert.equal(eligible('inventory',lock.modules.inventory,candidate('inventory')),true));
test('detect Order release',()=>assert.equal(eligible('order',lock.modules.order,candidate('order')),true));
test('simultaneous releases',()=>assert.equal(plan(lock,{inventory:candidate('inventory'),order:candidate('order')}).length,2));
test('same commit not eligible',()=>{let c=lock.modules.order.commit;assert.equal(eligible('order',lock.modules.order,candidate('order',{commit:c,liveCommit:c})),false)});
test('same version changed commit',()=>assert.equal(eligible('order',lock.modules.order,candidate('order',{version:lock.modules.order.version})),true));
test('unverified revision rejected',()=>assert.throws(()=>eligible('order',lock.modules.order,candidate('order',{commit:'main'}))));
test('failed regression rejected',()=>assert.throws(()=>eligible('order',lock.modules.order,candidate('order',{regression:'failure'}))));
test('mismatched deployment rejected',()=>{assert.throws(()=>eligible('order',lock.modules.order,candidate('order',{liveCommit:'b'.repeat(40)})));assert.throws(()=>eligible('order',lock.modules.order,candidate('order',{pages:'pending'})))});
test('source repository allowlist',()=>assert.throws(()=>eligible('order',lock.modules.order,candidate('order',{repository:'SwitchStyles/five-guys-order-test'}))));
test('source checksum mismatch',()=>{assert.throws(()=>validateFile('changed',sha('original')));validateFile('original',sha('original'))});
test('deterministic generation',()=>{let a=transform('inventory',src('inventory'));assert.deepEqual(a,transform('inventory',src('inventory')));assert.equal(read('public/inventory/app.js'),a.code);const candidate=src('inventory').replace('const data=','/* compatible fixture revision */\nconst data=');assert.match(compatibility('inventory',src('inventory'),candidate).code,/compatible fixture revision/)});
test('Inventory adapter',()=>{let t=transform('inventory',src('inventory'));assert.match(t.code,/await suiteStorage.durable\(key/);assert.match(t.html,/href="\.\.\/manifest.json"/)});
test('Order adapter',()=>{let t=transform('order',src('order'));assert.match(t.code,/await suiteStorage.durable\('fg-order-v1'/);assert.match(t.code,/await commitData\(v,true\)/)});
test('missing transform anchor fails',()=>assert.throws(()=>transform('inventory',src('inventory').replace("if('serviceWorker'in navigator&&location.protocol==='https:')","if(false)"))));
test('schema change blocked',()=>assert.throws(()=>compatibility('inventory',src('inventory'),src('inventory').replace("function migrate(s)","function migrate(x)"))));
test('backup format change blocked',()=>assert.throws(()=>compatibility('order',src('order'),src('order').replace("async function restore(file)","async function restore(blob)"))));
test('prohibited child SW detected',()=>assert.throws(()=>transform('inventory',src('inventory').replace('const data=','navigator.serviceWorker.register("other.js");const data='))));
test('independent module versions',()=>{const before=structuredClone(lock);for(const n of ['inventory','order']){const other=n==='inventory'?'order':'inventory',c=candidate(n);const p=plan(lock,{[n]:c});assert.equal(p.length,1);assert.equal(p[0].module,n);assert.equal(p[0].commit,c.commit);assert.equal(p[0].version,c.version);assert.deepEqual(lock.modules[other],before.modules[other]);assert.deepEqual(lock,before)}});
test('lock tracks exact file digests',()=>{for(const n of ['inventory','order'])assert.equal(lock.modules[n].files['index.html'],sha(src(n)))});
test('duplicate branch identifier deterministic',()=>{let c='a'.repeat(40);assert.equal(candidateBranch('order',c),candidateBranch('order',c));assert.notEqual(candidateBranch('order',c),candidateBranch('inventory',c))});
test('concurrent revisions distinct deterministic branches',()=>{assert.notEqual(candidateBranch('order','a'.repeat(40)),candidateBranch('order','b'.repeat(40)));assert.throws(()=>candidateBranch('other','b'.repeat(40)))});
test('failed candidate leaves previous source unchanged',()=>{let original=src('order');assert.throws(()=>compatibility('order',original,original.replace('function validateInputs','function invalid')));assert.equal(src('order'),original)});
test('least privilege reporting workflow',()=>{let s=read('.github/workflows/detect-upstream.yml');assert.match(s,/contents: read/);assert.doesNotMatch(s,/contents: write|pages: write/)});
test('production authorization is fail closed',()=>{assert.equal(productionAllowed(),false);assert.equal(candidateAllowed('SwitchStyles/fg-operations-suite','refs/heads/main'),false);assert.equal(candidateAllowed('SwitchStyles/fg-operations-suite-test','refs/heads/main'),true)});

function evaluateInventoryBackup(v){const c=vm.createContext({suiteStorage:{getItem:()=>null},v});const s=transform('inventory',src('inventory')).code;vm.runInContext(s.slice(s.indexOf('const data='),s.indexOf('function refreshProgress')),c);return vm.runInContext('validate(decodeFullBackup(v))',c)}
test('Inventory adapter accepts existing v1 backup and versioned v2 container backup',()=>{
 const a=fixture('inventory');assert.equal(evaluateInventoryBackup(a),true);
 a.entries[0].containers=[{grossOz:23.9,tareOz:9,boxType:null}];a.entries[0].weight='';
 assert.equal(evaluateInventoryBackup({...a,version:2,format:'fg-inventory-multi-container'}),true);
});
test('Inventory adapter rejects forged format and malformed stored containers',()=>{
 const a=fixture('inventory');assert.throws(()=>evaluateInventoryBackup({...a,version:2,format:'other'}));
 a.entries[0].containers=[{grossOz:1,tareOz:9,boxType:null}];assert.equal(evaluateInventoryBackup({...a,version:2,format:'fg-inventory-multi-container'}),false);
});
test('Inventory backup-format changes still require explicit compatibility review',()=>{
 const s=src('inventory');assert.throws(()=>compatibility('inventory',s,s.replace("format:'fg-inventory-multi-container'","format:'unsupported'")),/compatibility review required/);
});
