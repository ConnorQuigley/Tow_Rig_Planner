// js/app/11-bulk-loads.js — loose loads (gravel, mulch, ...): yards, weights and placement.
// ---------- bulk loads ----------
$('#bMat').innerHTML=MATS.map((m,i)=>`<option value="${i}">${esc(m[0])} · ~${fmt(m[2])} lb/yd³</option>`).join('');
function bulkItem(zone,yd){const B=S.bulk,dens=MATS[B.m][1+(+B.wet)],g=geo(),vol=yd*27;
 const zW=zone==='trailer'?Math.max(1,S.trailer.wid-0.4):Math.max(1,g.bedW-0.4),zL=Math.max(1,zone==='trailer'?S.trailer.len-0.2:g.bedLen-0.2);
 let L=vol/(zW*Math.max(.25,B.depth));L=Math.min(zL,Math.max(.5,Math.round(L*4)/4));const depth=vol/(zW*L);
 return{name:`${yd} yd ${MATS[B.m][0].split(' (')[0].split(' /')[0].toLowerCase()}`,w:Math.round(yd*dens),L,W:Math.round(zW*4)/4,pile:{m:+B.m,wet:+B.wet,yd,depth},zone:'stage',u:0,y:0,id:-1}}
function placeBulk(it,zone,g){if(zone==='trailer'){const tg=range()[2]/100;place(it,clamp(g.hitchX+(g.axleX-g.hitchX)*(1-tg),g.boxFront+it.L/2,g.boxEnd-it.L/2),0,g)}else place(it,g.bedFront+it.L/2+.1,0,g)}
function maxYards(zone){const g=geo();if(zone==='bed'&&g.bedLen<=0||zone==='trailer'&&g.none)return 0;const base=compute(),bad0=checks(base).some(x=>x[0]==='bad'&&x[2]==='rating');if(bad0)return 0;
 let lo=0,hi=40;for(let k=0;k<24;k++){const mid=(lo+hi)/2,it=bulkItem(zone,mid);placeBulk(it,zone,g);const c=compute({items:S.items.concat([it])});
  const ok=it.zone===zone&&!checks(c).some(x=>x[0]==='bad'&&x[2]==='rating')&&it.pile.depth<=Math.max(S.bulk.depth*1.6,2.5);if(ok)lo=mid;else hi=mid}return Math.floor(lo*4)/4}
function limitWhy(zone,yd){const g=geo();if(zone==='bed'&&g.bedLen<=0||zone==='trailer'&&g.none)return'';const base=compute();const b0=checks(base).find(x=>x[0]==='bad'&&x[2]==='rating');if(b0)return'The rig already fails a rating: '+b0[1];
 const it=bulkItem(zone,yd+.25);placeBulk(it,zone,g);const x=checks(compute({items:S.items.concat([it])})).find(x=>x[0]==='bad'&&x[2]==='rating');return x?'Next ¼ yd fails: '+x[1]:it.pile.depth>Math.max(S.bulk.depth*1.6,2.5)?'Limited by space at this pile depth.':''}
function renderBulk(){const B=S.bulk,m=MATS[B.m],dens=m[1+(+B.wet)],w=B.yd*dens,g=geo(),it=bulkItem(g.none?'bed':'trailer',B.yd),mt=maxYards('trailer'),mb=maxYards('bed');
 $('#bOut').innerHTML=`<div class="stat"><span>Weight</span><b>${fmt(w)} lb</b><span>${(w/2000).toFixed(2)} tons at ${fmt(dens)} lb/yd³</span></div>
<div class="stat"><span>Volume</span><b>${fmt(B.yd*27)} ft³</b><span>${B.yd} cubic yard${B.yd==1?'':'s'}</span></div>
<div class="stat"><span>Footprint ${g.none?'in the bed':'on this trailer'}</span><b>${it.L}′ × ${it.W}′</b><span>${it.pile.depth>B.depth+.05?`heaped ${it.pile.depth.toFixed(1)} ft deep: the deck is too short for ${B.depth} ft`:`at ${B.depth} ft deep`}</span></div>
<div class="stat"><span>Most this trailer can take</span>${g.none?'<b>n/a</b><span>No trailer selected</span>':`<b class="${mt>=B.yd?'ok':'bad'}">${mt} yd</b><span>${fmt(mt*dens)} lb within every rating. ${esc(limitWhy('trailer',mt))}</span>`}</div>
<div class="stat"><span>Most the truck bed can take</span><b class="${mb>=B.yd?'ok':'bad'}">${g.bedLen>0?mb+' yd':'n/a'}</b><span>${g.bedLen>0?fmt(mb*dens)+' lb'+(g.none?' with no trailer. ':' with the trailer hitched as loaded. ')+esc(limitWhy('bed',mb)):'no bed or cargo area'}</span></div>`}
function addBulk(zone){const g=geo(),it=bulkItem(zone,S.bulk.yd);it.id=uid++;placeBulk(it,zone,g);S.items.push(it);sel=it.id;if(zone==='trailer')balanceList(S.items,S.truck,S.trailer);save();render();openSec($('#plan'));$('#plan').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'center'})}
$('#bMat').onchange=e=>{S.bulk.m=+e.target.value;save();renderBulk()};$('#bWet').onchange=e=>{S.bulk.wet=+e.target.value;save();renderBulk()};
$('#bYd').oninput=e=>{S.bulk.yd=Math.max(.25,+e.target.value||.25);save();renderBulk()};$('#bDepth').oninput=e=>{S.bulk.depth=Math.max(.25,+e.target.value||1.5);save();renderBulk()};
$('#bAddT').onclick=()=>addBulk('trailer');$('#bAddB').onclick=()=>addBulk('bed');
$('#bMaxT').onclick=()=>{S.bulk.yd=Math.max(.25,maxYards('trailer'));$('#bYd').value=S.bulk.yd;save();renderBulk()};$('#bMaxB').onclick=()=>{S.bulk.yd=Math.max(.25,maxYards('bed'));$('#bYd').value=S.bulk.yd;save();renderBulk()};
