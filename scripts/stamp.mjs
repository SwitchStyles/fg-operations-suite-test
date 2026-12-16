import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {generate,sha} from '../integration/build.mjs';
const commit=process.env.GITHUB_SHA;assert.match(commit,/^[a-f0-9]{40}$/);generate();
const built=new Date().toISOString();fs.rmSync('_site',{recursive:true,force:true});fs.cpSync('public','_site',{recursive:true});
const files=fs.readdirSync('_site',{recursive:true}).filter(f=>fs.statSync(path.join('_site',f)).isFile());
const hashes={};
for(const f of files){let p='_site/'+f;if(/\.(html|mjs|js|json)$/.test(f)){const t=fs.readFileSync(p,'utf8');fs.writeFileSync(p,t.replaceAll('__BUILD_SHA__',commit).replaceAll('__BUILD_TIME__',built))}hashes[f]=sha(fs.readFileSync(p))}
fs.writeFileSync('_site/asset-manifest.json',JSON.stringify({commit,built,files:hashes},null,2));console.log('Stamped '+files.length+' assets');
