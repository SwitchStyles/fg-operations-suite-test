import {test,expect} from '@playwright/test';
const base='http://127.0.0.1:4173/fg-operations-suite-test/',control='http://127.0.0.1:4173/__control/';
const ids=['inventory','order','prep'];
const card=(p,id)=>p.locator('[data-module="'+id+'"]');
async function icons(p){
 for(const id of ids){
  const img=card(p,id).locator('img.module-card-icon');
  await expect(img).toBeVisible();await expect(img).toHaveAttribute('src',id+'/icon-192.png');
  await expect.poll(()=>img.evaluate(e=>[e.complete,e.naturalWidth,e.naturalHeight])).toEqual([true,192,192]);
 }
}
test.beforeEach(async({request})=>{await request.post(control+'reset')});
test('all three registered operational dashboard artworks load and links keep their native routes',async({page:p})=>{
 await p.goto(base);await icons(p);
 for(const id of ids){
  await expect(card(p,id).getByRole('heading')).toHaveText(id[0].toUpperCase()+id.slice(1)+' Calculator');
  await expect(card(p,id).getByRole('link')).toHaveAttribute('href',id+'/');
  await expect(card(p,id).locator('p')).toContainText('Integrated v');
 }
 await expect(card(p,'compatibility')).toBeHidden();
});
test('dashboard card artwork, heading and action geometry is consistent',async({page:p})=>{
 await p.setViewportSize({width:1100,height:900});await p.goto(base);await icons(p);
 const boxes=await p.evaluate(ids=>ids.map(id=>{
  const c=document.querySelector('[data-module="'+id+'"]'),r=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height}};
  return {card:r(c),icon:r(c.querySelector('img')),title:r(c.querySelector('.module-card-title')),link:r(c.querySelector('a'))};
 }),ids);
 for(const b of boxes){
  expect(b.icon.w).toBe(44);expect(b.icon.h).toBe(44);
  expect(b.title.x-b.icon.x-b.icon.w).toBeGreaterThanOrEqual(10);
  expect(Math.abs((b.title.y+b.title.h/2)-(b.icon.y+b.icon.h/2))).toBeLessThanOrEqual(1);
  expect(b.link.y).toBeGreaterThanOrEqual(Math.max(b.icon.y+b.icon.h,b.title.y+b.title.h)+10);
  expect(b.link.h).toBeGreaterThanOrEqual(48);
  expect(b.card.w).toBe(boxes[0].card.w);expect(Math.abs(b.card.h-boxes[0].card.h)).toBeLessThanOrEqual(1);
  expect(b.link.w).toBe(boxes[0].link.w);
 }
});
test('dashboard cards fit small iPhone and desktop widths without clipping or overlap',async({page:p})=>{
 await p.goto(base);
 for(const width of [320,390,1024]){
  await p.setViewportSize({width,height:844});await icons(p);
  const fits=await p.evaluate(ids=>document.documentElement.scrollWidth<=innerWidth&&ids.every(id=>{
   const c=document.querySelector('[data-module="'+id+'"]'),b=c.getBoundingClientRect(),img=c.querySelector('img').getBoundingClientRect(),title=c.querySelector('.module-card-title').getBoundingClientRect(),a=c.querySelector('a').getBoundingClientRect();
   return b.left>=0&&b.right<=innerWidth&&img.left>=b.left&&img.right<=title.left&&title.right<=b.right&&a.left>=b.left&&a.right<=b.right&&a.top>=Math.max(img.bottom,title.bottom)&&a.bottom<=b.bottom;
  }),ids);
  expect(fits).toBe(true);
 }
});
test('approved dashboard artwork stays intact in light, dark and system themes',async({page:p})=>{
 for(const theme of ['light','dark','system']){
  await p.goto(base+'settings/');const select=p.locator('#suite-theme');
  await expect(select).toBeEnabled();await select.selectOption(theme);
  await expect(p.locator('#preference-status')).toHaveText('Preference saved');
  await p.getByRole('link',{name:'Operations Hub'}).click();
  await expect(p.locator('html')).toHaveAttribute('data-suite-theme',theme);
  for(const colorScheme of ['light','dark']){
   await p.emulateMedia({colorScheme});await icons(p);
   await expect.poll(()=>card(p,'prep').evaluate(e=>getComputedStyle(e).backgroundColor)).toBe((theme==='system'?colorScheme:theme)==='dark'?'rgb(32, 32, 36)':'rgb(255, 255, 255)');
  }
 }
});
test('all calculator and Hub artworks decode after an offline reload from the installed cache',async({page:p,request})=>{
 await p.goto(base);await icons(p);
 await expect(p.locator('#suite-update-status')).toHaveText('Offline assets ready',{timeout:20000});
 await request.post(control+'offline');
 try{
  await p.reload();await icons(p);
  const hub=p.locator('header > img');
  await expect(hub).toHaveAttribute('src','icon-192.png');
  await expect.poll(()=>hub.evaluate(e=>[e.complete,e.naturalWidth,e.naturalHeight])).toEqual([true,192,192]);
  const navIcon=p.locator('.suite-nav a[aria-current=page] img');
  await expect(navIcon).toHaveAttribute('src','./icon-192.png');
  for(const [src,size] of [['icon-180.png',180],['icon-192.png',192],['icon-512.png',512],['icon-maskable-512.png',512],['hub-test-favicon-r1.png',192],['hub-test-touch-r1.png',180],['apple-touch-icon.png',180]]){
   const decoded=await p.evaluate(async src=>{const r=await fetch(src,{cache:'no-store'});if(!r.ok)throw Error(src);const blob=await r.blob();const url=URL.createObjectURL(blob);try{const img=new Image();img.src=url;await img.decode();return [blob.type,img.naturalWidth,img.naturalHeight]}finally{URL.revokeObjectURL(url)}},src);
   expect(decoded).toEqual(['image/png',size,size]);
  }
  for(const id of ids){
   const result=await p.evaluate(async id=>{const r=await fetch(id+'/icon-192.png',{cache:'no-store'});return [r.ok,r.headers.get('content-type'),(await r.arrayBuffer()).byteLength]},id);
   expect(result[0]).toBe(true);expect(result[1]).toBe('image/png');expect(result[2]).toBeGreaterThan(1024);
  }
 }finally{await request.post(control+'online')}
});
