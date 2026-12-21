import {prepCompatibility} from '../integration/prep.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {modules,eligible,discover,retrieve,compatibility,candidateBranch} from '../integration/release.mjs';
const module=process.env.MODULE, requested=process.env.COMMIT;
assert.ok(modules.includes(module));assert.match(requested,/^[a-f0-9]{40}$/);
const lock=JSON.parse(fs.readFileSync('module-lock.json'));const c=await discover(module);
assert.equal(c.commit,requested,'Candidate is stale');assert.ok(eligible(module,lock.modules[module],c),'Already integrated');
const dir='.candidate/'+module;const files=await retrieve(c,dir);
if(module==='prep')prepCompatibility('upstream/prep',dir,c.version);else compatibility(module,fs.readFileSync('upstream/'+module+'/index.html','utf8'),fs.readFileSync(dir+'/index.html','utf8'));
fs.rmSync('upstream/'+module,{recursive:true});fs.cpSync(dir,'upstream/'+module,{recursive:true});
if(module==='order')delete lock.historicalMetadataException; // Full retrieval of a later Order commit; prior exception cannot transfer.
lock.modules[module]={version:c.version,repository:c.repository,commit:c.commit,files,...(module==='prep'?{storageSchema:1,backupSchema:1}:{})};
fs.writeFileSync('module-lock.json',JSON.stringify(lock,null,2)+'\n');
console.log('Candidate '+candidateBranch(module,c.commit)+' generated; no remote branch or deploy authorized');
