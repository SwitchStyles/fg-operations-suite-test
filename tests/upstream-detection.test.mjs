import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {normalizeModuleLinks} from '../integration/icon-links.mjs';
import {transform,sha} from '../integration/build.mjs';
import {transformPrep,prepCompatibility} from '../integration/prep.mjs';
import {compatibility,verifyPrepLiveAssets,plan,productionAllowed} from '../integration/release.mjs';

const legacyPaths=['app.mjs','backup.mjs','calculator.mjs','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png','import.mjs','index.html','manifest.webmanifest','module.mjs','storage.mjs','style.css','sw.js','version.json'];
const added=['apple-touch-icon.png','favicon.ico','prep-production-favicon-r1.png','prep-production-touch-r1.png'];
function profile(hotfix=true){
 const bytes=new Map(legacyPaths.map(p=>[p,Buffer.from('certified fixture: '+p)]));
 if(hotfix){
  bytes.set('apple-touch-icon.png',bytes.get('icon-180.png'));
  bytes.set('favicon.ico',Buffer.from('certified fixture: favicon.ico'));
  bytes.set('prep-production-favicon-r1.png',bytes.get('icon-192.png'));
  bytes.set('prep-production-touch-r1.png',bytes.get('icon-180.png'));
 }
 const manifest={assets:[...bytes].map(([path,b])=>({path,sha256:sha(b)}))};
 const reads=[];
 return {bytes,manifest,reads,read:async p=>{reads.push(p);assert.ok(bytes.has(p),'Unexpected read: '+p);return bytes.get(p)}};
}
for(const hotfix of [false,true])test('Prep exact '+(hotfix?'R1':'legacy')+' live allowlist verifies every stamped asset',async()=>{
 const f=profile(hotfix);
 assert.equal(await verifyPrepLiveAssets(f.manifest,f.read),hotfix?'icon-isolation-r1':'legacy');
 assert.deepEqual(f.reads.sort(),[...legacyPaths,...(hotfix?added:[])].sort());
});
for(const [name,edit] of [
 ['unknown file',m=>m.assets.push({path:'unexpected.js',sha256:'a'.repeat(64)})],
 ['partial icon profile',m=>m.assets.pop()],
 ['missing original asset',m=>m.assets.shift()],
 ['duplicate filename',m=>m.assets.push(m.assets[0])],
 ['path traversal',m=>m.assets[0].path='../app.mjs'],
 ['foreign app icon',m=>m.assets.find(a=>a.path==='prep-production-favicon-r1.png').path='order-production-favicon-r1.png'],
 ['unknown revision',m=>m.assets.find(a=>a.path==='prep-production-favicon-r1.png').path='prep-production-favicon-r2.png'],
 ['invalid digest',m=>m.assets[0].sha256='invalid'],
 ['alias artwork mismatch',m=>m.assets.find(a=>a.path==='prep-production-touch-r1.png').sha256='b'.repeat(64)]
])test('Prep rejects '+name+' before requesting assets',async()=>{
 const f=profile();edit(f.manifest);
 await assert.rejects(verifyPrepLiveAssets(f.manifest,f.read));assert.equal(f.reads.length,0);
});
for(const file of ['app.mjs',...added])test('Prep rejects corrupted bytes for '+file,async()=>{
 const f=profile();f.bytes.set(file,Buffer.from('corrupt'));
 await assert.rejects(verifyPrepLiveAssets(f.manifest,f.read),/Checksum mismatch/);
});
test('Prep rejects an unavailable stamped asset',async()=>{
 const f=profile();await assert.rejects(verifyPrepLiveAssets(f.manifest,async p=>{if(p==='favicon.ico')throw Error('Unavailable');return f.read(p)}),/Unavailable/);
});

// Exact certified production link markup independently extracted from
// Inventory 65eac50, Order e483ad1 and Prep 6b66303. No source pins are moved.
const productionLinks={
 inventory:'<link rel="icon" type="image/x-icon" href="./favicon.ico"><link rel="icon" type="image/png" sizes="192x192" href="./inventory-production-favicon-r1.png"><link rel="apple-touch-icon" sizes="180x180" href="./inventory-production-touch-r1.png">',
 order:'<link rel="icon" type="image/x-icon" href="./favicon.ico"><link rel="icon" type="image/png" sizes="192x192" href="./order-production-favicon-r1.png"><link rel="apple-touch-icon" sizes="180x180" href="./order-production-touch-r1.png">',
 prep:'<link rel="icon" type="image/x-icon" href="./favicon.ico"><link rel="icon" type="image/png" sizes="192x192" href="./prep-production-favicon-r1.png"><link rel="apple-touch-icon" sizes="180x180" href="./prep-production-touch-r1.png">'
};
const original=id=>fs.readFileSync('upstream/'+id+'/'+(id==='prep'?'public/':'')+'index.html','utf8');
const next=id=>original(id).replace(/<link rel="(?:icon|apple-touch-icon)"[^>]*>/g,'').replace(/(<link rel="manifest"[^>]*>)/,'$1'+productionLinks[id]);
function assertIdentity(html,id){
 assert.deepEqual(html.match(/<link rel="manifest"[^>]*>/g),['<link rel="manifest" href="../manifest.json">']);
 assert.deepEqual(html.match(/<link rel="apple-touch-icon"[^>]*>/g),['<link rel="apple-touch-icon" sizes="180x180" href="../hub-test-touch-r1.png">']);
 assert.deepEqual(html.match(/<link rel="icon"[^>]*>/g),['<link rel="icon" type="image/png" sizes="192x192" href="../'+id+'-hub-test-favicon-r1.png">']);
}
for(const id of ['inventory','order','prep']){
 test(id+' legacy profile preserves existing Hub identity',()=>assertIdentity(normalizeModuleLinks(original(id),id),id));
 test(id+' production R1 profile normalizes exactly one icon, touch and manifest',()=>assertIdentity(normalizeModuleLinks(next(id),id),id));
 for(const [name,edit] of [
  ['duplicate favicon',s=>s.replace(productionLinks[id],productionLinks[id]+productionLinks[id])],
  ['missing ICO',s=>s.replace('<link rel="icon" type="image/x-icon" href="./favicon.ico">','')],
  ['foreign favicon',s=>s.replace(id+'-production-favicon-r1.png','other-production-favicon-r1.png')],
  ['external touch URL',s=>s.replace('./'+id+'-production-touch-r1.png','https://example.invalid/touch.png')],
  ['duplicate manifest',s=>s.replace(/(<link rel="manifest"[^>]*>)/,'$1$1')],
  ['duplicate rel attribute',s=>s.replace(productionLinks[id],productionLinks[id]+'<link rel="stylesheet" rel="icon" href="./other.ico">')],
  ['unexpected shortcut icon',s=>s.replace(productionLinks[id],productionLinks[id]+'<link rel="shortcut icon" href="./other.ico">')],
 ])test(id+' rejects '+name,()=>assert.throws(()=>normalizeModuleLinks(edit(next(id)),id),/conflict|Unrecognized/));
}
for(const id of ['inventory','order'])test(id+' full R1 compatibility preserves exact transformed calculator code',()=>{
 const old=transform(id,original(id)),mapped=compatibility(id,original(id),next(id));
 assertIdentity(mapped.html,id);assert.equal(mapped.code,old.code);
});
test('Prep full R1 compatibility preserves exact app, database, backup and module code',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'prep-r1-adapter-'));
 try{
  fs.cpSync('upstream/prep/public',tmp+'/public',{recursive:true});
  fs.writeFileSync(tmp+'/public/index.html',next('prep'));
  const descriptor=JSON.parse(fs.readFileSync('module-lock.json','utf8')).modules.prep;
  assert.ok(prepCompatibility('upstream/prep',tmp,descriptor.version));
  const old=transformPrep('upstream/prep','<!-- bar -->'),mapped=transformPrep(tmp,'<!-- bar -->');
  for(const f of ['app.mjs','storage.mjs','module.mjs'])assert.equal(mapped[f],old[f]);
  assertIdentity(mapped['index.html'],'prep');
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
test('report-only workflow runs for detector changes on main with least privilege',()=>{
 const w=fs.readFileSync('.github/workflows/detect-upstream.yml','utf8');
 assert.match(w,/schedule:/);assert.match(w,/workflow_dispatch:/);assert.match(w,/push:\s*\n\s*branches: \[main\]/);
 assert.match(w,/contents: read/);assert.match(w,/github\.repository == 'SwitchStyles\/fg-operations-suite-test' && github\.ref == 'refs\/heads\/main'/);
 assert.doesNotMatch(w,/contents: write|pages: write|id-token: write|deploy-pages|git push/);
 assert.equal(productionAllowed(),false);
});
test('report-only planner recognizes all three certified releases without modifying existing pins',()=>{
 const lock=JSON.parse(fs.readFileSync('module-lock.json','utf8')),before=structuredClone(lock);
 const commits={inventory:'65eac5025d3c491ad6db61555dddbafa2b33e88b',order:'e483ad119681179217510d06eb077915f3ec9091',prep:'6b663031b0421b7e0364ab1bc0cec7e7e53f0419'};
 const candidates=Object.fromEntries(Object.entries(commits).map(([id,commit])=>[id,{repository:lock.modules[id].repository,version:lock.modules[id].version,commit,liveCommit:commit,regression:'success',pages:'success'}]));
 assert.deepEqual(plan(lock,candidates).map(c=>c.module).sort(),['inventory','order','prep']);
 assert.deepEqual(lock,before);
});
