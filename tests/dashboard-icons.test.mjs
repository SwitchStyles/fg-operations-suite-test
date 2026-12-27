import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {applications,byId,cards,digest,offlineAssets,registry,validateRegistry} from '../integration/registry.mjs';

const publicModules=applications.filter(m=>m.visibility==='public');
const lock=JSON.parse(fs.readFileSync('module-lock.json'));
const read=p=>fs.readFileSync(p);
const sourceAsset=m=>m.source.kind==='upstream-native'?'public/icon-192.png':'icon-192.png';
for(const m of publicModules){
 test(m.id+' artwork matches its locked source exactly and is distinct',()=>{
  const source=read('upstream/'+m.id+'/'+sourceAsset(m)),actual=read('public/'+m.icon);
  assert.equal(digest(source),lock.modules[m.id].files[sourceAsset(m)]);
  assert.deepEqual(actual,source);
  assert.equal(actual.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(actual.subarray(12,16).toString(),'IHDR');
  assert.equal(actual.readUInt32BE(16),192);assert.equal(actual.readUInt32BE(20),192);
  assert.notEqual(digest(actual),digest(read('public/icon-192.png')));
  for(const other of publicModules.filter(n=>n.id!==m.id))assert.notEqual(digest(actual),digest(read('public/'+other.icon)));
 });
 test(m.id+' registry owns its icon and renders one consistent card',()=>{
  assert.equal(m.icon,m.route+'icon-192.png');assert.ok(m.assets.includes('icon-192.png'));
  const card=cards().match(new RegExp('<article data-module="'+m.id+'"[^>]*>(.*?)</article>'))[1];
  assert.equal((card.match(/<img /g)||[]).length,1);
  assert.ok(card.includes('<img class="module-card-icon" src="'+m.icon+'" width="44" height="44" alt="">'));
  assert.ok(card.includes('<div class="module-card-title"><h3>'+m.name+'</h3><p id="'+m.id+'-version">'));
  assert.ok(card.includes('<a href="'+m.route+'">Open '+m.label+'</a>'));
  assert.ok(read('public/index.html').toString().includes(card));
  for(const icon of ['icon-192.png',publicModules.find(n=>n.id!==m.id).icon]){
   const changed=structuredClone(registry);changed.applications.find(n=>n.id===m.id).icon=icon;
   assert.throws(()=>validateRegistry(changed),/Dashboard icon must belong/);
  }
  const missing=structuredClone(registry);const n=missing.applications.find(n=>n.id===m.id);n.assets=n.assets.filter(f=>f!=='icon-192.png');
  assert.throws(()=>validateRegistry(missing),/Dashboard icon must be a declared/);
 });
 test(m.id+' icon is registered in generated offline cache and metadata',()=>{
  const resolved=JSON.parse(read('public/application-registry.json')).applications.find(n=>n.id===m.id);
  assert.deepEqual(resolved,byId(m.id));
  assert.ok(offlineAssets().includes(m.icon));
  const cached=JSON.parse(read('public/sw.js').toString().match(/const assets=(\[.*\]);/)[1]);
  assert.equal(cached.filter(f=>f===m.icon).length,1);
 });
}

test('approved Hub artwork is pinned at install sizes, referenced by the manifest and precached',()=>{
 const icons=[
  ['icon-180.png',180,'f7fc1b747e05316168c75ebd90629f13313bb19ac00d69c7c73b69eb62c06b3f'],
  ['icon-192.png',192,'3295994ad51345f1ec5152fc3f2f3531aa7b46d6d47de7c43b59202db89a4b0b'],
  ['icon-512.png',512,'cb5859086e995fc051d70f8265ec7578070b8c3a342d84993fb3c1408efc8189'],
  ['icon-maskable-512.png',512,'27d8a6bee70be5543543de8d9b7c538b7f849041f8a6e8efa9dc00b662de1ce8']
 ];
 const m=JSON.parse(read('public/manifest.json'));
 assert.equal(m.id,'./');assert.equal(m.scope,'./');assert.equal(m.start_url,'./');
 assert.deepEqual(m.icons,icons.slice(1).map(([src,n])=>({src,sizes:n+'x'+n,type:'image/png',purpose:src.includes('maskable')?'maskable':'any'})));
 const assets=JSON.parse(read('public/sw.js').toString().match(/const assets=(\[.*\]);/)[1]);
 for(const [src,size,hash] of icons){
  const img=read('public/'+src);
  assert.equal(digest(img),hash);
  assert.equal(img.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(img.subarray(12,16).toString(),'IHDR');
  assert.equal(img.readUInt32BE(16),size);assert.equal(img.readUInt32BE(20),size);
  assert.equal(img[25],2,'Opaque RGB icon');
  assert.equal(assets.filter(f=>f===src).length,1);
  assert.ok(offlineAssets().includes(src));
 }
 for(const f of ['public/index.html','templates/dashboard.html']){
  const html=read(f).toString();
  assert.ok(html.includes('<link rel="apple-touch-icon" sizes="180x180" href="./hub-test-touch-r1.png">'));
  assert.ok(html.includes('<link rel="icon" type="image/png" sizes="192x192" href="./hub-test-favicon-r1.png">'));
  assert.ok(html.includes('<header><img src="icon-192.png" alt="">'));
 }
});

test('Icon isolation R1: root and embedded browser icon bytes, Hub PWA identity, and offline asset integrity',()=>{
 const root=read('public/index.html').toString();
 assert.ok(root.includes('<link rel="icon" type="image/x-icon" href="./favicon.ico"><link rel="icon" type="image/png" sizes="192x192" href="./hub-test-favicon-r1.png">'));assert.ok(root.includes('<link rel="apple-touch-icon" sizes="180x180" href="./hub-test-touch-r1.png">'));
 assert.deepEqual(read('public/hub-test-favicon-r1.png'),read('public/icon-192.png'));
 assert.deepEqual(read('public/hub-test-touch-r1.png'),read('public/icon-180.png'));
 assert.deepEqual(read('public/apple-touch-icon.png'),read('public/icon-180.png'));
 const ico=read('public/favicon.ico');assert.equal(ico.readUInt16LE(2),1);assert.ok(ico.readUInt16LE(4)>=2);
 const seen=new Set([digest(read('public/hub-test-favicon-r1.png'))]);
 for(const id of ['inventory','order','prep']){const html=read('public/'+id+'/index.html').toString(),file=id+'-hub-test-favicon-r1.png';assert.ok(html.includes('href="../'+file+'"'));assert.ok(html.includes('href="../hub-test-touch-r1.png"'));assert.ok(html.includes('href="../manifest.json"'));assert.deepEqual(read('public/'+file),read('public/'+id+'/icon-192.png'));const hash=digest(read('public/'+file));assert.ok(!seen.has(hash));seen.add(hash)}
 for(const f of ["hub-test-favicon-r1.png","hub-test-touch-r1.png","apple-touch-icon.png","favicon.ico","inventory-hub-test-favicon-r1.png","order-hub-test-favicon-r1.png","prep-hub-test-favicon-r1.png"])assert.ok(offlineAssets().includes(f));
});
