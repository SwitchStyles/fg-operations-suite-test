import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {byId,applications,external,offlineAssets,validateRegistry,registry} from '../integration/registry.mjs';
import {sha} from '../integration/build.mjs';
import {assets,descriptor,transformPrep,prepCompatibility} from '../integration/prep.mjs';
import {eligible,plan,productionAllowed,candidateAllowed} from '../integration/release.mjs';
import * as prep from '../public/prep/calculator.mjs';
import * as ref from '../upstream/prep/public/calculator.mjs';
import {decodeBackup,encodeBackup} from '../public/prep/backup.mjs';
import {DB_NAME} from '../public/prep/storage.mjs';
const dir='upstream/prep',pin=JSON.parse(fs.readFileSync('module-lock.json')).modules.prep,lock=JSON.parse(fs.readFileSync('module-lock.json'));
const read=p=>fs.readFileSync(p,'utf8'),fixture=JSON.parse(read('public/fixtures/prep.json')),state=decodeBackup(fixture),day='2030-01-07';
const file=(p)=>fs.readFileSync(p);
const nextVersion=pin.version.split('.').map((x,i)=>i===2?String(Number(x)+1):x).join('.');
const candidate={repository:pin.repository,commit:'a'.repeat(40),version:nextVersion,liveCommit:'a'.repeat(40),regression:'success',pages:'success'};
for(const f of assets)test('Prep asset '+f+' is registered, cached and reproducible',()=>{
 assert.ok(byId('prep').assets.includes(f));assert.ok(offlineAssets().includes('prep/'+f));
 const transformed=transformPrep(dir,'<!-- test bar -->');
 if(f in transformed){assert.ok(transformed[f].includes(f==='index.html'?'../manifest.json':f==='storage.mjs'?DB_NAME:f==='module.mjs'?'fg-suite-test-module-prep-afternoon':'window.suiteStorage'))}
 else assert.equal(sha(file('public/prep/'+f)),pin.files['public/'+f]);
});
for(const i of ref.ITEMS)test('integrated '+i.id+' build and prep exactly equal certified source',()=>{
 for(const d of Object.keys(state.days)){const a=prep.rowsFor(state.days[d]).find(x=>x.id===i.id),b=ref.rowsFor(state.days[d]).find(x=>x.id===i.id);assert.deepEqual(a,b);assert.ok(a.prep>=0&&Number.isInteger(a.prep))}
});
for(const i of ref.ITEMS)test('migration preserves '+i.id+' carryover and completion independently',()=>{
 let s=structuredClone(state);if(!i.fixed)s=prep.changeCarry(s,day,i.id,1.25);s=prep.setDone(s,day,i.id,true);const back=decodeBackup(encodeBackup(s));assert.deepEqual(back.days[day].onHand,s.days[day].onHand);assert.deepEqual(back.days[day].done,s.days[day].done);assert.equal(back.days[day].done[i.id],true);assert.equal(back.days[day].onHand[i.id],i.fixed?0:1.25);
});
const withSource=(mutate,fn)=>{const t=fs.mkdtempSync(path.join(os.tmpdir(),'prep-candidate-'));try{fs.cpSync(dir+'/public',t+'/public',{recursive:true});mutate(t);return fn(t)}finally{fs.rmSync(t,{recursive:true,force:true})}};
const edit=(t,p,a,b)=>{const f=t+'/public/'+p,s=read(f);assert.ok(s.includes(a));fs.writeFileSync(f,s.replace(a,b))};
const cases=[
 ['all pinned Prep source bytes',()=>{assert.equal(Object.keys(pin.files).length>=47,true);for(const [p,h] of Object.entries(pin.files))assert.equal(sha(file(dir+'/'+p)),h)}],
 ['external release registry includes Prep and excludes synthetic',()=>{assert.ok(external.some(x=>x.id==='prep'));assert.ok(!external.some(x=>x.id==='compatibility'));assert.equal(byId('prep').visibility,'public')}],
 ['exact certified commit and version',()=>{assert.match(pin.commit,/^[a-f0-9]{40}$/);assert.equal(pin.version,descriptor(dir).version);assert.equal(pin.storageSchema,descriptor(dir).storageSchema)}],
 ['wrong external repository fails closed',()=>{const v=structuredClone(registry);v.applications.find(x=>x.id==='prep').source.repository='SwitchStyles/fg-prep-test';assert.throws(()=>validateRegistry(v))}],
 ['unregistered Prep worker rejected',()=>{const v=structuredClone(registry);v.applications.find(x=>x.id==='prep').assets.push('sw.js');assert.throws(()=>validateRegistry(v))}],
 ['independent namespace and journal',()=>{assert.equal(DB_NAME,'fg-suite-test-module-prep');assert.notEqual(DB_NAME,'fg-standalone-production-module-prep');assert.match(read('public/prep/storage.mjs'),/DB_NAME\+':pending'/)}],
 ['transaction and recovery exact after namespace substitution',()=>assert.equal(read('public/prep/storage.mjs').replace(DB_NAME,'fg-standalone-production-module-prep'),read(dir+'/public/storage.mjs'))],
 ['standalone worker not shipped',()=>{assert.ok(!fs.existsSync('public/prep/sw.js'));assert.doesNotMatch(read('public/prep/app.mjs'),/serviceWorker\.register/)}],
 ['Suite update and nav flush before leaving',()=>{assert.match(read('shared/pwa.js'),/suiteStorage\?\.flush/);assert.match(read('public/prep/app.mjs'),/await window\.suiteStorage\.flush\(\);location\.assign/)}],
 ['fixture roundtrip exact and synthetic',()=>{assert.deepEqual(encodeBackup(state),fixture);assert.match(state.store,/^SYNTHETIC/);assert.equal(Object.keys(state.days).length,7)}],
 ['wrong-module migration rejected',()=>assert.throws(()=>decodeBackup({...fixture,module:'inventory'}))],
 ['wrong-schema migration rejected',()=>assert.throws(()=>decodeBackup({...fixture,schema:2}))],
 ['malicious extra state keys rejected',()=>assert.throws(()=>decodeBackup({...fixture,data:{...fixture.data,injected:true}}))],
 ['same source not reintegrated',()=>assert.equal(eligible('prep',pin,{...candidate,commit:pin.commit,liveCommit:pin.commit}),false)],
 ['compatible candidate planned for TEST',()=>assert.deepEqual(plan(lock,{prep:candidate}).map(x=>[x.module,x.branch]),[['prep','integration/prep-'+candidate.commit]])],
 ['incomplete upstream test blocks Prep',()=>assert.throws(()=>eligible('prep',pin,{...candidate,regression:'failure'}))],
 ['mismatched deployed stamp blocks Prep',()=>assert.throws(()=>eligible('prep',pin,{...candidate,liveCommit:'b'.repeat(40)}))],
 ['compatible synthetic version bump accepted',()=>withSource(t=>edit(t,'module.mjs',"version:'"+pin.version+"'","version:'"+nextVersion+"'"),t=>assert.ok(prepCompatibility(dir,t,nextVersion)))],
 ['incompatible storage schema blocks integration',()=>withSource(t=>edit(t,'module.mjs','storageSchema:1','storageSchema:2'),t=>assert.throws(()=>prepCompatibility(dir,t,pin.version)))],
 ['incompatible backup implementation blocks integration',()=>withSource(t=>edit(t,'backup.mjs','schema!==1','schema!==2'),t=>assert.throws(()=>prepCompatibility(dir,t,pin.version)))],
 ['incompatible navigation or worker adapter blocks integration',()=>withSource(t=>edit(t,'index.html','href="./manifest.webmanifest"','href="./new.webmanifest"'),t=>assert.throws(()=>prepCompatibility(dir,t,pin.version)))],
 ['no production authorization, candidate only on Suite main',()=>{assert.equal(productionAllowed(),false);assert.equal(candidateAllowed('SwitchStyles/fg-operations-suite-test','refs/heads/main'),true);assert.equal(candidateAllowed('SwitchStyles/fg-prep','refs/heads/main'),false);assert.equal(candidateAllowed('SwitchStyles/fg-operations-suite-test','refs/heads/other'),false)}]
];
for(const [name,fn] of cases)test(name,fn);

test('Afternoon module differs from the pinned calculation source only by isolated database name',()=>{assert.equal(read('public/prep/module.mjs').replace('fg-suite-test-module-prep-afternoon','fg-standalone-production-module-prep-afternoon'),read(dir+'/public/module.mjs'))});
test('Afternoon mode and workspace preferences are Suite TEST only',()=>{const s=read('public/prep/app.mjs');for(const k of ['fg-prep-suite-test-af-workspace','fg-prep-suite-test-mode'])assert.equal(s.split(k).length,4);assert.equal(s.split('fg-prep-suite-test-week-view').length,2);assert.doesNotMatch(s,/fg-prep-production-(?:mode|af-workspace|week-view)/)});
test('Afternoon transactions block navigation and activation until save confirmed',()=>{const s=read('public/prep/app.mjs');assert.match(s,/suiteAfSaveError=e/);assert.match(s,/while\(busy&&Date.now\(\)<until\)/);assert.match(s,/if\(busy\|\|failed\|\|suiteAfSaveError\)throw Error/);assert.match(s,/await window.suiteStorage.flush\(\);location.assign/)});
test('Native print excludes Suite chrome and keeps the exact pinned report stylesheet',()=>{assert.match(read('public/prep/index.html'),/@media print\{\.suite-bar\{display:none!important\}\}/);assert.equal(sha(file('public/prep/style.css')),pin.files['public/style.css'])});
test('Uncertified field trial and synthetic workspace are visibly scoped to TEST',()=>{assert.match(read('public/prep/app.mjs'),/Suite TEST field trial simulation: use synthetic data only/);assert.match(read('public/prep/index.html'),/TEST · synthetic data only/);assert.match(read('public/prep/module.mjs'),/certified:false/)});
test('Hub TEST adapter explicitly selects TEST backup identity independent of metadata',()=>{const a=transformPrep(dir,'<!-- test bar -->')['app.mjs'];assert.match(a,/PREP_ENVIRONMENT='TEST', backupNames=backupFilenames\(PREP_ENVIRONMENT\)/);assert.match(a,/environment:PREP_ENVIRONMENT/);assert.doesNotMatch(a,/PREP_ENVIRONMENT='PRODUCTION'/);assert.equal(a,read('public/prep/app.mjs'))});
test('Hub backup schema remains portable and production-name policy excludes TEST identifiers',async()=>{const {backupFilenames}=await import('../public/prep/module.mjs');assert.equal(backupFilenames('TEST').morning,'prep-test-backup.json');assert.equal(backupFilenames('TEST').afternoon,'prep-afternoon-TEST-draft.json');assert.deepEqual(backupFilenames('PRODUCTION'),{morning:'prep-backup.json',beforeDelete:'prep-before-delete.json',beforeClear:'prep-before-clear.json',afternoon:'prep-afternoon-field-trial.json',synthetic:'prep-afternoon-SYNTHETIC-draft.json'});assert.deepEqual(encodeBackup(decodeBackup(fixture)),fixture)});
