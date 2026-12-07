// js/app/03-calculations.js — geometry, axle weights, hitch height and trailer level, rating/height/level checks, packing and balancing.
// ---------- geometry & physics ----------
function geo(t=S.truck,r=S.trailer){
 const WB=t.wb/12,none=noTr(r),conv=!none&&r.type==='bp';
 const hitchX=none||conv?WB+t.oh/12:WB-0.2,tail=WB+t.oh/12-1.1,bedLen=+t.bed||0,bedFront=tail-bedLen;
 // bed / cargo floor: wall-to-wall width and the narrower gap between the wheel wells over the rear axle
 const bedW=Math.max(1,(+t.bedw||62)/12),wellW=Math.min(bedW,Math.max(.5,(+t.wellw||+t.bedw||62)/12)),bodyW=Math.max(4,(+t.bodyw||78)/12);
 const boxFront=none?hitchX:hitchX+r.tng,boxEnd=none?hitchX:boxFront+r.len,axleX=none?hitchX:boxFront+r.axp,truckFront=-3.4,tw=none?0:r.wid;
 const half=Math.max(bodyW/2+.6+(t.drw?.9:0),t.box?bedW/2+.4:0);
 return{WB,none,conv,hitchX,tail,bedLen,bedFront,bedW,wellW,wellX:[WB-1.35,WB+1.35],bodyW,boxFront,boxEnd,axleX,truckFront,tw,
  x0:truckFront-1,x1:none?Math.max(tail+1.5,truckFront+29):Math.max(boxEnd,tail)+1.5,y0:Math.min(-6.4,-tw/2-2.6,-half-1.4),y1:13.8};
}
const base=(z,g)=>z==='trailer'?g.boxFront:z==='bed'?g.bedFront:g.truckFront;
const absX=(it,g)=>base(it.zone,g)+it.u;
function refs(it,g){return it.zone==='trailer'?{F:g.boxFront,R:-g.tw/2,lab:'trailer'}:it.zone==='bed'?{F:g.bedFront,R:-g.bedW/2,lab:'bed'}:null}
function dimsOf(it,g){const rf=refs(it,g);if(!rf)return null;const X=absX(it,g);return{fE:X-it.L/2-rf.F,fC:X-rf.F,rE:it.y-it.W/2-rf.R,rC:it.y-rf.R,rf}}
function place(it,X,Y,g){
 const inT=!g.none&&X>=g.boxFront&&X<=g.boxEnd&&Math.abs(Y)<=g.tw/2;
 const inB=!inT&&g.bedLen>0&&X>=g.bedFront&&X<=g.tail&&Math.abs(Y)<=g.bedW/2;
 if(inT){X=clamp(X,g.boxFront+it.L/2,g.boxEnd-it.L/2);Y=clamp(Y,-g.tw/2+it.W/2,g.tw/2-it.W/2);it.zone='trailer'}
 else if(inB){X=clamp(X,g.bedFront+it.L/2,g.tail-it.L/2);Y=clamp(Y,-g.bedW/2+it.W/2,g.bedW/2-it.W/2);it.zone='bed'}
 else{X=clamp(X,g.x0+it.L/2,g.x1-it.L/2);Y=clamp(Y,g.y0+it.W/2,g.y1-it.W/2);it.zone='stage'}
 it.u=X-base(it.zone,g);it.y=Y;
}
const normalize=()=>{const g=geo();for(const it of S.items)place(it,absX(it,g),it.y,g)};
const range=(r=S.trailer)=>r.type==='bp'?[10,15,12]:[15,25,20];
const rating=(t,r)=>r.type==='bp'||noTr(r)?t.tow:(t.fw||t.tow);

function compute0(o={}){
 const t=o.truck||S.truck,r=o.trailer||S.trailer,items=o.items||S.items,g=geo(t,r),WB=g.WB,none=g.none,axU=g.axleX-g.hitchX,p=r.ep/100;
 let G=+r.dry,mX=r.dry*(g.axleX-p*axU),mY=0,cargoT=0,cargoB=0,big=[];const bed=[];
 for(const it of items){const X=absX(it,g);
  if(it.zone==='trailer'&&!none){G+=it.w;mX+=it.w*X;mY+=it.w*it.y;cargoT+=it.w;if(Math.max(it.L,it.W)>r.len||Math.min(it.L,it.W)>r.wid)big.push(it.name)}
  else if(it.zone==='bed'){cargoB+=it.w;bed.push([it.w,X])}}
 const cgX=none?0:mX/G,TW=none?0:Math.max(-G*.3,G*(g.axleX-cgX)/axU+(+o.dTW||0)),twPct=none?0:TW/G*100;
 const right=none?.5:0.5+(mY/G)/Math.max(r.wid-0.6,3),side=(right-0.5)*200;
 let F=t.curb*t.fp/100,R=t.curb-F;const add=(w,x)=>{R+=w*x/WB;F+=w*(WB-x)/WB};
 const n=Math.max(0,S.cab.n|0);for(let i=0;i<n;i++)add(+S.cab.avg,i<2?0.27*WB:i<5?0.52*WB:0.6*WB);
 add(+S.cab.cargo,0.42*WB);for(const[w,X]of bed)add(w,X);if(!none)add(+S.hw,g.conv?g.hitchX:WB);// no trailer: hitch hardware assumed off
 const d=g.hitchX-WB,F0=F;let M=0;
 if(g.conv&&S.wdh.on&&d>0)M=(S.wdh.f/100)*(TW*d/WB)/(d/(axU*WB)+1/WB);
 if(!none){const TWt=TW-M/axU;F+=-TWt*d/WB+M/WB;R+=TWt*g.hitchX/WB-M/WB}
 const Ta=none?0:G-TW+M/axU,truck=F+R;
 return{t,r,g,items,none,G,TW,twPct,cgX,side,F,R,Ta,truck,pay:truck-t.curb,payCap:t.gvwr-t.curb,GCW:truck+Ta,frontLoss:F0-F,cargoT,cargoB,big,axU,unloaded:none?0:TW*d/WB,rate:rating(t,r)};
}
// ---------- hitch height and trailer level ----------
// The truck squats under the loads on its axles (springs, from the hitch-drop-per-1,000-lb figure); the loaded ball (or
// gooseneck ball / fifth-wheel saddle) height against the trailer's level coupler height gives the trailer's pitch.
// Industry practice: tow level or slightly nose-down (about 1/2 in low at the coupler is ideal, within 1-2 in is
// acceptable); nose-high takes weight off the tongue and invites sway. Pitch moves the trailer's raised mass fore or
// aft over its axles (tongue weight changes) and shifts load between tandem axles.
const LV={ideal:[-1,.25],ok:[-2,1],axleH:14};// coupler offset bands, in (+ = coupler high = nose up); axle centre height, in
function hitchHead(r){return r.type==='gn'?(S.hitch.head!=null&&S.hitch.head!==''?+S.hitch.head:4.5):r.type==='fw'?(S.hitch.head!=null&&S.hitch.head!==''?+S.hitch.head:16):0}
// ball mount for a bumper pull: 'rec' = the recommended drop or rise, 'std' = a standard flat mount (no drop or rise,
// the truck's stock receiver and ball height), 'custom' = the mount entered by the user
function hitchMode(){return S.hitch.mode||(S.hitch.mount!=null&&S.hitch.mount!==''?'custom':'rec')}
function levelOf(c,o={}){if(c.none)return null;const t=c.t,r=c.r,g=c.g,WB=g.WB*12,x=g.hitchX*12;
 const OH=Math.max(6,+t.oh||48),a=(WB+OH)/WB,b=OH/WB,sag=Math.max(.1,+t.sag||1.5),kR=1000*(a*a+b*b/1.15)/sag,kF=kR*1.15;
 const F0=t.curb*t.fp/100,R0=t.curb-F0,dF=(c.F-F0)/kF,dR=(c.R-R0)/kR,drop=dF+(dR-dF)*x/WB;// in, + = lower
 const base=r.type==='bp'?(+t.hitchh||ballDef(t)):(+t.floorh||36)+hitchHead(r),cpl=+r.cplh||cplDef(r);
 const exact=cpl-.5-(base-drop),rec=Math.round(exact);// ball (or hitch) setting that leaves the coupler 1/2 in low
 const mode=r.type!=='bp'?'':hitchMode(),set=r.type!=='bp'?0:o.mount!=null?o.mount:mode==='std'?0:mode==='custom'&&S.hitch.mount!=null&&S.hitch.mount!==''?+S.hitch.mount:rec;
 const ball=base+set-drop,off=ball-cpl,Lc=Math.max(24,(g.axleX-g.hitchX)*12),th=Math.atan2(off,Lc),deg=th*180/Math.PI;
 // raised mass: empty trailer (frame, floor, walls) and every item on it, measured above the axle centres
 let mz=r.dry*Math.max(4,(+r.dh||18)+(+r.ih>0?r.ih*.35:4)-LV.axleH);for(const it of c.items)if(it.zone==='trailer')mz+=it.w*Math.max(1,(+r.dh||18)+itemH(it)*6-LV.axleH);
 const dTW=-mz*Math.sin(th)/Lc;// nose up (th>0) moves the mass rearward: less tongue weight
 // tandem axles: a pitched trailer loads one axle more (leaf springs with equalizers share about half of it)
 const n=Math.max(1,r.axles|0),per=c.Ta/n;let axl=null;
 if(n>1){const ks=(+r.axcap||3500)/3.5,sp=34.8,diff=Math.min(per*.6,Math.abs(.5*ks*sp*(n-1)*Math.tan(th)));axl={front:per-(th>0?diff/2:-diff/2),rear:per+(th>0?diff/2:-diff/2),cap:+r.axcap}}
 const band=off>=LV.ideal[0]&&off<=LV.ideal[1]?'ok':off>=LV.ok[0]&&off<=LV.ok[1]?'near':'off';
 const lim=k=>Math.atan2(k,Lc)*180/Math.PI;
 let rail=null;if(r.type==='fw')rail=ball+16-((+t.floorh||36)+(+t.cargoh||20)-drop);// pin box overhang to bed rails, in
 return{type:r.type,base,drop,exact,rec,set,auto:r.type==='bp'&&set===rec&&mode!=='custom'&&mode!=='std',mode,ball,cpl,off,Lc,deg,dTW,axl,band,rail,sweet:[lim(LV.ideal[0]),lim(LV.ideal[1])],okDeg:[lim(LV.ok[0]),lim(LV.ok[1])]}}
// the planner's weights, with the trailer's pitch folded into tongue weight (one correction pass is plenty)
function compute(o={}){const c0=compute0(o);if(c0.none||o.noLevel)return c0;const lv=levelOf(c0);
 if(Math.abs(lv.dTW)<1){c0.level=lv;return c0}
 const c1=compute0({...o,dTW:lv.dTW});c1.level=levelOf(c1);c1.level.dTW=lv.dTW;return c1}
const status=(v,cap,warnAt=0.92)=>v>cap?'bad':v>cap*warnAt?'warn':'ok';
// each check: [level, message, kind] kind: rating | load | equip
// bed / cargo-area fit: items bigger than the floor, or sitting on a wheel well
function bedChecks(c){const g=c.g,t=c.t,L=[],area=ENCL.has(t.cat)?'cargo area':t.box?'box':'bed',inch=v=>Math.round(v*12)+'"';
 for(const it of (c.items||S.items).filter(i=>i.zone==='bed')){const X=absX(it,g);
  if(it.W>g.bedW+.01||it.L>g.bedLen+.01){L.push(['warn',`${it.name} (${fi(it.L)} × ${fi(it.W)}) is bigger than the ${area} floor (${fi(g.bedLen)} long × ${inch(g.bedW)} wide).`,'load']);continue}
  if(g.wellW<g.bedW-.05&&Math.abs(it.y)+it.W/2>g.wellW/2+.02&&X+it.L/2>g.wellX[0]&&X-it.L/2<g.wellX[1])
   L.push(['warn',`${it.name} sits on a wheel well, so it won't lie flat. The ${area} is ${inch(g.wellW)} wide between the wells (${inch(g.bedW)} wall to wall).`,'load'])}
 return L}
// ---------- heights ----------
const LEGAL_H=162;// 13 ft 6 in: the height limit in most states (about 14 ft in some western states)
const hIn=v=>fi((+v||0)/12);
const encArea=t=>ENCL.has(t.cat)||!!t.box;
function baseIn(it,c){const t=c.t;return it.zone==='trailer'?+c.r.dh||0:it.zone==='bed'?+t.floorh||0:0}
// tallest point of the rig (in) and what it is
function rigHeight(c){const t=c.t,r=c.r;let h=+t.ht||0,what=t.box?'box':'cab';
 if(!c.none){const d=trHtDef(r),top=(+r.dh||0)+(+r.ih||0)+(+r.ih>0?d[2]:0);if(top>h){h=top;what='trailer'}}
 for(const it of (c.items||S.items)){if(it.zone==='stage'||(it.zone==='bed'&&encArea(t)))continue;const top=baseIn(it,c)+itemH(it)*12;if(top>h+.5){h=top;what=it.name}}
 return{h,what}}
function heightChecks(c){const t=c.t,r=c.r,L=[],guess=it=>+it.H>0?'':' (estimated height: set the real one in the item\'s details)';
 for(const it of (c.items||S.items)){const H=itemH(it)*12;
  if(it.zone==='bed'&&encArea(t)&&+t.cargoh>0&&H>+t.cargoh+.5)L.push(['warn',`${it.name} is about ${hIn(H)} tall, but the ${t.box?'box':'cargo area'} is only ${hIn(t.cargoh)} high inside${guess(it)}.`,'load']);
  if(it.zone==='trailer'&&!c.none&&envOf('trailer',t,r)==='enc'&&+r.ih>0&&H>+r.ih+.5)L.push(['warn',`${it.name} is about ${hIn(H)} tall, but the trailer is only ${hIn(r.ih)} high inside${guess(it)}.`,'load'])}
 const R=rigHeight(c),at=R.what==='trailer'?'the trailer':R.what==='cab'||R.what==='box'?'the truck '+R.what:R.what;
 if(R.h>LEGAL_H)L.push(['bad',`The rig is about ${hIn(R.h)} tall at ${at}: over 13'6", the legal height limit in most states. That needs an oversize permit; lower or reposition the load.`,'load']);
 else if(R.h>LEGAL_H-12)L.push(['warn',`The rig is about ${hIn(R.h)} tall at ${at}, within a foot of the common 13'6" limit. Watch for low bridges, overpasses, fuel-station canopies and drive-throughs.`,'load']);
 return L}
function levelChecks(c){const lv=c.level,L=[];if(!lv)return L;const cw=lv.type==='fw'?'pin box':'coupler',fix=lv.type==='bp'?` Use a ${mountTxt(lv.rec)}.`:'';
 if(lv.off>1)L.push([lv.off>3?'bad':'warn',`Trailer rides nose-high (${cw} about ${inch(lv.off)} above level, ${lv.deg.toFixed(1)}°): less tongue weight and more sway.${fix}`,'load']);
 else if(lv.off<-2)L.push([lv.off<-4?'bad':'warn',`Trailer rides nose-down (${cw} about ${inch(lv.off)} below level, ${Math.abs(lv.deg).toFixed(1)}°): extra load on the tongue and the front trailer axle.${fix}`,'load']);
 if(lv.axl&&lv.axl.cap&&Math.max(lv.axl.front,lv.axl.rear)>lv.axl.cap)L.push(['bad',`The pitch puts about ${fmt(Math.round(Math.max(lv.axl.front,lv.axl.rear)))} lb on the ${lv.axl.rear>lv.axl.front?'rear':'front'} trailer axle, over its ${fmt(lv.axl.cap)} lb rating. Level the trailer.`,'rating']);
 if(lv.rail!=null&&lv.rail<6)L.push([lv.rail<3?'bad':'warn',`Only about ${lv.rail.toFixed(1)} in between the bed rails and the fifth wheel's overhang; keep 6 in or more for dips and turns.`,'load']);
 return L}
function checks(c){
 const t=c.t,r=c.r,[lo,hi]=range(r),L=[];
 if(c.none){// truck only: no tongue, trailer, hitch or combination checks
  if(c.pay>c.payCap)L.push(['bad',`Truck payload exceeded by ${fmt(c.pay-c.payCap)} lb (people and cargo all count).`,'rating']);
  if(c.F>t.fawr)L.push(['bad','Front axle is over its rating.','rating']);
  if(c.R>t.rawr)L.push(['bad',`Rear axle is ${fmt(c.R-t.rawr)} lb over its rating.`,'rating']);
  L.push(...bedChecks(c),...heightChecks(c));
  if(t.gvwr>26000)L.push(['info','Truck GVWR is over 26,000 lb (Class 7+): a Class B CDL is required to drive it commercially.','license']);
  else if(t.gvwr>10000)L.push(['info','For business use across state lines, a vehicle rated over 10,000 lb needs a USDOT number and a DOT medical card.','license']);
  return L}
 const twS=c.twPct<lo?'bad':c.twPct>hi+5?'bad':c.twPct>hi?'warn':'ok';
 if(twS!=='ok')L.push([twS,c.twPct<lo?`Tongue weight ${c.twPct.toFixed(1)}% is below ${lo}%. Light tongues are the top cause of sway. Move cargo forward of the axle.`:`Tongue weight ${c.twPct.toFixed(1)}% is above ${hi}%. Move some cargo rearward, toward the axle.`,'load']);
 if(c.G>r.gvwr)L.push(['bad',`Trailer is ${fmt(c.G-r.gvwr)} lb over its GVWR.`,'rating']);
 if(c.G>c.rate)L.push(['bad',`Trailer is ${fmt(c.G-c.rate)} lb over the truck's ${r.type==='bp'?'conventional':'fifth-wheel/gooseneck'} tow rating.`,'rating']);else if(c.G>c.rate*0.8)L.push(['warn',`Trailer is ${Math.round(c.G/c.rate*100)}% of tow rating. Many drivers stay under 80% for margin on grades and wind.`,'rating']);
 if(r.type==='bp'&&c.TW>t.tw)L.push(['bad',`Tongue weight exceeds the hitch/receiver rating (${fmt(t.tw)} lb).`,'rating']);
 if(c.pay>c.payCap)L.push(['bad',`Truck payload exceeded by ${fmt(c.pay-c.payCap)} lb (people, cargo, hitch and tongue all count).`,'rating']);
 if(c.F>t.fawr)L.push(['bad','Front axle is over its rating.','rating']);
 if(c.R>t.rawr)L.push(['bad',`Rear axle is ${fmt(c.R-t.rawr)} lb over its rating.`,'rating']);
 if(c.GCW>t.gcwr)L.push(['bad',`Combined weight is ${fmt(c.GCW-t.gcwr)} lb over GCWR.`,'rating']);
 if(c.Ta>r.axles*r.axcap)L.push(['bad','Trailer axles are over their combined rating.','rating']);
 if(r.type!=='bp'&&!canFifth(t))L.push(['bad','A fifth wheel or gooseneck needs an open pickup bed or flatbed (about 5.5 ft or longer, with a short-bed slider on some).','rating']);
 L.push(...levelChecks(c));
 if(Math.abs(c.side)>10)L.push(['warn',`Trailer load is about ${Math.round(Math.abs(c.side))}% heavier on the ${c.side>0?'right':'left'}. Center heavy items side to side.`,'load']);
 if(c.g.conv&&!S.wdh.on&&c.G>5000)L.push(['warn','Over ~5,000 lb most truck makers recommend or require a weight-distribution hitch. Check your manual.','equip']);
 if(c.g.conv&&c.unloaded>0&&c.frontLoss/(t.curb*t.fp/100)>0.06)L.push(['warn',`Tongue is lifting ${fmt(c.frontLoss)} lb off the steer axle, which reduces steering and braking grip.`,'equip']);
 if(r.brakes==='none'&&c.G>3000)L.push(['bad','No trailer brakes: most states require brakes above 3,000 lb.','equip']);
 else if(r.brakes==='none'&&c.G>=1500)L.push(['warn',isRV(r)?'No trailer brakes: CA, ID, NH and NV require brakes on travel trailers of 1,500 lb or more.':'No trailer brakes: Idaho and Nevada require brakes from 1,500 lb, and New Hampshire when the trailer is heavy for the truck.','equip']);
 if(c.big.length)L.push(['warn',`${c.big.join(', ')} is larger than the trailer deck.`,'load']);
 L.push(...bedChecks(c),...heightChecks(c));
 if(t.gvwr>26000)L.push(['info','Truck GVWR is over 26,000 lb (Class 7+): a Class B CDL is required to drive it commercially.','license']);
 if(r.gvwr>10000&&(t.gvwr+r.gvwr>26000||c.GCW>26000))L.push(['info','Combination over 26,000 lb with a trailer rated over 10,000 lb: Class A CDL for commercial use; CA, TX and some other states also require a non-commercial Class A for personal use.','license']);
 else if(t.gvwr+r.gvwr>10000)L.push(['info','For business use across state lines, a combination rated over 10,000 lb needs a USDOT number and a DOT medical card.','license']);
 return L;
}
const util=c=>c.none?Math.max(c.pay/c.payCap,c.truck/c.t.gvwr,c.R/c.t.rawr,c.F/c.t.fawr):Math.max(c.G/c.rate,c.G/c.r.gvwr,c.pay/c.payCap,c.GCW/c.t.gcwr,c.R/c.t.rawr,c.F/c.t.fawr,c.Ta/(c.r.axles*c.r.axcap),c.r.type==='bp'?c.TW/c.t.tw:0);
const tier=u=>u<=0.8?['Best fit','ok']:u<=0.92?['Good','ok']:['Tight','warn'];

// ---------- packing & balancing (works on any item list) ----------
function balanceList(items,t,r){const g=geo(t,r),tg=range(r)[2]/100;
 for(let k=0;k<10;k++){const c=compute({truck:t,trailer:r,items,noLevel:true});if(c.cargoT<1)break;const d=(c.TW-tg*c.G)*c.axU/c.cargoT;if(Math.abs(d)<.03)break;
  for(const it of items)if(it.zone==='trailer')place(it,clamp(absX(it,g)+d,g.boxFront+it.L/2,g.boxEnd-it.L/2),it.y,g)}}
function pack(items,t,r){const g=geo(t,r),list=[...items].sort((a,b)=>b.w-a.w);let x=0.2,shelfL=0,shelfW=0,row=[];
 const flush=()=>{const off=-shelfW/2;let yy=off;for(const it of row){it.y=yy+it.W/2;yy+=it.W}row=[];x+=shelfL;shelfL=0;shelfW=0};
 for(const it of list){if(it.L<it.W&&it.W<=r.len&&it.L<=r.wid)[it.L,it.W]=[it.W,it.L];
  if(it.L>r.len&&it.W<=r.len&&it.L<=r.wid)[it.L,it.W]=[it.W,it.L];
  if(shelfW+it.W>r.wid+0.01&&row.length)flush();
  row.push(it);shelfW+=it.W;shelfL=Math.max(shelfL,it.L);it.zone='trailer';it.u=x+it.L/2}
 if(row.length)flush();
 const fits=x<=r.len+0.01;for(const it of items)place(it,g.boxFront+Math.min(it.u,r.len-it.L/2),it.y,g);return fits}

function zoneBox(z,g){return z==='trailer'?[g.boxFront,g.boxEnd,-g.tw/2,g.tw/2]:z==='bed'?[g.bedFront,g.tail,-g.bedW/2,g.bedW/2]:[g.x0+.3,g.x1-.3,8.4,g.y1-.2]}
function unoverlap(){const g=geo(),E=.01,ov=(a,b)=>Math.abs(a.X-b.X)<(a.L+b.L)/2-E&&Math.abs(a.Y-b.Y)<(a.W+b.W)/2-E;let moved=0,staged=0;const spill=[];
 const fit=(it,z,placed)=>{const[x0,x1,y0,y1]=zoneBox(z,g),X0=absX(it,g),Y0=it.y;let best=null;
  for(const rot of[false,true]){const L=rot?it.W:it.L,W=rot?it.L:it.W;if(L>x1-x0+E||W>y1-y0+E)continue;
   const xs=[],ys=[];for(let x=x0+L/2;x<=x1-L/2+E;x+=.25)xs.push(x);xs.push(x1-L/2);for(let y=y0+W/2;y<=y1-W/2+E;y+=.25)ys.push(y);ys.push(y1-W/2);for(const p of placed){xs.push(p.X-(p.L+L)/2,p.X+(p.L+L)/2);ys.push(p.Y-(p.W+W)/2,p.Y+(p.W+W)/2)}xs.push(X0);ys.push(Y0);
   for(const x of xs)for(const y of ys){if(x<x0+L/2-E||x>x1-L/2+E||y<y0+W/2-E||y>y1-W/2+E)continue;const c={X:x,Y:y,L,W};if(placed.some(p=>ov(c,p)))continue;const d=(x-X0)**2+(y-Y0)**2+(rot?4:0);if(!best||d<best.d)best={...c,d,rot}}
   if(best&&!rot)break}
  return best};
 let left=0;
 for(const z of['trailer','bed','stage']){const inZ=S.items.filter(i=>i.zone===z&&!spill.includes(i)),box=i=>({X:absX(i,g),Y:i.y,L:i.L,W:i.W}),clean=inZ.filter(i=>!inZ.some(j=>j!==i&&ov(box(i),box(j)))),placed=clean.map(box);
  const list=inZ.filter(i=>!clean.includes(i)).sort((a,b)=>S.items.indexOf(a)-S.items.indexOf(b)).concat(z==='stage'?spill:[]);
  for(const it of list){const cur={X:absX(it,g),Y:it.y,L:it.L,W:it.W};if(it.zone===z&&!placed.some(p=>ov(cur,p))){placed.push(cur);continue}
   if(z==='stage'&&it.zone!=='stage'){it.zone='stage';it.u=0}
   const b=fit(it,z,placed);
   if(!b){if(z!=='stage'){spill.push(it);staged++;continue}const[,sx1,,sy1]=zoneBox('stage',g);place(it,sx1-it.L/2,sy1-it.W/2,g);left++;continue}
   if(b.rot)[it.L,it.W]=[it.W,it.L];it.zone=z;it.u=b.X-base(z,g);it.y=b.Y;placed.push(b);moved++}}
 return{moved,staged,left}}

