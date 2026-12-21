import {test,expect} from '@playwright/test';
const base='http://127.0.0.1:4173/fg-operations-suite-test/';
const routes=[['','Operations Hub'],['inventory/','Inventory'],['order/','Order'],['prep/','Prep'],['migration/','Migration'],['settings/','Build diagnostics']];
test.beforeEach(async({request})=>{await request.post('http://127.0.0.1:4173/__control/reset')});
const open=async(p,route)=>{await p.setViewportSize({width:390,height:844});await p.goto(base+route);if(['inventory/','order/','prep/'].includes(route))await p.waitForFunction(()=>window.suiteModuleReady===true)};
for(const [route,label] of routes){
 test(label+' navigation precedes content and highlights only current route',async({page:p})=>{await open(p,route);const n=p.locator('.suite-nav');await expect(n).toBeVisible();await expect(n.locator('[aria-current=page]')).toHaveCount(1);await expect(n.locator('[aria-current=page]')).toHaveText(label);const a=await n.boundingBox(),b=await p.locator('header,main h1').first().boundingBox();expect(a.y+a.height).toBeLessThanOrEqual(b.y+1);await expect(n.getByRole('link',{name:'Compatibility Check'})).toBeHidden()});
 test(label+' navigation has compact accessible targets and no clipped links',async({page:p})=>{await open(p,route);for(const [width,height] of [[320,667],[390,844],[844,390]]){await p.setViewportSize({width,height});const links=p.locator('.suite-nav a:visible');await expect(links).toHaveCount(6);for(const a of await links.all()){let box=await a.boundingBox();expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width+1)}expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)}});
 test(label+' active state and artwork remain visible in light and dark',async({page:p})=>{for(const colorScheme of ['light','dark']){await p.emulateMedia({colorScheme});await open(p,route);const n=p.locator('.suite-nav');await expect(n.locator('[aria-current=page]')).toHaveCSS('background-color','rgb(196, 30, 50)');await expect(n.locator('[aria-current=page]')).toHaveCSS('color','rgb(255, 255, 255)');for(const i of await n.locator('img:visible').all())await expect.poll(()=>i.evaluate(e=>e.complete&&e.naturalWidth===192)).toBe(true)}});
 test(label+' navigation returns to Hub and reaches Prep inside same tab',async({page:p,context})=>{await open(p,route);await p.locator('.suite-nav').getByRole('link',{name:'Operations Hub',exact:true}).click();await expect(p).toHaveURL(base);await p.locator('.suite-nav').getByRole('link',{name:'Prep',exact:true}).click();await expect(p).toHaveURL(base+'prep/');await p.waitForFunction(()=>window.suiteModuleReady===true);expect(context.pages()).toHaveLength(1)});
}

test('active verified worker recovers a page that missed initial claim',async({page:p,request})=>{
 await request.post('http://127.0.0.1:4173/__control/no-claim');
 await open(p,'inventory/');
 await expect.poll(()=>p.evaluate(()=>navigator.serviceWorker.controller?.state),{timeout:20000}).toBe('activated');
 await expect(p.locator('#suite-update-status')).toHaveText('Offline assets ready');
 await p.locator('#weight').fill('14.8');
 await p.evaluate(()=>window.suiteStorage.flush());
 await p.locator('.suite-nav').getByRole('link',{name:'Order',exact:true}).click();
 await expect(p).toHaveURL(base+'order/');
 await p.waitForFunction(()=>window.suiteModuleReady===true);
 await p.locator('.suite-nav').getByRole('link',{name:'Inventory',exact:true}).click();
 await expect(p.locator('#result')).toHaveText('100 EA');
 await expect.poll(()=>p.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await expect(p.locator('#suite-update')).toBeHidden();
});
