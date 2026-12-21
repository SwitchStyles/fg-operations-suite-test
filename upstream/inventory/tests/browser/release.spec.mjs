import {test,expect} from '@playwright/test';
const key="fg-inventory-v1";
test('HTTPS automatic update preserves saved data and unrelated namespaces',async({page,context,browserName,request})=>{
 const root='https://localhost:4174/'+browserName+'/';await page.goto(root);
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await page.locator('#extra').fill('123');await page.locator('#zero').click();
 const before=await page.evaluate(k=>localStorage.getItem(k),key);expect(before).toBeTruthy();
 await page.evaluate(async k=>{localStorage.setItem(k,'isolation-sentinel');localStorage.setItem('fg-test-inventory-v1','test-sentinel');for(const n of ['fg-unrelated-regression-sentinel','fg-test-inventory-cache-v18','fg-order-isolated-test-v1.4.0-'+ 'a'.repeat(40),'fg-inventory-cache-v181'])await caches.open(n)},"fg-order-test-v1");
 await expect(page.locator('#buildIdentity')).toContainText('aaaaaaaaaaaa');
 const response=await request.post(root+'__upgrade',{ignoreHTTPSErrors:true});expect(response.ok()).toBe(true);
 await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()});
 await expect(page.getByText('Application update available',{exact:true})).toBeVisible({timeout:15000});
 await page.getByRole('button',{name:'Update now',exact:true}).click();
 await expect(page.locator('meta[name=regression-release]')).toHaveAttribute('content','2');
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe(before);
 expect(await page.evaluate(k=>localStorage.getItem(k),"fg-order-test-v1")).toBe('isolation-sentinel');
 expect(await page.evaluate(()=>localStorage.getItem('fg-test-inventory-v1'))).toBe('test-sentinel');
 expect(await page.evaluate(()=>caches.has('fg-unrelated-regression-sentinel'))).toBe(true);
 await expect(page.locator('#buildIdentity')).toContainText('bbbbbbbbbbbb');
 expect(await page.evaluate(()=>caches.has('fg-inventory-cache-v181'))).toBe(false);
 expect(await page.evaluate(()=>caches.has('fg-test-inventory-cache-v18'))).toBe(true);
 expect(await page.evaluate(()=>caches.has('fg-order-isolated-test-v1.4.0-'+ 'a'.repeat(40)))).toBe(true);
 await context.setOffline(true);await page.reload();await expect(page.locator('meta[name=regression-release]')).toHaveAttribute('content','2');await expect(page.locator('#buildIdentity')).toContainText('bbbbbbbbbbbb');await context.setOffline(false);
});
test('mobile controls remain within viewport',async({page})=>{await page.setViewportSize({width:390,height:844});await page.goto('/');await page.locator('#managerTab').click();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);const buttons=page.getByRole('button');expect(await buttons.count()).toBeGreaterThan(0);for(const b of await buttons.all()){if(await b.isVisible()){const box=await b.boundingBox();expect(box.x).toBeGreaterThanOrEqual(-1);expect(box.x+box.width).toBeLessThanOrEqual(391)}}});

test('unstamped source identifies itself',async({page})=>{await page.goto('/');await expect(page.locator('#buildIdentity')).toHaveText('Unstamped source build')});
for(const mode of ['light','dark'])test('mobile build footer '+mode,async({page})=>{await page.setViewportSize({width:320,height:700});await page.goto('/');if(await page.locator('html').getAttribute('data-theme')===mode)await page.locator('#themeToggle').click();await page.locator('#themeToggle').click();await expect(page.locator('#buildFooter')).toContainText('2.0.1');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.locator('#quickStart').click();await expect(page.locator('#buildFooter')).toBeHidden()});
test('stamped build metadata and cache agree',async({page,browserName})=>{await page.goto('https://localhost:4174/identity-'+browserName+'/');await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);await expect(page.locator('#buildFooter')).toHaveAttribute('data-build','a'.repeat(40));await expect(page.locator('#buildIdentity')).toContainText('2026-12-15 02:00 UTC');expect(await page.evaluate(()=>caches.has('fg-inventory-cache-v2.0.1-'+ 'a'.repeat(40)))).toBe(true)});

test('upgrade from unstamped source preserves data and replaces legacy cache',async({page,context,browserName,request})=>{const root='https://localhost:4174/legacy-'+browserName+'/';await page.goto(root);await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await page.reload();await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller),{timeout:20000}).toBe(true);await expect(page.locator('header')).toContainText('V1.8.1');await page.locator('#extra').fill('42');await page.locator('#zero').click();const before=await page.evaluate(()=>localStorage.getItem('fg-inventory-v1'));expect(before).toBeTruthy();expect((await request.post(root+'__upgrade',{ignoreHTTPSErrors:true})).ok()).toBe(true);await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()});await expect(page.getByRole('button',{name:'Update now',exact:true})).toBeVisible({timeout:15000});await page.getByRole('button',{name:'Update now',exact:true}).click();await expect(page.locator('#buildIdentity')).toContainText('bbbbbbbbbbbb');const expected=JSON.parse(before);expected.entries[9].tare=12.1;expected.entries[9].factor=.0649;expected.altTares[9]=7.6;expected.altTares[11]=9.9;expected.fryCalibrationRevision=1;for(const [i,tare] of Object.entries({18:40.8,19:40.8,21:40.8,24:16.8,25:16.8,26:19.8,32:7.1,33:7.1}))expected.entries[i].tare=tare;expected.entries.push({extra:'',factor:1,tare:2.2,unit:'lbs',weight:''});expected.inUseTare=12.4;expected.tareRevision=1;expected.onionRevision=1;expect(JSON.parse(await page.evaluate(()=>localStorage.getItem('fg-inventory-v1')))).toEqual(expected);await expect.poll(()=>page.evaluate(()=>caches.has('fg-inventory-cache-v181')),{timeout:15000}).toBe(false);await context.setOffline(true);await page.reload();await expect(page.locator('#buildIdentity')).toContainText('bbbbbbbbbbbb');await context.setOffline(false)});
