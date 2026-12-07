// js/app/04-load-plan.js — the plan view (SVG), dragging items, the 3D view switch and the selected-item panel.
// ---------- plan view ----------
const svg=$('#plan');
function T(x,y,s,cls,fs,vert){return`<text x="${x}" y="${y}" class="${cls||''}" text-anchor="middle" dominant-baseline="middle" font-size="${fs||.8}" ${vert?`transform="rotate(-90 ${x} ${y})"`:''}>${esc(s)}</text>`}
function itemSvg(it,g,vert){
 const X=absX(it,g),col=it.pile&&it.zone!=='stage'?['#a47a4f','#5c4126','#ffffff']:it.zone==='trailer'?['#ffc81e','#7a5c00','#1a1a1a']:it.zone==='bed'?['#7cc0ff','#1d4f80','#0b1a2a']:['#5f686e','#aab3b9','#ffffff'];
 const acrossLen=vert?it.W:it.L,downLen=vert?it.L:it.W,fs=Math.min(.62,downLen*.28,acrossLen*.3);
 const max=Math.max(3,Math.floor(acrossLen/(fs*.56))),nm=it.name.length>max?it.name.slice(0,max-1)+'…':it.name;
 const off=vert?[fs*.6,0]:[0,fs*.6];
 return`<g class="it" tabindex="0" role="button" aria-label="${esc(it.name)}, ${fmt(it.w)} pounds" data-id="${it.id}" transform="translate(${X} ${it.y})">
<rect x="${-it.L/2}" y="${-it.W/2}" width="${it.L}" height="${it.W}" rx=".25" fill="${col[0]}" stroke="${it.id===sel?'#ffffff':col[1]}" stroke-width="${it.id===sel?.22:.08}" ${it.zone==='stage'?'stroke-dasharray=".3 .2"':''}/>
${T(-off[0],-off[1],nm,'',fs,vert).replace('<text','<text fill="'+col[2]+'"')}${T(off[0],off[1],fmt(it.w)+' lb','',fs,vert).replace('<text','<text font-weight="700" fill="'+col[2]+'"')}</g>`;
}
function dimSvg(it,g,vert){const d=dimsOf(it,g);if(!d)return'';const X=absX(it,g),c='#5fd3ff',sw=.06,x1=d.rf.F,x2=X-it.L/2,yA=it.y,yt=d.rf.R,y2=it.y-it.W/2;
 const lab=(x,y,t)=>T(x,y,t,'',.55,vert).replace('<text','<text fill="'+c+'" font-weight="700" stroke="#14181b" stroke-width=".14" paint-order="stroke"');
 return`<g><line x1="${x1}" y1="${yA}" x2="${x2}" y2="${yA}" stroke="${c}" stroke-width="${sw}" stroke-dasharray=".25 .15"/><line x1="${x1}" y1="${yA-.3}" x2="${x1}" y2="${yA+.3}" stroke="${c}" stroke-width=".1"/>
<line x1="${X}" y1="${yt}" x2="${X}" y2="${y2}" stroke="${c}" stroke-width="${sw}" stroke-dasharray=".25 .15"/><line x1="${X-.3}" y1="${yt}" x2="${X+.3}" y2="${yt}" stroke="${c}" stroke-width=".1"/>
<path d="M${X-.35} ${it.y}h.7M${X} ${it.y-.35}v.7" stroke="${c}" stroke-width=".1"/>${lab(x1+Math.max(d.fE,0)/2+(d.fE<1.4?.9:0),yA-.45,fi(d.fE))}${lab(X,yt-.45,fi(d.rE))}</g>`}
const dimLayer=(g,vert)=>S.items.filter(it=>it.zone!=='stage'&&(S.showDims||it.id===sel)).map(it=>dimSvg(it,g,vert)).join('');
function overlay(c,vert){if(c.none)return'';
 const g=c.g,[lo,hi]=range(c.r),s=c.twPct<lo||c.twPct>hi+5?'#ff6b5e':c.twPct>hi?'#ffa94d':'#3fcf8e',top=-g.tw/2;
 return`<line x1="${c.cgX}" x2="${c.cgX}" y1="${top}" y2="${-top}" stroke="${s}" stroke-width=".16"/><path d="M${c.cgX-.6} ${top-1.1}h1.2l-.6 .9z" fill="${s}"/>${T(c.cgX,top-1.75,vert?'CG':'Trailer CG','lb',.7,vert)}`;
}
function planInner(c,vert){
 const g=c.g,t=c.t,r=c.r,[lo,hi]=range(r);
 const wheel=(x,y,l=2.5,h=.85)=>`<rect x="${x-l/2}" y="${y-h/2}" width="${l}" height="${h}" rx=".25" fill="#0d0f10" stroke="#555" stroke-width=".05"/>`;
 // decorative road markings: solid edge line on the passenger side, dashed lane line on the driver side
 let s=`<g pointer-events="none" aria-hidden="true"><rect x="${g.x0}" y="${g.y0+.3}" width="${g.x1-g.x0}" height=".16" fill="#e9ecee" fill-opacity=".55" data-road="1"/>`;
 const lbX=vert&&!g.none?[g.hitchX+c.axU*(1-(hi+lo)/200),g.axleX+.2]:[];// vertical view: keep dashes clear of the Target CG / Axle labels
 for(let x=g.x0+.6;x<g.x1;x+=6)if(!lbX.some(v=>v>x-.7&&v<x+3.7))s+=`<rect x="${x}" y="6.45" width="${Math.min(3,g.x1-x)}" height=".2" fill="#e9ecee" fill-opacity=".55" data-road="1"/>`;
 s+=`</g><rect x="${g.x0+.2}" y="7.4" width="${g.x1-g.x0-.4}" height="${g.y1-7.6}" rx=".4" fill="none" stroke="#59626a" stroke-width=".07" stroke-dasharray=".35 .25"/>`;
 s+=vert?T(g.x0+.9,10.6,'Staging (not counted)','lb',.65,vert):`<text x="${g.x0+.6}" y="8.05" class="lb" font-size=".7">Staging area: not counted. Drag items onto the ${g.none?'truck':'trailer or into the bed'}.</text>`;
 // tow vehicle, drawn to scale from its body, bed and wheel-well widths
 const box=!!t.box&&g.bedLen>0,encl=ENCL.has(t.cat)&&!box,cabBack=+t.cabb>0?t.cabb/12:null;
 const split=box||(!!cabBack&&!encl&&g.bedLen>0);// box trucks and chassis cabs: separate cab and body
 const hb=split?g.bodyW/2:Math.max(g.bodyW/2,encl?0:g.bedW/2+.25),th=hb+.15;
 s+=wheel(0,-th)+wheel(0,th)+wheel(g.WB,-th)+wheel(g.WB,th);
 if(t.drw)s+=wheel(g.WB,-th-.9)+wheel(g.WB,th+.9);
 let cabF,cabB;
 if(split){// box truck or chassis cab: the cab and the box / deck are separate bodies on one frame
  cabB=cabBack??Math.max(1.5,g.bedFront-.35);cabF=t.coe?g.truckFront+.35:Math.max(g.truckFront+2.2,cabB-4.4);
  s+=`<rect x="${cabB-.4}" y="-1.4" width="${g.tail-cabB+.2}" height="2.8" fill="#4a5258"/>`;// frame rails
  s+=`<rect x="${g.truckFront}" y="${-hb}" width="${cabB-g.truckFront}" height="${2*hb}" rx=".8" fill="#e6eaed" stroke="#9aa4ab" stroke-width=".06"/>`;
 }else{
  s+=`<rect x="${g.truckFront}" y="${-hb}" width="${g.tail+.35-g.truckFront}" height="${2*hb}" rx="1" fill="#e6eaed" stroke="#9aa4ab" stroke-width=".06"/>`;
  cabB=g.bedLen>0&&!encl?Math.min(cabBack??Infinity,g.bedFront-.25):g.tail-1;cabF=cabBack&&!encl?Math.max(.6,cabB-4.5):2.1;
 }
 s+=`<rect x="${cabF}" y="${-hb+.4}" width="${Math.max(1,cabB-cabF-.15)}" height="${2*hb-.8}" rx=".4" fill="#cfd5da"/><rect x="${cabF}" y="${-hb+.6}" width=".9" height="${2*hb-1.2}" rx=".2" fill="#59656d"/>`;
 if(split){const bw=g.bedW+(box?4:2)/12,x0=g.bedFront-(box?.17:.08),x1=g.tail+(box?.25:.1);// box walls or deck rails, then the cargo floor inside
  s+=`<rect x="${x0}" y="${-bw/2}" width="${x1-x0}" height="${bw}" rx=".15" fill="${box?'#e6eaed':'#7b858c'}" stroke="#9aa4ab" stroke-width=".06"/>`}
 if(g.bedLen>0){s+=`<rect x="${g.bedFront}" y="${-g.bedW/2}" width="${g.bedLen}" height="${g.bedW}" fill="#384046" stroke="#22282c" stroke-width=".06"/>`;
  if(box&&g.bedFront<cabB-.3)s+=`<rect x="${g.bedFront}" y="${-g.bedW/2}" width="${cabB-g.bedFront}" height="${g.bedW}" fill="#4f5a61" stroke="#22282c" stroke-width=".06"/>`+T((g.bedFront+cabB)/2,g.bedW/2-.55,'Over cab','lb',.5,vert);// "attic" above the cab
  if(g.wellW<g.bedW-.05){const a=Math.max(g.bedFront,g.wellX[0]),b=Math.min(g.tail,g.wellX[1]),d=(g.bedW-g.wellW)/2;// wheel wells over the rear axle
   if(b>a)s+=[-1,1].map(k=>`<rect x="${a}" y="${k<0?-g.bedW/2:g.wellW/2}" width="${b-a}" height="${d}" rx=".2" fill="#232a2e" stroke="#59626a" stroke-width=".05"/>`).join('')}
  s+=T(g.bedFront+g.bedLen/2,-g.bedW/2+.55,encl?'Cargo':box?'Box':'Bed','lb',.6,vert)}
 {const ce=g.bedLen>0?Math.min(cabB,g.bedFront-(split?.2:0)):cabB;if(ce-cabF>=3.4)s+=T((cabF+.9+ce)/2,0,S.cab.n+' aboard','',.7,vert).replace('<text','<text fill="#2b3236"')}
 if(g.none){if(g.hitchX>g.tail+.6)s+=`<rect x="${g.tail+.3}" y="-.2" width="${g.hitchX-g.tail-.5}" height=".4" fill="#9aa4ab"/>`;// empty receiver
  s+=`<g id="ov"></g>`;for(const it of S.items)s+=itemSvg(it,g,vert);s+=`<g id="rg">${rigLayer(g,vert)}</g><g id="dm">${dimLayer(g,vert)}</g>`;
  return`<style>.lb{fill:#c4ccd1;font-family:Overpass,Arial,sans-serif}text{font-family:Overpass,Arial,sans-serif}</style><g id="world" ${vert?'transform="matrix(0 1 -1 0 0 0)"':''}>${s}</g>`}
 if(g.conv)s+=`<rect x="${g.tail+.3}" y="-.25" width="${g.hitchX-g.tail-.3}" height=".5" fill="#9aa4ab"/><circle cx="${g.hitchX}" cy="0" r=".38" fill="#c9d0d5" stroke="#222" stroke-width=".06"/>`;
 else s+=`<circle cx="${g.hitchX}" cy="0" r=".8" fill="#9aa4ab" stroke="#222" stroke-width=".06"/>`;
 const ax=[];for(let i=0;i<r.axles;i++)ax.push(g.axleX+(i-(r.axles-1)/2)*2.9);
 for(const a of ax)s+=wheel(a,-g.tw/2-.1,2.3,.8)+wheel(a,g.tw/2+.1,2.3,.8);
 if(r.type==='bp')s+=`<path d="M${g.hitchX} 0L${g.boxFront} ${-g.tw/2+.5}M${g.hitchX} 0L${g.boxFront} ${g.tw/2-.5}" stroke="#c9d0d5" stroke-width=".3" fill="none"/>`;
 if(r.type==='gn')s+=`<rect x="${g.hitchX-.6}" y="-1.4" width="${g.boxFront-g.hitchX+.6}" height="2.8" fill="#aeb7bd"/>`;
 s+=`<rect x="${g.boxFront}" y="${-g.tw/2}" width="${r.len}" height="${r.wid}" fill="#f4f6f7" fill-opacity="${r.type==='fw'?.88:1}" stroke="#ffffff" stroke-width=".1"/>`;
 for(let x=2;x<r.len;x+=2)s+=`<line x1="${g.boxFront+x}" x2="${g.boxFront+x}" y1="${-g.tw/2}" y2="${g.tw/2}" stroke="#dde2e5" stroke-width=".04"/>`;
 const b1=g.hitchX+c.axU*(1-hi/100),b2=g.hitchX+c.axU*(1-lo/100);
 s+=`<rect x="${b1}" y="${-g.tw/2}" width="${b2-b1}" height="${r.wid}" fill="#2fbf7a" fill-opacity=".22"/>`;
 s+=`<line x1="${g.axleX}" x2="${g.axleX}" y1="${-g.tw/2}" y2="${g.tw/2}" stroke="#7b858c" stroke-width=".08" stroke-dasharray=".4 .25"/>`;
 const endT=(x,y,str)=>T(x,y,str,'lb',.62,vert).replace('text-anchor="middle"','text-anchor="end"');
 s+=vert?endT((b1+b2)/2,g.tw/2+.75,'Target CG')+endT(g.axleX+.2,g.tw/2+.75,'Axle'):T((b1+b2)/2,g.tw/2+1.35,'Target CG','lb',.65)+T(g.axleX+1.6,g.tw/2+1.35,'Axle','lb',.65);
 s+=T(g.hitchX,(r.type==='bp'?-1.2:-1.7),r.type==='bp'?'Ball':'Pin','lb',.6,vert);
 s+=`<g id="ov">${overlay(c,vert)}</g>`;
 for(const it of S.items)s+=itemSvg(it,g,vert);
 s+=`<g id="rg">${rigLayer(g,vert)}</g>`;
 s+=`<g id="dm">${dimLayer(g,vert)}</g>`;
 return`<style>.lb{fill:#c4ccd1;font-family:Overpass,Arial,sans-serif}text{font-family:Overpass,Arial,sans-serif}</style><g id="world" ${vert?'transform="matrix(0 1 -1 0 0 0)"':''}>${s}</g>`;
}
const vbox=(g,vert)=>vert?[-g.y1,g.x0,g.y1-g.y0,g.x1-g.x0]:[g.x0,g.y0,g.x1-g.x0,g.y1-g.y0];
function renderPlan(c){const w=svg.clientWidth||svg.parentNode.clientWidth;V=w<600;svg.setAttribute('viewBox',vbox(c.g,V).join(' '));svg.innerHTML=planInner(c,V)}
function pt(e){const w=$('#world'),p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(w.getScreenCTM().inverse())}
let drag=null;
// phones: the plan itself scrolls the page (touch-action: pan-y), so a touch that starts on an item must claim the gesture
svg.addEventListener('touchstart',e=>{if(e.target.closest&&e.target.closest('.it'))e.preventDefault()},{passive:false});
svg.addEventListener('click',e=>{if(!e.target.closest('.it')&&sel!==null){sel=null;render()}});
svg.addEventListener('pointerdown',e=>{
 const el=e.target.closest('.it');if(!el)return;
 const it=S.items.find(i=>i.id==el.dataset.id),g=geo(),p=pt(e);sel=it.id;
 svg.querySelectorAll('.it rect').forEach(r=>r.setAttribute('stroke-width','.08'));
 drag={it,el,g,dx:p.x-absX(it,g),dy:p.y-it.y};el.parentNode.appendChild(el);
 try{el.setPointerCapture(e.pointerId)}catch(_){}
 el.querySelector('rect').setAttribute('stroke','#fff');el.querySelector('rect').setAttribute('stroke-width','.22');e.preventDefault();renderSel();
});
svg.addEventListener('pointermove',e=>{if(!drag)return;const p=pt(e),{it,g}=drag;place(it,snap(p.x-drag.dx),snap(p.y-drag.dy),g);
 drag.el.setAttribute('transform',`translate(${absX(it,g)} ${it.y})`);const c=compute();$('#ov').innerHTML=overlay(c,V);$('#dm').innerHTML=dimLayer(g,V);renderTicket(c)});
const end=()=>{if(!drag)return;drag=null;save();render()};
// 3D view: the same plan as a three.js scene (js/plan3d.js); three.js itself loads the first time it opens
const VIEW_KEY='towplanner-view';
const p3=window.TowPlan3D?TowPlan3D($('#plan3d'),{
 state:()=>({S,c:compute(),sel}),geo,place,absX,snap,itemH,range:()=>range(),fmt,encl:t=>ENCL.has(t.cat)&&!t.box,env:z=>envOf(z),sideH:()=>sideH(),
 select:id=>{sel=id;renderSel();p3.update()},moved:()=>{const c=compute();renderTicket(c);if(sel!=null)renderSel()},dropped:()=>{save();render()}}):null;
async function setView(three){
 if(three&&!gate('3d'))return;
 if(three&&!p3)three=false;$('#v2d').setAttribute('aria-pressed',!three);$('#v3d').setAttribute('aria-pressed',three);
 svg.hidden=three;$('#planWrap').hidden=three;p3on=three;$('#showDimsWrap').hidden=three;
 if(three){if(!await p3.show()){p3on=false;svg.hidden=false;$('#v2d').setAttribute('aria-pressed',true);$('#v3d').setAttribute('aria-pressed',false);$('#showDimsWrap').hidden=false;$('#plan3d').hidden=false;$('#plan3d .p3-bar').hidden=true;return}$('#plan3d .p3-bar').hidden=false}
 else{p3&&p3.hide();render()}
 try{localStorage.setItem(VIEW_KEY,three?'3d':'2d')}catch(e){}}
$('#v2d').onclick=()=>setView(false);$('#v3d').onclick=()=>setView(true);
svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
svg.addEventListener('keydown',e=>{const el=e.target.closest('.it');if(!el)return;const it=S.items.find(i=>i.id==el.dataset.id),g=geo();
 const k={ArrowRight:V?[0,-1]:[1,0],ArrowLeft:V?[0,1]:[-1,0],ArrowDown:V?[1,0]:[0,1],ArrowUp:V?[-1,0]:[0,-1]}[e.key];if(!k)return;e.preventDefault();sel=it.id;
 place(it,absX(it,g)+k[0]*.5,it.y+k[1]*.5,g);save();render();svg.querySelector(`.it[data-id="${it.id}"]`)?.focus()});

function renderSel(){
 const it=S.items.find(i=>i.id===sel),box=$('#sel');
 if(!it){box.innerHTML='Tap or drag any item to move it. Select one to edit its weight, size or remove it. Arrow keys nudge a focused item 6 in.';return}
 const where={trailer:'In trailer',bed:'In truck bed',stage:'Staged, not counted'}[it.zone];
 box.innerHTML=`<div class="grid"><label>Name<input id="sName" value="${esc(it.name)}"></label><label>Weight (lb)<input id="sW" type="number" min="0" step="10" value="${it.w}"></label><label>Length (ft)<input id="sL" type="number" min=".5" step=".5" value="${it.L}"></label><label>Width (ft)<input id="sWd" type="number" min=".5" step=".5" value="${it.W}"></label><label>Height (ft) <small>for the 3D view</small><input id="sH" type="number" min=".25" step=".25" value="${+it.H>0?it.H:''}" placeholder="${it.pile?'':'≈ '+(Math.round(itemH(it)*4)/4)}" ${it.pile?'disabled title="Set by the pile depth"':''}></label></div>
${(()=>{const d=dimsOf(it,geo());if(!d)return'';const lb=d.rf.lab;return`<div class="dimrow"><div>Front edge from ${lb} front: <b>${fi(d.fE)}</b></div><div>Center from ${lb} front: <b>${fi(d.fC)}</b></div><div>Right edge from ${lb} right side: <b>${fi(d.rE)}</b></div><div>Center from ${lb} right side: <b>${fi(d.rC)}</b></div></div>
<div class="grid" style="margin-top:8px"><label>Place front edge at (ft from front)<input id="sFE" type="number" step="0.25" value="${(Math.round(d.fE*100)/100)}"></label><label>Place right edge at (ft from right side)<input id="sRE" type="number" step="0.25" value="${(Math.round(d.rE*100)/100)}"></label></div>`})()}
${it.pile?`<p class="hint" style="color:#aab3b9">${it.pile.yd} cubic yd of ${esc(MATS[it.pile.m][0].toLowerCase())}, spread about ${it.pile.depth.toFixed(1)} ft deep.</p>`:''}
<div class="btns"><span style="flex:1 1 140px">${where}</span><button id="sRot">Rotate</button><button id="sDup">Duplicate</button><button id="sStage">Unload</button><button id="sDel">Remove</button></div>`;
 const upd=(k,v)=>{it[k]=v;const g=geo();place(it,absX(it,g),it.y,g);save();render(false)};
 $('#sName').oninput=e=>upd('name',e.target.value.slice(0,40));
 $('#sH').oninput=e=>{const v=+e.target.value;if(v>0)it.H=Math.min(20,v);else delete it.H;save();render(false)};
 if($('#sFE')){$('#sFE').onchange=e=>{const g=geo(),rf=refs(it,g);place(it,rf.F+(+e.target.value||0)+it.L/2,it.y,g);save();render()};
  $('#sRE').onchange=e=>{const g=geo(),rf=refs(it,g);place(it,absX(it,g),rf.R+(+e.target.value||0)+it.W/2,g);save();render()}}
 $('#sW').oninput=e=>upd('w',Math.max(0,+e.target.value||0));
 $('#sL').onchange=e=>upd('L',Math.max(.5,+e.target.value||1));$('#sWd').onchange=e=>upd('W',Math.max(.5,+e.target.value||1));
 $('#sRot').onclick=()=>{[it.L,it.W]=[it.W,it.L];const g=geo();place(it,absX(it,g),it.y,g);save();render()};
 $('#sDup').onclick=()=>{const n={...it,id:uid++},g=geo();place(n,g.x0+n.L/2+1+Math.random()*8,10.6,g);S.items.push(n);sel=n.id;save();render()};
 $('#sStage').onclick=()=>{const g=geo();place(it,g.x0+it.L/2+1+Math.random()*10,10.6,g);save();render()};
 $('#sDel').onclick=()=>{S.items=S.items.filter(i=>i!==it);sel=null;save();render()};
}

