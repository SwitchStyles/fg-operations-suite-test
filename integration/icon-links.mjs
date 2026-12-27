import assert from 'node:assert/strict';

// Explicit certified profiles. These are standalone source paths, never Hub
// deployment paths. Unknown layouts fail closed for review.
const legacy={
 inventory:['<link rel="apple-touch-icon" href="icon-192.png">','<link rel="icon" type="image/png" sizes="192x192" href="./icon-192.png">'],
 order:['<link rel="apple-touch-icon" sizes="180x180" href="icon-180.png">','<link rel="icon" type="image/png" sizes="192x192" href="icon-192.png">'],
 prep:['<link rel="apple-touch-icon" sizes="180x180" href="./icon-180.png">','<link rel="icon" href="./icon-192.png">']
};
export function productionIconFiles(module){
 assert.ok(Object.hasOwn(legacy,module),'Unregistered icon adapter');
 return ['apple-touch-icon.png','favicon.ico',module+'-production-favicon-r1.png',module+'-production-touch-r1.png'];
}
const rel=tag=>{
 const matches=[...tag.matchAll(/\srel\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)];
 assert.ok(matches.length<=1,'Duplicate link rel attribute conflict');
 const m=matches[0];
 return (m?.[1]??m?.[2]??m?.[3]??'').toLowerCase().split(/\s+/);
};
const identity=tag=>rel(tag).some(r=>['manifest','icon','apple-touch-icon','apple-touch-icon-precomposed','mask-icon'].includes(r));
export function normalizeModuleLinks(html,module){
 const [,,favicon,touch]=productionIconFiles(module);
 const tags=[...html.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]).filter(identity);
 const manifests=tags.filter(t=>rel(t).includes('manifest'));
 const expectedManifest=module==='prep'?['<link rel="manifest" href="./manifest.webmanifest">']:['<link rel="manifest" href="manifest.json">','<link rel="manifest" href="./manifest.json">'];
 assert.equal(manifests.length,1,'Standalone manifest count conflict: '+module);
 assert.ok(expectedManifest.includes(manifests[0]),'Standalone manifest identity conflict: '+module);
 const icons=tags.filter(t=>!rel(t).includes('manifest'));
 const hotfix=['<link rel="icon" type="image/x-icon" href="./favicon.ico">','<link rel="icon" type="image/png" sizes="192x192" href="./'+favicon+'">','<link rel="apple-touch-icon" sizes="180x180" href="./'+touch+'">'];
 const same=(a,b)=>a.length===b.length&&JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
 assert.ok(same(icons,legacy[module])||same(icons,hotfix),'Unrecognized standalone icon profile: '+module);
 const canonicalManifest='<link rel="manifest" href="../manifest.json">';
 const canonicalTouch='<link rel="apple-touch-icon" sizes="180x180" href="../hub-test-touch-r1.png">';
 const canonicalFavicon='<link rel="icon" type="image/png" sizes="192x192" href="../'+module+'-hub-test-favicon-r1.png">';
 // Retain the existing legacy layout byte-for-byte; drop the standalone ICO
 // and replace the standalone PNG/touch link once on the approved R1 layout.
 const replacements=new Map([[manifests[0],canonicalManifest]]);
 if(same(icons,legacy[module])){
  replacements.set(legacy[module][0],canonicalTouch);
  replacements.set(legacy[module][1],canonicalFavicon);
 }else{
  replacements.set(hotfix[0],'');
  replacements.set(hotfix[1],canonicalFavicon);
  replacements.set(hotfix[2],canonicalTouch);
 }
 const normalized=html.replace(/<link\b[^>]*>/gi,tag=>replacements.has(tag)?replacements.get(tag):tag);
 const result=[...normalized.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]).filter(identity);
 assert.deepEqual(result.sort(),[canonicalManifest,canonicalFavicon,canonicalTouch].sort(),'Hub identity link conflict: '+module);
 return normalized;
}
