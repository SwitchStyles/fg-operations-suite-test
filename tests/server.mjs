import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
let offline=false,revision=1;const prefix='/fg-operations-suite-test/';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png'};
http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/__control/')&&req.method==='POST'){if(u.pathname.endsWith('offline'))offline=true;if(u.pathname.endsWith('online'))offline=false;if(u.pathname.endsWith('update'))revision=2;if(u.pathname.endsWith('reset')){revision=1;offline=false}res.writeHead(204).end();return}
 if(!u.pathname.startsWith(prefix)){res.writeHead(404).end();return}
 if(offline){req.socket.destroy();return}
 let f=path.join('public',u.pathname.slice(prefix.length));if(f.endsWith('/')||fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
 if(!fs.existsSync(f)){res.writeHead(404).end();return}
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type',mime[path.extname(f)]??'application/octet-stream');let data=fs.readFileSync(f);
 if(revision===2&&f.endsWith('sw.js'))data=Buffer.from(data.toString().replace('__BUILD_SHA__','synthetic-update-2'));
 if(revision===2&&f.endsWith('version.json')){let v=JSON.parse(data);v.commit='b'.repeat(40);v.modules.inventory.version='2.0.1';v.modules.compatibility.version='1.0.1';data=Buffer.from(JSON.stringify(v))}
 res.end(data);
}).listen(4173,'127.0.0.1');
