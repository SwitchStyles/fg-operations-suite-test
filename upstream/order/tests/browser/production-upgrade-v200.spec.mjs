import {test,expect} from '@playwright/test';
const key='fg-order-v1';
test('actual v1.4.0 production upgrade preserves forecasts, custom yields, counts, completed orders and appearance',async({page,context,browserName,request})=>{
 const root='https://localhost:4174/previous-'+browserName+'/';await page.goto(root);
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await expect(page.locator('#buildCommit')).toHaveAttribute('title','0a273abbe2641e13684d4d59622b921af25938c3');
 await page.evaluate(()=>{
  state.order='2026-12-15';state.mode='tue';state.counts=Object.fromEntries(state.products.map(([n])=>[n,{0:'0'}]));state.final={'Hamburger Buns':'3','Hot Dog Buns':'1'};for(const d of range(state.order,schedule().e))state.forecasts[d]={sales:'10000'};state.products[7][2]=5000;state.counts.Cheese[1]='3';save();go('Summary');
 });
 await page.getByRole('button',{name:'Save completed order',exact:true}).click();
 await page.locator('#themeToggle').click();
 const before=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);expect(before.history).toHaveLength(1);
 expect((await request.post(root+'__upgrade',{ignoreHTTPSErrors:true})).ok()).toBe(true);
 await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()});
 await page.getByRole('button',{name:'Update now',exact:true}).click({timeout:15000});
 await expect(page.locator('#buildCommit')).toHaveAttribute('title','b'.repeat(40));
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)).toEqual(before);
 await expect(page.locator('body')).toHaveClass(/dark/);
 await page.locator('#bottomNav').getByRole('button',{name:'Order History',exact:true}).click();
 await expect(page.locator('.record')).toHaveCount(1);
 await expect.poll(()=>page.evaluate(()=>caches.has('fg-order-v1.4.0-0a273abbe2641e13684d4d59622b921af25938c3'))).toBe(false);
 await context.setOffline(true);await page.reload();await expect(page.locator('#buildCommit')).toHaveAttribute('title','b'.repeat(40));await context.setOffline(false);
});
