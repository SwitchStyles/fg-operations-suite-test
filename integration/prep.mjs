import fs from 'node:fs';
import assert from 'node:assert/strict';
export const assets=['index.html','app.mjs','backup.mjs','calculator.mjs','import.mjs','module.mjs','storage.mjs','style.css','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png'];
const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,'Prep adapter conflict: '+a.slice(0,100));return s.replace(a,()=>b)};
export function descriptor(dir){
 const s=fs.readFileSync(dir+'/public/module.mjs','utf8');
 const match=s.match(/^export default Object\.freeze\(\{id:'prep',name:'Prep Calculator',version:'(\d+\.\d+\.\d+)',contract:(\d+),storageSchema:(\d+),backupSchema:(\d+),capabilities:Object\.freeze\(\['offline','backup','calculate'\]\),releaseNotes:'([^'\n]*)'\}\);/);
 assert.ok(match,'Unrecognized Prep module descriptor');
 return {id:'prep',version:match[1],contract:+match[2],storageSchema:+match[3],backupSchema:+match[4],capabilities:['offline','backup','calculate'],releaseNotes:match[5]};
}
export function transformPrep(dir,bar){
 const read=f=>fs.readFileSync(dir+'/public/'+f,'utf8');
 let html=read('index.html'),app=read('app.mjs'),storage=read('storage.mjs'),module=read('module.mjs');
 html=replace(html,'href="./manifest.webmanifest"','href="../manifest.json"');
 html=replace(html,'href="./icon-180.png"','href="../icon-180.png"');
 html=replace(html,'<title>Prep Calculator</title>','<link rel="stylesheet" href="../shared/suite.css"><title>Prep Calculator | Operations Hub TEST</title>');
 html=replace(html,'<body>','<body class="prep-module">');
 if(html.includes('id="report-panel"'))html=replace(html,'</head>','<style>@media print{.suite-bar{display:none!important}}</style></head>');
 html=replace(html,'<span id="network">Online</span>',"<span id=\"network\" role=\"status\" aria-live=\"polite\" title=\"Browser-reported network connectivity\">Online</span>");
 app=replace(app,"function network(){$('network').textContent=navigator.onLine?'Online':'Offline'}","function network(){const el=$('network');el.textContent=navigator.onLine?'Online':'Offline';el.dataset.online=String(navigator.onLine)}");
 html=replace(html,'</head>','<style>'+"\n/* Shared header standard, preserving Prep layout and theme persistence. */\n.brand img{width:44px;height:44px;flex:none;object-fit:contain;border-radius:12px}.brand h1{overflow-wrap:anywhere}.brand small{line-height:1.3}#network{font-size:11px;line-height:1.2;background:var(--soft);color:var(--text);border:1px solid var(--line);border-radius:8px;padding:3px 7px}#network[data-online=\"true\"]{color:#17673e}#network[data-online=\"false\"]{color:#875100}html[data-theme=dark] #network[data-online=\"true\"]{color:#83dba5}html[data-theme=dark] #network[data-online=\"false\"]{color:#ffcf66}@media(max-width:360px){.brand{gap:10px}}\n"+'</style></head>');
 html=replace(html,'</header>','</header>'+bar);
 const updateText=html.includes('A new Prep Calculator build is ready.')?'A new Prep Calculator build is ready.':'A new Prep build is ready.';
 html=replace(html,'<div id="update" hidden><p>'+updateText+' Save your work before switching.</p><button id="apply-update">Install update</button></div>','');
 html=replace(html,'<script type="module" src="./app.mjs"></script>','<script src="../shared/pwa.js"></script><script src="../shared/preferences.js"></script><script type="module" src="./app.mjs"></script>');
 storage=replace(storage,"'fg-standalone-production-module-prep'","'fg-suite-test-module-prep'");
 const afternoon=module.includes('export const AFTERNOON_DB=');
 if(afternoon){
  module=replace(module,"'fg-standalone-production-module-prep-afternoon'","'fg-suite-test-module-prep-afternoon'");
  for(const [key,count] of [['fg-prep-production-af-workspace',2],['fg-prep-production-mode',2]]){
   assert.equal(app.split(key).length,count+1,'Prep preference namespace conflict');
   app=app.replaceAll(key,key.replace('production','suite-test'));
  }
  app=replace(app,'async function persistAf(next,message,recovery=false){','let suiteAfSaveError=null;\nasync function persistAf(next,message,recovery=false){');
  app=replace(app,'afState=await afStore.save(next,recovery);tell(message)}catch(e){tell(e.message,true)}','afState=await afStore.save(next,recovery);suiteAfSaveError=null;tell(message)}catch(e){suiteAfSaveError=e;tell(e.message,true)}');
  app=replace(app,'Manager field trial: verify quantities against actual usage and store procedures before acting.','Suite TEST field trial simulation: use synthetic data only. Never use this workspace for operational prep.');
 }

 const start=app.indexOf('function showWaiting(){'),end=app.indexOf(' // Retain the MediaQueryList');
 assert.ok(start>=0&&end>start,'Prep worker boundary conflict');
 app=app.slice(0,start)+`async function checkUpdate(){try{tell(await window.suiteCheckUpdate()?'New Suite TEST update ready':'No pending update')}catch(e){tell('Update check unavailable: '+e.message,true)}}
 async function setupWorker(){try{await navigator.serviceWorker.ready;onlineReady=true;if($('offline-ready'))$('offline-ready').textContent='Ready'}catch(e){tell('Offline setup failed: '+e.message,true)}}
 window.addEventListener('online',network);window.addEventListener('offline',network);
 `+app.slice(end);
 app=replace(app," case 'apply-update':return applyUpdate();","");
 app=replace(app,"fetch('./version.json',{cache:'no-store'})","fetch('../version.json',{cache:'no-store'})");
 app=replace(app,'if(r.ok)build=await r.json()','if(r.ok){const v=await r.json();build={version:v.modules.prep.version,sha:v.commit,sourceCommit:v.modules.prep.commit,environment:v.environment}}');
 app=replace(app,"esc(build.sha)+'</code></p>","esc(build.sha)+'</code></p><p>Prep source <code>'+esc(build.sourceCommit??'development')+'</code> · Suite TEST</p>");
 app=replace(app,'href="./version.json"','href="../version.json"');
 app=replace(app,'href="./asset-manifest.json"','href="../asset-manifest.json"');
 app=replace(app,"if(confirm('Replace current Prep data? A recovery snapshot will be saved.'))","if(confirm('Replace current Prep data? A recovery snapshot will be saved. Validated dates: '+Object.keys(v.days).length+'. Only Prep TEST data will change.'))");
 const flush=afternoon?"await store.flush();const until=Date.now()+15000;while(busy&&Date.now()<until)await new Promise(r=>setTimeout(r,25));await store.flush();if(busy||failed||suiteAfSaveError)throw Error('Prep save not confirmed')":"await store.flush();if(busy||failed)throw Error('Prep save not confirmed')";
 app=replace(app,"network();render();tell('Saved locally');setupWorker()","network();render();tell('Saved locally');window.suiteStorage={get pending(){return store.pending||busy},async flush(){"+flush+"}};window.suiteModuleReady=true;$('suite-storage-status').textContent='Isolated Prep TEST storage ready';setupWorker()");
 app+=`\ndocument.addEventListener('click',async e=>{const a=e.target.closest('a[data-suite-nav]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();try{if(!window.suiteStorage)throw Error('Prep storage is unavailable');await window.suiteStorage.flush();location.assign(a.href)}catch(e){tell('Navigation blocked: '+e.message,true)}});\n`;
 assert.doesNotMatch(app,/serviceWorker\.register|registration\.waiting|postMessage\(\{type:'ACTIVATE'/);
 assert.doesNotMatch(app,/fg-prep-production-(?:mode|af-workspace)/);
 if(afternoon)assert.doesNotMatch(module,/fg-standalone-production-module-prep-afternoon/);
 return {'index.html':html,'app.mjs':app,'storage.mjs':storage,...(afternoon?{'module.mjs':module}:{})};
}
export function prepCompatibility(previous,next,version){
 const a=descriptor(previous),b=descriptor(next);
 for(const k of ['id','contract','storageSchema','backupSchema','capabilities'])assert.deepEqual(b[k],a[k],'Prep contract conflict: '+k);
 assert.equal(b.version,version,'Prep source version mismatch');
 for(const f of ['storage.mjs','backup.mjs'])assert.equal(fs.readFileSync(next+'/public/'+f,'utf8'),fs.readFileSync(previous+'/public/'+f,'utf8'),'Prep storage/backup review required: '+f);
 const validators=s=>{const a=s.indexOf('export const initial='),b=s.indexOf('\nexport ',s.indexOf('export function validate(',a)+1);assert.ok(a>=0&&b>a,'Prep validator boundary conflict');return s.slice(a,b)};assert.equal(validators(fs.readFileSync(previous+'/public/calculator.mjs','utf8')),validators(fs.readFileSync(next+'/public/calculator.mjs','utf8')),'Prep validation review required');
 transformPrep(next,'<!-- suite bar -->');
 return true;
}
