import {productionIconFiles} from './icon-links.mjs';
import {assets as prepAssets} from './prep.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {transform,sha} from './build.mjs';
import {external,byId} from './registry.mjs';
export const modules=external.map(m=>m.id);
export const repositories=Object.fromEntries(external.map(m=>[m.id,m.source.repository]));
export const scope='/fg-operations-suite-test/';
export function eligible(module,current,candidate){
  assert.equal(candidate.repository,repositories[module],'Repository identity mismatch');
  assert.match(candidate.commit,/^[a-f0-9]{40}$/,'Unverified revision');
  assert.match(candidate.version,/^\d+\.\d+\.\d+$/,'Unknown version');
  assert.equal(candidate.regression,'success','Upstream regression incomplete');
  assert.equal(candidate.pages,'success','Upstream Pages incomplete');
  assert.equal(candidate.liveCommit,candidate.commit,'Live stamp mismatch');
  return candidate.commit!==current.commit;
}
export function compatibility(module,previous,next){
  const fields=module==='inventory'?['function migrate','function validate','function upgradeFryCalibration','function fullBackupPayload','function decodeFullBackup','const key=','const qkey=']:['function validateInputs','async function restore','function validateRecord','let state=','const packSizes='];
  for(const field of fields){
    const get=s=>s.slice(s.indexOf(field),s.indexOf('\n',s.indexOf(field))===-1?s.length:s.indexOf('\n',s.indexOf(field)));
    assert.ok(previous.includes(field)&&next.includes(field),'Missing schema marker '+field);
    assert.equal(get(next),get(previous),'Schema/backup compatibility review required: '+field);
  }
  // Compare complete multiline validator/restore bodies, not just signatures.
  const blocks=module==='order'?[['function validateInputs(v){','function snapshot('],['async function restore(file){','let filters='],['function validateRecord(r){','function mergeHistory(']]:[['function migrate(s){','function histValid('],['function validate(s){','function upgradeFryCalibration(']];
  for(const [begin,end] of blocks){const slice=s=>{const a=s.indexOf(begin),b=s.indexOf(end,a+begin.length);assert.ok(a>=0&&b>a,'Missing compatibility boundary');return s.slice(a,b)};assert.equal(slice(next),slice(previous),'Schema/backup compatibility review required: '+begin)}
  assert.deepEqual(next.match(/localStorage\.(?:getItem|setItem|removeItem|clear)\([^;\n]*/g),previous.match(/localStorage\.(?:getItem|setItem|removeItem|clear)\([^;\n]*/g),'Storage adapter review required');
  return transform(module,next);
}
export function candidateBranch(module,commit){assert.ok(modules.includes(module));assert.match(commit,/^[a-f0-9]{40}$/);return 'integration/'+module+'-'+commit}
export function plan(lock,candidates){return modules.filter(n=>candidates[n]&&eligible(n,lock.modules[n],candidates[n])).map(n=>({module:n,branch:candidateBranch(n,candidates[n].commit),...candidates[n]}))}
export function validateFile(bytes,hash){assert.equal(sha(bytes),hash,'Checksum mismatch')}
// Standalone live assets and embedded Hub assets have different allowlists.
// Accept exactly the pre-hotfix or certified R1 production profile, never an
// arbitrary addition or a partial profile. Hash every listed response.
export async function verifyPrepLiveAssets(manifest,read){
  const legacy=[...prepAssets,'manifest.webmanifest','sw.js','version.json'].sort();
  const hotfix=[...legacy,...productionIconFiles('prep')].sort();
  assert.ok(Array.isArray(manifest.assets),'Prep live asset manifest invalid');
  const paths=manifest.assets.map(a=>a.path).sort();
  const same=(a,b)=>a.length===b.length&&a.every((p,i)=>p===b[i]);
  const isHotfix=same(paths,hotfix);
  assert.ok(same(paths,legacy)||isHotfix,'Prep live asset allowlist conflict');
  for(const a of manifest.assets)assert.match(a.sha256,/^[a-f0-9]{64}$/,'Invalid Prep asset digest: '+a.path);
  const hashes=new Map(manifest.assets.map(a=>[a.path,a.sha256]));
  if(isHotfix){
    for(const [alias,original] of [['apple-touch-icon.png','icon-180.png'],['prep-production-touch-r1.png','icon-180.png'],['prep-production-favicon-r1.png','icon-192.png']])assert.equal(hashes.get(alias),hashes.get(original),'Prep icon artwork mismatch: '+alias);
  }
  for(const a of manifest.assets)validateFile(await read(a.path),a.sha256);
  return isHotfix?'icon-isolation-r1':'legacy';
}
export function productionAllowed(){return false}
export function candidateAllowed(repository,ref){return repository==='SwitchStyles/fg-operations-suite-test'&&ref==='refs/heads/main'}
const api=async path=>{const r=await fetch('https://api.github.com'+path,{headers:{Accept:'application/vnd.github+json',...(process.env.GITHUB_TOKEN?{Authorization:'Bearer '+process.env.GITHUB_TOKEN}:{})}});if(!r.ok)throw Error('GitHub HTTP '+r.status+' '+path);return r.json()};
export async function discover(module){
  const source=byId(module).source;assert.ok(['upstream','upstream-native'].includes(source.kind));
  const repository=source.repository,branch=await api('/repos/'+repository+'/branches/'+source.branch),commit=branch.commit.sha;
  const runs=(await api('/repos/'+repository+'/actions/runs?head_sha='+commit+'&per_page=100')).workflow_runs;
  const root='https://switchstyles.github.io/'+source.pages+'/';
  if(source.stamp==='prep'){
    const run=runs.find(r=>r.head_sha===commit&&r.name===source.deployment&&r.status==='completed'&&r.conclusion==='success');
    assert.ok(run,'Prep stamped regression and deployment incomplete');
    const jobs=(await api('/repos/'+repository+'/actions/runs/'+run.id+'/jobs?per_page=100')).jobs;
    assert.ok(jobs.some(j=>j.name==='deploy'&&j.conclusion==='success'),'Prep deploy job incomplete');
    assert.ok(jobs.some(j=>/Node/i.test(j.name)&&j.conclusion==='success'),'Prep Node regression incomplete');
    for(const browser of ['chromium','firefox','webkit'])assert.ok(jobs.some(j=>j.name.includes(browser)&&j.conclusion==='success'),'Prep '+browser+' regression incomplete');
    const read=async p=>{const r=await fetch(root+p+'?build='+commit,{cache:'no-store'});assert.ok(r.ok,'Prep live asset unavailable: '+p);return Buffer.from(await r.arrayBuffer())};
    const v=JSON.parse(await read('version.json')),m=JSON.parse(await read('asset-manifest.json'));
    assert.equal(v.sha,commit);assert.equal(v.environment,'PRODUCTION');assert.match(v.sourceCommit,/^[a-f0-9]{40}$/);assert.equal(m.sha,commit);
    await verifyPrepLiveAssets(m,read);
    assert.ok((await read('sw.js')).includes(commit),'Prep live SW mismatch');
    return {repository,commit,version:v.version,liveCommit:v.sha,regression:'success',pages:'success'};
  }
  const page=await fetch(root+'?build='+commit,{cache:'no-store'});assert.ok(page.ok);const html=await page.text();
  const liveCommit=source.stamp==='inventory'?html.match(/data-build="([a-f0-9]{40})"/)?.[1]:html.match(/id="buildCommit">([a-f0-9]{40})</)?.[1];
  const version=html.match(/Version (\d+\.\d+\.\d+)/)?.[1];
  const sw=await (await fetch(root+'sw.js?build='+commit,{cache:'no-store'})).text();
  assert.ok(sw.includes(commit),'Live SW mismatch');
  const outcome=name=>runs.find(r=>r.head_sha===commit&&r.name===name&&r.status==='completed')?.conclusion??'pending';
  return {repository,commit,version,liveCommit,regression:outcome(source.regression),pages:outcome(source.deployment)};
}
export async function retrieve(candidate,dir){
  const tree=await api('/repos/'+candidate.repository+'/git/trees/'+candidate.commit+'?recursive=1');assert.ok(!tree.truncated);
  const files={};
  for(const entry of tree.tree.filter(e=>e.type==='blob')){
    assert.match(entry.path,/^[\w.\-/ ]+$/);assert.ok(!entry.path.split('/').includes('..')&&!entry.path.startsWith('/'));
    const b=await api('/repos/'+candidate.repository+'/git/blobs/'+entry.sha),bytes=Buffer.from(b.content,'base64');
    const gitSha=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');assert.equal(gitSha,entry.sha);
    fs.mkdirSync(dir+'/'+entry.path.split('/').slice(0,-1).join('/'),{recursive:true});fs.writeFileSync(dir+'/'+entry.path,bytes);files[entry.path]=sha(bytes);
  }return files;
}
