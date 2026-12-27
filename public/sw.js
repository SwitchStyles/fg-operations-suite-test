const BUILD='__BUILD_SHA__';
const physical=new URL(self.location.href).searchParams.get('physical')==='2';
const CACHE='fg-suite-test-v1-'+BUILD+(physical?'-physical2':'');
const root=new URL(self.registration.scope);
const assets=["","apple-touch-icon.png","application-registry.json","compatibility/","compatibility/calculator.mjs","compatibility/index.html","compatibility/module.mjs","favicon.ico","fixtures/inventory.json","fixtures/order.json","fixtures/prep.json","hub-test-favicon-r1.png","hub-test-touch-r1.png","icon-180.png","icon-192.png","icon-512.png","icon-maskable-512.png","index.html","inventory-hub-test-favicon-r1.png","inventory/","inventory/app.js","inventory/icon-192.png","inventory/index.html","manifest.json","migration/","migration/index.html","order-hub-test-favicon-r1.png","order/","order/app.js","order/icon-192.png","order/index.html","prep-hub-test-favicon-r1.png","prep/","prep/app.mjs","prep/backup.mjs","prep/calculator.mjs","prep/icon-180.png","prep/icon-192.png","prep/icon-512.png","prep/icon-maskable-512.png","prep/import.mjs","prep/index.html","prep/module.mjs","prep/storage.mjs","prep/style.css","settings/","settings/index.html","shared/info.js","shared/module-boot.js","shared/native-boot.mjs","shared/native-storage.mjs","shared/preferences.js","shared/pwa.js","shared/storage.js","shared/suite.css","styles.css","version.json"];
self.addEventListener('install',e=>e.waitUntil((async()=>{const cache=await caches.open(CACHE);try{const stamp=BUILD;
 if(/^[a-f0-9]{40}$/.test(stamp)){
   const manifestResponse=await fetch(new URL('asset-manifest.json',root),{cache:'reload'});
   if(!manifestResponse.ok)throw Error('Asset manifest unavailable');
   const manifest=await manifestResponse.json();if(manifest.commit!==stamp)throw Error('Mixed deployment');
   for(const p of assets){
     const key=p===''?'index.html':p.endsWith('/')?p+'index.html':p;
     const r=await fetch(new URL(p,root),{cache:'reload'});if(!r.ok)throw Error('Missing '+p);
     const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
     if(digest!==manifest.files[key])throw Error('Asset mismatch '+p);
     await cache.put(new URL(p,root),r);
   }
 }else if(['localhost','127.0.0.1'].includes(root.hostname)){await cache.addAll(assets.map(p=>new Request(new URL(p,root),{cache:'reload'})));}
 else throw Error('Unstamped deployment');}catch(err){await caches.delete(CACHE);throw err}})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
// Retain prior Suite caches for rollback; never touch other application caches.
self.addEventListener('message',e=>{
 if(e.data?.type==='SKIP_WAITING')e.waitUntil(self.skipWaiting());
 // Only an already active worker receives this message from a scoped page.
 // Reclaim a document that missed the initial activation; never skip waiting.
 if(e.data?.type==='CLAIM_CLIENTS'&&self.registration.active?.state==='activated'&&e.source?.url?.startsWith(root.href))e.waitUntil(self.clients.claim());
});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==root.origin||!u.pathname.startsWith(root.pathname))return;
 const rel=u.pathname.slice(root.pathname.length);if(!assets.includes(rel))return;
 e.respondWith(caches.open(CACHE).then(async c=>{const r=await c.match(new URL(rel,root));return r||fetch(e.request)}));
});
