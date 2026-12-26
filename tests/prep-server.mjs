import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
const suite=path.resolve('../..'),source=path.join(suite,'upstream/prep'),root=path.join(suite,'_site'),testRoot=path.resolve('_test_site'),prodRoot=path.resolve('_prod_site');
const prefix='/fg-operations-suite-test/',testPrefix='/fg-prep-test/',prodPrefix='/fg-prep/';
const stamps={'browser-test-1':'1','browser-test-2':'2','browser-test-3':'3','browser-test-r4':'4','browser-test-r7':'7','browser-test-icon':'8','production-update-2':'9','calendar-update':'a','backup-identity-update':'c'};
let offline=false,current;
function suiteBuild(name){if(name===current)return;const d=stamps[name];if(!d)throw Error('Unknown synthetic build '+name);execFileSync(process.execPath,['scripts/stamp.mjs'],{cwd:suite,env:{...process.env,GITHUB_SHA:d.repeat(40)}});current=name}
function standalone(certified,target){const temp=fs.mkdtempSync(path.join(os.tmpdir(),'suite-prep-ref-'));try{
 fs.cpSync(source+'/public',temp+'/public',{recursive:true});
 if(certified){for(const f of ['app.mjs','index.html','storage.mjs','module.mjs','sw.js','manifest.webmanifest'])fs.copyFileSync(source+'/tests/reference/certified-test/'+f,temp+'/public/'+f);fs.cpSync(source+'/tests/fixtures',temp+'/public/fixtures',{recursive:true})}
 const stamp=source+(certified?'/tests/reference/certified-test/stamp.mjs':'/scripts/stamp.mjs');
 execFileSync(process.execPath,[stamp],{cwd:temp,env:{...process.env,BUILD_SHA:certified?'064eb6ca42c1460add6dbe2d0ffa369102e2fb5f':'77785cc26c8baf71443088e10b7933f7419734ee'}});
 fs.rmSync(target,{recursive:true,force:true});fs.cpSync(temp+'/_site',target,{recursive:true});
 }finally{fs.rmSync(temp,{recursive:true,force:true})}}
suiteBuild('browser-test-1');standalone(true,testRoot);standalone(false,prodRoot);
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.csv':'text/csv','.png':'image/png'};
http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');
 if(u.pathname==='/__control'){try{if(u.searchParams.has('build'))suiteBuild(u.searchParams.get('build'));if(u.searchParams.has('offline'))offline=u.searchParams.get('offline')==='1';res.end('ok')}catch(e){res.writeHead(500).end(e.message)}return}
 if(offline){res.writeHead(503).end('offline');return}
 const route=[[root,prefix],[testRoot,testPrefix],[prodRoot,prodPrefix]].find(([,p])=>u.pathname.startsWith(p));
 if(!route){res.writeHead(404).end();return}
 const [dir,p]=route;let f=path.resolve(dir,u.pathname.slice(p.length)||'index.html');if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
 if(!f.startsWith(dir+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.setHeader('Cache-Control','no-store');fs.createReadStream(f).pipe(res);
}).listen(4173,'127.0.0.1');
