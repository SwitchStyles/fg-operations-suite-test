import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
let offline=false,revision=1;const prepVersion=JSON.parse(fs.readFileSync('module-lock.json')).modules.prep.version;const prepNext=prepVersion.split('.').map((v,i)=>i===2?String(Number(v)+1):v).join('.');const prefix='/fg-operations-suite-test/';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png'};
http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/__control/')&&req.method==='POST'){if(u.pathname.endsWith('offline'))offline=true;if(u.pathname.endsWith('online'))offline=false;if(u.pathname.endsWith('update'))revision=2;if(u.pathname.endsWith('legacy-prep'))revision=0;if(u.pathname.endsWith('release-prep'))revision=3;if(u.pathname.endsWith('no-claim'))revision=4;if(u.pathname.endsWith('reset')){revision=1;offline=false}res.writeHead(204).end();return}
 if(!u.pathname.startsWith(prefix)){res.writeHead(404).end();return}
 if(offline){req.socket.destroy();return}
 let f=path.join('public',u.pathname.slice(prefix.length));if(f.endsWith('/')||fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
 if(!fs.existsSync(f)){res.writeHead(404).end();return}
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type',mime[path.extname(f)]??'application/octet-stream');let data=fs.readFileSync(f);
 if(revision===0&&f.startsWith('public/prep/')){const old=path.join('tests/reference/hub-prep-v1.0.0',path.basename(f));if(fs.existsSync(old))data=fs.readFileSync(old)}
 if((revision===0||revision===3)&&f.endsWith('sw.js'))data=Buffer.from(data.toString().replace('__BUILD_SHA__',revision===0?'legacy-prep-1':'actual-prep-release-3'));
 if((revision===0||revision===3)&&f.endsWith('version.json')){let v=JSON.parse(data);v.commit=(revision===0?'e':'d').repeat(40);if(revision===0){v.modules.prep.version='1.0.0';v.modules.prep.commit='6a92630f1320135d9543025dddea26b0e7c9676b'}data=Buffer.from(JSON.stringify(v))}
 if(revision===4&&f.endsWith('sw.js'))data=Buffer.from(data.toString().replace('__BUILD_SHA__','synthetic-claim-recovery-4').replace("self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));","self.addEventListener('activate',e=>e.waitUntil(Promise.resolve()));"));
 if(revision===2&&f.endsWith('sw.js'))data=Buffer.from(data.toString().replace('__BUILD_SHA__','synthetic-update-2'));
 if(revision===2&&f.endsWith('version.json')){let v=JSON.parse(data);v.commit='b'.repeat(40);v.modules.inventory.version='2.0.2';v.modules.compatibility.version='1.0.1';v.modules.prep.version=prepNext;v.modules.prep.commit='c'.repeat(40);data=Buffer.from(JSON.stringify(v))}
 if(revision===2&&f.endsWith('prep/module.mjs'))data=Buffer.from(data.toString().replace("version:'"+prepVersion+"'","version:'"+prepNext+"'"));
 if(revision===2&&f.endsWith('prep/index.html'))data=Buffer.from(data.toString().replace('<small>v'+prepVersion+'</small>','<small>v'+prepNext+'</small>'));
 res.end(data);
}).listen(4173,'127.0.0.1');
