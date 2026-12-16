import fs from 'node:fs';
import vm from 'node:vm';
const script=n=>fs.readFileSync('upstream/'+n+'/index.html','utf8').split('<script>')[1].split('</script>')[0];
const c=vm.createContext({localStorage:{getItem:()=>null}});
const inv=script('inventory');vm.runInContext(inv.slice(inv.indexOf('const data='),inv.indexOf('function refreshProgress')),c);
const inventory=JSON.parse(vm.runInContext(`state.date='2026-12-15';state.entries[0].tare=9;state.entries[0].factor=.07;state.entries[0].weight='16';state.entries[0].extra='2';state.entries[32].boxType='without';state.entries[32].lidTare=4.5;state.history=[{date:'2026-12-14',report:'Synthetic fixture — 21 oz Lids: 80 EA',notes:'TEST only'}];JSON.stringify(state)`,c));
const o=vm.createContext({localStorage:{getItem:()=>null}});const order=script('order');vm.runInContext(order.slice(0,order.indexOf('const buildCommit=')),o);
const state=JSON.parse(vm.runInContext(`state.order='2026-12-15';state.mode='tue';state.products[5][2]=700;state.products[5][3][0][1]=700;state.counts=Object.fromEntries(state.products.map(([n])=>[n,{0:'0'}]));state.final={'Hamburger Buns':'3','Hot Dog Buns':'1'};for(const d of range(state.order,schedule().e))state.forecasts[d]={sales:'10000'};state.safety={enabled:true,preferences:{'Ground Beef':{mode:'fixed',value:2}},overrides:{}};state.history=[snapshot('2026-12-15T12:00:00.000Z')];JSON.stringify(state)`,o));
for(const [n,data] of Object.entries({inventory,order:state}))fs.writeFileSync('public/fixtures/'+n+'.json',JSON.stringify(data,null,2)+'\n');
