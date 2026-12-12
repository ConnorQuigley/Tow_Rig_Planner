// js/app/09-rigging-and-checklist.js — tie-downs and rigging (49 CFR 393, WSTDA T-1), the rigging and pre-trip checklists.
// ---------- rigging & tie-downs (49 CFR 393 subpart I, WSTDA T-1) ----------
const isChain=k=>k[0]==='c';
const KINDS={animal:'Live animal',cargo:'Static cargo',veh:'Wheeled vehicle',equip:'Heavy or tracked equipment',pile:'Loose bulk pile'};
function itemH(it){if(+it.H>0)return +it.H;if(it.pile)return Math.max(.3,+it.pile.depth||1);const n=it.name,k=rigKind(it);
 if(k==='veh'){if(/utv|side-by-side|golf/i.test(n))return 6.2;if(/atv|dirt bike|motorcycle|snowmobile|jet ski|pwc/i.test(n))return 3.9;if(/mower/i.test(n))return 3.6;if(/suv|pickup|jeep/i.test(n))return 5.8;if(/boat/i.test(n))return 5.5;return 4.7}
 if(k==='equip')return/excavator/i.test(n)?8.2:/loader|skid/i.test(n)?6.8:6;if(k==='animal')return/pony|goat|sheep|pig|hog|calf|alpaca|llama/i.test(n)?4:/draft|warmblood/i.test(n)?6:5.4;
 if(/refrigerator|fridge/i.test(n))return 5.8;if(/pallet|tote|ibc/i.test(n))return 4;if(/firewood|cord/i.test(n))return 4;if(/hay|bale/i.test(n))return 3;if(/couch|sofa/i.test(n))return 2.8;if(/moving box/i.test(n))return 3.5;
 if(/cooler|tub|bin/i.test(n))return 1.4;if(/generator|compressor/i.test(n))return 2.2;if(/toolbox/i.test(n))return 1.8;if(/water|tank/i.test(n))return 2;if(/saddle|tack/i.test(n))return 2.2;
 return clamp(Math.sqrt(it.L*it.W)*.55,1,4)}
function rigKind(it){const k=S.rig.k[it.id];if(k&&KINDS[k])return k;if(it.pile)return'pile';if(/horse|warmblood|pony|mule|donkey|\bcow\b|steer|cattle|calf|goat|sheep|\bpig\b|hog|alpaca|llama|livestock/i.test(it.name))return'animal';
 if(/excavator|loader|skid|backhoe|dozer|track|tractor|forklift|telehandler|roller|trencher/i.test(it.name))return'equip';
 if(/utv|atv|side-by-side|mower|\bcar\b|suv|pickup|motorcycle|dirt bike|golf|boat|jeep|sedan|snowmobile|vehicle|jet ski|pwc/i.test(it.name))return'veh';return'cargo'}
function envOf(zone,t=S.truck,r=S.trailer){if(zone==='bed')return ENCL.has(t.cat)||t.box?'enc':'open';if(noTr(r))return'';
 return['enc','tt','fw','horse'].includes(r.cat)||/enclosed|cargo trailer|livestock|stock/i.test(r.name)?'enc':'open'}
function sideH(r=S.trailer){if(envOf('trailer')==='enc')return +r.ih>0?r.ih/12:6;if(r.ih!=null&&r.ih!=='')return(+r.ih||0)/12;if(/dump/i.test(r.name))return 2;if(/landscape|high.?side/i.test(r.name))return 2;return r.cat==='util'?1.25:0}
const deckOf=(it,g)=>it.zone==='trailer'?{F:g.boxFront,E:g.boxEnd,h:g.tw/2}:{F:g.bedFront,E:g.bedFront+g.bedLen,h:g.bedW/2};
function effWll(k){const s=STR[k];let w=S.rig.unm&&!isChain(k)?s[3]:s[1];const a=+S.rig.anc;if(a>0)w=Math.min(w,a);return w}
function rigFor(it,g){
 const kind=rigKind(it),env=envOf(it.zone),W=it.w,L=Math.max(it.L,.5),req=W/2,d=dimsOf(it,g),notes=[];
 const r={it,kind,env,W,req,d,notes,n:0,cls:null,f:1,nMin:0,cred:0,blocked:false,lines:[],anchors:[],pos:[]};
 if(kind==='pile'||kind==='animal')return r;
 const heavy=W>=10000,pref=S.rig.pref;let cands,target;
 if(kind==='cargo'){r.f=1;r.blocked=!!d&&d.fE<.6&&(env==='enc'||it.zone==='bed');
  r.nMin=r.blocked?Math.max(1,Math.ceil(L/10)):(L<=5&&W<=1100?1:L<=10?2:2+Math.ceil((L-10)/10));target=r.nMin;
  cands=env==='enc'?(W<=4000?['et','w2','w3','w4']:['w2','w3','w4','c38']):W<=250?['w1','w15','w2','w3','w4']:W<=1000?['w15','w2','w3','w4']:['w2','w3','w4','c38','c12']}
 else if(kind==='veh'&&!heavy){r.f=.5;r.nMin=2;target=4;cands=W<=1000?['w15','w2','w3','w4']:['w2','w3','w4']}
 else{r.f=.5;r.nMin=4;target=4;cands=['c516','c38','c12'];if(!heavy&&kind==='veh')cands=['w2','w3','w4','c516','c38']}
 if(pref!=='auto')cands=[pref];
 for(let i=0;i<cands.length;i++){const k=cands[i],w=effWll(k);if(w<=0)continue;let n=Math.max(target,Math.ceil(req/(w*r.f)));if(r.f<1)n=Math.ceil(n/2)*2;
  if(n<=Math.max(target,4)||i===cands.length-1){r.cls=k;r.n=n;r.cred=n*w*r.f;break}}
 if(!r.cls){notes.push('Unmarked 1" and 1½" straps have no DOT default rating, so they can\'t be counted. Use tagged straps or 2" and wider.');return r}
 rigGeom(r,g);return r}
function rigGeom(r,g){const it=r.it,X=absX(it,g),dk=deckOf(it,g),Xf=X-it.L/2,Xr=X+it.L/2,d=r.d,cl=(x)=>Math.min(Math.max(x,dk.F+.15),dk.E-.15),wf=x=>fi(x-dk.F);
 if(r.kind==='cargo'){const n=r.n,ins=Math.min(1,it.L*.15);
  for(let i=0;i<n;i++){const p=n===1?it.L/2:ins+i*(it.L-2*ins)/(n-1),x=Xf+p;r.lines.push([x,-dk.h,x,dk.h]);r.anchors.push([x,-dk.h],[x,dk.h]);
   r.pos.push(`Strap ${i+1}: over the top ${fi(p)} back from the item's front edge (${wf(x)} from the front wall), anchored on opposite sides`)}}
 else{const c=Math.min(.4,it.W/4),yR=it.y-it.W/2+c,yL=it.y+it.W/2-c,fx=cl(Xf-2),rx=cl(Xr+2),pairs=r.n/2;
  const push=(x0,y0,x1,y1)=>{r.lines.push([x0,y0,x1,y1]);r.anchors.push([x1,y1])};
  push(Xf+c,yR,fx,-dk.h);push(Xf+c,yL,fx,dk.h);push(Xr-c,yR,rx,-dk.h);push(Xr-c,yL,rx,dk.h);
  const how=r.kind==='equip'||isChain(r.cls)?'the machine\'s marked tie-down points':/boat/i.test(it.name)?'the transom eyes (rear) and bow eye (front)':'the frame, axle or designed tie-down points, or wheel straps over the tires';
  r.pos.push(`Front pair: from ${how} at the front corners, forward and outward to anchors on each side about ${wf(fx)} from the front wall`);
  r.pos.push(`Rear pair: from the rear corners, rearward and outward to anchors about ${wf(rx)} from the front wall`);
  for(let p=2;p<pairs;p++){const x=Xf+it.L*(p-1)/(pairs-1);push(x,yR,x,-dk.h);push(x,yL,x,dk.h);r.pos.push(`Extra pair ${p-1}: straight out to each side at ${wf(x)} from the front wall`)}}}
function rigAll(){const g=geo();return S.items.filter(i=>i.zone!=='stage').map(i=>rigFor(i,g))}
function rigLayer(g,vert){if(!S.rig.show)return'';let s='';const R=rigAll();
 for(const z of['trailer','bed']){if(R.some(r=>r.kind==='pile'&&r.it.zone===z&&r.env==='open')){const F=z==='trailer'?g.boxFront:g.bedFront,len=z==='trailer'?S.trailer.len:g.bedLen,h=z==='trailer'?g.tw/2:g.bedW/2;
  s+=`<rect x="${F-.25}" y="${-h-.25}" width="${len+.5}" height="${2*h+.5}" fill="none" stroke="#ff9f1c" stroke-width=".1" stroke-dasharray=".5 .3"/>`+T(F+len/2,h+.0-.5,'Tarp','',.6,vert).replace('<text','<text fill="#ff9f1c" font-weight="700"')}}
 for(const r of R){const ch=r.cls&&isChain(r.cls),col=ch?'#e3e8eb':'#ff9f1c';
  for(const[a,b,c2,d2]of r.lines)s+=`<line x1="${a}" y1="${b}" x2="${c2}" y2="${d2}" stroke="#14181b" stroke-width=".26" stroke-linecap="round"/><line x1="${a}" y1="${b}" x2="${c2}" y2="${d2}" stroke="${col}" stroke-width=".13" stroke-linecap="round" ${ch?'stroke-dasharray=".22 .1"':''}/>`;
  for(const[a,b]of r.anchors)s+=`<rect x="${a-.18}" y="${b-.18}" width=".36" height=".36" fill="${col}" stroke="#14181b" stroke-width=".05"/>`}
 return s}
function tarpFor(zone,piles){const t=S.truck,r=S.trailer,g=geo(),env=envOf(zone);if(env==='enc')return null;
 const len=zone==='trailer'?r.len:g.bedLen,wid=zone==='trailer'?r.wid:g.bedW,sh=zone==='trailer'?sideH(r):(+t.cargoh>0?t.cargoh/12:1.7),dep=Math.max(...piles.map(p=>p.it.pile.depth||1));
 const mound=Math.max(0,dep-sh),need=[len+2*(Math.min(sh,1.5)+.5)+mound,wid+2*(Math.min(sh,1.5)+.5)+mound*2].map(v=>Math.ceil(v));
 const SZ=[[6,8],[8,10],[10,12],[10,16],[12,16],[12,20],[16,20],[16,24],[20,30],[24,36],[30,40]],[a,b]=need.sort((x,y)=>x-y),pick=SZ.find(([x,y])=>x>=a+.5&&y>=b+.5)||SZ[SZ.length-1];
 const names=piles.map(p=>MATS[p.it.pile.m][0]),fine=names.some(n=>/loam|soil|fill|compost|sand|dust|screen|mulch|chip/i.test(n));
 return{zone,sh,dep,need:[a,b],pick,fine,names,flat:sh===0,heaped:dep>sh}}
function rigTotals(R){const m={};for(const r of R)if(r.cls)m[r.cls]=(m[r.cls]||0)+r.n;return m}

const rkKey=(g,i)=>g+'.'+i;
// ---------- custom checks: the user's own items in any section of either checklist, or under "My checks" ----------
// S.cust.check / S.cust.rck: [{id, g, t}] where g is the section index (the list length = My checks); ticks use key 'c-'+id
const CL={check:{base:()=>CHECK,ticks:()=>S.check,key:(g,i)=>ckKey(g,i),list:'#clList',prog:'#clProg'},rck:{base:()=>RCHECK,ticks:()=>S.rck,key:(g,i)=>rkKey(g,i),list:'#rcList',prog:'#rcProg'}};
let clAdd=null;// [kind, g] of the section whose add box is open
// the sections with custom items merged in: [heading, texts, trailer-only flags, tick keys, custom ids]
function clMerged(kind){const base=CL[kind].base(),mine=S.cust[kind]||[];
 return base.concat([['My checks',[],[]]]).map(([h,list,fl],g)=>{const extra=mine.filter(m=>m.g===g||(g===base.length&&!(m.g<base.length)));
  return[h,list.concat(extra.map(m=>m.t)),fl||[],list.map((_,i)=>CL[kind].key(g,i)).concat(extra.map(m=>'c-'+m.id)),list.map(()=>null).concat(extra.map(m=>m.id))]})}
function renderCl(kind){const K=CL[kind],ticks=K.ticks(),none=kind==='check'&&noTr(),M=clMerged(kind);let n=0,d=0;
 const html=M.map(([h,texts,fl,keys,ids],g)=>{const rows=texts.map((x,i)=>{if(none&&fl[i])return'';n++;const on=!!ticks[keys[i]];if(on)d++;
   const box=`<label><input type="checkbox" data-cl="${kind}" data-k="${esc(keys[i])}" ${on?'checked':''}>${esc(x)}${ids[i]?' <span class="cl-mine">Mine</span>':''}</label>`;
   return ids[i]?`<div class="cl-row">${box}<button type="button" class="cl-del" data-cl-del="${kind}" data-id="${ids[i]}" aria-label="Remove the check: ${esc(x)}" title="Remove this check">×</button></div>`:box}).join('');
  const open=clAdd&&clAdd[0]===kind&&clAdd[1]===g,last=g===M.length-1;
  if(!rows&&!last&&!open&&texts.length)return'';// every item hidden (no trailer)
  const add=open?`<form class="cl-addf" data-cl-form="${kind}" data-g="${g}"><input maxlength="140" placeholder="${last?'Your own check':'Add a check to '+esc(h)}" aria-label="New check for ${esc(h)}" required><button class="pri" type="submit">Add</button><button type="button" data-cl-cancel>Cancel</button></form>`
   :`<button type="button" class="cl-add" data-cl-open="${kind}" data-g="${g}">+ Add a check</button>`;
  if(last&&!rows&&!open)return`<section class="cl-my"><h3>${esc(h)}</h3><p class="hint">Add checks of your own, such as items for your rig, your company's rules or a rental counter's list.</p>${add}</section>`;
  return`<section${last?' class="cl-my"':''}><h3>${esc(h)}</h3>${rows}${add}</section>`}).join('');
 $(K.list).innerHTML=html+(none?'<p class="hint">Hitch, safety chain, trailer light, trailer brake and trailer tire checks are hidden while no trailer is selected.</p>':'');
 $(K.prog).innerHTML=`<b>${d} of ${n} checked</b><div class="prog"><div style="width:${n?d/n*100:0}%"></div></div>`;
 if(clAdd&&clAdd[0]===kind){const f=$(K.list).querySelector('.cl-addf input');if(f)f.focus()}}
function renderRigCheck(){renderCl('rck')}
for(const kind of['check','rck']){const el=$(CL[kind].list);
 el.addEventListener('change',e=>{const k=e.target.dataset.k;if(!k||e.target.dataset.cl!==kind)return;CL[kind].ticks()[k]=e.target.checked;save();renderCl(kind)});
 el.addEventListener('click',e=>{const o=e.target.closest('[data-cl-open]'),x=e.target.closest('[data-cl-del]'),c=e.target.closest('[data-cl-cancel]');
  if(o){clAdd=[kind,+o.dataset.g];renderCl(kind)}
  else if(c){clAdd=null;renderCl(kind)}
  else if(x){const id=x.dataset.id;S.cust[kind]=(S.cust[kind]||[]).filter(m=>m.id!==id);delete CL[kind].ticks()['c-'+id];save();renderCl(kind);flash('Check removed')}});
 el.addEventListener('submit',e=>{e.preventDefault();const f=e.target,t=f.querySelector('input').value.trim();if(!t)return;
  (S.cust[kind]=S.cust[kind]||[]).push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),g:+f.dataset.g,t:t.slice(0,140)});
  save();renderCl(kind);flash('Check added')});
 el.addEventListener('keydown',e=>{if(e.key==='Escape'&&clAdd){clAdd=null;renderCl(kind)}})}

function renderRig(){const R=rigAll(),g=geo(),tE=envOf('trailer'),bE=envOf('bed'),t=S.truck,r=S.trailer,hasB=R.some(x=>x.it.zone==='bed');
 const envName=e=>e==='enc'?'enclosed':'open';
 $('#gMode').innerHTML=`<p class="trip">${g.none?'No trailer':`Trailer: <b>${envName(tE)}</b>`}${hasB||g.bedLen>0?` · ${ENCL.has(t.cat)||t.box?'Cargo area':'Truck bed'}: <b>${envName(bE)}</b>`:''}</p>
<div class="two"><div class="card ${tE==='open'||bE==='open'?'on':''}"><h3>Open trailers, flatbeds and pickup beds ${tE==='open'||bE==='open'?'<span class="pill ok">applies</span>':''}</h3><ul class="tight">
<li>Nothing may shift, fall, leak, spill or blow off (49 CFR 393.100). Wind at highway speed lifts light items, so net or tarp anything loose.</li>
<li>Cargo that isn't contained by sides needs downward force of at least 20% of its weight. Over-the-top straps tightened firmly supply it.</li>
<li>A strap that goes over the item to the <b>opposite</b> side counts its full rating. One that goes from the deck to the item, or back to the same side, counts half.</li>
<li>Anchor to stake pockets, D-rings or rub rails, never to fenders, lights, wiring or a tailgate. Pickup bed cleats are often only a few hundred pounds each; check the owner's manual.</li>
<li>Tarp loose bulk material and anything that would be ruined by rain. Over 8½ ft wide needs a permit; over 4 ft past the rear needs a red flag.</li></ul></div>
<div class="card ${tE==='enc'||bE==='enc'?'on':''}"><h3>Enclosed trailers, vans and box trucks ${tE==='enc'||bE==='enc'?'<span class="pill ok">applies</span>':''}</h3><ul class="tight">
<li>Walls stop things falling out, not sliding. In a hard stop an unsecured item hits the front wall or rear door at full speed, so heavy items still get tied down.</li>
<li>Push cargo against the front wall: blocked cargo needs only 1 tie-down per 10 ft of length (393.110).</li>
<li>Use load bars or decking beams in the E-track to stop stacks shifting rearward or tipping.</li>
<li>Wall E-track fittings are usually rated about 1,000 to 1,500 lb each. Tie heavy items to floor D-rings or floor track.</li>
<li>No tarp needed. Shut fuel valves on gas equipment, vent fumes, and never let anyone ride inside.</li></ul></div></div>`;
 if(!R.length){$('#gOut').innerHTML='<p class="hint">Put items on the trailer or in the bed to get a rigging plan.</p>';$('#gTarp').innerHTML='';$('#gShop').innerHTML='';return}
 $('#gOut').innerHTML='<div class="res">'+R.map(x=>{const it=x.it,k=x.kind,cls=x.cls?STR[x.cls]:null,ok=x.cred>=x.req,ch=x.cls&&isChain(x.cls);
  const sel=`<label class="kind">Treat as<select data-rk-kind="${it.id}"><option value="">Auto (${KINDS[rigKind({...it,id:-9})]})</option>${Object.entries(KINDS).filter(([v])=>v!=='pile'||it.pile).map(([v,n])=>`<option value="${v}" ${S.rig.k[it.id]===v?'selected':''}>${n}</option>`).join('')}</select></label>`;
  const where=`${it.zone==='trailer'?'Trailer':ENCL.has(t.cat)||t.box?'Cargo area':'Bed'}, ${envName(x.env)}`;
  if(k==='animal')return`<div class="rc"><h4>${esc(it.name)} · ${fmt(it.w)} lb</h4><span class="pill info">No tie-downs</span><p>${where}. Never strap down a live animal. Load the heaviest horse in the front stall (the driver's side in a straight load), close dividers and butt or chest bars, and tie with a quick-release knot or breakaway tie, short enough that the head can't get over the divider but long enough to lower it to balance. Animals shift on their own, so drive with smooth starts, wide turns and early braking, and stop every 3–4 hours to check water and footing.</p><div class="meta">${sel}</div></div>`;
  if(k==='pile')return`<div class="rc"><h4>${esc(it.name)} · ${fmt(it.w)} lb</h4><span class="pill info">Tarp, no straps</span><p>${where}. Loose material is contained by the sides and held down by a cover, not by straps. See the tarp plan below.</p><div class="meta">${sel}</div></div>`;
  if(!cls)return`<div class="rc"><h4>${esc(it.name)} · ${fmt(it.w)} lb</h4><span class="pill bad">Not enough rating</span><p>${x.notes.join(' ')}</p><div class="meta">${sel}</div></div>`;
  const w=effWll(x.cls),ruleTxt=k==='cargo'?(x.blocked?`Blocked against the front wall: 1 tie-down per 10 ft (393.110), minimum ${x.nMin}.`:`${fi(it.L)} long, ${fmt(it.w)} lb: DOT minimum ${x.nMin} tie-down${x.nMin>1?'s':''} (393.110).`):k==='veh'&&it.w<10000?`Vehicle under 10,000 lb: DOT minimum 2 tie-downs front and rear (393.128); 4 recommended, one at each corner.`:`${it.w>=10000?'Equipment 10,000 lb or more: at least 4 tie-downs, each front and rear corner (393.130).':'Heavy machinery: 4-point chain tie-down is standard practice (393.130 method).'} Lower attachments to the deck and secure them separately.`;
  const down=k==='cargo'&&x.env==='open'?` Downward force needed: ${fmt(it.w*.2)} lb (20%), about ${fmt(it.w*.1/x.n)} lb of tension in each strap.`:'';
  const method=k==='cargo'?(x.env==='enc'?'Straps over or around the item to E-track or D-rings on opposite walls or floor rows.':'Straps over the top, anchored on opposite sides of the deck.'):ch?'Direct chains from each corner tie-down point to deck anchors, crossed or angled outward at roughly 45°.':/boat/i.test(it.name)?'Bow winch strap plus a safety chain at the bow, and two transom straps at the stern.':'Direct straps from each corner pulling forward and rearward, angled outward. Wheel nets or over-the-tire straps let the suspension move without loosening the straps.';
  return`<div class="rc ${ok?'':'bad'}"><h4>${esc(it.name)} · ${fmt(it.w)} lb · ${fi(it.L)} × ${fi(it.W)}</h4><span class="pill ${ok?'ok':'bad'}">${x.n} × ${esc(cls[0])}</span>
<p>${where}. ${ruleTxt} ${method}${down}</p>
<div class="meta"><span>WLL each ${fmt(w)} lb${S.rig.unm&&!ch?' (DOT default, untagged)':''}${+S.rig.anc>0&&+S.rig.anc<(S.rig.unm&&!ch?cls[3]:cls[1])?' (limited by anchors)':''}</span><span>Counts ${x.f<1?'half (direct)':'full (over the top)'}: ${fmt(x.cred)} lb credited</span><span class="${ok?'ok':'bad'}">Needs ≥ ${fmt(x.req)} lb (half the weight)</span></div>
<ul class="pos">${x.pos.map(p=>`<li>${esc(p)}</li>`).join('')}</ul><div class="meta">${sel}</div></div>`}).join('')+'</div>';
 // tarps
 let tp='';for(const z of['trailer','bed']){const P=R.filter(x=>x.kind==='pile'&&x.it.zone===z);const light=R.filter(x=>x.it.zone===z&&x.kind==='cargo'&&x.env==='open'&&(x.W/(x.it.L*x.it.W)<20||/box|couch|sofa|mattress|furniture|chair|table|bag|tub|cardboard/i.test(x.it.name)));
  if(P.length){const T2=tarpFor(z,P);if(!T2){tp+=`<div class="card"><h3>${z==='trailer'?'Trailer':'Cargo area'}: bulk material inside</h3><p>Enclosed, so no tarp is needed. Line the floor with a heavy poly sheet to protect it, keep the pile under the wall height, and remember the floor's point-load rating.</p></div>`;continue}
   tp+=`<div class="card"><h3>${z==='trailer'?'Trailer':'Truck bed'} tarp for ${esc(T2.names.join(', ').toLowerCase())}</h3>
${T2.flat?'<p class="bad"><b>This deck has no sides.</b> Loose material can\'t be legally contained on a flat deck. Use a dump or landscape trailer, or bagged or bulk-bag (super sack) material strapped like cargo.</p>':''}
<div class="bulk-out"><div class="stat"><b>${T2.pick[0]} × ${T2.pick[1]} ft</b><span>Recommended tarp (cut size; finished size runs 3–6 in smaller)</span></div><div class="stat"><b>${T2.need[0]} × ${T2.need[1]} ft</b><span>Minimum coverage incl. sides and tuck</span></div><div class="stat"><b>${T2.heaped?'Heaped':'Below sides'}</b><span>Pile ${fi(T2.dep)} deep vs. about ${fi(T2.sh)} sides</span></div></div>
<ul class="tight"><li><b>Material:</b> ${T2.fine?'solid poly or vinyl, or a fine-weave mesh. Loam, sand, dust, compost and mulch sift or blow through coarse mesh.':'heavy-duty mesh (vinyl-coated polyester). It lets air through so it doesn\'t balloon at speed, and stone won\'t sift through.'}</li>
<li><b>Fastening:</b> bungees or ball bungees every 18–24 in to the rails or stake pockets, plus a strap over the top lengthwise for long runs. Tuck the front edge under or overlap it so the wind can't catch it.</li>
${/dump/i.test(S.trailer.name)&&z==='trailer'?'<li><b>Dump trailers:</b> use the roll-tarp kit and lock its crank or bow so it can\'t unroll.</li>':''}
<li><b>Freeboard:</b> keep the load a few inches below the top of the sides, especially at the edges. Some states, California for one, require about 6 in of freeboard or a cover.</li>
<li><b>Law:</b> federal rules say cargo must not leak, spill, blow or fall (393.100). Most states have their own unsecured-load law that applies to private drivers too, and many cities and transfer stations require a cover.</li></ul></div>`}
  else if(light.length)tp+=`<div class="card"><h3>${z==='trailer'?'Trailer':'Truck bed'}: cover light items</h3><p>${esc(light.map(x=>x.it.name).join(', '))} can catch wind or blow apart on an open deck. Strap them first, then add a cargo net or a tarp held with bungees every 18–24 in. A tarp alone doesn't secure anything.</p></div>`}
 $('#gTarp').innerHTML=tp?`<h3 style="margin-top:22px">Tarps and covers</h3><div class="two">${tp}</div>`:'';
 const tot=rigTotals(R),edge=R.some(x=>x.kind==='cargo'),T3=['trailer','bed'].map(z=>{const P=R.filter(x=>x.kind==='pile'&&x.it.zone===z);return P.length?tarpFor(z,P):null}).filter(Boolean);
 const list=Object.entries(tot).map(([k,n])=>`<li><b>${n} × ${esc(STR[k][0])}</b> (WLL ${fmt(effWll(k))} lb each)</li>`).concat(edge?['<li>Edge or corner protectors for straps that cross sharp edges</li>']:[]).concat(T3.map(x=>`<li>${x.pick[0]} × ${x.pick[1]} ft ${x.fine?'solid or fine-mesh':'mesh'} tarp and about ${Math.ceil(2*(x.pick[0]+x.pick[1])/2)} bungees</li>`)).concat(R.some(x=>x.kind==='veh')?['<li>Wheel chocks for each vehicle</li>']:[]).concat(['<li>One or two spare straps</li>']);
 $('#gShop').innerHTML=`<h3 style="margin-top:22px">What to bring</h3><ul class="tight">${list.join('')}</ul>`}


$('#gPref').innerHTML+=Object.entries(STR).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');
$('#gRef').innerHTML=Object.entries(STR).map(([k,v])=>`<tr><td data-l="Tie-down">${v[0]}</td><td data-l="WLL" class="n">${fmt(v[1])} lb</td><td data-l="Break" class="n">${v[2]?fmt(v[2])+' lb':'—'}</td><td data-l="Untagged" class="n">${isChain(k)?'stamped on chain':v[3]?fmt(v[3])+' lb':'not counted'}</td></tr>`).join('');
$('#gPref').onchange=e=>{S.rig.pref=e.target.value;save();render()};
$('#gAnc').oninput=e=>{S.rig.anc=e.target.value;save();render()};
$('#gUnm').onchange=e=>{S.rig.unm=e.target.checked;save();render()};
$('#gShow').onchange=e=>{S.rig.show=e.target.checked;save();render()};
$('#gOut').addEventListener('change',e=>{const id=e.target.dataset.rkKind;if(id==null)return;if(e.target.value)S.rig.k[id]=e.target.value;else delete S.rig.k[id];save();render()});
$('#rcReset').onclick=()=>{S.rck={};save();renderRigCheck()};
// ---------- checklist ----------
const ckKey=(g,i)=>g+'.'+i;
function renderChecklist(){renderCl('check')}
$('#clReset').onclick=()=>{S.check={};save();renderChecklist()};

