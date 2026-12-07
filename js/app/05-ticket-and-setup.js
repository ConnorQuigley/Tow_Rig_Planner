// js/app/05-ticket-and-setup.js — the weight ticket, truck/trailer pickers and forms, the level gauge, adding items, summary text.
// ---------- ticket ----------
function rowsFor(c){const t=c.t,r=c.r;if(c.none)return[['Steer axle (front)',c.F,t.fawr,'FAWR'],['Drive axle (rear)',c.R,t.rawr,'RAWR'],['Truck gross',c.truck,t.gvwr,'GVWR'],['Payload used',c.pay,c.payCap,'payload']];return[['Trailer, loaded',c.G,r.gvwr,'trailer GVWR'],['Trailer vs tow rating',c.G,c.rate,'tow rating',.8],['Trailer axles',c.Ta,r.axles*r.axcap,'axle rating'],['Steer axle (front)',c.F,t.fawr,'FAWR'],['Drive axle (rear)',c.R,t.rawr,'RAWR'],['Truck gross',c.truck,t.gvwr,'GVWR'],['Payload used',c.pay,c.payCap,'payload'],['Combined rig',c.GCW,t.gcwr,'GCWR']].concat(r.type==='bp'?[['Tongue vs hitch',c.TW,t.tw,'hitch rating']]:[])}
function sideTxt(c){return Math.abs(c.side)<1?'balanced':Math.round(Math.abs(c.side))+'% heavier '+(c.side>0?'right':'left')}
const TKI={
'tw':'Tongue weight is the downward push of the trailer coupler on the hitch ball. Too little (under about 10% of the loaded trailer on a bumper pull) lets the trailer sway; too much overloads the truck\'s rear axle and lifts weight off the steering. Fifth wheels and goosenecks aim for 15–25% pin weight. The gauge shows where yours falls: green is the target band, amber is borderline, red is out of range. Move heavy cargo forward of the trailer axle to raise it, rearward to lower it.',
'Trailer, loaded':'The trailer itself plus everything on it. It must not exceed the trailer\'s GVWR (gross vehicle weight rating) on its VIN plate, usually on the tongue or front left corner.',
'Trailer vs tow rating':'The loaded trailer against the truck maker\'s maximum towing rating for this exact configuration (engine, axle ratio, cab, bed, drivetrain). It turns amber at 80%, a common rule of thumb for margin on hills, wind and braking.',
'Trailer axles':'The part of the trailer\'s weight carried by its own axles: the loaded trailer minus tongue weight. Compared with the combined axle ratings (GAWR). Tire load ratings can be lower than the axles, so check the sidewalls too.',
'Steer axle (front)':'Weight on the truck\'s front tires against the front axle rating (FAWR, door-jamb sticker). A bumper-pull tongue levers the front up, which costs steering and braking grip; a weight-distributing hitch pushes some of that back. A big drop here is as much a warning as an overload.',
'Drive axle (rear)':'Weight on the truck\'s rear tires against the rear axle rating (RAWR). This is the rating most often exceeded, because tongue weight, bed cargo and rear passengers all land here.',
'Truck gross':'Everything sitting on the truck\'s four tires: the truck, people, cab and bed cargo, hitch hardware and tongue weight. Must stay under the truck\'s GVWR on the door-jamb sticker.',
'Payload used':'People, cargo, hitch hardware and tongue weight added to the truck, against its payload capacity (GVWR minus curb weight, or the yellow Tire and Loading sticker). Tongue weight counts as payload, which is why payload often runs out before tow rating does.',
'Combined rig':'Truck plus loaded trailer, all up, against the gross combined weight rating (GCWR). This covers the drivetrain, cooling and brakes working together.',
'Tongue vs hitch':'Tongue weight against the hitch rating. The lowest-rated part of the hitch sets the limit: receiver, ball mount, ball or coupler, and weight-carrying versus weight-distributing ratings differ.',
'level':'Where the trailer sits: the truck\'s ball (or gooseneck ball / fifth-wheel saddle) height after the truck squats under this load, against the height at which this trailer\'s coupler is level. Tow level or slightly nose down: about ½ in low at the coupler is ideal and 1-2 in either way is acceptable. Nose-high takes weight off the tongue and invites sway; nose-low loads the tongue and the front trailer axle. The pitch is folded into the tongue weight above. Measure your own heights: tires, lifts and leveling kits change them.',
'notes':'Front-axle change shows how much weight the tongue lifts off the steering axle and how much a weight-distributing hitch (WDH) restores. Side to side compares the right and left halves of the trailer load; keep it close to balanced so one set of tires and springs isn\'t overloaded and the trailer tracks straight.'};
const tkOpen=new Set();
const iBtn=k=>`<button class="ib" data-tki="${esc(k)}" aria-expanded="${tkOpen.has(k)}" aria-label="What is this?">i</button>`;
const iTxt=k=>tkOpen.has(k)?`<div class="itx">${esc(TKI[k])}</div>`:'';
function renderTicket(c){
 const r=c.r,[lo,hi]=range(r);$('#twBox').hidden=c.none;$('#ntBox').hidden=!c.none;$('#lvBox').hidden=!c.level;if(c.level)$('#lvBox').innerHTML=levelHtml(c);
 if(c.none){const left=c.payCap-c.pay;$('#ntBig').innerHTML=`<span class="${left<0?'bad':''}">${fmt(left)} lb</span>`;$('#ntPct').textContent=`No trailer: truck-only check. ${Math.round(c.pay/c.payCap*100)}% of ${fmt(c.payCap)} lb payload used.`}
 $('#twBig').textContent=fmt(c.TW)+' lb';$('#twInfo').innerHTML=iBtn('tw');$('#twTxt').innerHTML=iTxt('tw');
 const twS=c.twPct<lo||c.twPct>hi+5?'bad':c.twPct>hi?'warn':'ok';
 $('#twPct').innerHTML=`<b class="${twS}">${c.twPct.toFixed(1)}%</b> of ${fmt(c.G)} lb loaded trailer · target ${lo}–${hi}%`;
 const mx=r.type==='bp'?25:35,P=v=>clamp(v/mx*100,0,100);
 $('#gauge').style.background=`linear-gradient(90deg,#e0675e 0 ${P(lo-2)}%,#f2b25c ${P(lo-2)}% ${P(lo)}%,#3fb37f ${P(lo)}% ${P(hi)}%,#f2b25c ${P(hi)}% ${P(hi+5)}%,#e0675e ${P(hi+5)}%)`;
 $('#gauge').innerHTML=`<i style="left:${P(c.twPct)}%"></i><span style="left:${P(lo)}%">${lo}%</span><span style="left:${P(hi)}%">${hi}%</span>`;
 $('#tkType').textContent=c.none?'Truck only':r.type==='bp'?(S.wdh.on?'Bumper pull · WDH':'Bumper pull'):r.type==='fw'?'Fifth wheel':'Gooseneck';
 const col={ok:'#3fb37f',warn:'#f2b25c',bad:'#e0675e'};
 $('#rows').innerHTML=rowsFor(c).map(([n,v,cap,cl,wa])=>{const s=status(v,cap,wa);return`<div class="row"><span>${n} ${iBtn(n)}</span><b class="${s}">${fmt(v)} <span style="color:#5d656b;font-weight:400">/ ${fmt(cap)}</span></b><div class="bar"><div style="width:${clamp(v/cap*100,0,100)}%;background:${col[s]}"></div></div>${iTxt(n)}</div>`}).join('')+
 `<div class="row"><small>${iBtn('notes')} ${c.g.conv?`The tongue lifts ${fmt(c.unloaded)} lb off the steer axle${S.wdh.on?`; the WDH puts back ${fmt(c.unloaded-c.frontLoss)} lb (${S.wdh.f}%)`:''}. `:''}${c.none?'':`Side to side: ${sideTxt(c)}. `}${ENCL.has(c.t.cat)||c.t.box?'Cargo area':'Bed'} cargo ${fmt(c.cargoB)} lb (${fi(c.g.bedLen)} × ${Math.round(c.g.bedW*12)}" floor${c.g.wellW<c.g.bedW-.05?`, ${Math.round(c.g.wellW*12)}" between wheel wells`:''}). Overall height about ${(()=>{const R=rigHeight(c);return hIn(R.h)+(R.what==='cab'||R.what==='box'?'':R.what==='trailer'?' at the trailer':' at '+esc(R.what))})()}.</small>${iTxt('notes')}</div>`;
 const L=checks(c);
 $('#checks').innerHTML=L.length?L.map(([s,m])=>`<li class="${s}"><span>${esc(m)}</span></li>`).join(''):`<li class="ok"><span>${c.none?'Every truck rating is within limits.':'Every rating is within limits and tongue weight is in range.'}</span></li>`;
}

// ---------- pickers & forms ----------
const FT=[['curb','Curb weight','lb'],['gvwr','GVWR','lb'],['gcwr','GCWR','lb'],['tow','Max conventional tow','lb'],['fw','Fifth-wheel / gooseneck tow (0 if none)','lb'],['fawr','Front axle rating (FAWR)','lb'],['rawr','Rear axle rating (RAWR)','lb'],['tw','Hitch / receiver max tongue','lb'],['wb','Wheelbase','in'],['oh','Rear axle to hitch ball','in'],['fp','Curb weight on front axle','%'],['bed','Bed / cargo length','ft'],['bedw','Bed / cargo width, wall to wall','in'],['wellw','Width between wheel wells','in','same as the width on a flat floor'],['bodyw','Body / cab width (no mirrors)','in'],['cabb','Front axle to back of cab','in','box trucks and chassis cabs; 0 = automatic'],['ht','Overall height (unladen)','in','top of the box on box trucks'],['floorh','Load floor height above ground','in','bed floor, cargo floor or deck'],['cargoh','Bed depth / cargo or box interior height','in','0 = open flatbed'],['hitchh','Ball height, unloaded','in','level ground, empty truck: top of a 2-5/16 in ball on a flat (no drop) mount; tires and lifts change it'],['sag','Hitch drop per 1,000 lb of tongue weight','in','without weight distribution']];
const FR=[['len','Deck / box length','ft'],['wid','Deck width','ft'],['tng','Coupler to front of box','ft','negative for fifth-wheel overhang'],['axp','Front of box to axle center','ft'],['axles','Number of axles',''],['axcap','Rating per axle','lb'],['dry','Empty (dry) weight','lb'],['gvwr','Trailer GVWR','lb'],['ep','Empty tongue / pin weight','%'],['dh','Deck / floor height above ground','in'],['ih','Interior height (enclosed) or side height (open)','in','0 = flat deck'],['cplh','Coupler height, trailer level','in','ground to the top of the ball in the coupler; fifth wheel: to the bottom of the pin plate']];
function fld(id,l,u,v,extra,est){return`<label for="${id}">${esc(l)}${u?` <small>(${u})</small>`:''}${est?' <span class="est">est.</span>':''}${extra?`<br><small>${esc(extra)}</small>`:''}<input id="${id}" type="number" step="any" value="${v??0}"></label>`}
function buildForms(){setTimeout(renderMy);
 const t=S.truck,r=S.trailer,est=new Set(t.est||[]);
 $('#fTruck').innerHTML=FT.filter(([k])=>k!=='cabb'||t.box||t.cat==='com'||+t.cabb>0).map(([k,l,u,x])=>fld('t-'+k,l,u,t[k],x,est.has(k))).join('')+`<label class="chk" style="grid-column:1/-1"><input type="checkbox" id="t-drw" ${t.drw?'checked':''}>Dual rear wheels</label>`;
 if(noTr(r)){$('#fTrailer').innerHTML=`<p class="hint" style="grid-column:1/-1;margin:0">No trailer selected, so the truck is planned on its own: tongue weight, trailer ratings, hitch, brake laws and trailer rentals are switched off. Pick a trailer in the Trailer menu at the top (or one of your saved trailers below) to tow one.</p>`}else{
 $('#fTrailer').innerHTML=`<label>Type<select id="r-type"><option value="bp">Bumper pull</option><option value="fw">Fifth wheel</option><option value="gn">Gooseneck</option></select></label><label>Brakes<select id="r-brakes"><option value="none">None</option><option value="electric">Electric</option><option value="surge">Surge (hydraulic)</option><option value="eoh">Electric-over-hydraulic</option></select></label>`+FR.map(([k,l,u,x])=>fld('r-'+k,l,u,r[k],x,(Array.isArray(r.est)?r.est.includes(k):((r.src==='typical'||r.src==='maker')&&['tng','axp','ep'].concat(r.src==='typical'?['dry']:[]).includes(k)||['typical','maker','rental'].includes(r.src)&&(k==='dh'||k==='ih'))))).join('');
 $('#r-type').value=r.type;$('#r-brakes').value=r.brakes;
 if(r.url&&/^https:\/\//.test(r.url))$('#fTrailer').insertAdjacentHTML('beforeend',`<p class="hint tr-src" style="grid-column:1/-1;margin:0">Specs from <a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.brand||'the maker')}'s page</a>${r.basis?` (${esc(r.basis.charAt(0).toLowerCase()+r.basis.slice(1))})`:''}${r.checked?`, checked ${esc(r.checked)}`:''}. Options change weights: the VIN plate wins.</p>`)}
 $('#fCab').innerHTML=fld('c-n','People (incl. driver)','',S.cab.n)+fld('c-avg','Average person weight','lb',S.cab.avg)+fld('c-cargo','Cargo inside the cab','lb',S.cab.cargo)+(noTr(r)?`<p class="hint" style="grid-column:1/-1;margin:0">Hitch hardware and weight distribution apply only when towing.</p>`:fld('c-hw','Hitch hardware weight','lb',S.hw)+`<label class="chk" style="color:var(--ink)"><input type="checkbox" id="c-wdh" ${S.wdh.on?'checked':''}>Weight-distribution hitch</label>`+fld('c-f','WDH front-axle restore','%',S.wdh.f)+hitchFields(r));
 const custT=()=>{if(S.truckP!=='custom'){S.truckP='custom';S.truck.name=(S.truck.name||'Truck')+' (edited)';S.truck.src='custom';truckOpts($('#tSearch').value)}};
 for(const[k]of FT)if($('#t-'+k))$('#t-'+k).oninput=e=>{S.truck[k]=+e.target.value||0;if(k==='bedw'&&S.truck.wellw>S.truck.bedw)S.truck.wellw=S.truck.bedw;custT();normalize();save();render(false);truckInfo()};
 $('#t-wellw').onchange=e=>{if(+e.target.value>S.truck.bedw||!(+e.target.value>0)){S.truck.wellw=S.truck.bedw;e.target.value=S.truck.bedw;save();render(false)}};
 $('#t-drw').onchange=e=>{S.truck.drw=e.target.checked;save();render()};
 if(!noTr(r)){for(const[k]of FR)$('#r-'+k).oninput=e=>{S.trailer[k]=k==='axles'?Math.max(1,Math.min(4,+e.target.value|0)):(+e.target.value||0);if(S.trailerP.startsWith('my-'))S.trailer.dirty=true;else if(S.trailerP!=='custom'){S.trailerP='custom';S.trailer.name+=' (edited)';S.trailer.src='custom';trailerOpts()}normalize();save();render(false);renderMy()};
 $('#r-type').onchange=e=>{S.trailer.type=e.target.value;if(S.trailerP.startsWith('my-'))S.trailer.dirty=true;normalize();save();render();renderMy()};$('#r-brakes').onchange=e=>{S.trailer.brakes=e.target.value;if(S.trailerP.startsWith('my-'))S.trailer.dirty=true;save();render();renderMy()}}
 $('#c-n').oninput=e=>{S.cab.n=Math.max(0,+e.target.value|0);$('#qPeople').value=S.cab.n;save();render(false)};
 $('#c-avg').oninput=e=>{S.cab.avg=+e.target.value||0;save();render(false)};$('#c-cargo').oninput=e=>{S.cab.cargo=+e.target.value||0;save();render(false)};
 if(!noTr(r)){$('#c-hw').oninput=e=>{S.hw=+e.target.value||0;save();render(false)};$('#c-wdh').onchange=e=>{S.wdh.on=e.target.checked;save();render(false)};
 $('#c-f').oninput=e=>{S.wdh.f=clamp(+e.target.value||0,0,100);save();render(false)};
  if($('#c-mount'))$('#c-mount').oninput=e=>{S.hitch.mount=e.target.value===''?null:clamp(+e.target.value||0,-14,14);save();render(false)};
  if($('#c-head'))$('#c-head').oninput=e=>{S.hitch.head=e.target.value===''?null:clamp(+e.target.value||0,0,30);save();render(false)}}
}
// ball mount choice (cab card and the level gauge): recommended drop/rise, standard flat mount, or the user's own
function setHitchMode(m){S.hitch.mode=m;if(m==='custom'&&(S.hitch.mount==null||S.hitch.mount==='')){const lv=compute().level;S.hitch.mount=lv?lv.rec:0}save();buildForms();render(false)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-hmode]');if(b)setHitchMode(b.dataset.hmode)});
function hmodeBtns(){const m=hitchMode();return`<div class="hmode" role="group" aria-label="Ball mount">${[['rec','Recommended','The recommended drop or rise for a level trailer'],['std','No drop','A standard flat mount: the truck\'s stock receiver and ball height'],['custom','My mount','The drop or rise of the mount you have']].map(([k,t,d])=>`<button type="button" data-hmode="${k}" aria-pressed="${m===k}" title="${d}">${t}</button>`).join('')}</div>`}
// category filter buttons under each search box: none pressed = every type; several can be pressed at once
// search words match the start of a word ("ram" finds Ram, not body-on-frame); word lists are cached per model
const hayCache=new WeakMap(),wordsOf=(t,f)=>{let v=hayCache.get(t);if(!v){v=f().split(/[\s,·()/]+/).filter(Boolean);hayCache.set(t,v)}return v};
const CHIP_T={cuv:'Compact SUV',msuv:'Midsize SUV',bof:'Full-size SUV',mid:'Midsize pickup',half:'Half-ton',hd:'3/4-ton',drw:'1-ton',van:'Van',com:'Commercial'};
const CHIP_R={util:'Utility & dump',enc:'Enclosed',car:'Car & equipment',tt:'Travel trailer',horse:'Horse & stock',boat:'Boat',fw:'Fifth wheel',gn:'Gooseneck'};
function chips(box,names,full,on,counts){const el=$(box);if(!el)return;
 el.innerHTML=`<button type="button" data-cat="" aria-pressed="${!on.length}">All</button>`+Object.keys(full).map(k=>`<button type="button" data-cat="${k}" aria-pressed="${on.includes(k)}" title="${esc(full[k])}"${counts[k]?'':' class="none"'}>${esc(names[k]||full[k])} <small>${counts[k]||0}</small></button>`).join('')}
function toggleCat(kind,k){const L=S.filt[kind];S.filt[kind]=!k?[]:L.includes(k)?L.filter(x=>x!==k):L.concat(k);save();kind==='truck'?truckOpts($('#tSearch').value):trailerOpts()}
// hitch setup fields in the cab card: the ball mount actually used (bumper pull), or the gooseneck ball / fifth-wheel
// saddle height above the bed floor
function hitchFields(r){if(r.type==='bp')return`<div class="hitch-mode"><span class="lbl">Ball mount for leveling</span>${hmodeBtns()}</div>${hitchMode()==='custom'?`<label>My ball mount: rise (+) or drop (−) <small>(in)</small><input id="c-mount" type="number" step="0.5" min="-14" max="14" inputmode="decimal" value="${S.hitch.mount??''}"></label>`:''}`;
 return fld('c-head',r.type==='gn'?'Gooseneck ball height above the bed floor':'Fifth-wheel hitch height above the bed floor','in',S.hitch.head??(r.type==='gn'?4.5:16),r.type==='gn'?'top of the ball':'top of the saddle; most hitches adjust about 15-21 in')}
// ---------- the ticket's level gauge ----------
const inch=v=>{const a=Math.abs(v);return(Math.round(a*2)/2).toString().replace(/\.5$/,'½').replace(/^0½/,'½')+' in'};
function mountTxt(v){return v<0?`${inch(-v)} drop`:v>0?`${inch(v)} rise`:'flat (no drop) mount'}
function levelAdvice(lv){const need=lv.exact-(lv.type==='bp'?lv.set:0),r=Math.round(need*2)/2;
 if(lv.type==='bp'){if(lv.mode==='std'){const off=lv.off;return lv.band==='ok'?'With a standard flat mount (no drop or rise) the trailer already sits level.':`With a standard flat mount (no drop or rise) the coupler is ${inch(Math.abs(off))} ${off>0?'high (nose up)':'low (nose down)'}. A <b>${mountTxt(lv.rec)}</b> would level it; choose “Recommended” to plan with that.`}
  if(lv.auto)return`Recommended ball mount: <b>${mountTxt(lv.rec)}</b> (exact ${lv.exact>=0?'+':'−'}${Math.abs(lv.exact).toFixed(1)} in). The gauge assumes it. Choose “No drop” to see the trailer on the truck's stock receiver and ball, or “My mount” to check the one you have.`;
  return lv.band==='ok'?`Your ${mountTxt(lv.set)} keeps it level.`:`Your ${mountTxt(lv.set)} is ${inch(need)} ${need>0?'too low':'too high'}: use a <b>${mountTxt(lv.rec)}</b> instead.`}
 if(Math.abs(r)<.5||lv.band==='ok')return lv.type==='gn'?'The gooseneck height is right.':'The fifth-wheel hitch height is right.';
 return lv.type==='gn'?(r>0?`<b>Lower the gooseneck coupler about ${inch(r)}</b> (or raise the ball) so the trailer sits level.`:`<b>Raise the gooseneck coupler about ${inch(r)}</b> so the trailer sits level.`)
  :(r>0?`<b>Raise the fifth-wheel hitch about ${inch(r)}</b> (or lower the pin box).`:`<b>Lower the fifth-wheel hitch about ${inch(r)}</b> (or raise the pin box).`)}
function levelSvg(lv){// protractor scaled to the trailer: the acceptable band fills about 40% of the dial; green = sweet spot, amber = acceptable
 const Rg=Math.min(8,Math.max(1,Math.ceil(Math.max(Math.abs(lv.deg)*1.15,-lv.okDeg[0]*2.4,lv.okDeg[1]*2.4)))),sc=60/Rg,step=Rg<=2?.5:Rg<=4?1:2;
 const R=96,cx=150,cy=124,pt=(d,r)=>{const a=(Math.max(-Rg,Math.min(Rg,d))*sc-90)*Math.PI/180;return[cx+r*Math.cos(a),cy+r*Math.sin(a)]};
 const arc=(d0,d1,col)=>{const[a,b]=[pt(d0,R),pt(d1,R)];return`<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}A${R} ${R} 0 0 1 ${b[0].toFixed(1)} ${b[1].toFixed(1)}" fill="none" stroke="${col}" stroke-width="14"/>`};
 let s=arc(-Rg,Rg,'#e0533d')+arc(lv.okDeg[0],lv.okDeg[1],'#f0a020')+arc(lv.sweet[0],lv.sweet[1],'#2fbf7a');
 for(let d=-Rg;d<=Rg+1e-9;d+=step){const[a,b]=[pt(d,R+7),pt(d,R-7)],l=pt(d,R+17);s+=`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="#1a1a1a" stroke-width="1"/><text x="${l[0].toFixed(1)}" y="${(l[1]+4).toFixed(1)}" font-size="10" text-anchor="middle" fill="#3a3a3a">${d>0?'+':''}${+d.toFixed(1)}°</text>`}
 const n0=pt(lv.deg,R-30),n=pt(lv.deg,R+4),tilt=Math.max(-25,Math.min(25,lv.deg*sc/2));
 s+=`<line x1="${cx-62}" y1="${cy-19}" x2="${cx+62}" y2="${cy-19}" stroke="#8a8f93" stroke-dasharray="3 3"/>`;
 s+=`<g transform="translate(${cx+8} ${cy-24}) rotate(${tilt.toFixed(2)})"><rect x="-30" y="-17" width="62" height="17" rx="2" fill="#c9d0d5" stroke="#1a1a1a"/><line x1="-30" y1="-4" x2="-50" y2="-4" stroke="#1a1a1a" stroke-width="2.5"/><circle cx="-51" cy="-4" r="2.8" fill="#1a1a1a"/><circle cx="8" cy="0" r="5.5" fill="#1a1a1a"/></g>`;
 s+=`<line x1="${n0[0].toFixed(1)}" y1="${n0[1].toFixed(1)}" x2="${n[0].toFixed(1)}" y2="${n[1].toFixed(1)}" stroke="#1a1a1a" stroke-width="4" stroke-linecap="round"/>`;
 s+=`<text x="${cx-R-8}" y="${cy+16}" font-size="10" fill="#3a3a3a">nose down</text><text x="${cx+R+8}" y="${cy+16}" font-size="10" fill="#3a3a3a" text-anchor="end">nose up</text>`;
 return`<svg viewBox="0 0 300 142" class="lv-svg" role="img" aria-label="Trailer pitch ${lv.deg.toFixed(1)} degrees; sweet spot ${lv.sweet[0].toFixed(1)} to ${lv.sweet[1].toFixed(1)} degrees">${s}</svg>`}
function levelHtml(c){const lv=c.level,cls={ok:'ok',near:'warn',off:'bad'}[lv.band],dir=Math.abs(lv.off)<.25?'Level':lv.off>0?'Nose up':'Nose down';
 const what=lv.type==='bp'?'Ball':lv.type==='gn'?'Gooseneck ball':'Fifth-wheel saddle',cw=lv.type==='fw'?'pin plate':'coupler';
 return`<div class="lv-h"><span>Trailer level ${iBtn('level')}</span><b class="${cls}">${dir} ${Math.abs(lv.deg).toFixed(1)}°</b></div>${iTxt('level')}${lv.type==='bp'?hmodeBtns():''}${levelSvg(lv)}
<p class="lv-t ${cls}">${{ok:'In the sweet spot',near:'Close: within the acceptable range',off:'Out of range'}[lv.band]}: ${Math.abs(lv.off)<.25?`${cw} at level height`:`${cw} ${inch(lv.off)} ${lv.off>=0?'high':'low'}`} at the hitch (sweet spot ${lv.sweet[0].toFixed(1)}° to +${lv.sweet[1].toFixed(1)}°, slightly nose down).</p>
<p class="lv-t">${what} ${lv.base.toFixed(1)} in unloaded${lv.type==='bp'?`, ${lv.mode==='std'?'standard flat mount':mountTxt(lv.set)}`:''}, squats ${lv.drop.toFixed(1)} in under this load → <b>${lv.ball.toFixed(1)} in</b>; the trailer is level with the ${cw} at ${lv.cpl} in.</p>
<p class="lv-t">${levelAdvice(lv)}</p>
${Math.abs(lv.dTW)>=5?`<p class="lv-t">Pitch ${lv.dTW<0?'takes':'adds'} about ${fmt(Math.abs(Math.round(lv.dTW)))} lb ${lv.dTW<0?'off':'to'} the tongue (included above).</p>`:''}
${lv.axl?`<p class="lv-t ${lv.axl.cap&&Math.max(lv.axl.front,lv.axl.rear)>lv.axl.cap?'bad':''}">Trailer axles about ${fmt(Math.round(lv.axl.front))} lb front / ${fmt(Math.round(lv.axl.rear))} lb rear (each rated ${fmt(lv.axl.cap)} lb).</p>`:''}
${lv.rail!=null?`<p class="lv-t ${lv.rail<6?'warn':''}">Bed-rail clearance under the overhang about ${lv.rail.toFixed(1)} in (keep 6 in or more).</p>`:''}`}
function truckOpts(q){q=(q||'').toLowerCase().trim();const words=q.split(/\s+/).filter(Boolean),on=S.filt.truck.filter(k=>CATS[k]);
 const m=t=>{const hw=wordsOf(t,()=>(t.name+' '+CATS[t.cat]+' '+(CHIP_T[t.cat]||'')+' class '+t.cls).toLowerCase());return words.every(w=>hw.some(x=>x.startsWith(w)))};
 const opt=t=>`<option value="${t.id}">${esc(t.model+' · '+t.trim+' · '+t.eng+' · Class '+t.cls)}</option>`,counts={};let n=0;
 let h=Object.keys(CATS).map(k=>{const L=TDB.filter(t=>t.cat===k&&m(t));counts[k]=L.length;if(on.length&&!on.includes(k))return'';n+=L.length;return L.length?`<optgroup label="${CATS[k]} (${L.length})">${L.map(opt).join('')}</optgroup>`:''}).join('');
 const cur=byId(S.truckP),shown=cur&&m(cur)&&(!on.length||on.includes(cur.cat));
 $('#qTruck').innerHTML=(words.length||on.length?`<option disabled value="">${n?`${n} vehicle${n>1?'s':''} match`:'No vehicles match'}</option>`:'')+(cur&&!shown?`<optgroup label="Selected">${opt(cur)}</optgroup>`:'')+h+`<option value="custom">${S.truckP==='custom'?esc(S.truck.name||'Custom'):'Custom (my numbers)'}</option>`;
 $('#qTruck').value=cur?S.truckP:'custom';chips('#tCats',CHIP_T,CATS,on,counts)}
// trailer menu, narrowed by the "Find a trailer" box: every word must match the name, brand, model, type, category,
// size (7x16 / 7×16 / 16 ft) or GVWR; the selected trailer always stays in the list
const trNorm=v=>String(v||'').toLowerCase().replace(/×/g,'x').replace(/(\d)\s*x\s*(\d)/g,'$1x$2').replace(/["”]/g,' in').replace(/\s+/g,' ');
const trHay=t=>trNorm([t.name,t.brand,t.model,TCATS[t.cat],{bp:'bumper pull tag',fw:'fifth wheel 5th wheel',gn:'gooseneck'}[t.type],`${t.wid}x${t.len}`,`${t.len} ft`,t.gvwr,t.axles===1?'single axle':t.axles===2?'tandem':t.axles===3?'triple':''].join(' '));
function trailerOpts(q){if(q==null)q=($('#rSearch')||{}).value||'';const words=trNorm(q).split(' ').filter(Boolean),on=S.filt.trailer.filter(k=>TCATS[k]),mw=t=>{const hw=wordsOf(t,()=>trHay(t));return words.every(w=>hw.some(x=>x.startsWith(w)))},m=t=>mw(t)&&(!on.length||on.includes(t.cat)),counts={};
 const opt=t=>`<option value="${t.id}">${esc(t.name)} · ${fmt(t.gvwr)} lb</option>`;let n=0;
 const groups=Object.keys(TCATS).map(k=>{const L=TR.filter(t=>t.cat===k&&m(t));counts[k]=TR.filter(t=>t.cat===k&&mw(t)).length;n+=L.length;return L.length?`<optgroup label="${TCATS[k]} (${L.length})">${L.map(opt).join('')}</optgroup>`:''}).join('');
 const mine=MY.filter(m);n+=mine.length;const cur=trById(S.trailerP),keep=cur&&S.trailerP!=='none'&&!m(cur)?`<optgroup label="Selected">${opt(cur)}</optgroup>`:'';
 $('#qTrailer').innerHTML=(words.length||on.length?`<option disabled value="">${n?`${n} trailer${n>1?'s':''} match${words.length?` “${esc(q.trim())}”`:''}`:`No trailers match${words.length?` “${esc(q.trim())}”`:''}`}</option>`:'')+`<option value="none">No trailer (truck only)</option>`+keep+groups+(mine.length?`<optgroup label="My saved trailers">${mine.map(opt).join('')}</optgroup>`:'')+`<option value="custom">${S.trailerP==='custom'?esc(S.trailer.name||'Custom'):S.trailerPrev&&S.trailerPrev.P==='custom'?esc(S.trailerPrev.trailer.name||'Custom'):'Custom (my numbers)'}</option>`;
 $('#qTrailer').value=trById(S.trailerP)?S.trailerP:'custom';chips('#rCats',CHIP_R,TCATS,on,counts)}
function truckInfo(){const t=S.truck,src=t.src||'custom',lab={chart:'Manufacturer chart',spec:'Spec listing',approx:'Approximate',custom:'Your numbers'}[src];
 const cls=src==='approx'?'warn':src==='custom'?'':'ok';
 const r=S.trailer,rl=r.brand&&(r.src==='maker'||r.src==='spec')?`${r.brand} ${r.src==='spec'?'spec listing':'published spec'}`:{rental:'U-Haul published spec',typical:'Typical for this size',maker:'Maker spec (one model)',spec:'Spec listing',mine:'Your saved trailer',none:'none (truck only)'}[r.src]||'Your numbers';
 $('#tInfo').innerHTML=`<span class="src">GVWR Class ${vclass(t.gvwr)}${CATS[t.cat]?' · '+CATS[t.cat]:''}</span><span class="src ${cls}">Truck data: ${lab}</span><span class="src">Trailer data: ${rl}${r.url&&r.src!=='custom'?` · <a href="${esc(r.url)}" target="_blank" rel="noopener">source</a>${r.checked?' (checked '+esc(r.checked)+')':''}`:''}</span> ${src==='approx'?'Approximate values are typical for this generation and trim. Check your door sticker before relying on them.':t.est&&t.est.length?'Some fields are estimated; they are marked in the details below.':''}`}
function setTruck(id){const t=byId(id);if(!t)return;S.truck=JSON.parse(JSON.stringify(t));S.truckP=id;normalize();save();buildForms();truckOpts($('#tSearch').value);render();truckInfo()}
function setTrailer(id){
 if(id==='custom'&&S.trailerP==='none'&&S.trailerPrev&&S.trailerPrev.P==='custom')return useTrailer({...S.trailerPrev.trailer},'custom');
 const t=trById(id);if(!t){trailerOpts();return}useTrailer({...t},id)}
function useTrailer(t,id){const was=S.trailerP;
 if(id==='none'&&was!=='none')S.trailerPrev={P:was,trailer:{...S.trailer}};// remembered so an edited custom trailer can come back
 fillTr(t,id);S.trailer=t;S.trailerP=id;
 if(id==='none'){const g=geo();let x=g.x0+1;for(const it of S.items)if(it.zone==='trailer'){place(it,x+it.L/2,10.6,g);x+=it.L+.4}unoverlap();if(sel!=null&&!S.items.some(i=>i.id===sel))sel=null}
 normalize();save();buildForms();trailerOpts();trailerUI();render();truckInfo();renderChecklist();if($('#rOut').innerHTML)renderRoute()}
// switch trailer-only controls on or off
function trailerUI(){const none=noTr();
 ['#addT','#bal','#bAddT','#bMaxT','#fSameType'].forEach(q=>{const el=$(q);if(el)el.disabled=none});
 document.querySelectorAll('.rentR').forEach(x=>{x.disabled=none;x.closest('label')?.classList.toggle('off',none)});
 $('#addT').title=none?'Pick a trailer first':'';$('#bal').title=none?'Auto-balance sets trailer tongue weight; pick a trailer first':'Slide trailer cargo fore or aft to hit the target tongue weight';}
$('#tSearch').oninput=e=>truckOpts(e.target.value);$('#tCats').onclick=e=>{const b=e.target.closest('[data-cat]');if(b)toggleCat('truck',b.dataset.cat)};$('#rCats').onclick=e=>{const b=e.target.closest('[data-cat]');if(b)toggleCat('trailer',b.dataset.cat)};$('#rSearch').oninput=e=>trailerOpts(e.target.value);
$('#qTruck').onchange=e=>setTruck(e.target.value);
$('#qTrailer').onchange=e=>setTrailer(e.target.value);
$('#qPeople').oninput=e=>{S.cab.n=Math.max(0,+e.target.value|0);$('#c-n').value=S.cab.n;save();render(false)};
$('#addSel').innerHTML=ITEMS.map((x,i)=>`<option value="${i}">${esc(x[0])} · ${fmt(x[1])} lb</option>`).join('');
function addItem(z){const[n,w,L,W]=ITEMS[$('#addSel').value],g=geo(),it={id:uid++,name:n,w,L,W,zone:'stage',u:0,y:0};
 if(z==='trailer'){const[,,tg]=range();place(it,g.hitchX+(g.axleX-g.hitchX)*(1-tg/100),0,g)}else place(it,g.bedLen>0?g.bedFront+g.bedLen/2:g.x0+3,0,g);
 S.items.push(it);sel=it.id;save();render()}
$('#addT').onclick=()=>addItem('trailer');$('#addB').onclick=()=>addItem('bed');
$('#bal').onclick=()=>{balanceList(S.items,S.truck,S.trailer);save();render()};
document.querySelector('.ticket').addEventListener('click',e=>{const b=e.target.closest('[data-tki]');if(!b)return;const k=b.dataset.tki;tkOpen.has(k)?tkOpen.delete(k):tkOpen.add(k);renderTicket(compute())});
$('#unov').onclick=()=>{const r=unoverlap();save();render();flash((r.moved?`Moved ${r.moved} item${r.moved>1?'s':''}`+(r.staged?`; ${r.staged} didn't fit and went to staging`:''):'Nothing overlaps on the truck or trailer')+(r.left?`. Staging is full; ${r.left} item${r.left>1?'s':''} still stacked there`:''))};
$('#reset').onclick=()=>{S=sample();sel=null;save();init()};
function summaryText(c){const t=c.t,r=c.r;return`Tow rig summary\nTruck: ${t.name||'Custom'}\n`+(c.none?'Trailer: none (truck only)\n':`Trailer: ${r.name||'Custom'}\nLoaded trailer: ${fmt(c.G)} lb (GVWR ${fmt(r.gvwr)})\nTongue: ${fmt(c.TW)} lb (${c.twPct.toFixed(1)}%)\n`)+rowsFor(c).map(([n,v,cap])=>`${n}: ${fmt(v)} / ${fmt(cap)} lb`).join('\n')+`\nLoad (front edge / right edge from ${'front and right side'}):\n${S.items.filter(i=>i.zone!=='stage').map(i=>{const d=dimsOf(i,geo());return`- ${i.name}, ${fmt(i.w)} lb, ${i.zone}: front ${fi(d.fE)}, right ${fi(d.rE)} (center ${fi(d.fC)} / ${fi(d.rC)})`}).join('\n')}\n`+checks(c).map(x=>'- '+x[1]).join('\n')}
async function copyText(txt,btn,lab){try{await navigator.clipboard.writeText(txt);btn.textContent='Copied'}catch(_){btn.textContent='Copy blocked'}setTimeout(()=>btn.textContent=lab,1600)}
$('#copy').onclick=e=>copyText(summaryText(compute()),e.target,'Copy summary');

