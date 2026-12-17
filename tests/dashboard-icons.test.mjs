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
