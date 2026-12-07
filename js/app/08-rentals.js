// js/app/08-rentals.js — truck and trailer rental options and prices.
// ---------- rentals ----------
const KIND={enc:['enc'],util:['util','dump','equip','enc'],dump:['dump','util','equip'],car:['car','equip'],equip:['equip','car','dump'],rv:['rv'],rvfw:['rvfw'],boat:[],dolly:['dolly']};
const kindOf=r=>{const n=(r.name||'').toLowerCase();if(/dump/.test(n))return'dump';if(/tilt|equipment|toy hauler/.test(n))return'equip';return{util:'util',enc:'enc',car:'car',tt:'rv',fw:'rvfw',gn:'equip',boat:'boat'}[r.cat]||(r.type==='bp'?'util':'equip')};
const gm=(q)=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q);
const money=v=>'$'+(Math.round(v*100)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
function rentMiles(){const R=S.rent;if(R.trip==='local')return+R.miles||0;const x=lastStates;return x?Math.round(x.mi*(R.trip==='round'?2:1)):+R.miles||0}
function priceR(o,days){const d=Math.max(.5,days);let base,lab;
 if(o.rv){const n=Math.ceil(d);base=o.day*n*(n>=7?.85:1);lab=`${n} night${n>1?'s':''} × ~${money(o.day)}${n>=7?' − 15% weekly':''}`}
 else if(d<=.5&&o.half){base=o.half;lab='4-hour rate'}
 else if(d>=7&&o.week){const w=Math.floor(d/7),r=Math.ceil(d-w*7);base=w*o.week+Math.min(r*o.day,o.week);lab=`${w} week${w>1?'s':''} × ${money(o.week)}${r?` + ${r} day${r>1?'s':''}`:''}`}
 else{const n=Math.ceil(d);base=n*o.day;lab=`${n} day${n>1?'s':''} × ${money(o.day)}`}
 const prot=S.rent.prot?Math.ceil(d)*15:0;return{total:base+prot,lines:[lab+' = '+money(base)].concat(prot?['Protection ≈ '+money(prot)]:[])}}
function priceK(o,days,miles,towing){const n=Math.ceil(Math.max(.5,days));const L=[];let t=0;
 if(days<=.5&&o.h75){t+=o.h75;L.push('First 75 minutes '+money(o.h75)+' (then 15-minute increments)')}else{t+=n*o.day;L.push(`${n} day${n>1?'s':''} × ${money(o.day)} = ${money(n*o.day)}`)}
 if(o.mi){const m=o.free?Math.max(0,miles-o.free*n):miles;if(m>0){t+=m*o.mi;L.push(`${fmt(m)} mi × ${money(o.mi)}${o.free?` (after ${o.free} free mi/day)`:''} = ${money(m*o.mi)}`)}else if(o.free)L.push(`Miles within ${o.free}/day included`)}else L.push('Unlimited miles');
 if(towing&&o.towFee){t+=n*o.towFee;L.push(`Towing charge ≈ ${money(n*o.towFee)}`)}
 if(S.rent.prot){t+=n*15;L.push('Protection ≈ '+money(n*15))}
 return{total:t,lines:L}}
function locLinks(prov,oneway){const R=S.route,from=(lastStates&&lastStates.a.label)||R.from,to=(lastStates&&lastStates.b.label)||R.to;const q=prov.startsWith('Local')?'trailer rental':prov.split(' /')[0];
 return`<a href="${gm(q+' near '+from)}">Pickup near ${esc(from)}</a>`+(oneway&&to?` · <a href="${gm(q+' near '+to)}">Drop-off near ${esc(to)}</a>`:'')}
function renderRent(){const out=$('#rentOut'),R=S.rent;if(document.activeElement!==$('#rMiles'))$('#rMiles').value=rentMiles();document.querySelectorAll('.rentT').forEach(x=>x.checked=R.truck);document.querySelectorAll('.rentR').forEach(x=>x.checked=R.trailer);
 if(!R.truck&&!R.trailer){out.innerHTML='<p class="strict">Turn on “Rent the tow vehicle”, “Rent the trailer” or both to see matching rentals and prices.</p>';return}
 const c=compute(),days=+R.days||1,miles=rentMiles(),ow=R.trip==='oneway',kind=kindOf(S.trailer),cargo=c.cargoT,items=S.items.filter(i=>i.zone==='trailer'),lmax=items.length?Math.max(...items.map(i=>Math.max(i.L,i.W))):0;
 let h=`<p class="trip" style="font-size:17px">${days} day${days==1?'':'s'} · ${fmt(miles)} rental miles${R.trip!=='local'&&!lastStates?' (plan a route to fill this in)':''} · ${ow?'one way to '+esc(S.route.to):R.trip==='round'?'round trip':'local'}</p><div class="two">`;
 let bestK=null,bestR=null;
 if(R.truck){const fw=!noTr()&&S.trailer.type!=='bp',G=c.G,need=c.pay;const fromU=String(S.trailerP).startsWith('uh');
  const match={mid:'uhpk',half:'uhpk',hd:'ent34',drw:'ent1t',van:'uh15',com:'uh26',cuv:'ent34',msuv:'ent34',bof:'ent34'}[S.truck.cat]||'ent34';
  const L=RK.map(o=>{let st='ok',why=[];
   if(noTr()){}// truck only: towing limits don't matter
   else if(o.tow===0){st='bad';why.push('Not towing capable')}
   else{if(fw){st='bad';why.push('Rental trucks have receiver hitches only; no fifth-wheel or gooseneck')}
    if(G>o.tow){st='bad';why.push(`Trailer ${fmt(G)} lb is over its ${fmt(o.tow)} lb tow limit`)}
    if(o.tows==='penske'||o.tows==='budget'){if(!['car'].includes(kind)||G>o.tow){st='bad';why.push(o.note)}}
    if(o.tows==='uhaul'&&!fromU){if(st==='ok')st='warn';why.push('U-Haul trucks are set up for U-Haul trailers; ask the location before towing your own')}
    if(o.tows==='hd'){if(st==='ok')st='warn';why.push('Hitch is provided only when you rent a Home Depot trailer')}}
   if(need>o.load){st='bad';why.push(`Your people, cargo and tongue (${fmt(need)} lb) exceed its ${fmt(o.load)} lb load limit`)}
   if(ow&&!o.ow){st='bad';why.push('Not offered one way')}
   const p=priceK(o,days,miles,true);return{o,st,why,p,m:o.id===match}}).sort((a,b)=>({ok:0,warn:1,bad:2}[a.st]-{ok:0,warn:1,bad:2}[b.st])||(b.m-a.m)||a.p.total-b.p.total);
  bestK=L.find(x=>x.st==='ok')||L.find(x=>x.st==='warn');
  h+=`<div><h3>Tow vehicle rentals</h3><div class="res">${L.slice(0,7).map(x=>rcard(x,'k',ow)).join('')}</div>${L.length>7?`<details><summary>${L.length-7} more that don't fit</summary><div class="res">${L.slice(7).map(x=>rcard(x,'k',ow)).join('')}</div></details>`:''}</div>`}
 if(R.trailer&&noTr())h+='<div><h3>Trailer rentals</h3><p>No trailer selected. Pick a trailer type in the Trailer menu (or use the trailer finder) to compare trailer rentals.</p></div>';
 else if(R.trailer){const grp=KIND[kind]||[];
  const L=RR.map(o=>{let st='ok',why=[];const exact=o.lib&&o.lib===S.trailerP;
   if(!grp.includes(o.kind)){st='bad';why.push(kind==='boat'?'Boat trailers are rarely rented; ask a local marina or dealer':`Different type (${o.kind}) than your ${kind} trailer`)}
   if(o.kind!=='dolly'&&o.kind!=='rv'){if(cargo>o.load){st='bad';why.push(`Holds ${fmt(o.load)} lb; your load is ${fmt(cargo)} lb`)}if(lmax>o.len+.01&&o.len){st='bad';why.push(`Deck ${o.len} ft is shorter than your ${lmax} ft item`)}}
   const gross=o.empty+(o.rv?0:cargo);if(!R.truck&&gross>rating(S.truck,S.trailer)){if(st==='ok')st='warn';why.push(`About ${fmt(gross)} lb loaded is over your truck's ${fmt(rating(S.truck,S.trailer))} lb rating`)}
   if(o.with){if(st==='ok')st='warn';why.push(`Rented only with a ${o.prov} 16 ft or larger truck`)}
   if(ow&&!o.ow&&!o.rv){if(o.local||o.prov!=='U-Haul'){st=st==='bad'?'bad':'warn';why.push('Usually returned to the same location')}else{st='bad';why.push('Not offered one way')}}
   if(o.note)why.push(o.note);
   const sz=Math.abs((o.len||0)-S.trailer.len)+Math.abs((o.wid||0)-S.trailer.wid);
   return{o,st,why,p:priceR(o,days),m:exact,sz}}).filter(x=>x.st!=='bad'||(KIND[kind]||[]).includes(x.o.kind)).sort((a,b)=>({ok:0,warn:1,bad:2}[a.st]-{ok:0,warn:1,bad:2}[b.st])||(b.m-a.m)||a.sz-b.sz||a.p.total-b.p.total);
  bestR=L.find(x=>x.st==='ok')||L.find(x=>x.st==='warn');
  h+=`<div><h3>Trailer rentals</h3>${L.length?`<div class="res">${L.slice(0,7).map(x=>rcard(x,'r',ow)).join('')}</div>${L.length>7?`<details><summary>${L.length-7} more options</summary><div class="res">${L.slice(7).map(x=>rcard(x,'r',ow)).join('')}</div></details>`:''}`:'<p>No rental trailers of this type in the library. Try a local trailer yard or dealer.</p>'}
  <div class="rc" style="margin-top:10px"><h4>Local rental services</h4><span class="pill">Search</span><p>Independent trailer yards, equipment rental shops and dealers often have larger or specialty trailers (14K dump, gooseneck, enclosed car haulers). Typical local rates: about $50/day for a 12 ft utility, $75–100/day for a 20 ft car hauler or equipment trailer, $100–200/day for a 14 ft dump.</p>
  <div class="meta"><a href="${gm('trailer rental near '+(lastStates?lastStates.a.label:S.route.from))}">Trailer rental near ${esc(lastStates?lastStates.a.label:S.route.from)}</a><a href="${gm('equipment rental near '+(lastStates?lastStates.a.label:S.route.from))}">Equipment rental</a><a href="${gm('Tractor Supply near '+(lastStates?lastStates.a.label:S.route.from))}">Tractor Supply</a><a href="${gm("Lowe's tool rental near "+(lastStates?lastStates.a.label:S.route.from))}">Lowe's</a></div></div></div>`}
 h+='</div>';
 if(bestK||bestR){const tot=(bestK?bestK.p.total:0)+(bestR?bestR.p.total:0);h=`<div class="strict"><b>Lowest-cost setup that works: ${[bestK&&esc(bestK.o.prov+' '+bestK.o.name),bestR&&esc(bestR.o.prov+' '+bestR.o.name)].filter(Boolean).join(' + ')} ≈ ${money(tot)}</b> for ${days} day${days==1?'':'s'}${bestK&&bestK.o.mi?' including estimated mileage':''}. ${ow?'One-way rentals are quoted by route; the figure above uses local rates.':''}</div>`+h}
 out.innerHTML=h}
function rcard(x,k,ow){const o=x.o,lab=x.st==='bad'?'Won\'t work':x.m?(k==='k'?'Closest to your truck':'Exact match'):x.st==='warn'?'Check first':'Fits';const cls=x.st==='bad'?'bad':x.st==='warn'?'warn':'ok';
 const spec=k==='k'?`Tows up to ${o.tow?fmt(o.tow)+' lb':'—'} · carries ${fmt(o.load)} lb`:o.kind==='dolly'?`Front wheels up, ${fmt(o.load)} lb vehicle`:o.rv?'Camper rental':`${o.len}×${o.wid} ft deck · empty ${fmt(o.empty)} lb · holds ${fmt(o.load)} lb`;
 return`<div class="rc ${x.m&&x.st!=='bad'?'best':''}"><h4>${esc(o.prov)} · ${esc(o.name)}</h4><span class="pill ${cls}">${lab}</span>
<p>${spec}${o.est?' · some specs estimated':''}</p>${x.why.length?`<p>${esc(x.why.join('. '))}.</p>`:o.note?`<p>${esc(o.note)}.</p>`:''}
<div class="meta"><b style="font-size:18px">≈ ${money(x.p.total)}</b><span>${esc(x.p.lines.join(' · '))}</span>${ow&&o.ow?'<span>Rough figure: one-way prices are quoted by route and date, and one-way trailers often cost several times the local rate</span>':''}</div>
<div class="meta">${o.url?`<a href="${o.url}">${ow&&o.ow?'Get a one-way quote':'See it on '+esc(o.prov.split(' /')[0])}</a>`:''}${o.url2?`<a href="${o.url2}">RVshare</a>`:''}${locLinks(o.prov,ow&&(o.ow||o.local))}</div>
${o.lib&&x.st!=='bad'?`<div class="btns" style="grid-column:1/-1;margin-top:0"><button data-rlib="${k}:${o.lib}">Use in planner</button></div>`:''}</div>`}
$('#rent').addEventListener('click',e=>{const b=e.target.closest('[data-rlib]');if(!b)return;const[k,id]=b.dataset.rlib.split(':');if(k==='k')setTruck(id);else setTrailer(id);openSec($('#plan'));$('#plan').scrollIntoView({block:'center'})});
document.querySelectorAll('.rentT').forEach(x=>x.onchange=e=>{S.rent.truck=e.target.checked;save();renderRent()});
document.querySelectorAll('.rentR').forEach(x=>x.onchange=e=>{S.rent.trailer=e.target.checked;save();renderRent()});
$('#rDays').oninput=e=>{S.rent.days=Math.max(.5,+e.target.value||1);save();renderRent()};
$('#rTrip').onchange=e=>{S.rent.trip=e.target.value;save();$('#rMiles').value=rentMiles();renderRent()};
$('#rMiles').oninput=e=>{S.rent.miles=Math.max(0,+e.target.value||0);if(S.rent.trip!=='local')S.rent.trip='local',$('#rTrip').value='local';save();renderRent()};
$('#rProt').onchange=e=>{S.rent.prot=e.target.checked;save();renderRent()};

