import fs from 'node:fs';
import assert from 'node:assert/strict';
import {byId,verifyNative,offlineAssets} from '../integration/registry.mjs';
import {renderTemplate} from '../integration/build.mjs';
const m=byId(process.argv[2]??'compatibility');assert.equal(m.source.kind,'native');
verifyNative(m,JSON.parse(fs.readFileSync('module-lock.json')));
const dir='.template/'+m.id;fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir+'/shared',{recursive:true});
fs.writeFileSync(dir+'/index.html',renderTemplate(m,{standalone:true}));
for(const f of m.assets.filter(f=>f!=='index.html'))fs.copyFileSync(m.source.directory+'/'+f,dir+'/'+f);
for(const f of ['pwa.js','native-boot.mjs','native-storage.mjs','suite.css'])fs.copyFileSync('shared/'+f,dir+'/shared/'+f);
// Standalone preference storage must never open Suite DB.
fs.writeFileSync(dir+'/shared/preferences.js','/* standalone TEST: use system theme */');
for(const f of ['styles.css','icon-192.png','icon-180.png','icon-512.png'])fs.copyFileSync('public/'+f,dir+'/'+f);
fs.writeFileSync(dir+'/manifest.json',JSON.stringify({name:m.name+' TEST',short_name:m.label,id:'./',scope:'./',start_url:'./',display:'standalone',icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png'}]}));
fs.writeFileSync(dir+'/sw.js',fs.readFileSync('templates/sw.js','utf8').replace('fg-suite-test-v1-','fg-standalone-test-'+m.id+'-').replace('__OFFLINE_ASSETS__',JSON.stringify(offlineAssets(dir))));
console.log('Local standalone template built: '+dir+' (no publish)');
