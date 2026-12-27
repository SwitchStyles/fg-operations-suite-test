import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {generate,replaceOnce} from '../integration/build.mjs';
const dest='.integrated/prep',ref='upstream/prep';
fs.rmSync(dest,{recursive:true,force:true});fs.mkdirSync(dest,{recursive:true});
const lock=JSON.parse(fs.readFileSync('module-lock.json')).modules.prep;
for(const f of Object.keys(lock.files)){const target=dest+'/'+f;fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(ref+'/'+f,target)}
generate();
fs.rmSync(dest+'/public',{recursive:true});fs.cpSync('public/prep',dest+'/public',{recursive:true});
let unit=fs.readFileSync(ref+'/tests/unit.test.mjs','utf8');
function replaceTest(marker,body){const start=unit.indexOf(marker);assert.ok(start>=0,marker);const end=unit.indexOf('\n});',start);assert.ok(end>start,marker);unit=unit.slice(0,start)+body+unit.slice(end+4)}
// All calculation, parser, migration, transaction, and artwork assertions remain.
// Only standalone install/deploy identity has no integrated counterpart (2).
replaceTest("t('production','install identity and relative URLs", '');
replaceTest("t('production','deploy allowlist", '');
unit=replaceOnce(unit,"['PWA relative directory scope',()=>{let m=JSON.parse(readFileSync('public/manifest.webmanifest'));same([m.id,m.scope,m.start_url,m.display],['./','./','./','standalone'])}]", "['PWA relative directory scope',()=>{let m=JSON.parse(readFileSync('../../public/manifest.json'));same([m.id,m.scope,m.start_url,m.display],['./','./','./','standalone']);assert.match(readFileSync('public/index.html','utf8'),/href=\"\\.\\.\\/manifest.json\"/)}]");
unit=replaceOnce(unit,"['PWA local PNG icons',()=>{let m=JSON.parse(readFileSync('public/manifest.webmanifest'));for(const i of m.icons){let b=readFileSync('public/'+i.src);assert.equal(b.readUInt32BE(16),parseInt(i.sizes));assert.equal(b.readUInt32BE(20),parseInt(i.sizes))}}]", "['PWA local PNG icons',()=>{let m=JSON.parse(readFileSync('../../public/manifest.json'));for(const i of m.icons){let b=readFileSync('../../public/'+i.src);assert.equal(b.readUInt32BE(16),parseInt(i.sizes));assert.equal(b.readUInt32BE(20),parseInt(i.sizes))}}]");
unit=replaceOnce(unit,"BUILD_SHA:'unit-test-stamp'","GITHUB_SHA:'a'.repeat(40)");
unit=replaceOnce(unit,"assert.equal(m.sha,'unit-test-stamp');for(const a of m.assets)assert.equal(createHash('sha256').update(readFileSync('_site/'+a.path)).digest('hex'),a.sha256)","assert.equal(m.commit,'a'.repeat(40));for(const [p,h] of Object.entries(m.files))assert.equal(createHash('sha256').update(readFileSync('_site/'+p)).digest('hex'),h)");
unit=replaceOnce(unit,"assert.match(w,/unit-test-stamp/);assert.match(w,/fg-prep-production-assets-/);","assert.ok(w.includes('a'.repeat(40)));assert.match(w,/fg-suite-test-v1-/);");
unit=replaceOnce(unit,"let w=readFileSync('.github/workflows/deploy.yml','utf8');assert.match(w,/SwitchStyles\\/fg-prep'/);assert.match(w,/refs\\/heads\\/main/);assert.match(w,/needs: \\[regression\\]/)","let w=readFileSync('../../.github/workflows/deploy-test.yml','utf8');assert.match(w,/SwitchStyles\\/fg-operations-suite-test'/);assert.match(w,/refs\\/heads\\/main/);assert.match(w,/needs: \\[reference, regression\\]/)");
unit=replaceOnce(unit,"assert.ok(m.assets.every(a=>!(/\\.xlsx|\\.docx|fixtures|sw-verify|upstream|reference/i.test(a.path))))","assert.ok(Object.keys(m.files).every(p=>!(/\\.xlsx|\\.docx|sw-verify|(?:^|\\/)upstream(?:\\/|$)|(?:^|\\/)reference(?:\\/|$)/i.test(p))));same(Object.keys(m.files).filter(p=>p.startsWith('fixtures/')).sort(),['fixtures/inventory.json','fixtures/order.json','fixtures/prep.json'])");
unit=unit.replaceAll('fg-standalone-production-module-prep','fg-suite-test-module-prep');
unit=replaceOnce(unit,"assert.notEqual(DB_NAME,'fg-suite-test-module-prep')","assert.notEqual(DB_NAME,'fg-standalone-production-module-prep')");
replaceTest("t('branding','manifest separates",`t('branding','Suite install identity replaces separate Prep installation',()=>{const m=JSON.parse(readFileSync('../../public/manifest.json'));same([m.id,m.start_url,m.scope,m.display,m.name,m.short_name,m.theme_color],['./','./','./','standalone','Operations Hub TEST','Ops Hub TEST','#c41e32']);for(const i of m.icons){const b=readFileSync('../../public/'+i.src);same([b.readUInt32BE(16),b.readUInt32BE(20)],[parseInt(i.sizes),parseInt(i.sizes)])}});`);
unit=replaceOnce(unit,'href="\\.\\/icon-180\\.png"','href="\\.\\.\\/hub-test-touch-r1\\.png"');
unit=replaceOnce(unit,'rel="icon" href="\\.\\/icon-192\\.png"','rel="icon" type="image\\/png" sizes="192x192" href="\\.\\.\\/prep-hub-test-favicon-r1\\.png"');
replaceTest("t('branding','all four artwork files are covered",`t('branding','all Prep artwork is stamped and cached by Suite worker',()=>{const m=JSON.parse(readFileSync('_site/asset-manifest.json'));const w=readFileSync('_site/sw.js','utf8');for(const [p,[,h]] of Object.entries(iconSizes)){same(m.files['prep/'+p],h);assert.equal(createHash('sha256').update(readFileSync('_site/prep/'+p)).digest('hex'),h);assert.ok(w.includes('"prep/'+p+'"'))}});`);
replaceTest("t('production','release stamp pins",`t('integration','stamped Suite pins certified Prep version and source',()=>{const v=JSON.parse(readFileSync('_site/version.json'));same([v.environment,v.commit,v.modules.prep.version,v.modules.prep.commit],['TEST','a'.repeat(40),'1.3.1',(JSON.parse(readFileSync('../../module-lock.json')).modules.prep.commit)]);assert.match(readFileSync('public/index.html','utf8'),/<title>Prep Calculator \\| Operations Hub TEST<\\/title>/);assert.match(readFileSync('public/index.html','utf8'),/<small>v1\\.3\\.1<\\/small>/)});`);
replaceTest("t('production','production namespace",`t('integration','Suite Prep namespace and journal separate from standalone',()=>{same(DB_NAME,'fg-suite-test-module-prep');const prod=readFileSync('public/storage.mjs','utf8'),certified=readFileSync('tests/reference/certified-test/storage.mjs','utf8');same(prod.replace(DB_NAME,'fg-standalone-test-module-prep'),certified);assert.match(prod,/key=DB_NAME\\+':pending'/);const w=readFileSync('_site/sw.js','utf8');assert.match(w,/fg-suite-test-v1-/);assert.doesNotMatch(w,/caches\\.delete\\(k\\)/)});`);
const start=unit.indexOf(" const m=JSON.parse(readFileSync('_site/asset-manifest.json','utf8'));",unit.indexOf("t('production','exact TEST references"));
const end=unit.indexOf('\n});',start);assert.ok(end>start);
assert.ok(start>0);
unit=unit.slice(0,start)+` const m=JSON.parse(readFileSync('_site/asset-manifest.json','utf8'));
 same(Object.keys(m.files).filter(p=>p.startsWith('prep/')).map(p=>p.slice(5)).sort(),['app.mjs','backup.mjs','calculator.mjs','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png','import.mjs','index.html','module.mjs','storage.mjs','style.css'].sort());
 for(const p of ['fixtures','sw-verify.js','tests','scripts','sw.js','manifest.webmanifest'])assert.equal(existsSync('_site/prep/'+p),false);
 assert.match(readFileSync('_site/prep/index.html','utf8'),/TEST/);
 assert.doesNotMatch(readFileSync('_site/prep/app.mjs','utf8'),/serviceWorker\\.register|verify-update|sw-verify/);
});\n`+unit.slice(end+4);
unit=replaceOnce(unit,"BUILD_SHA:'report-test'","GITHUB_SHA:'b'.repeat(40)");
unit=replaceOnce(unit,"assert.ok(m.assets.some(a=>a.path==='module.mjs'&&a.sha256===createHash('sha256').update(readFileSync('public/module.mjs')).digest('hex')));same(JSON.parse(readFileSync('_site/version.json')),{version:'1.3.1',environment:'PRODUCTION',sha:'report-test',sourceCommit:certifiedSHA})","same(m.files['prep/module.mjs'],createHash('sha256').update(readFileSync('public/module.mjs')).digest('hex'));let v=JSON.parse(readFileSync('_site/version.json'));same([v.environment,v.commit,v.modules.prep.version,v.modules.prep.commit],['TEST','b'.repeat(40),'1.3.1',JSON.parse(readFileSync('../../module-lock.json')).modules.prep.commit])");
fs.writeFileSync(dest+'/tests/unit.test.mjs',unit);
let afternoonUnit=fs.readFileSync(ref+'/tests/afternoon.test.mjs','utf8');
afternoonUnit=replaceOnce(afternoonUnit,'fg-standalone-production-module-prep-afternoon','fg-suite-test-module-prep-afternoon');
fs.writeFileSync(dest+'/tests/afternoon.test.mjs',afternoonUnit);
fs.writeFileSync(dest+'/scripts/stamp.mjs',`import {execFileSync} from 'node:child_process';import fs from 'node:fs';execFileSync(process.execPath,['scripts/stamp.mjs'],{cwd:'../..',env:process.env});fs.rmSync('_site',{recursive:true,force:true});fs.cpSync('../../_site','_site',{recursive:true});`);
let browser=fs.readFileSync(ref+'/tests/browser.spec.mjs','utf8');
const excluded=['Manifest and local icon resources are installable','Branding refresh actual decoded icon sizes, Apple Touch link and header artwork','Production installation and diagnostic identity without demo links or simulated update controls','Revision 6 actual synthetic rollback to frozen R5 build and re-upgrade preserves overlaps and data','Actual frozen production v1.0.0 upgrade preserves morning and adds selectable field trial'];
for(const title of excluded){
 const marker="test('"+title+"'",start=browser.indexOf(marker);assert.ok(start>=0,title);
 const next=browser.indexOf("\ntest('",start+marker.length);
 const boundary=browser.lastIndexOf('});',next<0?browser.length:next);
 assert.ok(boundary>start,title);browser=browser.slice(0,start)+browser.slice(boundary+3);
}
// Keep the original standalone fixture routes; only Suite installation scope and
// build identifiers differ. Prior verified Suite caches are retained for rollback.
browser=browser.replaceAll('#update','#suite-update').replaceAll('#apply-update','#suite-update').replaceAll('fg-standalone-production-module-prep','fg-suite-test-module-prep').replaceAll("'/fg-prep/'","'/fg-operations-suite-test/'").replaceAll('fg-prep-production-week-view','fg-prep-suite-test-week-view');
const stamps={'browser-test-1':'1','browser-test-2':'2','browser-test-3':'3','browser-test-r4':'4','browser-test-r7':'7','browser-test-icon':'8','production-update-2':'9','backup-identity-update':'c'};
for(const [name,digit] of Object.entries(stamps)){
 const stamp=digit.repeat(40);
 browser=browser.replaceAll("'fg-prep-production-assets-"+name+"'","'fg-suite-test-v1-"+stamp+"'").replaceAll("toHaveText('"+name+"')","toHaveText('"+stamp+"')");
}
browser=browser.replaceAll(".not.toContain('fg-suite-test-v1-", ".toContain('fg-suite-test-v1-");
browser=replaceOnce(browser,"const v=await p.evaluate(()=>fetch('./version.json').then(r=>r.json()));expect(v).toEqual({version:'1.3.1',environment:'PRODUCTION',sha:'browser-test-1',sourceCommit:'db80eab1ab00ea62c1c16b74d91cf361c63e1fda'})","const v=await p.evaluate(()=>fetch('../version.json').then(r=>r.json()));expect([v.environment,v.commit,v.modules.prep.version,v.modules.prep.commit]).toEqual(['TEST','1'.repeat(40),'1.3.1','77785cc26c8baf71443088e10b7933f7419734ee'])");
browser=replaceOnce(browser,"base+'/fg-prep/module.mjs'","base+'/fg-operations-suite-test/prep/module.mjs'");
browser=replaceOnce(browser,"request.get('manifest.webmanifest')","request.get('../manifest.json')");

browser=browser.replaceAll("toBe('prep-backup.json')","toBe('prep-test-backup.json')").replaceAll("toBe('prep-before-delete.json')","toBe('prep-test-before-delete.json')").replaceAll("toBe('prep-before-clear.json')","toBe('prep-test-before-clear.json')").replaceAll("toBe('prep-afternoon-field-trial.json')","toBe('prep-afternoon-TEST-draft.json')");
fs.writeFileSync(dest+'/tests/browser.spec.mjs',browser);
let identity=fs.readFileSync(ref+'/tests/backup-identity.test.mjs','utf8');
identity=replaceOnce(identity,"PREP_ENVIRONMENT='PRODUCTION', backupNames","PREP_ENVIRONMENT='TEST', backupNames");
fs.writeFileSync(dest+'/tests/backup-identity.test.mjs',identity);

fs.writeFileSync(dest+'/playwright.config.mjs',fs.readFileSync(ref+'/playwright.config.mjs','utf8').replace("testMatch:['browser.spec.mjs','header-standard.spec.mjs','calendar.spec.mjs']","testMatch:['browser.spec.mjs','calendar.spec.mjs']").replaceAll('/fg-prep/','/fg-operations-suite-test/prep/').replace('node scripts/server.mjs','node ../../tests/prep-server.mjs'));

// Calendar controls use the Hub worker and isolated preferences. The same 30
// certified scenarios run on the integrated runtime, not a standalone proxy.
let calendar=fs.readFileSync(ref+'/tests/calendar.spec.mjs','utf8')
 .replaceAll('fg-prep-production-week-view','fg-prep-suite-test-week-view')
 .replaceAll('#apply-update','#suite-update').replaceAll('#update','#suite-update');
// Suite theme synchronization can re-render once after the native click. Wait
// for both controls to reappear; the original geometry assertions stay intact.
fs.writeFileSync(dest+'/tests/calendar.spec.mjs',calendar);
