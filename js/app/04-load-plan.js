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
// The plan is a top-view drawing to scale (1 unit = 1 ft), drawn like an engineering sheet: outline vehicles with
// glass, mirrors and lights, hidden lines (dashed) for what's under a roof or deck, axle centre lines, a dimension
// chain, a scale bar and a title block. PV holds the colours on the asphalt background and on paper (PDF).
const PV={
 s:{body:'#dfe4e8',bodyS:'#8e989f',roof:'#cdd4d9',glass:'#33434e',tire:'#111416',tread:'#3a4046',bed:'#3b444a',bedS:'#20262a',deck:'#eef1f3',wood:'#dccaa6',woodL:'#b59f76',
  steel:'#a3adb4',steelD:'#69737a',wall:'#b7c0c6',hatch:'#7d878e',cl:'#7cc4f0',dim:'#d5dbdf',ext:'#7f8a91',txt:'#c4ccd1',tbBg:'#1b2024',tbLine:'#6a747b',hid:'#aab3b9',red:'#e0443a',amber:'#f0a630',lamp:'#fff1c2',carpet:'#56677a'},
 p:{body:'#f1f3f5',bodyS:'#4a5359',roof:'#e2e6e9',glass:'#8fa3b1',tire:'#2a2f33',tread:'#6b737a',bed:'#c9cfd3',bedS:'#6b737a',deck:'#ffffff',wood:'#f1e6cf',woodL:'#cdb58a',
  steel:'#c3cad0',steelD:'#5a636b',wall:'#d3d9dd',hatch:'#8a939a',cl:'#2a6fb0',dim:'#22282c',ext:'#8a939a',txt:'#3c4448',tbBg:'#ffffff',tbLine:'#5a636b',hid:'#7b858c',red:'#c3322a',amber:'#d98a1c',lamp:'#f3df9a',carpet:'#8796a8'}};
const PV_DIM=2.6,PV_TB=2.9;// room above the rig for the dimension chain, and below the staging area for the title block
const n3=v=>Math.round(v*1000)/1000;
const sR=(x,y,w,h,f,s,sw=.05,rx=0,ex='')=>w>0&&h>0?`<rect x="${n3(x)}" y="${n3(y)}" width="${n3(w)}" height="${n3(h)}"${rx?` rx="${n3(rx)}"`:''} fill="${f||'none'}"${s?` stroke="${s}" stroke-width="${sw}"`:''} ${ex}/>`:'';
const sP=(d,f,s,sw=.05,ex='')=>`<path d="${d}" fill="${f||'none'}"${s?` stroke="${s}" stroke-width="${sw}"`:''} ${ex}/>`;
const sL=(x1,y1,x2,y2,s,sw=.04,ex='')=>`<line x1="${n3(x1)}" y1="${n3(y1)}" x2="${n3(x2)}" y2="${n3(y2)}" stroke="${s}" stroke-width="${sw}" ${ex}/>`;
const DASH='stroke-dasharray=".3 .18"',CLD='stroke-dasharray="1.1 .22 .22 .22"';
// a body outline seen from above: rounded corners, narrower at the nose
function topBody(x0,x1,h0,h1,rf,rr,taper=2.2){const t=Math.min(taper,(x1-x0)/2);
 return`M${n3(x0)} ${n3(-h0+rf)}Q${n3(x0)} ${n3(-h0)} ${n3(x0+rf)} ${n3(-h0)}L${n3(x0+t)} ${n3(-h1)}L${n3(x1-rr)} ${n3(-h1)}Q${n3(x1)} ${n3(-h1)} ${n3(x1)} ${n3(-h1+rr)}L${n3(x1)} ${n3(h1-rr)}Q${n3(x1)} ${n3(h1)} ${n3(x1-rr)} ${n3(h1)}L${n3(x0+t)} ${n3(h1)}L${n3(x0+rf)} ${n3(h0)}Q${n3(x0)} ${n3(h0)} ${n3(x0)} ${n3(h0-rf)}Z`}
function pvDefs(P){return`<defs>
<pattern id="pv-tread" patternUnits="userSpaceOnUse" width=".34" height=".34"><rect width=".34" height=".34" fill="${P.tire}"/><rect x=".12" width=".1" height=".34" fill="${P.tread}"/></pattern>
<pattern id="pv-wood" patternUnits="userSpaceOnUse" width="6" height=".55"><rect width="6" height=".55" fill="${P.wood}"/><path d="M0 .53H6M2.3 0V.55" stroke="${P.woodL}" stroke-width=".035"/></pattern>
<pattern id="pv-plate" patternUnits="userSpaceOnUse" width=".5" height=".5"><rect width=".5" height=".5" fill="${P.steel}"/><path d="M.08 .18l.14-.1M.3 .42l.14-.1" stroke="${P.steelD}" stroke-width=".05" stroke-linecap="round"/></pattern>
<pattern id="pv-hatch" patternUnits="userSpaceOnUse" width=".35" height=".35" patternTransform="rotate(45)"><rect width=".35" height=".35" fill="${P.wall}"/><path d="M0 0V.35" stroke="${P.hatch}" stroke-width=".05"/></pattern>
<pattern id="pv-corr" patternUnits="userSpaceOnUse" width="4" height=".42"><rect width="4" height=".42" fill="${P.bed}"/><path d="M0 .21H4" stroke="${P.bedS}" stroke-width=".09"/></pattern>
</defs>`}
const tyre=(x,y,l,w,P,hidden)=>hidden?sR(x-l/2,y-w/2,l,w,'none',P.hid,.045,.2,DASH):sR(x-l/2,y-w/2,l,w,'url(#pv-tread)',P.tire,.05,.2);
const clLine=(x,y0,y1,P)=>sL(x,y0,x,y1,P.cl,.05,CLD);
// tow vehicle, from above; returns the svg and the cab outline used for the "aboard" label
function truckTop(c,vert,P){
 const g=c.g,t=c.t,F=g.truckFront,cat=t.cat,nm=String(t.name||t.model||'');
 const box=!!t.box&&g.bedLen>0,encl=ENCL.has(cat)&&!box,cabBack=+t.cabb>0?t.cabb/12:null;
 const split=box||(!!cabBack&&!encl&&g.bedLen>0),com=cat==='com',hiRoof=/Transit|Sprinter|ProMaster/.test(nm),coe=!!t.coe;
 const hb=split?g.bodyW/2:Math.max(g.bodyW/2,encl?0:g.bedW/2+.25);
 let cabF,cabB;
 if(split){cabB=cabBack??Math.max(1.5,g.bedFront-.35);cabF=coe?F+.35:Math.max(F+2.2,cabB-4.4)}
 else{cabB=g.bedLen>0&&!encl?Math.min(cabBack??Infinity,g.bedFront-.25):g.tail-1;cabF=cabBack&&!encl?Math.max(.6,cabB-4.5):2.1}
 if(encl)cabF=Math.min(cabF,hiRoof?.2:1.4);
 const wr=com?1.65:split?1.45:({cuv:1.12,msuv:1.22,bof:1.32,van:1.25,mid:1.3,half:1.35,hd:1.4,drw:1.4})[cat]||1.3,tl=wr*1.85,tw=t.drw?.72:com?.92:.82;
 const ws=coe?.65:com?.75:split?.95:({cuv:1.9,msuv:1.6,bof:1.3,van:1.15,mid:1.35,half:1.3,hd:1.15,drw:1.15})[cat]||1.2;
 const tow=['hd','drw','com'].includes(cat)||split,mir=tow?.78:.5;
 let s='',ty=hb-.22;
 // tyres first: the body covers all but their outer edge; duals sit out under the fender flares
 for(const k of[-1,1]){s+=tyre(0,k*ty,tl,tw,P);if(t.drw){s+=tyre(g.WB,k*(hb-.45),tl,tw,P)+tyre(g.WB,k*(hb+.38),tl,tw,P)}else s+=tyre(g.WB,k*ty,tl,tw,P)}
 const mirror=(x)=>[-1,1].map(k=>sL(x+.25,k*(hb-.05),x+.25,k*(hb+.2),P.bodyS,.09)+sR(x,k>0?hb+.12:-hb-.12-mir,.55,mir,P.body,P.bodyS,.05,.12)).join('');
 const lampsF=(x,h)=>[-1,1].map(k=>sR(x+.12,k>0?h-.62:-h+.18,.32,.44,P.lamp,P.bodyS,.03,.1)).join('');
 const tails=(x,h)=>[-1,1].map(k=>sR(x,k>0?h-.5:-h+.1,.18,.4,P.red,P.bodyS,.03,.05)).join('');
 const glass=(x,h)=>sP(`M${n3(x)} ${n3(-h+.22)}L${n3(x+ws)} ${n3(-h+.42)}L${n3(x+ws)} ${n3(h-.42)}L${n3(x)} ${n3(h-.22)}Z`,P.glass,P.bodyS,.03);
 const hoodLines=(x0,x1,h)=>sP(`M${n3(x0+.7)} ${n3(-h*.42)}L${n3(x1-.15)} ${n3(-h*.36)}M${n3(x0+.7)} ${n3(h*.42)}L${n3(x1-.15)} ${n3(h*.36)}`,'',P.bodyS,.035);
 let roofA=cabF+ws,roofB;
 if(split){
  s+=sR(cabB-.4,-1.4,g.tail-cabB+.2,2.8,P.steelD);// frame rails
  const bw=g.bedW+(box?4:2)/12,x0=g.bedFront-(box?.17:.08),x1=g.tail+(box?.25:.1);
  if(box){s+=sR(x0,-bw/2,x1-x0,bw,'url(#pv-hatch)',P.bodyS,.06,.1)+sL(x1-.08,-bw/2+.1,x1-.08,bw/2-.1,P.bodyS,.06)+tails(x1-.02,bw/2)}
  else{s+=sR(x0,-bw/2,x1-x0,bw,P.steel,P.steelD,.06,.08);for(let x=g.bedFront+1;x<g.tail-.3;x+=2)for(const k of[-1,1])s+=sR(x,k*bw/2-.1,.2,.2,P.steelD);s+=tails(x1-.02,bw/2)}
  s+=sP(topBody(F,cabB,hb-(coe?.1:.25),hb,coe?.45:.8,.25,coe?1:2.2),P.body,P.bodyS,.06);
  if(!coe)s+=hoodLines(F,cabF,hb);
  s+=glass(cabF,hb);roofB=cabB-.15;s+=sR(roofA,-hb+.42,roofB-roofA,2*hb-.84,P.roof,P.bodyS,.03,.3);
  s+=mirror(cabF+(coe?.1:.05))+lampsF(F,hb-(coe?.1:.25));
  if(com&&!box)s+=`<circle cx="${n3(cabB+.3)}" cy="${n3(-hb+.55)}" r=".22" fill="${P.steel}" stroke="${P.steelD}" stroke-width=".05"/>`;// exhaust stack
 }else{
  const x1=g.tail+.25,rf=({cuv:1.1,msuv:1,bof:.8,van:.75})[cat]||.9,rr=encl?(cat==='cuv'?.7:.4):.25,h0=hb-(cat==='cuv'?.5:.35);
  s+=sP(topBody(F,x1,h0,hb,rf,rr),P.body,P.bodyS,.06);
  s+=hoodLines(F,cabF,hb)+glass(cabF,hb)+lampsF(F,h0);
  if(encl){
   const cargoF=g.bedLen>0?g.bedFront:g.tail-1;roofB=Math.max(roofA+.5,cargoF);
   s+=sR(roofA,-hb+.42,roofB-roofA,2*hb-.84,P.roof,P.bodyS,.03,.3);
   if(cat==='van')for(let x=roofA+1.1;x<roofB-.3;x+=1.1)s+=sL(x,-hb+.5,x,hb-.5,P.bodyS,.03);
   if(cat==='msuv'||cat==='bof')for(const k of[-1,1])s+=sL(roofA+.5,k*(hb-.7),roofB-.2,k*(hb-.7),P.steelD,.12,'stroke-linecap="round"');
   s+=sR(cargoF,-hb+.42,g.tail-.15-cargoF,2*hb-.84,'none',P.hid,.04,.3,DASH);// roof over the cargo area, cut away
   s+=tails(x1-.2,hb);
  }else{
   roofB=cabB-.35;s+=sR(roofA,-hb+.42,roofB-roofA,2*hb-.84,P.roof,P.bodyS,.03,.3)+sR(roofB,-hb+.5,.22,2*hb-1,P.glass,P.bodyS,.03,.05);
   s+=sL(cabB,-hb+.1,cabB,hb-.1,P.bodyS,.05);
   if(g.bedLen>0)s+=sR(g.tail,-g.bedW/2,.2,g.bedW,P.body,P.bodyS,.05,.04);// tailgate
   s+=tails(g.tail+.05,hb);
   if(t.drw)for(const k of[-1,1])s+=sR(g.WB-1.75,k>0?hb-.15:-hb-.75,3.5,.9,P.body,P.bodyS,.06,.42);// dually fender flares
  }
  s+=mirror(cabF+.05);
 }
 // floor of the bed, box or cargo area (where items go)
 if(g.bedLen>0){s+=sR(g.bedFront,-g.bedW/2,g.bedLen,g.bedW,split&&!box?'url(#pv-wood)':'url(#pv-corr)',P.bedS,.06);
  if(box&&g.bedFront<cabB-.3)s+=sR(g.bedFront,-g.bedW/2,cabB-g.bedFront,g.bedW,P.bed,P.bedS,.06,0,'fill-opacity=".85"')+T((g.bedFront+cabB)/2,g.bedW/2-.55,'Over cab','lb',.5,vert);
  if(g.wellW<g.bedW-.05){const a=Math.max(g.bedFront,g.wellX[0]),b=Math.min(g.tail,g.wellX[1]),d=(g.bedW-g.wellW)/2;
   if(b>a)s+=[-1,1].map(k=>sR(a,k<0?-g.bedW/2:g.wellW/2,b-a,d,P.bedS,P.hatch,.05,.2)).join('')}
  s+=T(g.bedFront+g.bedLen/2,-g.bedW/2+.55,encl?'Cargo':box?'Box':split?'Deck':'Bed','lb',.6,vert)}
 // axle centre lines
 const ext=hb+(t.drw?1.1:.75);
 s+=clLine(0,-ext,ext,P)+clLine(g.WB,-ext,ext,P)+T(0,ext+.55,'Front axle','lb',.5,vert)+T(g.WB,ext+.55,'Rear axle','lb',.5,vert);
 const ce=g.bedLen>0?Math.min(roofB,g.bedFront-(split?.2:0)):roofB;
 if(ce-roofA>=2.4)s+=T((roofA+ce)/2,0,S.cab.n+' aboard','',.65,vert).replace('<text','<text fill="#2b3236"');
 return s;
}
// trailer, from above
function trailerTop(c,vert,P){
 const g=c.g,r=c.r,tw=g.tw/2,x0=g.boxFront,x1=g.boxEnd,cat=r.cat,nm=String(r.name||''),dump=/dump/i.test(nm),env=envOf('trailer'),enc=env==='enc';
 const ax=[];for(let i=0;i<r.axles;i++)ax.push(g.axleX+(i-(r.axles-1)/2)*2.9);
 const wr=r.axcap>=6000?1.25:1.1,tl=wr*1.85,inside=tw>=3.9,ty=inside?tw-.45:tw+.4;
 let s='';
 const wood=['util','car','gn'].includes(cat)&&!/alum/i.test(nm)&&!dump,floor=cat==='boat'?'none':dump?'url(#pv-plate)':wood?'url(#pv-wood)':P.deck;
 // hitch: ball coupler and A-frame, or gooseneck / fifth-wheel neck
 if(r.type==='bp'){
  if(g.hitchX>g.tail+.4)s+=sR(g.tail+.25,-.22,g.hitchX-g.tail-.25,.44,P.steel,P.steelD,.04);// receiver and ball mount
  for(const k of[-1,1]){const d=`M${n3(g.hitchX+.4)} ${n3(k*.2)}L${n3(x0+.05)} ${n3(k*(tw-.5))}`;s+=sP(d,'',P.steelD,.36,'stroke-linecap="round"')+sP(d,'',P.steel,.24,'stroke-linecap="round"')}
  if(g.hitchX-g.tail>.9)for(const k of[-1,1])s+=sP(`M${n3(g.hitchX+.5)} ${n3(k*.28)}Q${n3(g.hitchX-.2)} ${n3(k*1)} ${n3(g.tail+.35)} ${n3(k*.3)}`,'',P.hid,.05,'stroke-dasharray=".12 .08"');// safety chains
  s+=sR(g.hitchX-.38,-.3,1.15,.6,P.steel,P.steelD,.05,.14);
  const xj=Math.min(x0-.4,g.hitchX+1.5),yj=(tw-.5)*(xj-g.hitchX-.4)/Math.max(.1,x0-g.hitchX-.4);
  if(x0-g.hitchX>2)s+=`<circle cx="${n3(xj)}" cy="${n3(yj)}" r=".22" fill="${P.steelD}" stroke="${P.steel}" stroke-width=".05"/>`;// tongue jack
  if(cat==='tt'&&x0-g.hitchX>3.2){const xp=Math.max(g.hitchX+2,x0-1.05);s+=[-1,1].map(k=>`<circle cx="${n3(xp)}" cy="${n3(k*.52)}" r=".48" fill="${P.body}" stroke="${P.bodyS}" stroke-width=".05"/>`).join('')+sR(xp-1.5,-.45,.6,.9,P.steelD,P.bodyS,.03,.06)}// propane tanks, battery box
 }else if(r.type==='fw'||enc){
  // fifth wheel or enclosed gooseneck: the front of the body reaches over the truck bed (shown as a hidden outline)
  s+=sR(g.hitchX-.45,-.7,x0-g.hitchX+.45,1.4,P.steel,P.steelD,.05,.1,'fill-opacity=".9"');
  s+=sP(topBody(g.hitchX-1.1,x0+.01,tw-.5,tw,1.1,0,1.4),P.deck,P.hid,.06,`fill-opacity=".18" ${DASH}`);
 }else s+=sR(g.hitchX-.6,-1.4,x0-g.hitchX+.6,2.8,'url(#pv-plate)',P.steelD,.06,.3);// gooseneck
 s+=`<g><circle cx="${n3(g.hitchX)}" cy="0" r="${r.type==='bp'?.3:.42}" fill="${P.body}" stroke="${P.dim}" stroke-width=".05"/>${sL(g.hitchX-.6,0,g.hitchX+.6,0,P.dim,.03)}${sL(g.hitchX,-.6,g.hitchX,.6,P.dim,.03)}</g>`;// coupling point
 // tyres outside the deck, then fenders over them
 if(!inside){for(const a of ax)for(const k of[-1,1])s+=tyre(a,k*ty,tl,.72,P);
  const f0=ax[0]-tl/2-.3,f1=ax[ax.length-1]+tl/2+.3;for(const k of[-1,1])s+=sR(f0,k>0?tw:-tw-.95,f1-f0,.95,'url(#pv-plate)',P.steelD,.05,.4)}
 // nose
 if(cat==='enc'||(enc&&!['tt','fw','horse'].includes(cat)&&r.type==='bp'))s+=sP(`M${n3(x0)} ${n3(-tw)}L${n3(x0-1.25)} 0L${n3(x0)} ${n3(tw)}Z`,'url(#pv-hatch)',P.bodyS,.07);
 else if((cat==='tt'||cat==='horse')&&r.type==='bp')s+=sP(`M${n3(x0)} ${n3(-tw)}C${n3(x0-1.1)} ${n3(-tw)} ${n3(x0-1.1)} ${n3(tw)} ${n3(x0)} ${n3(tw)}Z`,'url(#pv-hatch)',P.bodyS,.07);
 // floor
 s+=sR(x0,-tw,r.len,r.wid,floor,cat==='boat'?'':P.bodyS,.06);
 if(cat==='boat'){
  for(let x=x0+.6;x<x1;x+=3.4)s+=sR(x,-1.75,.25,3.5,P.steel,P.steelD,.04);
  for(const k of[-1,1])s+=sR(x0-.3,k>0?1.3:-1.6,r.len+.3,.3,P.steel,P.steelD,.04)+sR(x0+1,k>0?.75:-1.15,r.len-1.4,.4,P.carpet,P.steelD,.04,.12)+`<circle cx="${n3(x1-.35)}" cy="${n3(k*(tw-.35))}" r=".16" fill="${P.steel}" stroke="${P.steelD}" stroke-width=".04"/>`;
  s+=sR(x0-.35,-.3,.6,.6,P.steelD,P.steel,.04,.08)+`<circle cx="${n3(x0-.05)}" cy="0" r=".2" fill="${P.steel}"/>`;// winch post
  s+=sR(x0,-tw,r.len,r.wid,'none',P.hid,.04,0,DASH);
 }
 // walls, rails and doors by kind
 const door=(xd,wd)=>sR(xd,-tw-.14,wd,.28,typeof floor==='string'&&floor.startsWith('#')?floor:P.deck)+sL(xd,-tw,xd,-tw-wd,P.bodyS,.06)+sP(`M${n3(xd+wd)} ${n3(-tw)}A${n3(wd)} ${n3(wd)} 0 0 0 ${n3(xd)} ${n3(-tw-wd)}`,'',P.hid,.035,DASH);
 const windows=(xs,len)=>xs.map(x=>[-1,1].map(k=>sR(x,k*tw-.05,len,.1,P.glass)).join('')).join('');
 if(enc||cat==='tt'||cat==='fw'||cat==='horse'){
  s+=sR(x0,-tw,r.len,r.wid,'none',P.wall,.22)+sR(x0+.14,-tw+.14,r.len-.28,r.wid-.28,'none',P.hatch,.03);
  if(cat==='tt'||cat==='fw'){s+=windows([x0+r.len*.12,x0+r.len*.62],Math.min(3,r.len*.15))+door(x0+r.len*(cat==='fw'?.42:.3),2.2);
   s+=sL(x0+r.len*.15,-tw-.25,x0+r.len*.72,-tw-.25,P.hid,.12,'stroke-linecap="round"')}// rolled awning
  else if(cat==='horse')s+=windows([x0+1.5,x0+r.len*.45,x0+r.len*.7],Math.min(2.2,r.len*.12))+door(x0+.6,2);
  else if(r.len>=8)s+=door(x0+Math.min(r.len*.3,4),Math.min(3,r.len*.25));
  s+=sL(x1,-tw+.15,x1,tw-.15,P.bodyS,.12)+[-tw+.6,0,tw-.6].map(y=>sR(x1-.06,y-.15,.16,.3,P.steelD)).join('');// rear ramp door and hinges
 }else if(dump){
  s+=sR(x0,-tw,r.len,r.wid,'none',P.steelD,.3)+sR(x0+.1,-tw+.15,.38,r.wid-.3,P.steel,P.steelD,.04,.18);// steel sides, tarp roll
  s+=sL(x1,-tw,x1,tw,P.steelD,.16)+sL(x1-.1,0,x1+.12,0,P.steelD,.05)+sR(x0+.6,-.8,r.len*.4,1.6,'none',P.hid,.04,.1,DASH);// barn doors, hoist under
 }else{
  const rail=cat==='util'?.16:.1;s+=sR(x0,-tw,r.len,r.wid,'none',cat==='util'?P.steel:P.steelD,rail);
  if(cat==='util')for(let x=x0+1;x<x1-.2;x+=1)for(const k of[-1,1])s+=sR(x-.05,k*tw-.05,.1,.1,P.steelD);
  else for(let x=x0+1;x<x1-.4;x+=2)for(const k of[-1,1])s+=sR(x,k*tw-(k>0?.22:0),.22,.22,P.steelD);// stake pockets
  if(cat==='util')s+=sR(x1,-tw,.24,r.wid,'url(#pv-hatch)',P.steelD,.05);// gate up
  if(cat==='car'||/dove/i.test(nm)){const dv=Math.min(2.5,r.len*.15);s+=sR(x1-dv,-tw,dv,r.wid,P.hatch,'',0,0,'fill-opacity=".22"')+[-1,1].map(k=>sR(x1-5.2,k*tw*.55-.5,5,1,'none',P.hid,.04,0,DASH)).join('')}// dovetail, ramps stowed
  if(cat==='gn')for(const k of[-1,1])s+=sR(x1,k*tw*.55-.85,.35,1.7,'url(#pv-plate)',P.steelD,.05);// ramps standing up
 }
 if(inside)for(const a of ax)for(const k of[-1,1])s+=tyre(a,k*ty,tl,.72,P,true);// under the deck: hidden lines
 s+=[-1,1].map(k=>sR(x1-.04,k>0?tw-.55:-tw+.1,.16,.45,P.red,P.bodyS,.03,.05)+`<circle cx="${n3(x0+.25)}" cy="${n3(k*(tw-.12))}" r=".11" fill="${P.amber}"/>`).join('');
 for(const a of ax)s+=clLine(a,-tw-1,tw+1,P);
 return s;
}
// dimension chain above the rig: front, axles, hitch, trailer axle(s), rear; overall length; trailer width at the end
function dimChain(c,vert,P){
 const g=c.g,r=c.r,F=g.truckFront,end=g.none?g.tail+.35:Math.max(g.tail+.25,g.boxEnd),y1=g.y0-.75,y2=g.y0-1.9;
 const stops=[[F,'f'],[0,'a'],[g.WB,'b']];if(!g.none){stops.push([g.hitchX,'h'],[g.axleX,'x'])}stops.push([end,'e']);
 const xs=[];for(const[x,k]of stops.sort((a,b)=>a[0]-b[0])){const q=xs[xs.length-1];if(!q||x-q[0]>.35)xs.push([x,k]);else if(k==='b'){q[0]=x;q[1]='b'}}
 const arrow=(x,y,d)=>sP(`M${n3(x)} ${n3(y)}l${n3(d*.38)} -.13v.26z`,P.dim);
 const dl=(a,b,y,lab)=>{let s=sL(a,y,b,y,P.dim,.04)+arrow(a,y,1)+arrow(b,y,-1);if(b-a>=1.6)s+=T((a+b)/2,y-.36,lab,'',.48,false).replace('<text','<text fill="'+P.dim+'"');return s};
 const top=k=>k==='f'||k==='a'||k==='b'?-(g.bodyW/2)-.5:-(g.tw/2)-.4;
 let s='';
 for(const[x,k]of xs)s+=sL(x,Math.min(top(k),g.y0+.5),x,(k==='f'||k==='e'?y2:y1)-.3,P.ext,.03);
 for(let i=1;i<xs.length;i++){const[a,ka]=xs[i-1],[b]=xs[i];s+=dl(a,b,y1,(ka==='a'&&xs[i][1]==='b'?'WB ':'')+fi(b-a))}
 s+=dl(F,end,y2,'Overall '+fi(end-F));
 if(!g.none){const x=g.boxEnd+.65,h=g.tw/2;s+=sL(g.boxEnd+.15,-h,x+.3,-h,P.ext,.03)+sL(g.boxEnd+.15,h,x+.3,h,P.ext,.03)+sL(x,-h,x,h,P.dim,.04)+
  sP(`M${n3(x)} ${n3(-h)}l-.13 .38h.26z M${n3(x)} ${n3(h)}l-.13 -.38h.26z`,P.dim)+T(x+.42,0,fi(r.wid),'',.48,true).replace('<text','<text fill="'+P.dim+'"')}
 return s;
}
// title block under the staging area (wide layout and the PDF)
function titleBlock(c,P){
 const g=c.g,y=g.y1+.25,h=PV_TB-.45,x0=g.x0+.2,W=g.x1-g.x0-.4,nt=g.none;
 const w=[.22,nt?.48:.24,nt?0:.24,.18,.12].map(f=>f*W);let x=x0,s=sR(x0,y,W,h,P.tbBg,P.tbLine,.06);
 const cell=(i,label,val,fs=.55)=>{const cx=x;x+=w[i];if(!w[i])return'';const max=Math.max(4,Math.floor((w[i]-.6)/(fs*.56)));val=String(val||'—');if(val.length>max)val=val.slice(0,max-1)+'…';
  return(i?sL(cx,y,cx,y+h,P.tbLine,.05):'')+`<text x="${n3(cx+.3)}" y="${n3(y+.62)}" font-size=".4" fill="${P.hid}" letter-spacing=".04">${esc(label)}</text><text x="${n3(cx+.3)}" y="${n3(y+1.55)}" font-size="${fs}" font-weight="700" fill="${P.txt}">${esc(val)}</text>`};
 s+=cell(0,'DRAWING','Load plan, top view',.55)+cell(1,'TRUCK',c.t.name||c.t.model)+cell(2,'TRAILER',nt?'':c.r.name);
 {const cx=x;x+=w[3];const L=w[3]>12?10:5,bx=cx+.4;s+=sL(cx,y,cx,y+h,P.tbLine,.05)+`<text x="${n3(cx+.3)}" y="${n3(y+.62)}" font-size=".4" fill="${P.hid}" letter-spacing=".04">SCALE (FT)</text>`;
  for(let i=0;i<L;i++)s+=sR(bx+i,y+1.05,1,.32,i%2?P.tbBg:P.txt,P.txt,.03);
  for(const v of[0,L/2,L])s+=`<text x="${n3(bx+v)}" y="${n3(y+1.95)}" font-size=".38" text-anchor="middle" fill="${P.txt}">${v}</text>`}
 const d=new Date();s+=cell(4,'DATE',`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,.5);
 return s;
}
function planInner(c,vert,print){
 const g=c.g,r=c.r,[lo,hi]=range(r),P=print?PV.p:PV.s;
 // decorative road markings: solid edge line on the passenger side, dashed lane line on the driver side
 let s=`<g pointer-events="none" aria-hidden="true"><rect x="${g.x0}" y="${g.y0+.3}" width="${g.x1-g.x0}" height=".16" fill="#e9ecee" fill-opacity=".55" data-road="1"/>`;
 const lbX=vert&&!g.none?[g.hitchX+c.axU*(1-(hi+lo)/200),g.axleX+.2]:[];// vertical view: keep dashes clear of the Target CG / Axle labels
 for(let x=g.x0+.6;x<g.x1;x+=6)if(!lbX.some(v=>v>x-.7&&v<x+3.7))s+=`<rect x="${x}" y="6.45" width="${Math.min(3,g.x1-x)}" height=".2" fill="#e9ecee" fill-opacity=".55" data-road="1"/>`;
 s+=dimChain(c,vert,P)+(vert?'':titleBlock(c,P));
 s+=`</g><rect x="${g.x0+.2}" y="7.4" width="${g.x1-g.x0-.4}" height="${g.y1-7.6}" rx=".4" fill="none" stroke="#59626a" stroke-width=".07" stroke-dasharray=".35 .25"/>`;
 s+=vert?T(g.x0+.9,10.6,'Staging (not counted)','lb',.65,vert):`<text x="${g.x0+.6}" y="8.05" class="lb" font-size=".7">Staging area: not counted. Drag items onto the ${g.none?'truck':'trailer or into the bed'}.</text>`;
 const wrap=x=>`<style>.lb{fill:${P.txt};font-family:Overpass,Arial,sans-serif}text{font-family:Overpass,Arial,sans-serif}</style>${pvDefs(P)}<g id="world" ${vert?'transform="matrix(0 1 -1 0 0 0)"':''}>${x}</g>`;
 if(g.none){s+=`<g pointer-events="none">${truckTop(c,vert,P)}${g.hitchX>g.tail+.6?sR(g.tail+.3,-.2,g.hitchX-g.tail-.5,.4,P.steel,P.steelD,.04):''}</g>`;// empty receiver
  s+=`<g id="ov"></g>`;for(const it of S.items)s+=itemSvg(it,g,vert);s+=`<g id="rg">${rigLayer(g,vert)}</g><g id="dm">${dimLayer(g,vert)}</g>`;
  return wrap(s)}
 s+=`<g pointer-events="none">${truckTop(c,vert,P)}${trailerTop(c,vert,P)}`;
 const b1=g.hitchX+c.axU*(1-hi/100),b2=g.hitchX+c.axU*(1-lo/100);
 s+=`<rect x="${b1}" y="${-g.tw/2}" width="${b2-b1}" height="${r.wid}" fill="#2fbf7a" fill-opacity=".22"/>`;
 const endT=(x,y,str)=>T(x,y,str,'lb',.62,vert).replace('text-anchor="middle"','text-anchor="end"');
 s+=vert?endT((b1+b2)/2,g.tw/2+1.65,'Target CG')+endT(g.axleX+.2,g.tw/2+1.65,r.axles>1?'Axles':'Axle'):T((b1+b2)/2,g.tw/2+1.6,'Target CG','lb',.65)+T(g.axleX+1.7,g.tw/2+1.6,r.axles>1?'Axles':'Axle','lb',.65);
 s+=T(g.hitchX,(r.type==='bp'?-1.05:-1.7),r.type==='bp'?'Ball':'Pin','lb',.6,vert)+'</g>';
 s+=`<g id="ov">${overlay(c,vert)}</g>`;
 for(const it of S.items)s+=itemSvg(it,g,vert);
 s+=`<g id="rg">${rigLayer(g,vert)}</g>`;
 s+=`<g id="dm">${dimLayer(g,vert)}</g>`;
 return wrap(s);
}
const vbox=(g,vert)=>vert?[-g.y1,g.x0,g.y1-g.y0+PV_DIM,g.x1-g.x0]:[g.x0,g.y0-PV_DIM,g.x1-g.x0,g.y1-g.y0+PV_DIM+PV_TB];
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

