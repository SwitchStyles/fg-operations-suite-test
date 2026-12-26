// Local CI harness only. Not shipped by the production stamp.
import http from 'node:http';import os from 'node:os';import path from 'node:path';import fs from 'node:fs';import {execFileSync} from 'node:child_process';
const root=path.resolve('_site'),testRoot=path.resolve('_test_site'),prefix='/fg-prep/',testPrefix='/fg-prep-test/';
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.csv':'text/csv','.png':'image/png'};
let offline=false;
function referenceBuild(sha,kind,target){
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'prep-reference-test-'));
 try{
  fs.cpSync('public',path.join(temp,'public'),{recursive:true});
  fs.cpSync('tests/fixtures',path.join(temp,'public','fixtures'),{recursive:true});
  // The R5 rollback uses the exact frozen calculator and UI, but the production
  // storage/worker namespace so the test genuinely downgrades the same data.
  const certified=kind==='certified',productionOld=kind==='production-old';
  fs.copyFileSync('tests/reference/r6-import.mjs',path.join(temp,'public/import.mjs'));
  fs.copyFileSync('tests/reference/r6-calculator.mjs',path.join(temp,'public/calculator.mjs'));
  for(const f of productionOld?['app.mjs','index.html','storage.mjs','module.mjs','sw.js','manifest.webmanifest','style.css']:certified?['app.mjs','index.html','storage.mjs','module.mjs','sw.js','manifest.webmanifest']:['app.mjs','calculator.mjs','index.html','style.css','module.mjs']){
   const ref=productionOld?'tests/reference/production-v1.0.0/'+f:certified?'tests/reference/certified-test/'+f:'tests/reference/revision5-'+f;
   fs.copyFileSync(ref,path.join(temp,'public',f));
  }
  const stamp=path.resolve(productionOld?'tests/reference/production-v1.0.0/stamp.mjs':certified?'tests/reference/certified-test/stamp.mjs':'tests/reference/revision5-stamp.mjs');
  execFileSync(process.execPath,[stamp],{cwd:temp,env:{...process.env,BUILD_SHA:sha}});
  fs.rmSync(target,{recursive:true,force:true});fs.cpSync(path.join(temp,'_site'),target,{recursive:true});
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
}
function build(sha,rollback=false){
 if(rollback)return referenceBuild(sha,rollback==='production-old'?'production-old':'r5',root);
 return execFileSync(process.execPath,['scripts/stamp.mjs'],{env:{...process.env,BUILD_SHA:sha}});
}
build('browser-test-1');referenceBuild('064eb6ca42c1460add6dbe2d0ffa369102e2fb5f','certified',testRoot);
http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname==='/__control'){if(u.searchParams.has('build'))build(u.searchParams.get('build'),u.searchParams.get('rollback'));if(u.searchParams.has('offline'))offline=u.searchParams.get('offline')==='1';res.end('ok');return}
 if(offline){res.statusCode=503;res.end('offline');return}
 const route=u.pathname.startsWith(prefix)?[root,prefix]:u.pathname.startsWith(testPrefix)?[testRoot,testPrefix]:null;
 if(!route){res.statusCode=404;res.end();return}
 const [dir,scope]=route,p=path.resolve(dir,u.pathname.slice(scope.length)||'index.html');
 if(!p.startsWith(dir+'/')||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.statusCode=404;res.end();return}
 res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');res.setHeader('Cache-Control','no-store');fs.createReadStream(p).pipe(res);
}).listen(4173,'127.0.0.1');
