import {test,expect} from '@playwright/test';
const key='fg-inventory-v1';
test('actual v1.8.4 production upgrade preserves active inventory, custom tares, lid selections, history and appearance',async({page,context,browserName,request})=>{
 const root='https://localhost:4174/previous-'+browserName+'/';await page.goto(root);
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await expect(page.locator('#buildFooter')).toHaveAttribute('data-build','aff64294fc02dfa52dfcc1e09e71e8e7b5352f5b');
 await page.evaluate(()=>{
  state.selected=32;state.entries[32].boxType='without';state.entries[32].lidTare=4.75;state.entries[32].weight='12';state.entries[0].tare=2.2;state.entries[0].factor=0.15;state.inUseTare=12.7;state.history=[{date:'2026-12-14',report:'Production migration sample'}];save();render();
 });
 await page.locator('#appearance').selectOption('dark');
 const before=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 expect(before.entries[32].lidTare).toBe(4.75);
 const result=await page.locator('#result').textContent();
 expect((await request.post(root+'__upgrade',{ignoreHTTPSErrors:true})).ok()).toBe(true);
 await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()});
 await page.getByRole('button',{name:'Update now',exact:true}).click({timeout:15000});
 await expect(page.locator('#buildFooter')).toHaveAttribute('data-build','b'.repeat(40));
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)).toEqual(before);
 await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await expect(page.locator('#result')).toHaveText(result);
 await expect.poll(()=>page.evaluate(()=>caches.has('fg-inventory-cache-v1.8.4-aff64294fc02dfa52dfcc1e09e71e8e7b5352f5b'))).toBe(false);
 await context.setOffline(true);await page.reload();await expect(page.locator('#buildFooter')).toHaveAttribute('data-build','b'.repeat(40));await expect(page.locator('#result')).toHaveText(result);await context.setOffline(false);
});

test('actual v2.0.1 production upgrade preserves working data and enables multi-container backup',async({page,context,browserName,request})=>{
 const root='https://localhost:4174/v201-'+browserName+'/';await page.goto(root);
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await expect(page.locator('#buildFooter')).toHaveAttribute('data-build','65eac5025d3c491ad6db61555dddbafa2b33e88b');
 await page.evaluate(()=>{state.selected=0;state.entries[0].weight='23.9';state.entries[1].tare=9.4;state.entries[32].boxType='without';state.entries[32].lidTare=4.75;state.history=[{date:'2026-12-14',report:'Synthetic prior release'}];save();render()});
 if(await page.locator('html').getAttribute('data-theme')!=='dark')await page.locator('#themeToggle').click();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 const before=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 await expect(page.locator('#result')).toHaveText('252 EA');
 expect((await request.post(root+'__upgrade',{ignoreHTTPSErrors:true})).ok()).toBe(true);
 await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()});
 await page.getByRole('button',{name:'Update now',exact:true}).click({timeout:15000});
 await expect(page.locator('#buildFooter')).toHaveAttribute('data-build','b'.repeat(40));
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)).toEqual(before);
 await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await page.locator('#addContainer').click();await page.locator('#weight').fill('20.8');
 await expect(page.locator('#result')).toHaveText('452 EA');
 await expect.poll(()=>page.evaluate(()=>caches.has('fg-inventory-cache-v2.0.1-65eac5025d3c491ad6db61555dddbafa2b33e88b'))).toBe(false);
 await context.setOffline(true);await page.reload();await expect(page.locator('#result')).toHaveText('452 EA');await context.setOffline(false);
});
