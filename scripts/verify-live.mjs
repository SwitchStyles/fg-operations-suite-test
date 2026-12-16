import fs from 'node:fs';
import assert from 'node:assert/strict';
import {sha} from '../integration/build.mjs';
const base='https://switchstyles.github.io/fg-operations-suite-test/', manifest=JSON.parse(fs.readFileSync('_site/asset-manifest.json'));
assert.equal(manifest.commit,process.env.GITHUB_SHA);
const routes={...manifest.files,'asset-manifest.json':sha(fs.readFileSync('_site/asset-manifest.json'))};
for(const f of Object.keys(manifest.files).filter(f=>f==='index.html'||f.endsWith('/index.html'))){const route=f.slice(0,-'index.html'.length);routes[route]=routes[f]}
for(let i=0;i<20;i++){
 try{await Promise.all(Object.entries(routes).map(async([f,hash])=>{const r=await fetch(base+f+'?build='+manifest.commit,{cache:'no-store',signal:AbortSignal.timeout(15000)});assert.ok(r.ok,f+': HTTP '+r.status);assert.equal(sha(Buffer.from(await r.arrayBuffer())),hash,f)}));console.log('Verified '+Object.keys(routes).length+' live URLs byte-for-byte for '+manifest.commit);process.exit(0)}
 catch(e){console.error(e.message);await new Promise(r=>setTimeout(r,5000))}
}process.exit(1);
