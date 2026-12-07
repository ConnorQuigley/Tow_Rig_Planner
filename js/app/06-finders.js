// js/app/06-finders.js — ideal-setup finders: best trucks and trailers for the current load.
// ---------- finders ----------
function findTrucks(){const out=$('#fTruckOut');if(!S.find.truck){out.innerHTML='';return}
 const r=S.trailer,cat=S.find.cat,need5=r.type!=='bp';
 let L=TDB.filter(t=>cat==='all'?true:cat==='pickup'?['mid','half','hd','drw'].includes(t.cat):cat==='suvs'?ENCL.has(t.cat)&&t.cat!=='van':cat==='personal'?t.gvwr<=14000&&t.cat!=='com':t.cat===cat).filter(t=>!need5||canFifth(t));
 const tallB=Math.max(0,...S.items.filter(i=>i.zone==='bed').map(i=>itemH(i)*12));
 const res=L.map(t=>{const c=compute({truck:t});const bad=checks(c).filter(x=>x[0]==='bad'&&x[2]==='rating');if(encArea(t)&&+t.cargoh>0&&tallB>+t.cargoh+.5)bad.push(['bad',`Bed cargo is too tall for its ${hIn(t.cargoh)} cargo area.`,'rating']);return{t,c,u:util(c),pass:!bad.length,why:bad[0]?.[1]}});
 const pass=res.filter(x=>x.pass).sort((a,b)=>{const ta=a.u<=.8?0:a.u<=.92?1:2,tb=b.u<=.8?0:b.u<=.92?1:2;return ta-tb||(ta===0?a.t.gvwr-b.t.gvwr:a.u-b.u)});
 const show=pass.slice(0,6);
 out.innerHTML=`<p class="hint" style="margin:0">${pass.length} of ${res.length} vehicles carry this load (${noTr()?'no trailer':fmt(compute().G)+' lb trailer'}, ${fmt(S.cab.n)} aboard, ${fmt(compute().cargoB)} lb in the bed).</p>`+
 (show.length?show.map((x,i)=>card(x.t.model+' · '+x.t.trim,x.t.eng+' · Class '+x.t.cls,x.u,x.c,i===0,'t',x.t.id,SRC[x.t.src])).join(''):`<p>No vehicle in the library passes every rating. Closest:</p>`+res.sort((a,b)=>a.u-b.u).slice(0,3).map(x=>card(x.t.model+' · '+x.t.trim,x.t.eng+' — '+x.why,x.u,x.c,false,'t',x.t.id,SRC[x.t.src])).join(''));
}
function cargoForTrailer(){return S.items.filter(i=>i.zone==='trailer'||(S.find.staged&&i.zone==='stage')).map(i=>({...i}))}
function findTrailers(){const out=$('#fTrailerOut');if(!S.find.trailer){out.innerHTML='';return}
 const cargo=cargoForTrailer();if(!cargo.length){out.innerHTML='<p>Put some cargo on the trailer (or tick “Include staged items”) and the finder will size a trailer for it.</p>';return}
 const W=cargo.reduce((s,i)=>s+i.w,0),area=cargo.reduce((s,i)=>s+i.L*i.W,0),t=S.truck;
 const others=S.items.filter(i=>i.zone==='bed');
 const boat=cargo.some(i=>/boat|pontoon/i.test(i.name)),live=cargo.some(i=>rigKind(i)==='animal'),cats=live?['horse']:['util','enc','car','gn'].concat(boat?['boat']:[]);
 let L=TR.filter(r=>cats.includes(r.cat)&&r.id!=='g24l').filter(r=>!S.find.same||noTr()||r.type===S.trailer.type).filter(r=>r.type==='bp'||canFifth(t));
 const res=[];
 for(const r of L){const items=cargo.map(i=>({...i}));
  const each=items.every(i=>Math.max(i.L,i.W)<=r.len&&Math.min(i.L,i.W)<=r.wid);
  if(!each||area>r.len*r.wid*.92||r.dry+W>r.gvwr){continue}
  if(envOf('trailer',t,r)==='enc'&&+r.ih>0&&items.some(i=>itemH(i)*12>r.ih+.5))continue;// too tall to stand inside
  if(!pack(items,t,r))continue;balanceList(items,t,r);
  const all=items.concat(others.map(i=>({...i})));const c=compute({trailer:r,items:all,noLevel:true});
  const bad=checks(c).filter(x=>x[0]==='bad'&&(x[2]==='rating'||/brakes/.test(x[1])));res.push({r,c,u:util(c),pass:!bad.length,why:bad[0]?.[1],items})}
 const pass=res.filter(x=>x.pass).sort((a,b)=>{const ta=a.u<=.8?0:a.u<=.92?1:2,tb=b.u<=.8?0:b.u<=.92?1:2;return ta-tb||a.r.gvwr-b.r.gvwr||a.r.len-b.r.len||a.u-b.u});
 out.innerHTML=`<p class="hint" style="margin:0">Load to place: ${fmt(W)} lb across ${cargo.length} item${cargo.length>1?'s':''}, longest ${Math.max(...cargo.map(i=>Math.max(i.L,i.W)))} ft. Towing with your ${esc(t.model||'truck')}.</p>`+
 (pass.length?pass.slice(0,6).map((x,i)=>card(x.r.name,`${x.r.len}×${x.r.wid} ft deck · ${x.r.axles} axle${x.r.axles>1?'s':''} · ${x.r.brakes==='none'?'no brakes':x.r.brakes+' brakes'} · ${x.r.src==='rental'?'rental':x.r.brand?esc(x.r.brand)+' spec':x.r.src==='maker'?'maker spec':'typical spec'}`,x.u,x.c,i===0,'r',x.r.id)).join(''):
 res.length?`<p>No trailer passes every rating with this truck. Closest:</p>`+res.sort((a,b)=>a.u-b.u).slice(0,3).map(x=>card(x.r.name,x.why,x.u,x.c,false,'r',x.r.id)).join(''):'<p>Nothing in the trailer library fits this cargo. Try turning off “Keep the current hitch style”.</p>');
 findTrailers.cache=Object.fromEntries(res.map(x=>[x.r.id,x.items]));
}
function card(title,sub,u,c,best,kind,id,src){const[tl,cl]=tier(u);
 return`<div class="rc ${best?'best':''}"><h4>${esc(title)}</h4><span class="pill ${u>1?'bad':cl}">${u>1?'Over':best?tl+' · top pick':tl}</span><p>${esc(sub)}${src?' · '+esc(src):''}</p>
<div class="meta">${c.none?`<span>Payload left ${fmt(c.payCap-c.pay)} lb</span><span>GVWR ${Math.round(c.truck/c.t.gvwr*100)}%</span><span>Bed ${fi(c.g.bedLen)} × ${Math.round(c.g.bedW*12)}"</span>`:`<span>Tow ${Math.round(c.G/c.rate*100)}%</span><span>Payload left ${fmt(c.payCap-c.pay)} lb</span><span>GCW ${Math.round(c.GCW/c.t.gcwr*100)}%</span><span>Tongue ${c.twPct.toFixed(1)}%</span>`}<span>Highest use ${Math.round(u*100)}%</span></div>
<div class="btns" style="grid-column:1/-1;margin-top:2px"><button data-use="${kind}:${id}">Use this ${kind==='t'?'truck':'trailer'}</button></div></div>`}
$('#finder').addEventListener('click',e=>{const b=e.target.closest('[data-use]');if(!b)return;const[k,id]=b.dataset.use.split(':');
 if(k==='t'){setTruck(id)}else{const packed=findTrailers.cache?.[id];setTrailer(id);if(packed){for(const p of packed){const it=S.items.find(i=>i.id===p.id);if(it){it.zone='trailer';it.u=p.u;it.y=p.y;it.L=p.L;it.W=p.W}}normalize();save();render()}}
 openSec($('#plan'));$('#plan').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'center'})});
$('#fTruckOn').onchange=e=>{S.find.truck=e.target.checked;save();findTrucks()};$('#fTrailerOn').onchange=e=>{S.find.trailer=e.target.checked;save();findTrailers()};
$('#fTruckCat').onchange=e=>{S.find.cat=e.target.value;save();findTrucks()};$('#fSameType').onchange=e=>{S.find.same=e.target.checked;save();findTrailers()};$('#fStaged').onchange=e=>{S.find.staged=e.target.checked;save();findTrailers()};

