import {assets as prepAssets} from './prep.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import path from 'node:path';
export const readJSON=p=>JSON.parse(fs.readFileSync(p,'utf8'));
export const contract=readJSON('registry/module-contract.json');
const idPattern=/^[a-z][a-z0-9-]{1,47}$/;
export const safeAsset=p=>typeof p==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._/-]*$/.test(p)&&p.split('/').every(x=>x&&!['.','..'].includes(x))&&!p.includes('//')&&!p.endsWith('/');
export function validateRegistry(reg,c=contract){
 assert.equal(reg.contract,c.version,'Unsupported contract');
 assert.equal(c.environment,'TEST');assert.equal(c.productionAuthorized,false);
 assert.ok(Array.isArray(reg.applications)&&reg.applications.length);
 const ids=new Set(),routes=new Set(),sources=new Set();
 for(const m of reg.applications){
  assert.match(m.id,idPattern);assert.ok(!ids.has(m.id),'Duplicate ID');ids.add(m.id);
  assert.equal(m.route,m.id+'/','Route must match immutable ID');assert.ok(!routes.has(m.route)&&!['settings/','migration/','shared/','fixtures/','registry/'].includes(m.route),'Reserved or duplicate route');routes.add(m.route);
  assert.ok(typeof m.name==='string'&&m.name.trim()&&typeof m.label==='string'&&m.label.trim());
  assert.ok(['public','developer'].includes(m.visibility));assert.ok(safeAsset(m.icon));
  assert.ok(Array.isArray(m.assets)&&m.assets.includes('index.html')&&new Set(m.assets).size===m.assets.length&&m.assets.every(safeAsset),'Unsafe or incomplete assets');
  // Public modules own their dashboard artwork; only developer tools may use the Hub icon.
  if(m.visibility==='public'||m.icon!=='icon-192.png'){
   assert.equal(m.icon,m.route+'icon-192.png','Dashboard icon must belong to its module');
   assert.ok(m.assets.includes('icon-192.png'),'Dashboard icon must be a declared module asset');
  }
  assert.ok(Array.isArray(m.capabilities)&&c.requiredCapabilities.every(x=>m.capabilities.includes(x))&&new Set(m.capabilities).size===m.capabilities.length,'Missing capabilities');
  assert.equal(m.storage.schema,1,'Unsupported storage schema');assert.equal(m.storage.backup,1,'Unsupported backup schema');
  if(m.source.kind==='upstream'){
   assert.ok(c.legacy.adapters.includes(m.adapter)&&m.adapter===m.id);assert.equal(m.storage.kind,'legacy');assert.equal(m.source.repository,'SwitchStyles/five-guys-'+m.id);assert.equal(m.source.branch,'main');assert.equal(m.source.pages,'five-guys-'+m.id);assert.equal(m.source.stamp,m.id);assert.equal(m.source.regression,'Regression tests');assert.equal(m.source.deployment,'Stamped Production Pages');assert.ok(m.assets.includes('app.js'));
  }else if(m.source.kind==='upstream-native'){
   assert.equal(m.id,'prep');assert.equal(m.adapter,'prep');assert.equal(m.storage.kind,'isolated');assert.equal(m.source.repository,'SwitchStyles/fg-prep');assert.equal(m.source.branch,'main');assert.equal(m.source.pages,'fg-prep');assert.equal(m.source.stamp,'prep');assert.equal(m.source.regression,'Stamped Prep production Pages');assert.equal(m.source.deployment,m.source.regression);assert.deepEqual(m.assets,prepAssets);
  }else{
   assert.equal(m.source.kind,'native');assert.equal(m.adapter,'native');assert.equal(m.storage.kind,'isolated');assert.equal(m.source.directory,'modules/'+m.id);assert.ok(m.assets.includes(c.native.logic)&&m.assets.includes(c.native.descriptor));
  }
  const source=m.source.repository??m.source.directory;assert.ok(!sources.has(source),'Duplicate source');sources.add(source);
 }
 return reg.applications;
}
export const registry=readJSON('registry/applications.json');
export const applications=validateRegistry(registry);
export const upstream=applications.filter(m=>m.source.kind==='upstream');
export const externalNative=applications.filter(m=>m.source.kind==='upstream-native');
export const external=applications.filter(m=>m.source.kind!=='native');
export const native=applications.filter(m=>m.source.kind==='native');
export const byId=id=>{const m=applications.find(m=>m.id===id);assert.ok(m,'Unknown module');return m};
export const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
export function nativeHashes(m){return Object.fromEntries(['calculator.mjs','module.mjs'].map(f=>[f,digest(fs.readFileSync(path.join(m.source.directory,f)))]))}
export function verifyNative(m,lock){
 const pin=lock.modules[m.id];assert.ok(pin);assert.match(pin.version,/^\d+\.\d+\.\d+$/);assert.equal(pin.repository,'SwitchStyles/fg-operations-suite-test');assert.deepEqual(pin.files,nativeHashes(m),'Native source checksum mismatch');assert.equal(pin.sourceDigest,digest(JSON.stringify(pin.files)));assert.equal(pin.storageSchema,m.storage.schema);assert.equal(pin.backupSchema,m.storage.backup);
}
export function offlineAssets(publicDir='public'){
 const files=fs.readdirSync(publicDir,{recursive:true}).filter(f=>fs.statSync(path.join(publicDir,f)).isFile()&&!['sw.js','asset-manifest.json'].includes(f)).map(f=>f.replaceAll('\\','/')).sort();
 assert.ok(files.every(safeAsset));
 const aliases=files.filter(f=>f==='index.html'||f.endsWith('/index.html')).map(f=>f.slice(0,-'index.html'.length));
 return [...files,...aliases].sort();
}
export const htmlEscape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function nav(relative='../',current=''){
 const entries=[{id:'hub',label:'Operations Hub',route:'',icon:'icon-192.png'},...applications,{id:'migration',label:'Migration',route:'migration/'},{id:'settings',label:'Build diagnostics',route:'settings/'}];
 return '<div class="suite-nav" role="navigation" aria-label="Operations Hub navigation">'+entries.map(m=>{
  const active=m.id===current,developer=m.visibility==='developer';
  return '<a data-suite-nav '+(developer?'data-developer hidden ':'')+'href="'+htmlEscape(relative+m.route)+'"'+(active?' aria-current="page"':'')+' class="suite-link"'+(m.icon?'':' data-utility')+'>'+ (m.icon?'<img src="'+htmlEscape(relative+m.icon)+'" width="24" height="24" alt="">':'')+'<span>'+htmlEscape(m.label)+'</span></a>';
 }).join('')+'</div>';
}
export function moduleBar(module){
 return '<div class="suite-bar">'+nav('../',module)+'<div class="suite-indicators"><span class="test">TEST · synthetic data only</span><span class="suite-status" id="suite-storage-status" role="status">Preparing storage…</span><span id="suite-update-status" role="status"></span><button id="suite-update" hidden>Update TEST</button></div></div>';
}
export function cards(){return applications.map(m=>'<article data-module="'+m.id+'" '+(m.visibility==='developer'?'data-developer hidden':'')+'><div class="module-card-heading"><img class="module-card-icon" src="'+htmlEscape(m.icon)+'" width="44" height="44" alt=""><div class="module-card-title"><h3>'+htmlEscape(m.name)+'</h3><p id="'+m.id+'-version">Loading integrated version…</p></div></div><a href="'+m.route+'">Open '+htmlEscape(m.label)+'</a></article>').join('')}
export function nativeCompatibility(previous,next){assert.equal(next.contract,previous.contract,'Contract conflict');assert.equal(next.storageSchema,previous.storageSchema,'Storage schema conflict');assert.equal(next.backupSchema,previous.backupSchema,'Backup schema conflict');assert.equal(next.id,previous.id,'Module identity conflict');assert.deepEqual(next.capabilities,previous.capabilities,'Capability conflict');assert.match(next.version,/^\d+\.\d+\.\d+$/);return true}
