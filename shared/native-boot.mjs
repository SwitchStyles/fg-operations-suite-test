import {createStorage,encodeBackup} from './native-storage.mjs';
const descriptor=(await import(new URL('module.mjs',location.href))).default;
const logic=await import(new URL('calculator.mjs',location.href));
const el=id=>document.getElementById(id),status=t=>el('module-status').textContent=t;
const download=(data,name)=>{const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
const environment=document.querySelector('[data-environment]').dataset.environment;
try{
 const db=await createStorage(descriptor,{...logic,environment});window.suiteStorage=db;
 const render=()=>{const v=db.data;el('quantity').value=v.quantity;el('multiplier').value=v.multiplier;el('result').value=logic.calculate(v)};
 const recovery=async()=>{el('recover').hidden=!(await db.recovery())};
 el('module-version').textContent='Integrated v'+descriptor.version;
 render();await recovery();el('suite-storage-status').textContent='Saved on this device';
 for(const id of ['quantity','multiplier'])el(id).addEventListener('input',async()=>{
  try{const v=logic.validate({quantity:el('quantity').valueAsNumber,multiplier:el('multiplier').valueAsNumber});el('result').value=logic.calculate(v);el('suite-storage-status').textContent='Saving…';await db.save(v);el('suite-storage-status').textContent='Saved on this device';status('')}
  catch(e){status('Not saved: '+e.message)}
 });
 el('export').onclick=async()=>{try{await db.flush();download(db.backup(),descriptor.id+'-synthetic.json')}catch(e){status(e.message)}};
 el('restore').onchange=async()=>{try{const file=el('restore').files[0];if(!file)return;if(file.size>100000)throw Error('Backup too large');const backup=JSON.parse(await file.text());if(!confirm('Replace synthetic module data? A recovery snapshot will be retained.'))return;await db.restore(backup);render();await recovery();status('Backup restored.')}catch(e){status('Backup rejected: '+e.message)}finally{el('restore').value=''}};
 el('recover').onclick=async()=>download(encodeBackup(descriptor,(await db.recovery()).data,logic.validate),descriptor.id+'-pre-import.json');
 document.addEventListener('click',async e=>{const a=e.target.closest('a[data-suite-nav]');if(!a)return;e.preventDefault();try{await db.flush();location.href=a.href}catch(err){status('Navigation deferred: '+err.message)}});
 window.addEventListener('beforeunload',e=>{if(db.pending){e.preventDefault();e.returnValue=''}});
 window.suiteModuleReady=true;
}catch(e){el('suite-storage-status').textContent='Storage unavailable: '+e.message;document.querySelector('main').inert=true}
