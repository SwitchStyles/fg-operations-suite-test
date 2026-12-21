import {copyFileSync,mkdirSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
// Production artifact allowlist, not a recursive copy of the repository.
export const SOURCE_TEST_SHA='bc2668d6b4807b80e0a285c13899c44cf9e29a50';
const sha=process.env.BUILD_SHA||process.env.GITHUB_SHA||'local-production-build';
if(!/^[a-zA-Z0-9-]{1,80}$/.test(sha))throw Error('Invalid build stamp');
const publicAssets=['app.mjs','backup.mjs','calculator.mjs','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png','import.mjs','index.html','manifest.webmanifest','module.mjs','storage.mjs','style.css'];
rmSync('_site',{force:true,recursive:true});mkdirSync('_site',{recursive:true});
for(const p of publicAssets)copyFileSync('public/'+p,'_site/'+p);
writeFileSync('_site/version.json',JSON.stringify({version:'1.2.1',environment:'PRODUCTION',sha,sourceCommit:SOURCE_TEST_SHA},null,2)+'\n');
const hash=p=>createHash('sha256').update(readFileSync('_site/'+p)).digest('hex');
const assets=[...publicAssets,'version.json'].sort().map(path=>({path,sha256:hash(path)}));
const worker=readFileSync('public/sw.js','utf8').replace('__BUILD_SHA__',sha).replace('__ASSETS__',JSON.stringify(assets));
writeFileSync('_site/sw.js',worker);
writeFileSync('_site/asset-manifest.json',JSON.stringify({sha,assets:[...assets,{path:'sw.js',sha256:hash('sw.js')}]},null,2)+'\n');
console.log('Stamped',sha,assets.length+1,'assets');
