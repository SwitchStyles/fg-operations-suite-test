import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {applications,registry,contract,validateRegistry,byId,upstream,native,safeAsset,nativeHashes,verifyNative,offlineAssets,digest,nav,cards,nativeCompatibility} from '../integration/registry.mjs';
import {renderTemplate,generate,verifySource} from '../integration/build.mjs';
import {eligible,plan,candidateAllowed,productionAllowed,compatibility,candidateBranch} from '../integration/release.mjs';
import {dbName,encodeBackup,decodeBackup} from '../shared/native-storage.mjs';
import descriptor from '../modules/compatibility/module.mjs';
import {initial,validate,calculate} from '../modules/compatibility/calculator.mjs';
const json=f=>JSON.parse(fs.readFileSync(f)),read=f=>fs.readFileSync(f,'utf8'),lock=json('module-lock.json');
const mutate=(fn)=>{const x=structuredClone(registry);fn(x.applications,x);return x};
const bad=fn=>assert.throws(()=>validateRegistry(mutate(fn)));
const copy=(v,changes)=>({...v,...changes});
const compat=v=>nativeCompatibility(descriptor,copy(descriptor,v));
const backup=()=>encodeBackup(descriptor,{quantity:3,multiplier:2},validate);
const rejectBackup=v=>assert.throws(()=>decodeBackup(descriptor,v,validate));
const candidate=(id,o={})=>({repository:byId(id).source.repository,commit:'a'.repeat(40),version:'2.1.0',regression:'success',pages:'success',liveCommit:'a'.repeat(40),...o});
const sections=[];
function group(name,count,checks){assert.equal(checks.length,count);sections.push(count);for(const [n,fn] of checks)test(name+' — '+n,fn)}
group('registry',12,[
 ['four unique registered modules',()=>assert.deepEqual(applications.map(m=>m.id),['inventory','order','compatibility','prep'])],
 ['unsupported contract rejected',()=>bad((a,r)=>r.contract=2)],
 ['duplicate ID rejected',()=>bad(a=>a.push(a[0]))],
 ['route collision rejected',()=>bad(a=>a[1].route=a[0].route)],
 ['reserved route rejected',()=>bad(a=>{a[2].id='settings';a[2].route='settings/';a[2].source.directory='modules/settings'})],
 ['unsafe ID rejected',()=>bad(a=>a[2].id='../escape')],
 ['unknown visibility rejected',()=>bad(a=>a[2].visibility='secret')],
 ['unknown lookup fails',()=>assert.throws(()=>byId('unregistered'))],
 ['wrong source repository rejected',()=>bad(a=>a[0].source.repository='SwitchStyles/five-guys-inventory-test')],
 ['unknown adapter rejected',()=>bad(a=>a[1].adapter='unknown')],
 ['native source must be local and immutable ID based',()=>bad(a=>a[2].source.directory='../../foreign')],
 ['source discovery excludes native modules',()=>assert.deepEqual(upstream.map(m=>m.id),['inventory','order'])]
]);
group('contract/template',14,[
 ['all required capabilities present',()=>assert.ok(applications.every(m=>contract.requiredCapabilities.every(c=>m.capabilities.includes(c))))],
 ['missing capability rejected',()=>bad(a=>a[2].capabilities=['calculate'])],
 ['duplicate capability rejected',()=>bad(a=>a[2].capabilities.push('offline'))],
 ['missing entry rejected',()=>bad(a=>a[2].assets.shift())],
 ['missing native descriptor rejected',()=>bad(a=>a[2].assets.pop())],
 ['unsupported storage schema rejected',()=>bad(a=>a[2].storage.schema=2)],
 ['unsupported backup schema rejected',()=>bad(a=>a[2].storage.backup=2)],
 ['incorrect storage kind rejected',()=>bad(a=>a[2].storage.kind='legacy')],
 ['integrated template uses suite storage and root manifest',()=>{const x=renderTemplate(byId('compatibility'));assert.match(x,/data-environment="suite-test"/);assert.match(x,/href="\.\.\/manifest.json"/);assert.match(x,/data-suite-nav/)}],
 ['standalone template isolated and no suite navigation',()=>{const x=renderTemplate(byId('compatibility'),{standalone:true});assert.match(x,/data-environment="standalone-test"/);assert.match(x,/href="\.\/manifest.json"/);assert.doesNotMatch(x,/data-suite-nav/)}],
 ['template renders module name and required controls',()=>{const x=renderTemplate(byId('compatibility'));for(const id of ['quantity','multiplier','result','restore','export','recover'])assert.match(x,new RegExp('id="'+id+'"'));assert.match(x,/Module Compatibility Check/)}],
 ['developer navigation hidden by default',()=>{assert.match(nav(),/data-developer hidden href="\.\.\/compatibility\//);assert.match(cards(),/data-module="compatibility" data-developer hidden/)}],
 ['native descriptor aligns with contract',()=>{assert.equal(descriptor.id,native[0].id);assert.equal(descriptor.contract,contract.version);assert.deepEqual(descriptor.capabilities,contract.requiredCapabilities)}],
 ['standalone template generated with independent cache',()=>{execFileSync('node',['scripts/build-template.mjs']);assert.match(read('.template/compatibility/sw.js'),/fg-standalone-test-compatibility-/);assert.equal(json('.template/compatibility/manifest.json').scope,'./');assert.doesNotMatch(read('.template/compatibility/shared/preferences.js'),/fg-suite-test-v1/)}]
]);
group('build/assets',12,[
 ['safe nested asset',()=>assert.equal(safeAsset('images/icon.png'),true)],
 ['traversal rejected',()=>bad(a=>a[2].assets.push('../evil.js'))],
 ['absolute path rejected',()=>bad(a=>a[2].assets.push('/native.js'))],
 ['remote asset rejected',()=>bad(a=>a[2].assets.push('https://example.com/x.js'))],
 ['encoded traversal rejected',()=>assert.equal(safeAsset('%2e%2e/x.js'),false)],
 ['duplicate asset rejected',()=>bad(a=>a[2].assets.push('index.html'))],
 ['both source pins verified',()=>{verifySource('inventory');verifySource('order')}],
 ['native source pin verified',()=>{verifyNative(native[0],lock);assert.equal(lock.modules.compatibility.sourceDigest,digest(JSON.stringify(nativeHashes(native[0]))))}],
 ['native modification rejected',()=>{const x=structuredClone(lock);x.modules.compatibility.files['calculator.mjs']='bad';assert.throws(()=>verifyNative(native[0],x))}],
 ['deterministic generated assets',()=>{const before=offlineAssets().map(f=>[f,digest(fs.readFileSync('public/'+(f.endsWith('/')||f===''?f+'index.html':f)))]);generate();assert.deepEqual(offlineAssets().map(f=>[f,digest(fs.readFileSync('public/'+(f.endsWith('/')||f===''?f+'index.html':f)))]),before)}],
 ['offline assets include all module files and route aliases',()=>{const a=offlineAssets();for(const m of applications){assert.ok(a.includes(m.route));for(const f of m.assets)assert.ok(a.includes(m.route+f))}assert.ok(a.includes('shared/native-storage.mjs'));assert.ok(a.includes('application-registry.json'))}],
 ['generated service worker asset list matches filesystem',()=>{const s=read('public/sw.js'),a=JSON.parse(s.match(/const assets=(\[.*\]);/)[1]);assert.deepEqual(a,offlineAssets());assert.ok(!a.includes('sw.js')&&!a.includes('asset-manifest.json'));assert.match(s,/digest!==manifest.files\[key\]/)}]
]);
group('storage/backup',16,[
 ['separate suite namespace',()=>assert.equal(dbName('compatibility'),'fg-suite-test-module-compatibility')],
 ['standalone namespace differs',()=>assert.notEqual(dbName('compatibility'),dbName('compatibility','standalone-test'))],
 ['two modules have distinct stable namespaces',()=>assert.notEqual(dbName('compatibility'),dbName('another'))],
 ['invalid module namespace rejected',()=>assert.throws(()=>dbName('../x'))],
 ['production namespace rejected',()=>assert.throws(()=>dbName('compatibility','production'))],
 ['synthetic defaults and deterministic result',()=>{assert.deepEqual(initial(),{quantity:0,multiplier:2});assert.equal(calculate({quantity:7,multiplier:3}),21)}],
 ['negative values rejected',()=>assert.throws(()=>validate({quantity:-1,multiplier:2}))],
 ['fractional values rejected',()=>assert.throws(()=>validate({quantity:1.5,multiplier:2}))],
 ['nonfinite values rejected',()=>assert.throws(()=>validate({quantity:Infinity,multiplier:2}))],
 ['unsafe maximum rejected',()=>assert.throws(()=>validate({quantity:1000001,multiplier:2}))],
 ['unexpected fields rejected',()=>assert.throws(()=>validate({quantity:1,multiplier:2,extra:true}))],
 ['backup round trip',()=>assert.deepEqual(decodeBackup(descriptor,backup(),validate),{quantity:3,multiplier:2})],
 ['wrong module backup rejected',()=>rejectBackup(copy(backup(),{module:'inventory'}))],
 ['wrong schema rejected',()=>rejectBackup(copy(backup(),{schema:2}))],
 ['wrong format rejected',()=>rejectBackup(copy(backup(),{format:'legacy'}))],
 ['invalid backup data rejected',()=>rejectBackup(copy(backup(),{data:{quantity:'3',multiplier:2}}))]
]);
group('release/conflicts',10,[
 ['registry-based upstream plan',()=>assert.deepEqual(plan(lock,{inventory:candidate('inventory'),order:candidate('order')}).map(x=>x.module),['inventory','order'])],
 ['native fixture not treated as external release',()=>assert.deepEqual(plan(lock,{compatibility:{version:'1.0.1'}}),[])],
 ['pending workflow blocks candidate',()=>assert.throws(()=>eligible('inventory',lock.modules.inventory,candidate('inventory',{regression:'pending'})))],
 ['stale live stamp blocks candidate',()=>assert.throws(()=>eligible('order',lock.modules.order,candidate('order',{liveCommit:'b'.repeat(40)})))],
 ['compatible native version change',()=>assert.equal(compat({version:'1.0.1'}),true)],
 ['native contract conflict',()=>assert.throws(()=>compat({contract:2}))],
 ['native storage conflict',()=>assert.throws(()=>compat({storageSchema:2}))],
 ['native backup conflict',()=>assert.throws(()=>compat({backupSchema:2}))],
 ['native identity conflict',()=>assert.throws(()=>compat({id:'different'}))],
 ['native capability conflict',()=>assert.throws(()=>compat({capabilities:['calculate']}))]
]);
group('deployment/safeguards',8,[
 ['production denied',()=>assert.equal(productionAllowed(),false)],
 ['foreign repo denied',()=>assert.equal(candidateAllowed('SwitchStyles/fg-operations-suite','refs/heads/main'),false)],
 ['non-main ref denied',()=>assert.equal(candidateAllowed('SwitchStyles/fg-operations-suite-test','refs/heads/candidate'),false)],
 ['deployment requires both test lanes and exact TEST repository',()=>{const s=read('.github/workflows/deploy-test.yml');assert.match(s,/needs: \[reference, regression\]/);assert.match(s,/github.repository == 'SwitchStyles\/fg-operations-suite-test' && github.ref == 'refs\/heads\/main'/)}],
 ['PR certification fails closed for either lane',()=>{const s=read('.github/workflows/certify-pr.yml');assert.match(s,/needs: \[reference, regression\]/);assert.match(s,/if: always\(\)/);assert.match(s,/test "\$REFERENCE" = success && test "\$REGRESSION" = success/);assert.doesNotMatch(s,/pages: write|contents: write/)}],
 ['controlled candidate report-only and no writable token',()=>{const s=read('.github/workflows/integrate-upstream.yml');assert.match(s,/contents: read/);assert.doesNotMatch(s,/pages: write|contents: write|deploy-pages/);assert.match(s,/scripts\/candidate.mjs/)}],
 ['live verifier derives aliases from manifest',()=>{const s=read('scripts/verify-live.mjs');assert.match(s,/Object.keys\(manifest.files\)/);assert.match(s,/endsWith\('\/index.html'\)/);assert.match(s,/manifest.commit,process.env.GITHUB_SHA/)}],
 ['stamp hashes full generated artifact',()=>{const s=read('scripts/stamp.mjs');assert.match(s,/recursive:true/);assert.match(s,/hashes\[f\]=sha\(fs.readFileSync\(p\)\)/);assert.match(s,/asset-manifest.json/)}]
]);
assert.equal(sections.reduce((a,b)=>a+b,0),72);
