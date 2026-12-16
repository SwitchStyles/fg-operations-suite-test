(async()=>{
 const root=new URL('./',document.querySelector('link[rel=manifest]').href);
 async function refresh(){
   try {
     const v=await (await fetch(new URL('version.json',root),{cache:'no-store'})).json();
     for(const [n,m] of Object.entries(v.modules)){const label=document.getElementById(n+'-version');if(label)label.textContent='Integrated v'+m.version;}
     const d=document.getElementById('diagnostics');if(d){d.replaceChildren();const line=t=>{let p=document.createElement('p');p.textContent=t;d.append(p)};line('Suite v'+v.suiteVersion+' '+v.environment);line('Build '+v.commit);line('Storage schema '+v.storageSchema);for(const [n,m] of Object.entries(v.modules)){line(n+' v'+m.version+' · '+m.commit);line('Upstream status: '+(m.upstreamVersion&&m.upstreamVersion!==m.version?'integration pending':'pinned verified source; live detection runs in GitHub Actions'))}}
   }catch(e){const d=document.getElementById('diagnostics');if(d)d.textContent='Version information unavailable: '+e.message}
 }
 document.getElementById('refresh')?.addEventListener('click',refresh);await refresh();
})();
