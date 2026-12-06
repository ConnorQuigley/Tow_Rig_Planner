/*
 * Tow Rig Planner — application logic.
 *
 * Reference data (trucks, trailers, cargo, materials, state laws, rentals, tie-downs, checklists)
 * comes from the SQLite reference database and the working plan is stored in the user database;
 * both are handled by js/db.js. Markup is in index.html and styles in css/styles.css.
 */

// Gives each cell of a stacked (mobile) table a data-l label from its column header.
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true});

(async function main() {
  const boot = document.getElementById('boot');
  try {
    await TowDB.open();
  } catch (err) {
    console.error(err);
    boot.classList.add('err');
    document.getElementById('bootMsg').textContent = "The vehicle database didn't load.";
    document.getElementById('bootHelp').textContent = location.protocol === 'file:'
      ? 'Browsers block databases on pages opened straight from a file. Run "npm start" and open http://localhost:8080, or use the offline build (offline/tow-rig-planner-offline.html).'
      : 'Check your connection and reload the page. (' + err.message + ')';
    return;
  }

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Math.round(n).toLocaleString('en-US');
const clamp=(v,a,b)=>Math.min(Math.max(v,a),b);
const snap=v=>Math.round(v*4)/4;

// ---------- reference library (SQLite: data/towplanner.sqlite, see js/db.js) ----------
const {CATS,OPEN,ENCL,SRC,TDB,TCATS,TR,ITEMS,MATS,CHECK,RCHECK,NAMES,SPD,NOTE,HUB,ADJ,CITIES,LAW,RK,RR,STR,INFO:DBINFO}=TowDB.library;
function vclass(g){return g<=6000?'1':g<=8500?'2a':g<=10000?'2b':g<=14000?'3':g<=16000?'4':g<=19500?'5':g<=26000?'6':g<=33000?'7':'8'}
const canFifth=t=>OPEN.has(t.cat)&&!t.box&&(+t.bed||0)>=5.4;
const fi=v=>{const n=v<-0.01;v=Math.abs(v);let f=Math.floor(v),i=Math.round((v-f)*12);if(i===12){f++;i=0}return(n?'−':'')+f+"' "+i+'"'};
let uid=1;
let MY=TowDB.user.loadTrailers();
const saveMY=()=>{try{TowDB.user.saveTrailers(MY)}catch(e){console.error(e)}renderDbInfo()};
// "No trailer": the truck runs on its own; everything that depends on a trailer is switched off.
const NONE={id:'none',name:'No trailer',type:'none',cat:'none',len:0,wid:0,axles:0,axcap:0,dry:0,gvwr:0,brakes:'none',tng:0,axp:0,ep:0,src:'none'};
const noTr=(r=S.trailer)=>!r||r.type==='none';
const byId=id=>TDB.find(t=>t.id===id),trById=id=>id==='none'?NONE:TR.find(t=>t.id===id)||MY.find(t=>t.id===id);
// Bed / cargo widths (in): class-typical fallbacks for custom trucks and plans saved before widths existed
const DIMDEF={cuv:[48,40,73],msuv:[50,42,77.5],bof:[52,48,80.5],mid:[57.8,44,74.5],half:[66,50.6,80],hd:[69,50.9,80],drw:[69,50.9,80],van:[70,53,80.5],com:[94,94,80]};
// Heights (in): [overall, load floor, bed depth / cargo interior] class-typical fallbacks for custom trucks and older plans
const HTDEF={cuv:[66.5,29,31],msuv:[69.5,30,33],bof:[75,31.5,37],mid:[71,32,19.5],half:[76.5,34.5,21],hd:[80,38,21],drw:[80,38,21],van:[100,28,72],com:[88,41,0]};
// Trailer heights (in): [deck above the ground, interior height (enclosed) or side height (open), roof / structure above that]
function trHtDef(r){const n=r.name||'',c=r.cat;return /dump/i.test(n)?[32,24,0]:/landscape|high.?side/i.test(n)?[22,24,0]:c==='enc'?[20,72,8]:c==='util'?[19,14,0]:c==='car'?[22,0,0]:c==='tt'?[30,78,24]:c==='fw'?[34,84,36]:c==='gn'?[36,0,0]:c==='horse'?[18,84,8]:c==='boat'?[22,0,0]:[20,0,0]}
// coupler height with the trailer level (in): top of the ball (bumper pull, gooseneck) or bottom of the pin plate (fifth wheel)
function cplDef(r){const n=(r.name||'').toLowerCase(),c=r.cat;if(r.type==='fw')return 52;if(r.type==='gn')return 44;
 if(c==='util')return /dump/.test(n)?19:/landscape/.test(n)||r.axles>1?17:16;if(c==='enc')return r.wid>=8.5?19:r.axles>1?18:17;
 if(c==='car')return /tilt|equipment/.test(n)?19:18;if(c==='tt')return 20;if(c==='horse')return /stock/.test(n)?19:20;if(c==='boat')return 16;return 18}
function fillTr(r,id){if(!r||noTr(r))return r;const L=id&&TR.find(x=>x.id===id),d=trHtDef(r);if(!(+r.dh>0))r.dh=L&&L.dh>0?L.dh:d[0];if(r.ih==null||r.ih==='')r.ih=L?L.ih:d[1];if(!(+r.cplh>0))r.cplh=L&&L.cplh>0?L.cplh:cplDef(r);return r}
// unloaded ball height (top of a 2-5/16 in ball on a flat mount): about 3 in above the receiver top, which sits a
// body-style-typical distance below the load floor; and the hitch drop per 1,000 lb of tongue weight by class
const SAGDEF={cuv:3.0,msuv:2.4,bof:1.9,mid:2.2,half:1.7,hd:1.0,drw:0.8,van:1.2,com:0.6};
function ballDef(t){const f=+t.floorh||34,c=t.cat,rcv=t.box?f-14:c==='com'?Math.min(30,f-15):['mid','half','hd','drw'].includes(c)?f-14.5:c==='van'?0.45*f+6:f-13;return Math.round((rcv+3)*2)/2}
function fillDims(t,id){const L=id&&byId(id),d=DIMDEF[t.cat]||[60,48,78];
 {const h=t.box?[132,40,84]:HTDEF[t.cat]||[76,34,21];['ht','floorh','cargoh'].forEach((k,i)=>{if(k==='cargoh'?t[k]==null||t[k]==='':!(+t[k]>0))t[k]=L&&(k==='cargoh'?L[k]!=null:L[k]>0)?L[k]:h[i]})}
 if(!(+t.hitchh>0))t.hitchh=L&&L.hitchh>0?L.hitchh:ballDef(t);if(!(+t.sag>0))t.sag=L&&L.sag>0?L.sag:t.box?0.6:SAGDEF[t.cat]||1.5;
 ['bedw','wellw','bodyw'].forEach((k,i)=>{if(!(+t[k]>0))t[k]=L&&L[k]>0?L[k]:t.box&&i<2?92:d[i]});
 if(t.cabb==null)t.cabb=L?L.cabb:0;if(t.coe==null)t.coe=L?L.coe:false;if(+t.wellw>+t.bedw)t.wellw=t.bedw;return t}
const sample=()=>({truckP:'ram25bh64',trailerP:'enc',truck:{...byId('ram25bh64')},trailer:{...trById('enc')},cab:{n:3,avg:180,cargo:80},hw:90,wdh:{on:true,f:50},
 items:[{id:uid++,name:'UTV / side-by-side',w:1600,L:10,W:5,zone:'trailer',u:10.2,y:0},{id:uid++,name:'Generator',w:250,L:2.5,W:2,zone:'trailer',u:3,y:-1.9},{id:uid++,name:'Toolbox',w:400,L:5,W:2,zone:'trailer',u:2.5,y:1.6},{id:uid++,name:'Gear tub',w:60,L:2,W:1.5,zone:'bed',u:1.2,y:-1.3},{id:uid++,name:'Cooler (full)',w:90,L:3,W:1.5,zone:'bed',u:1.6,y:1.3},{id:uid++,name:'Pallet 1,000 lb',w:1000,L:4,W:3.5,zone:'stage',u:30,y:10.6}],
 route:{from:'Boston, MA',via:'',to:'Orlando, FL',mph:58,mpg:10},rent:{truck:false,trailer:false,days:1,trip:'local',miles:40,prot:false},bulk:{m:0,wet:1,yd:2,depth:1.5},showDims:false,filt:{truck:[],trailer:[]},hitch:{mount:null,head:null},find:{truck:false,trailer:false,cat:'personal',same:true,staged:false},check:{},meta:{},pdf:{check:true,laws:true,plan:true,rig:true,tickets:true},rig:{pref:'auto',unm:false,show:true,anc:'',k:{}},rck:{}});
let S;
try{S=TowDB.user.loadPlan()}catch(e){console.error(e)}
if(!S||!S.truck||!S.items)S=sample();else uid=Math.max(0,...S.items.map(i=>i.id))+1;
fillDims(S.truck,S.truckP);if(S.trailerP==='none')S.trailer={...NONE};else fillTr(S.trailer,S.trailerP);MY.forEach(t=>fillTr(t));
if(S.truck&&S.truck.cat==='suv')S.truck.cat='bof';if(S.find&&S.find.cat==='suv')S.find.cat='suvs';
if(!S.hitch||typeof S.hitch!=='object')S.hitch={mount:null,head:null};
if(!S.filt||!Array.isArray(S.filt.truck)||!Array.isArray(S.filt.trailer))S.filt={truck:[],trailer:[]};
const D=sample();for(const k of ['find','check','meta','pdf','route','bulk','rent','rig','rck'])S[k]={...D[k],...(S[k]||{})};
const save=()=>{try{TowDB.user.savePlan(S)}catch(e){console.error(e)}};
let sel=null,V=false,lastStates=null,p3on=false,tickets=null;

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
function levelOf(c,o={}){if(c.none)return null;const t=c.t,r=c.r,g=c.g,WB=g.WB*12,x=g.hitchX*12;
 const OH=Math.max(6,+t.oh||48),a=(WB+OH)/WB,b=OH/WB,sag=Math.max(.1,+t.sag||1.5),kR=1000*(a*a+b*b/1.15)/sag,kF=kR*1.15;
 const F0=t.curb*t.fp/100,R0=t.curb-F0,dF=(c.F-F0)/kF,dR=(c.R-R0)/kR,drop=dF+(dR-dF)*x/WB;// in, + = lower
 const base=r.type==='bp'?(+t.hitchh||ballDef(t)):(+t.floorh||36)+hitchHead(r),cpl=+r.cplh||cplDef(r);
 const exact=cpl-.5-(base-drop),rec=Math.round(exact);// ball (or hitch) setting that leaves the coupler 1/2 in low
 const set=r.type!=='bp'?0:o.mount!=null?o.mount:S.hitch.mount!=null&&S.hitch.mount!==''?+S.hitch.mount:rec;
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
 return{type:r.type,base,drop,exact,rec,set,auto:!(S.hitch.mount!=null&&S.hitch.mount!==''&&r.type==='bp'),ball,cpl,off,Lc,deg,dTW,axl,band,rail,sweet:[lim(LV.ideal[0]),lim(LV.ideal[1])],okDeg:[lim(LV.ok[0]),lim(LV.ok[1])]}}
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
  if($('#c-head'))$('#c-head').oninput=e=>{S.hitch.head=e.target.value===''?null:clamp(+e.target.value||0,0,30);save();render(false)};
  if($('#c-rec'))$('#c-rec').onclick=()=>{const lv=compute().level;if(!lv)return;S.hitch.mount=lv.rec;$('#c-mount').value=lv.rec;save();render(false)}}
}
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
function hitchFields(r){if(r.type==='bp')return`<label>Ball mount rise (+) or drop (−) <small>(in, blank = recommended)</small><input id="c-mount" type="number" step="0.5" min="-14" max="14" inputmode="decimal" value="${S.hitch.mount??''}" placeholder="recommended"></label><div class="hitch-rec"><button type="button" id="c-rec">Use the recommended mount</button></div>`;
 return fld('c-head',r.type==='gn'?'Gooseneck ball height above the bed floor':'Fifth-wheel hitch height above the bed floor','in',S.hitch.head??(r.type==='gn'?4.5:16),r.type==='gn'?'top of the ball':'top of the saddle; most hitches adjust about 15-21 in')}
// ---------- the ticket's level gauge ----------
const inch=v=>{const a=Math.abs(v);return(Math.round(a*2)/2).toString().replace(/\.5$/,'½').replace(/^0½/,'½')+' in'};
function mountTxt(v){return v<0?`${inch(-v)} drop`:v>0?`${inch(v)} rise`:'flat (no drop) mount'}
function levelAdvice(lv){const need=lv.exact-(lv.type==='bp'?lv.set:0),r=Math.round(need*2)/2;
 if(lv.type==='bp'){if(lv.auto)return`Recommended ball mount: <b>${mountTxt(lv.rec)}</b> (exact ${lv.exact>=0?'+':'−'}${Math.abs(lv.exact).toFixed(1)} in). The gauge assumes it; enter the mount you actually use under Truck, trailer and cab details to check it.`;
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
 return`<div class="lv-h"><span>Trailer level ${iBtn('level')}</span><b class="${cls}">${dir} ${Math.abs(lv.deg).toFixed(1)}°</b></div>${iTxt('level')}${levelSvg(lv)}
<p class="lv-t ${cls}">${{ok:'In the sweet spot',near:'Close: within the acceptable range',off:'Out of range'}[lv.band]}: ${Math.abs(lv.off)<.25?`${cw} at level height`:`${cw} ${inch(lv.off)} ${lv.off>=0?'high':'low'}`} at the hitch (sweet spot ${lv.sweet[0].toFixed(1)}° to +${lv.sweet[1].toFixed(1)}°, slightly nose down).</p>
<p class="lv-t">${what} ${lv.base.toFixed(1)} in unloaded${lv.type==='bp'&&lv.set?`, ${mountTxt(lv.set)}`:''}, squats ${lv.drop.toFixed(1)} in under this load → <b>${lv.ball.toFixed(1)} in</b>; the trailer is level with the ${cw} at ${lv.cpl} in.</p>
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

// ---------- route & laws ----------
const law=st=>LAW[st]||{basis:'gross',rule:'std'};
const lawTxt=st=>law(st).txt||fmt(law(st).all)+' lb';
const isRV=r=>r.cat?['tt','fw'].includes(r.cat):r.type==='fw';
function effTh(st,r){const L=law(st);return L.rule==='nh'?(isRV(r)?1500:3000):L.rule==='pa'?3000:L.rule==='std'?(isRV(r)&&L.rv?L.rv:L.all):null}
$('#cities').innerHTML=CITIES.map(c=>`<option value="${c.label}">`).join('')+Object.values(NAMES).map(n=>`<option value="${n}">`).join('');
const hav=(a,b)=>{const R=3959,r=Math.PI/180,dl=(b[0]-a[0])*r,dn=(b[1]-a[1])*r,x=Math.sin(dl/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))};
function parseLoc(s){s=(s||'').trim();if(!s)return null;const l=s.toLowerCase();
 let c=CITIES.find(c=>c.label.toLowerCase()===l)||CITIES.find(c=>c.label.toLowerCase().startsWith(l));if(c)return{st:c.st,pt:[c.lat,c.lon],label:c.label};
 let st=Object.keys(NAMES).find(k=>k.toLowerCase()===l||NAMES[k].toLowerCase()===l);
 if(!st){const m=s.match(/,\s*([A-Za-z]{2})\s*$/);if(m&&NAMES[m[1].toUpperCase()])st=m[1].toUpperCase()}
 if(!st)st=Object.keys(NAMES).find(k=>l.endsWith(' '+NAMES[k].toLowerCase()));
 return st?{st,pt:HUB[st]||[0,0],label:s}:null}
function leg(a,b){
 if(a.st===b.st)return{states:[a.st],mi:hav(a.pt,b.pt)};
 const dist={S:0},real={S:0},prev={},done=new Set(),nodes=Object.keys(HUB).concat('S','E');
 const nb=n=>{let o=[];if(n==='S')o=[a.st,...ADJ[a.st]].map(k=>[k,hav(a.pt,HUB[k])]);else if(n!=='E'){o=ADJ[n].map(k=>[k,hav(HUB[n],HUB[k])]);if(n===b.st||ADJ[b.st].includes(n))o.push(['E',hav(HUB[n],b.pt)])}return o};
 while(true){let u=null;for(const n of nodes)if(!done.has(n)&&dist[n]!=null&&(u===null||dist[n]<dist[u]))u=n;if(u===null||u==='E')break;done.add(u);for(const[v,w]of nb(u)){const c=w**1.3;if(dist[v]==null||dist[u]+c<dist[v]){dist[v]=dist[u]+c;real[v]=real[u]+w;prev[v]=u}}}
 if(dist.E==null)return null;const path=[];for(let n=prev.E;n&&n!=='S';n=prev[n])path.unshift(n);
 if(path[0]!==a.st)path.unshift(a.st);if(path[path.length-1]!==b.st)path.push(b.st);return{states:path,mi:real.E};
}
const TILE={AK:[0,0],ME:[11,0],WI:[6,1],VT:[10,1],NH:[11,1],WA:[1,2],ID:[2,2],MT:[3,2],ND:[4,2],MN:[5,2],IL:[6,2],MI:[7,2],NY:[9,2],MA:[10,2],OR:[1,3],NV:[2,3],WY:[3,3],SD:[4,3],IA:[5,3],IN:[6,3],OH:[7,3],PA:[8,3],NJ:[9,3],CT:[10,3],RI:[11,3],CA:[1,4],UT:[2,4],CO:[3,4],NE:[4,4],MO:[5,4],KY:[6,4],WV:[7,4],VA:[8,4],MD:[9,4],DE:[10,4],AZ:[2,5],NM:[3,5],KS:[4,5],AR:[5,5],TN:[6,5],NC:[7,5],SC:[8,5],OK:[4,6],LA:[5,6],MS:[6,6],AL:[7,6],GA:[8,6],HI:[0,7],TX:[4,7],FL:[9,7]};
function brakeStat(st,c){const r=c.r,L=law(st),G=c.G,rv=isRV(r);let need;
 if(L.rule==='perf'){if(r.brakes==='none'&&G>3000)return['warn','No set weight, but brakes are likely needed to stop in time'];return['ok',r.brakes==='none'?'No set weight; light trailer':'Stopping standard; you have brakes']}
 if(L.rule==='mo')need=r.type==='fw';
 else if(L.rule==='nh')need=rv?G>1500:(G>=3000||c.Ta>0.4*(c.t.fawr+c.t.rawr));
 else if(L.rule==='pa')need=G>3000||G>0.4*c.truck;
 else need=(L.basis==='unladen'?r.dry:G)>=(rv&&L.rv?L.rv:L.all);
 if(need&&r.brakes==='none')return['bad','Brakes required: your trailer has none'];
 if(need)return['ok','Brakes required: you have them'];
 return['ok',L.rule==='mo'?'Not a fifth wheel; no threshold':'Not required at your weight']}
function routeCalc(){const R=S.route,a=parseLoc(R.from),b=parseLoc(R.to),v=parseLoc(R.via);
 if(!a||!b)return{err:'Enter a start and destination as "City, ST" or a state name.'};
 if([a,b,v].some(x=>x&&(x.st==='HI'||x.st==='AK')))return{err:'The route planner covers the lower 48. Alaska is reached through Canada and Hawaii isn\'t reachable by road; see the full state table below.'};
 const legs=v?[leg(a,v),leg(v,b)]:[leg(a,b)];if(legs.some(x=>!x))return{err:'No road route found between those states.'};
 const states=[];legs.forEach(l=>l.states.forEach(s=>{if(states[states.length-1]!==s)states.push(s)}));
 const mi=legs.reduce((s,l)=>s+l.mi,0)*1.08;return{a,b,v,states,mi,hrs:mi/(R.mph||58),gal:mi/(R.mpg||10)}}
function renderRoute(){
 const out=$('#rOut'),x=routeCalc();lastStates=x.err?null:x;
 if(x.err){out.innerHTML=`<p class="strict">${esc(x.err)}</p>`+lawTable();return}
 const{a,b,v,states,mi,hrs,gal}=x,R=S.route,cc=compute(),G=cc.G,none=cc.none;
 const th=states.map(s=>[effTh(s,cc.r),s]).filter(p=>p[0]!=null).sort((p,q)=>p[0]-q[0])[0],slow=states.filter(s=>SPD[s]);
 const bads=none?[]:states.filter(s=>brakeStat(s,cc)[0]==='bad'),warns=none?[]:states.filter(s=>brakeStat(s,cc)[0]==='warn');
 const T2=12,tile=([cx,cy])=>[cx*T2+T2/2,cy*T2+T2/2];
 let m=Object.entries(TILE).map(([k,p])=>{const on=states.includes(k),bad=bads.includes(k),[cx,cy]=tile(p);return`<rect x="${cx-5.4}" y="${cy-5.4}" width="10.8" height="10.8" rx="1.5" style="fill:${bad?'#e0675e':on?'#ffc81e':'var(--line)'}"/><text x="${cx}" y="${cy+.2}" text-anchor="middle" dominant-baseline="middle" font-size="3.6" font-weight="700" style="fill:${on?'#1a1a1a':'var(--mute)'}">${k}</text>`}).join('');
 m+=`<polyline points="${states.map(s=>tile(TILE[s]).join(',')).join(' ')}" fill="none" style="stroke:var(--ink)" stroke-width=".9" stroke-linejoin="round" stroke-dasharray="2 1.2" opacity=".7"/>`;
 const q=encodeURIComponent,url=`https://www.google.com/maps/dir/?api=1&origin=${q(a.label)}&destination=${q(b.label)}${v?'&waypoints='+q(v.label):''}&travelmode=driving`;
 out.innerHTML=`<p class="trip"><b>≈ ${fmt(mi)} mi</b> · ${hrs.toFixed(1)} h driving at ${R.mph} mph · ≈ ${fmt(gal)} gal</p>
<p class="hint">State sequence and distance are estimates from a state-to-state network, not turn-by-turn routing. <a href="${url}">Open this trip in Google Maps</a> to confirm the roads.</p>
<svg class="tiles" viewBox="0 0 ${12*T2} ${8*T2}" role="img" aria-label="Map of states on route: ${states.join(', ')}">${m}</svg>
${none?`<div class="strict"><b>${states.length} state${states.length>1?'s':''}: ${states.map(s=>NAMES[s]).join(' → ')}.</b><br>No trailer selected, so trailer brake thresholds and towing speed limits don't apply. Pick a trailer to see each state's rules.</div>`:`<div class="strict"><b>${states.length} state${states.length>1?'s':''}: ${states.map(s=>NAMES[s]).join(' → ')}.</b><br>Strictest brake rule for this trailer on this route: ${th?`${NAMES[th[1]]}, brakes at ${fmt(th[0])} lb${isRV(cc.r)?' (travel-trailer rule)':''}`:'none with a fixed weight'}. Your loaded trailer: ${fmt(G)} lb, brakes: ${({none:'none',electric:'electric',surge:'surge',eoh:'electric-over-hydraulic'})[S.trailer.brakes]}.${bads.length?` <span class="bad"><b>Not legal without brakes in ${bads.join(', ')}.</b></span>`:''}${warns.length?` <span class="warn">Check brakes for ${warns.join(', ')} (stopping-distance rule).</span>`:''}${slow.length?`<br>Reduced towing speed limits: ${slow.map(s=>s+' ('+SPD[s].split(' (')[0]+')').join('; ')}.`:''}</div>
<div class="states">${states.map((s,i)=>{const[bs,bm]=brakeStat(s,cc);return`<div class="st"><h3><span>${i+1}. ${NAMES[s]}</span><em>${s}</em></h3><p><span class="pill ${bs}">${bm}</span></p><p>Trailer brakes required at: <b>${lawTxt(s)}</b></p><p>Towing speed: ${SPD[s]||'Posted limit; no separate towing limit found'}</p>${NOTE[s]?`<p class="hint">${NOTE[s]}</p>`:''}</div>`}).join('')}</div>
`}${none?'':`<h3 style="margin-top:22px">Rules that apply almost everywhere</h3>
<ul class="prac">${UNIV.map(u=>`<li>${u}</li>`).join('')}</ul>`}${lawTable()}`;
}
const UNIV=['Safety chains or cables are required; most states also require a breakaway system on braked trailers.','Working tail, brake and turn lights plus a rear license plate light on the trailer.','Mirrors that give a clear view at least about 200 ft behind; add extensions if the trailer is wider than the truck.','Maximum width is generally 8.5 ft (102 in); combined length is commonly limited to around 65 ft. Wider or longer needs a permit.','Riding in a towed travel trailer is prohibited in most states; a few allow it in fifth wheels with conditions.','Heavy non-commercial combinations (over 26,000 lb GCWR with a trailer over 10,000 lb) need a Class A or special license in some states, and a CDL for commercial use.'];
function lawTable(){return`<details style="margin-top:16px"><summary>All 50 states: trailer brake thresholds and towing speed notes</summary><div class="scroll"><table class="stack"><thead><tr><th>State</th><th>Trailer brakes required at</th><th>Towing speed</th><th>Notes</th></tr></thead><tbody>${Object.keys(NAMES).map(k=>`<tr><td>${NAMES[k]}</td><td>${lawTxt(k)}</td><td>${SPD[k]||'Posted'}</td><td>${NOTE[k]||''}</td></tr>`).join('')}</tbody></table></div></details>`}
['rFrom','rVia','rTo','rMph','rMpg'].forEach((id,i)=>{const k=['from','via','to','mph','mpg'][i];$('#'+id).oninput=e=>{S.route[k]=i>2?(+e.target.value||0):e.target.value;save()}});
$('#rGo').onclick=()=>{renderRoute();renderRent()};['rFrom','rVia','rTo'].forEach(id=>$('#'+id).addEventListener('keydown',e=>{if(e.key==='Enter')renderRoute()}));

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
function renderRigCheck(){let n=0,d=0;
 $('#rcList').innerHTML=RCHECK.map(([h,list],g)=>`<section><h3>${esc(h)}</h3>${list.map((x,i)=>{n++;const on=!!S.rck[rkKey(g,i)];if(on)d++;return`<label><input type="checkbox" data-rk="${rkKey(g,i)}" ${on?'checked':''}>${esc(x)}</label>`}).join('')}</section>`).join('');
 $('#rcProg').innerHTML=`<b>${d} of ${n} checked</b><div class="prog"><div style="width:${d/n*100}%"></div></div>`}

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
$('#rcList').addEventListener('change',e=>{const k=e.target.dataset.rk;if(!k)return;S.rck[k]=e.target.checked;save();renderRigCheck()});
$('#rcReset').onclick=()=>{S.rck={};save();renderRigCheck()};
// ---------- checklist ----------
const ckKey=(g,i)=>g+'.'+i;
function renderChecklist(){let n=0,d=0;const none=noTr();
 $('#clList').innerHTML=CHECK.map(([h,list,fl],g)=>{const rows=list.map((x,i)=>{if(none&&fl&&fl[i])return'';n++;const on=!!S.check[ckKey(g,i)];if(on)d++;return`<label><input type="checkbox" data-ck="${ckKey(g,i)}" ${on?'checked':''}>${esc(x)}</label>`}).join('');return rows?`<section><h3>${esc(h)}</h3>${rows}</section>`:''}).join('')+(none?'<p class="hint">Hitch, safety chain, trailer light, trailer brake and trailer tire checks are hidden while no trailer is selected.</p>':'');
 $('#clProg').innerHTML=`<b>${d} of ${n} checked</b><div class="prog"><div style="width:${d/n*100}%"></div></div>`}
$('#clList').addEventListener('change',e=>{const k=e.target.dataset.ck;if(!k)return;S.check[k]=e.target.checked;save();renderChecklist()});
$('#clReset').onclick=()=>{S.check={};save();renderChecklist()};

// ---------- report / PDF ----------
const META=[['mName','name'],['mRent','rent'],['mRes','res'],['mTruck','truck'],['mTrailer','trailer'],['mPick','pick'],['mRet','ret'],['mNotes','notes']];
META.forEach(([id,k])=>{$('#'+id).oninput=e=>{S.meta[k]=e.target.value.slice(0,600);save()}});
[['pCheck','check'],['pLaws','laws'],['pPlan','plan'],['pRig','rig'],['pTk','tickets']].forEach(([id,k])=>{$('#'+id).onchange=e=>{S.pdf[k]=e.target.checked;save()}});
let DL=null,dlReady=false;
(async()=>{try{if(window.claude&&window.claude.use)DL=await window.claude.use('downloads')}catch(e){}dlReady=true;pdfUI()})();
function pdfUI(){const b=$('#pdfGo'),m=$('#pdfMsg');if(!dlReady){m.textContent='Getting the PDF tool ready…';return}
 if(!window.jspdf){b.disabled=true;m.textContent='The PDF library didn\'t load. Use “Copy report as text” instead.';return}
 if(!DL)DL={save:async({filename,data})=>{const u=URL.createObjectURL(data),l=document.createElement('a');l.href=u;l.download=filename;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);return{status:'saved'}}};
 b.disabled=false;m.textContent=''}
const A=s=>String(s??'').replace(/[→]/g,'->').replace(/[≈]/g,'~').replace(/[–—]/g,'-').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/…/g,'...').replace(/[^\x00-\xFF]/g,'');
function stamp(){const d=new Date(),tz=Intl.DateTimeFormat().resolvedOptions().timeZone,day=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;return{d,txt:d.toLocaleString('en-US',{weekday:'short',year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}),tz,day,id:'TRP-'+day.replace(/-/g,'')+'-'+d.getTime().toString(36).slice(-4).toUpperCase()}}
function verdict(L){L=L.filter(x=>x[0]!=='info');return L.some(x=>x[0]==='bad')?['DOES NOT PASS',[195,50,42]]:L.some(x=>x[0]==='warn')?['PASSES WITH WARNINGS',[166,86,0]]:['PASSES ALL CHECKS',[14,122,79]]}
// Print version of the plan for the PDF: white paper instead of asphalt, so colours meant for the
// dark background are swapped for darker ones that read on paper.
const PRINT_PLAN=[['.lb{fill:#c4ccd1','.lb{fill:#3c4448'],['fill="#e6eaed" stroke="#9aa4ab"','fill="#e6eaed" stroke="#5d656b"'],
 ['stroke="#ffffff" stroke-width=".1"','stroke="#5d656b" stroke-width=".08"'],['stroke="#c9d0d5" stroke-width=".3"','stroke="#7b858c" stroke-width=".3"'],
 ['stroke="#14181b" stroke-width=".14" paint-order','stroke="#ffffff" stroke-width=".14" paint-order'],['#5fd3ff','#1d6fb8'],
 ['#3fcf8e','#0e7a4f'],['#ffa94d','#a65600'],['#ff6b5e','#c3322a'],['#e3e8eb','#7b858c'],['#59626a','#8a939a'],['fill="#e9ecee" fill-opacity=".55" data-road','fill="#c3c9cd" fill-opacity="1" data-road']];
async function planPng(c){const g=c.g,vb=vbox(g,false),W=1600,H=Math.round(W*vb[3]/vb[2]);
 let inner=planInner(c,false).replace(/ id="(world|ov|dm|rg)"/g,'');for(const[a,b]of PRINT_PLAN)inner=inner.split(a).join(b);
 const sv=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${vb.join(' ')}"><rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="#ffffff"/>${inner}</svg>`;
 const url=URL.createObjectURL(new Blob([sv],{type:'image/svg+xml'}));
 try{const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});const cv=document.createElement('canvas');cv.width=W;cv.height=H;cv.getContext('2d').drawImage(img,0,0);return{data:cv.toDataURL('image/jpeg',.86),w:W,h:H}}catch(e){return null}finally{URL.revokeObjectURL(url)}}
// brand artwork for the PDF (white paper: the light logos): the <img> tags' own src, whatever the screen shows
// (img/brand/, or the offline file's inlined copies)
async function brandImg(sel){const el=document.querySelector(sel);if(!el||!el.getAttribute('src'))return null;
 try{const im=new Image();im.src=new URL(el.getAttribute('src'),document.baseURI).href;await im.decode();const cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;cv.getContext('2d').drawImage(im,0,0);return{data:cv.toDataURL('image/png'),w:im.naturalWidth,h:im.naturalHeight}}catch(e){return null}}
async function buildPdf(){
 const{jsPDF}=window.jspdf,doc=new jsPDF({unit:'pt',format:'letter'}),PW=612,PH=792,M=42,CW=PW-2*M;let y=M;
 const c=compute(),t=c.t,r=c.r,L=checks(c),st=stamp(),mt=S.meta;
 const font=(sz,b,col=[22,25,27])=>{doc.setFont('helvetica',b?'bold':'normal');doc.setFontSize(sz);doc.setTextColor(...col)};
 const need=h=>{if(y+h>PH-50){doc.addPage();y=M}};
 const para=(txt,sz=10,b=false,col)=>{font(sz,b,col);const lines=doc.splitTextToSize(A(txt),CW);for(const ln of lines){need(sz*1.35);doc.text(ln,M,y);y+=sz*1.35}};
 const head=txt=>{need(34);y+=8;font(13,true);doc.text(A(txt),M,y);y+=6;doc.setDrawColor(255,200,30);doc.setLineWidth(2);doc.line(M,y,M+CW,y);y+=14};
 const table=(cols,rows,widths)=>{const rowH=15;need(rowH*2);font(8.5,true,[93,101,107]);let x=M;cols.forEach((h,i)=>{doc.text(A(h),i&&widths[i]<0?x+Math.abs(widths[i])-2:x+2,y,{align:i&&widths[i]<0?'right':'left'});x+=Math.abs(widths[i])});y+=5;doc.setDrawColor(200);doc.setLineWidth(.5);doc.line(M,y,M+CW,y);y+=11;
  for(const row of rows){font(9.5,false);const cells=row.map((v,i)=>doc.splitTextToSize(A(Array.isArray(v)?v[0]:v),Math.abs(widths[i])-6));const h=Math.max(...cells.map(cl=>cl.length))*11.5+3.5;need(h);x=M;
   row.forEach((v,i)=>{const col=Array.isArray(v)?v:null;font(9.5,false,col?col[1]:undefined);doc.text(cells[i],widths[i]<0?x+Math.abs(widths[i])-2:x+2,y,{align:widths[i]<0?'right':'left'});x+=Math.abs(widths[i])});y+=h;doc.setDrawColor(230);doc.line(M,y-9,M+CW,y-9)}y+=4};
 // title block
 doc.setFillColor(243,244,245);doc.rect(0,0,PW,92,'F');doc.setFillColor(255,200,30);doc.rect(0,92,PW,3,'F');
 font(22,true);doc.text('Tow rig weight and load report',M,44);
 {const lg=await brandImg('.brand-logo');if(lg){const room=PW-M-(M+doc.getTextWidth('Tow rig weight and load report')+18),w=Math.min(190,room,lg.w),h=w*lg.h/lg.w;if(w>60)doc.addImage(lg.data,'PNG',PW-M-w,(92-h)/2,w,h)}}
 font(22,true);font(10,false,[80,88,94]);doc.text(A(`Created ${st.txt} (${st.tz})`),M,64);doc.text(A(`Report ${st.id}`),M,78);
 y=122;let[vt,vc]=verdict(L);const near=rowsFor(c).filter(([,v,cap,,wa])=>status(v,cap,wa)==='warn').length;if(near&&vt==='PASSES ALL CHECKS')vt=`PASSES (${near} near limit)`;font(15,true,vc);doc.text(vt,M,y);font(10,false);doc.text(A(c.none?`No trailer · Truck ${fmt(c.truck)} lb · Payload left ${fmt(c.payCap-c.pay)} lb`:`Tongue ${fmt(c.TW)} lb (${c.twPct.toFixed(1)}%) · Trailer ${fmt(c.G)} lb · Combined ${fmt(c.GCW)} lb`),M+CW,y,{align:'right'});y+=18;
 const metaRows=[['Prepared for',mt.name],['Rental company / location',mt.rent],['Reservation / contract #',mt.res],['Truck plate / unit',mt.truck],['Trailer plate / unit',mt.trailer],['Pickup date',mt.pick],['Return date',mt.ret]].filter(x=>x[1]);
 if(lastStates)metaRows.push(['Planned route',`${lastStates.a.label} to ${lastStates.b.label}${lastStates.v?' via '+lastStates.v.label:''} (~${fmt(lastStates.mi)} mi)`]);
 if(metaRows.length){head('Trip and rental details');table(['Field','Value'],metaRows,[170,CW-170])}
 if(mt.notes){para('Notes: '+mt.notes,10)}
 head('Tow vehicle');para(`${t.name||'Custom truck'}${t.drw?' (dual rear wheels)':''} - GVWR Class ${vclass(t.gvwr)}`,11,true);
 para(`Data source: ${({chart:'manufacturer towing chart',spec:'published spec listing',approx:'approximate, class-typical values',custom:'entered or edited by user'})[t.src||'custom']}${t.est&&t.est.length?'; estimated: '+t.est.map(k=>((FT.find(f=>f[0]===k)||[,k])[1]).toLowerCase()).join(', '):''}. Verify against the door-jamb label.`,9,false,[93,101,107]);
 table(['Rating','Value'],[['Curb weight',fmt(t.curb)+' lb'],['GVWR',fmt(t.gvwr)+' lb'],['GCWR',fmt(t.gcwr)+' lb'],['Conventional tow rating',fmt(t.tow)+' lb'],['Fifth-wheel / gooseneck rating',t.fw?fmt(t.fw)+' lb':'n/a'],['Axle ratings front / rear',fmt(t.fawr)+' / '+fmt(t.rawr)+' lb'],['Hitch max tongue',fmt(t.tw)+' lb'],['Wheelbase',t.wb+' in'],[ENCL.has(t.cat)||t.box?'Cargo area':'Bed',`${fi(c.g.bedLen).replace('−','-')} long x ${Math.round(+t.bedw||0)} in wide${+t.wellw&&+t.wellw<+t.bedw-.5?`, ${Math.round(+t.wellw)} in between wheel wells`:''}`],['Height / load floor',`${fi(t.ht/12)} overall, floor ${fi(t.floorh/12)} off the ground${+t.cargoh>0?`, ${encArea(t)?'interior':'bed depth'} ${fi(t.cargoh/12)}`:''}`],['Overall rig height',(()=>{const R=rigHeight(c);return fi(R.h/12)+(R.h>LEGAL_H?' (over 13\'6")':'')})()],['People aboard / cab cargo',S.cab.n+' at '+fmt(S.cab.avg)+' lb avg / '+fmt(S.cab.cargo)+' lb'],['Weight-distribution hitch',c.none?'n/a (no trailer)':r.type==='bp'?(S.wdh.on?`Yes, ${S.wdh.f}% front restore`:'No'):'n/a']],[220,CW-220]);
 head('Trailer');if(c.none)para('No trailer: this report covers the truck on its own.',10);else{para(`${r.name||'Custom trailer'} (${r.type==='bp'?'bumper pull':r.type==='fw'?'fifth wheel':'gooseneck'})`,11,true);
 table(['Spec','Value'],[['Deck',`${r.len} x ${r.wid} ft`],['Empty weight',fmt(r.dry)+' lb'],['GVWR',fmt(r.gvwr)+' lb'],['Axles',`${r.axles} x ${fmt(r.axcap)} lb`],['Deck height / '+(envOf('trailer',t,r)==='enc'?'interior':'sides'),`${fi((+r.dh||0)/12)} / ${+r.ih>0?fi(r.ih/12):'none (flat deck)'}`],['Brakes',({none:'none',electric:'electric',surge:'surge (hydraulic)',eoh:'electric-over-hydraulic'})[r.brakes]],['Data source',(r.brand&&r.url?`${r.brand} page (${r.url.replace(/^https?:\/\//,'').replace(/\/$/,'')})${r.checked?', checked '+r.checked:''}${r.est&&r.est.length?'; estimated: '+r.est.map(k=>({len:'length',wid:'width',axles:'axles',axcap:'axle rating',dry:'empty weight',gvwr:'GVWR',brakes:'brakes',tng:'tongue length',axp:'axle position',ep:'empty tongue %',dh:'deck height',ih:'interior height'})[k]||k).join(', '):''}`:null)||({rental:'U-Haul published spec',typical:'typical for this size',maker:'maker spec for one model',mine:'user saved trailer'})[r.src]||'entered by user']],[220,CW-220])}
 head('Load');const ld=S.items.filter(i=>i.zone!=='stage');
 para('Positions are measured from the front wall and the right-hand (passenger) side of the trailer deck or truck bed. Edge = nearest edge of the item; center = middle of the item.',8.5,false,[93,101,107]);
 const fx=v=>fi(v).replace('−','-');
 table(['Item','Where','Weight','Front edge','Center fr. front','Right edge','Center fr. right'],ld.length?ld.map(i=>{const d=dimsOf(i,c.g);return[i.name+(i.pile?` (${i.pile.yd} yd)`:'')+`, ${fi(itemH(i)).replace('−','-')} tall`,i.zone==='trailer'?'Trailer':'Bed',fmt(i.w)+' lb',fx(d.fE),fx(d.fC),fx(d.rE),fx(d.rC)]}).concat([['Total cargo','',fmt(c.cargoT+c.cargoB)+' lb','','','','']]):[['No cargo loaded','','','','','','']],[CW-370,48,64,-60,-68,-60,-70]);
 if(S.pdf.plan){const im=await planPng(c);if(im){const ih=(CW-8)*im.h/im.w;need(ih+28);doc.addImage(im.data,'JPEG',M+4,y+4,CW-8,ih);doc.setDrawColor(150,156,161);doc.setLineWidth(.75);doc.rect(M,y,CW,ih+8);y+=ih+22;para(c.none?'Plan view: blue = bed or cargo-area cargo; darker blocks in the bed are the wheel wells.':'Plan view: yellow = trailer cargo, blue = bed cargo, green band = target trailer center of gravity, marker = current CG.',8.5,false,[93,101,107])}}
 head('Weights against ratings');
 const scol={ok:[14,122,79],warn:[166,86,0],bad:[195,50,42]};
 table(['Measure','Weight','Rating','Use','Status'],(c.none?[]:[['Tongue weight',fmt(c.TW)+' lb',`${range(r)[0]}-${range(r)[1]}% target`,c.twPct.toFixed(1)+'%',(()=>{const[lo,hi]=range(r);const s=c.twPct<lo||c.twPct>hi+5?'bad':c.twPct>hi?'warn':'ok';return[{ok:'OK',warn:'High',bad:c.twPct<lo?'Low':'Too high'}[s],scol[s]]})()]]).concat(rowsFor(c).map(([n,v,cap,,wa])=>{const s=status(v,cap,wa);return[n,fmt(v)+' lb',fmt(cap)+' lb',Math.round(v/cap*100)+'%',[{ok:'OK',warn:'Near limit',bad:'OVER'}[s],scol[s]]]})),[160,85,95,55,-(CW-395)]);
 if(!c.none)para(`Side-to-side balance: ${sideTxt(c)}.${c.g.conv?` Tongue lifts ${fmt(c.unloaded)} lb off the steer axle${S.wdh.on?`; WDH restores ${fmt(c.unloaded-c.frontLoss)} lb`:''}.`:''}`,9.5);
 if(c.level){const lv=c.level;head('Hitch height and trailer level');
  table(['Measure','Value'],[[lv.type==='bp'?'Ball height, unloaded (flat mount)':lv.type==='gn'?'Gooseneck ball height, unloaded':'Fifth-wheel saddle height, unloaded',lv.base.toFixed(1)+' in'],...(lv.type==='bp'?[['Ball mount',lv.auto?mountTxt(lv.rec)+' (recommended)':mountTxt(lv.set)]]:[]),['Truck squat at the hitch under this load',lv.drop.toFixed(1)+' in'],['Loaded height',lv.ball.toFixed(1)+' in'],[lv.type==='fw'?'Pin plate height, trailer level':'Coupler height, trailer level',lv.cpl+' in'],['Trailer pitch',`${lv.off>=0?'nose up':'nose down'} ${Math.abs(lv.deg).toFixed(1)} deg (${Math.abs(lv.off).toFixed(1)} in ${lv.off>=0?'high':'low'}); sweet spot ${lv.sweet[0].toFixed(1)} to +${lv.sweet[1].toFixed(1)} deg`],['Recommendation',levelAdvice(lv).replace(/<[^>]+>/g,'')],...(Math.abs(lv.dTW)>=5?[['Pitch effect on tongue weight',(lv.dTW>0?'+':'-')+fmt(Math.abs(Math.round(lv.dTW)))+' lb (included)']]:[]),...(lv.axl?[['Trailer axles front / rear',fmt(Math.round(lv.axl.front))+' / '+fmt(Math.round(lv.axl.rear))+' lb (each rated '+fmt(lv.axl.cap)+')']]:[]),...(lv.rail!=null?[['Bed-rail clearance under the overhang',lv.rail.toFixed(1)+' in (keep 6+)']]:[])],[220,CW-220])}
 head('Warnings');if(L.length)L.forEach(([s,m])=>para((s==='bad'?'[FAIL] ':s==='info'?'[NOTE] ':'[WARN] ')+m,10,false,scol[s]||[93,101,107]));else para(c.none?'No warnings. Every truck rating is within limits.':'No warnings. Every rating is within limits and tongue weight is in range.',10,false,scol.ok);
 if(S.pdf.tickets){let TK=[];try{TK=TowDB.user.listTickets()}catch(e){}
  if(TK.length){head('Scale tickets');const lbs=v=>v==null||v===''?'-':fmt(+v);
   table(['Weighed','Where / ticket','Steer','Drive','Trailer','Gross'],TK.slice(0,12).map(k=>[(k.weighed_at||new Date(k.created_at).toLocaleDateString())+(k.kind==='truck'?' (truck alone)':''),[k.location,k.ticket_no?'#'+k.ticket_no:'',k.full_ticket_no?'reweigh':''].filter(Boolean).join(' ')||'-',lbs(k.steer_lb),lbs(k.drive_lb),k.kind==='truck'?'-':lbs(k.trailer_lb),lbs(k.gross_lb)]),[110,CW-110-4*62,-62,-62,-62,-62]);
   const hk=TK.find(k=>k.kind==='combo'&&+k.trailer_lb>0),al=hk&&TK.find(k=>k.kind==='truck'&&Math.abs(new Date(k.created_at)-new Date(hk.created_at))<36e5*24);
   if(hk&&al){const tw=(+hk.steer_lb+ +hk.drive_lb)-(+al.steer_lb+ +al.drive_lb),trw=+hk.gross_lb-+al.gross_lb;if(trw>0)para(`From the latest hooked-up and truck-alone tickets: tongue weight about ${fmt(Math.round(tw))} lb (${(tw/trw*100).toFixed(1)}% of a ${fmt(Math.round(trw))} lb trailer).`,9.5)}
   if(TK.length>12)para(`Plus ${TK.length-12} older ticket${TK.length>13?'s':''} saved on this device.`,8.5,false,[93,101,107])}}
 if(S.pdf.rig){head('Rigging plan');const R=rigAll();
  if(!R.length)para('No items loaded.',10);else{
  para('Tie-down counts and ratings per 49 CFR 393.100-393.136 and WSTDA T-1. Credited WLL must be at least half the item weight; direct tie-downs count half their WLL, over-the-top straps to the opposite side count in full.',8.5,false,[93,101,107]);
  table(['Item','Method','Tie-downs','Credited / needed'],R.map(x=>{if(x.kind==='pile')return[x.it.name,'Loose bulk','Tarp (see below)','-'];if(x.kind==='animal')return[x.it.name,'Live animal','None: stall, dividers, quick-release tie','-'];if(!x.cls)return[x.it.name,KINDS[x.kind],'Not enough rating',['-',[195,50,42]]];const ok=x.cred>=x.req;return[x.it.name+` (${fmt(x.W)} lb)`,KINDS[x.kind]+(x.env==='enc'?', enclosed':', open'),`${x.n} x ${STR[x.cls][0]} (WLL ${fmt(effWll(x.cls))})`,[`${fmt(x.cred)} / ${fmt(x.req)} lb`,ok?[14,122,79]:[195,50,42]]]}),[130,120,170,CW-420]);
  R.filter(x=>x.pos.length).forEach(x=>{para(x.it.name+':',9.5,true);x.pos.forEach(p=>para('- '+p,9))});
  ['trailer','bed'].forEach(z=>{const P=R.filter(x=>x.kind==='pile'&&x.it.zone===z);if(!P.length)return;const T2=tarpFor(z,P);if(!T2)return;
   para(`Tarp (${z}): ${T2.pick[0]} x ${T2.pick[1]} ft ${T2.fine?'solid poly/vinyl or fine mesh':'heavy-duty mesh'}; pile ${fi(T2.dep)} deep vs ~${fi(T2.sh)} sides${T2.heaped?' (heaped: cover required)':''}${T2.flat?' - NO SIDES: bulk cannot be contained on a flat deck':''}. Bungees every 18-24 in, front edge tucked.`,9.5)});
  const tot=rigTotals(R);if(Object.keys(tot).length)para('Bring: '+Object.entries(tot).map(([k,n])=>`${n} x ${STR[k][0]}`).join(', ')+', edge protectors, spare straps.',9.5,true)}
}
 if(S.pdf.laws){head('State laws on the route');
  if(c.none)para('No trailer selected, so trailer brake thresholds and towing speed limits do not apply.'+(lastStates?` Route: ${lastStates.states.map(s=>NAMES[s]).join(' to ')} (~${fmt(lastStates.mi)} mi).`:''),10);
  else if(lastStates){const G=c.G;table(['State','Brakes required at','Your trailer','Towing speed / notes'],lastStates.states.map(s=>{const[bs,bm]=brakeStat(s,c);return[NAMES[s],lawTxt(s),[bm,scol[bs]],[SPD[s]||'Posted limit',NOTE[s]||''].filter(Boolean).join('. ')]}),[90,140,120,CW-350]);UNIV.forEach(u=>para('- '+u,9))}
  else para('No route planned. Plan a route in the planner to include state-by-state rules.',10)}
 // checklist sheet: each checklist gets a full page; the sheet always starts on an odd page so in
 // two-sided printing the pre-trip checklist is the front and the rigging checklist the back of one
 // loose sheet, no matter how long the pages before it run.
 const lists=[];if(S.pdf.check)lists.push(['Pre-trip gear checklist',CHECK,S.check,ckKey,'items checked']);if(S.pdf.rig)lists.push(['Rigging checklist',RCHECK,S.rck,rkKey,'rigging checks ticked']);
 if(lists.length){
  doc.addPage();if(doc.getNumberOfPages()%2===0){font(10,false,[150,156,161]);doc.text('This page intentionally left blank so the checklists print on their own sheet.',PW/2,PH/2,{align:'center'});doc.addPage()}
  const TOP=M+40,BOT=PH-118;// room under the list for the tally and signature lines
  const clLayout=(list,sz,draw,ticks,key)=>{let yy=TOP,n=0,d=0;const lh=sz*1.25;
   list.forEach(([h,items,fl],gi)=>{if(c.none&&fl&&items.every((_,i)=>fl[i]))return;yy+=sz*0.5;if(draw){font(sz+1.5,true);doc.text(A(h),M,yy)}yy+=sz*1.6;
    items.forEach((x,i)=>{if(c.none&&fl&&fl[i])return;n++;const on=!!ticks[key(gi,i)];if(on)d++;font(sz,false);const ln=doc.splitTextToSize(A(x),CW-20);
     if(draw){const bx=sz*0.95;doc.setDrawColor(90);doc.setLineWidth(.8);doc.rect(M,yy-bx+1,bx,bx);
      if(on){doc.setDrawColor(14,122,79);doc.setLineWidth(1.6);doc.line(M+bx*.2,yy-bx*.45+1,M+bx*.45,yy-bx*.15+1);doc.line(M+bx*.45,yy-bx*.15+1,M+bx*.9,yy-bx*.8+1)}
      font(sz,false,on?[93,101,107]:undefined);doc.text(ln,M+18,yy,{lineHeightFactor:1.25})}
     yy+=ln.length*lh+sz*0.5});yy+=sz*0.3});return{h:yy,n,d}};
  lists.forEach(([title,list,ticks,key,tally],li)=>{if(li)doc.addPage();
   let sz=9.5;while(sz>7&&clLayout(list,sz,false,ticks,key).h>BOT)sz-=0.25;
   font(8.5,false,[93,101,107]);{const hl=doc.splitTextToSize(A(`Report ${st.id} · ${t.name||'Custom truck'}${c.none?', no trailer':' with '+(r.name||'custom trailer')}`),CW-110);doc.text(hl[0]+(hl.length>1?'...':''),M,M-8)}
   doc.text(lists.length>1?(li?'Checklist sheet: back':'Checklist sheet: front'):'Checklist sheet',PW-M,M-8,{align:'right'});
   font(16,true);doc.text(A(title),M,M+14);doc.setDrawColor(255,200,30);doc.setLineWidth(2);doc.line(M,M+21,M+CW,M+21);
   const res=clLayout(list,sz,true,ticks,key);y=Math.max(res.h+6,BOT+6);
   font(9.5,true);doc.text(`${res.d} of ${res.n} ${tally} at time of report.`,M,y);y+=40;
   doc.setDrawColor(120);doc.setLineWidth(.6);doc.line(M,y,M+230,y);doc.line(M+280,y,M+CW,y);font(8.5,false,[93,101,107]);doc.text('Inspected by (signature)',M,y+11);doc.text('Date and time',M+280,y+11)})}
 // footer on every page
 const pages=doc.getNumberOfPages(),mk=await brandImg('.foot-brand img'),mw=mk?34:0,mh=mk?mw*mk.h/mk.w:0;for(let i=1;i<=pages;i++){doc.setPage(i);font(7.5,false,[120,126,131]);if(mk)doc.addImage(mk.data,'PNG',M,PH-30-mh/2,mw,mh);doc.text(A(`${st.id} · Calculated estimates from entered and published ratings; confirm with door-jamb labels, trailer VIN plate and a scale. State rules summarized from published compilations; verify with each state.`),M+(mk?mw+8:0),PH-26,{maxWidth:CW-60-(mk?mw+8:0)});doc.text(`Page ${i} of ${pages}`,PW-M,PH-26,{align:'right'})}
 return{blob:doc.output('blob'),name:`${st.id}_${st.day}.pdf`}
}
$('#pdfGo').onclick=async()=>{const m=$('#pdfMsg'),b=$('#pdfGo');b.disabled=true;m.textContent='Building the PDF…';
 try{const{blob,name}=await buildPdf();const res=await DL.save({filename:name,data:blob});m.textContent=res.status==='delivered'?'PDF sent.':'PDF saved: '+name}
 catch(e){const code=e&&e.code;m.textContent=code==='declined'?'Save cancelled.':code==='rate_limited'?'A save prompt is already open. Try again in a moment.':code==='host_unavailable'?'This app can\'t save files. Open the planner in a browser or on a computer to save the PDF.':'The PDF couldn\'t be saved'+(code?' ('+code+')':'')+'. You can copy the report as text instead.'}
 finally{b.disabled=false}};
$('#copyRep').onclick=e=>{const c=compute(),st=stamp(),mt=S.meta;let n=0,d=0;CHECK.forEach(([h,l,fl],g)=>l.forEach((x,i)=>{if(c.none&&fl&&fl[i])return;n++;if(S.check[ckKey(g,i)])d++}));
 const txt=`TOW RIG REPORT ${st.id}\nCreated ${st.txt} (${st.tz})\n${verdict(checks(c))[0]}\n`+[['Prepared for',mt.name],['Rental',mt.rent],['Reservation',mt.res],['Truck unit',mt.truck],['Trailer unit',mt.trailer],['Pickup',mt.pick],['Return',mt.ret],['Notes',mt.notes]].filter(x=>x[1]).map(x=>x[0]+': '+x[1]).join('\n')+'\n\n'+summaryText(c)+(lastStates?`\n\nRoute: ${lastStates.states.join(' > ')} (~${fmt(lastStates.mi)} mi)`:'')+`\nChecklist: ${d} of ${n} checked`;
 copyText(txt,e.target,'Copy report as text')};

function renderLoadSheet(){const g=geo(),L=S.items.filter(i=>i.zone!=='stage').map(i=>[i,dimsOf(i,g)]).sort((a,b)=>(a[0].zone>b[0].zone?-1:a[0].zone<b[0].zone?1:0)||a[1].fE-b[1].fE);
 $('#loadSheet').innerHTML=`<thead><tr><th>Item</th><th>Where</th><th>Weight</th><th>Height</th><th>Front edge</th><th>Front to center</th><th>Right edge</th><th>Right to center</th></tr></thead><tbody>`+(L.length?L.map(([i,d])=>`<tr><td>${esc(i.name)}</td><td>${i.zone==='trailer'?'Trailer':'Bed'}</td><td class="n">${fmt(i.w)} lb</td><td class="n">${fi(itemH(i))}${+i.H>0||i.pile?'':' <small>est.</small>'}</td><td class="n">${fi(d.fE)}</td><td class="n">${fi(d.fC)}</td><td class="n">${fi(d.rE)}</td><td class="n">${fi(d.rC)}</td></tr>`).join(''):'<tr><td>No cargo loaded</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>')+'</tbody>'}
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
$('#showDims').onchange=e=>{S.showDims=e.target.checked;save();render()};
const safe=(f,...a)=>{try{f(...a)}catch(e){console.error(f.name,e)}};
function render(full=true){const c=compute();safe(renderPlan,c);if(tickets)safe(()=>tickets.planChanged());if(p3on)safe(()=>p3.update());safe(renderTicket,c);safe(renderLoadSheet);safe(renderBulk);if(full||!document.activeElement?.closest('#sel'))safe(renderSel);if($('#rOut').innerHTML)safe(renderRoute);safe(renderRent);
 const ids=new Set(S.items.map(i=>String(i.id)));for(const k in S.rig.k)if(!ids.has(String(k)))delete S.rig.k[k];
 safe(renderRig);safe(renderRigCheck);findSoon()}
// the finders test every truck / trailer in the library: only while their panel is open, and once per burst of changes
let findT=0;function findSoon(){clearTimeout(findT);findT=setTimeout(()=>{if($('#finder').hidden)return;safe(findTrucks);safe(findTrailers)},250)}
function init(){truckOpts('');trailerOpts();$('#qPeople').value=S.cab.n;
 $('#rFrom').value=S.route.from;$('#rVia').value=S.route.via;$('#rTo').value=S.route.to;$('#rMph').value=S.route.mph;$('#rMpg').value=S.route.mpg;
 $('#fTruckOn').checked=S.find.truck;$('#fTrailerOn').checked=S.find.trailer;$('#fTruckCat').value=S.find.cat;$('#fSameType').checked=S.find.same;$('#fStaged').checked=S.find.staged;
 META.forEach(([id,k])=>{$('#'+id).value=S.meta[k]||''});$('#rDays').value=S.rent.days;$('#rTrip').value=S.rent.trip;$('#rMiles').value=S.rent.miles;$('#rProt').checked=S.rent.prot;$('#bMat').value=S.bulk.m;$('#bWet').value=S.bulk.wet;$('#bYd').value=S.bulk.yd;$('#bDepth').value=S.bulk.depth;$('#showDims').checked=S.showDims;$('#pCheck').checked=S.pdf.check;$('#pLaws').checked=S.pdf.laws;$('#pPlan').checked=S.pdf.plan;$('#pRig').checked=S.pdf.rig;$('#pTk').checked=S.pdf.tickets!==false;$('#gPref').value=S.rig.pref;$('#gAnc').value=S.rig.anc;$('#gUnm').checked=S.rig.unm;$('#gShow').checked=S.rig.show;
 buildForms();normalize();truckInfo();trailerUI();renderChecklist();renderRigCheck();render();renderRoute();renderRent();pdfUI()}
// ---------- my saved trailers ----------
const cleanName=n=>(n||'My trailer').replace(/ \(edited\)$/,'');
let myDel=null;
function renderMy(){const r=S.trailer,isMy=S.trailerP.startsWith('my-'),cur=isMy?MY.find(t=>t.id===S.trailerP):null;
 $('#myTr').innerHTML=`<h4>My saved trailers</h4><p class="hint" style="margin:0 0 8px">Edit any field above, name it and save it. Saved trailers appear in the trailer list under "My saved trailers", stay on this device (they survive Start over) and can be exported to use in another browser or the offline file.</p>
${noTr(r)?'<p class="hint" style="margin:0">No trailer selected. Use one of your saved trailers below, or pick a trailer to edit and save it.</p>':`<div class="row2"><label>Name<input id="myName" value="${esc(cleanName(r.name))}" maxlength="60"></label>${isMy?`<button id="myUpd" class="pri"${r.dirty?'':' disabled'}>Update "${esc(cur?cur.name:'')}"</button><button id="myNew">Save as new</button>`:`<button id="myNew" class="pri">Save to my trailers</button>`}</div>`}
${isMy&&r.dirty?'<p class="warn" style="margin:6px 0 0;font-size:14px">Unsaved changes to this saved trailer.</p>':''}
${MY.length?`<ul>${MY.map(t=>`<li class="${t.id===S.trailerP?'cur':''}"><span><b>${esc(t.name)}</b>${({bp:'Bumper pull',fw:'Fifth wheel',gn:'Gooseneck'})[t.type]} · ${t.len}×${t.wid} ft · ${fmt(t.dry)} lb empty · GVWR ${fmt(t.gvwr)} lb</span><button data-my-use="${t.id}">${t.id===S.trailerP?'In use':'Use'}</button><button data-my-del="${t.id}">${myDel===t.id?'Tap again to delete':'Delete'}</button></li>`).join('')}</ul>`:''}
<div class="btns"><button id="myExp"${MY.length?'':' disabled'}>Export saved trailers</button><label class="btnlike"><input type="file" id="myImp" accept=".json,application/json" hidden>Import…</label><span id="myMsg" class="hint"></span></div>`}
function snapTrailer(name,id){const r=S.trailer,t={};for(const k of['type','len','wid','tng','axp','axles','axcap','dry','gvwr','ep','brakes','cat','dh','ih','cplh'])t[k]=r[k];if(r.brand)t.brand=r.brand;t.cat=t.cat&&t.cat!=='undefined'?t.cat:'mine';return{...t,id,name:name||'My trailer',src:'mine'}}
$('#myTr').addEventListener('click',async e=>{const b=e.target;const name=(($('#myName')||{}).value||'').trim()||'My trailer';
 if(b.id==='myNew'){const t=snapTrailer(name,'my-'+Date.now().toString(36));MY.push(t);saveMY();S.trailer={...t};S.trailerP=t.id;save();trailerOpts();buildForms();render();truckInfo();flash('Saved to my trailers')}
 else if(b.id==='myUpd'){const i=MY.findIndex(t=>t.id===S.trailerP);if(i<0)return;MY[i]=snapTrailer(name,S.trailerP);saveMY();S.trailer={...MY[i]};save();trailerOpts();buildForms();render();truckInfo();flash('Saved trailer updated')}
 else if(b.dataset.myUse)setTrailer(b.dataset.myUse);
 else if(b.dataset.myDel){const id=b.dataset.myDel;if(myDel!==id){myDel=id;renderMy();setTimeout(()=>{if(myDel===id){myDel=null;renderMy()}},4000);return}
  myDel=null;MY=MY.filter(t=>t.id!==id);saveMY();if(S.trailerP===id){S.trailerP='custom';S.trailer.src='custom'}save();trailerOpts();buildForms();truckInfo();flash('Deleted')}
 else if(b.id==='myExp'){const blob=new Blob([JSON.stringify({app:'tow-rig-planner',kind:'trailers',v:1,trailers:MY},null,2)],{type:'application/json'}),fn=`my-trailers_${new Date().toISOString().slice(0,10)}.json`;
  try{if(DL)await DL.save({filename:fn,data:blob});else{const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=fn;document.body.appendChild(l);l.click();l.remove()}$('#myMsg').textContent='Exported '+fn}catch(err){$('#myMsg').textContent='Export failed: '+err.message}}});
$('#myTr').addEventListener('change',async e=>{if(e.target.id!=='myImp')return;const f=e.target.files[0];if(!f)return;
 try{const j=JSON.parse(await f.text()),L=Array.isArray(j)?j:j.trailers;if(!Array.isArray(L))throw new Error('no trailers in file');let n=0;
  for(const t of L){if(!t||!(+t.len>0)||!(+t.gvwr>0))continue;const x={...snapTrailer.call(null,'',''),...t,src:'mine'};for(const k of['len','wid','tng','axp','axles','axcap','dry','gvwr','ep'])x[k]=+x[k]||0;
   x.type=['bp','fw','gn'].includes(x.type)?x.type:'bp';x.name=String(t.name||'Imported trailer').slice(0,60);const dup=MY.findIndex(m=>m.id===t.id);if(t.id&&String(t.id).startsWith('my-')&&dup>=0)MY[dup]={...x,id:t.id};else MY.push({...x,id:'my-'+Date.now().toString(36)+n});n++}
  saveMY();trailerOpts();renderMy();$('#myMsg').textContent=`Imported ${n} trailer${n===1?'':'s'}`}catch(err){$('#myMsg').textContent='Import failed: '+err.message}});

// ---------- tool-wide refresh / reset ----------
let fmT=0;const flash=t=>{const m=$('#fMsg');m.textContent=t;clearTimeout(fmT);fmT=setTimeout(()=>m.textContent='',2200)};
// scale tickets (js/tickets.js): the plan's predicted axle loads and ratings are saved with each ticket for comparison
try{if(window.TowTickets)tickets=TowTickets($('#scale'),{fmt,esc,flash,homeTown:()=>S.route&&S.route.from,snapshot:kind=>{const t=S.truck,r=S.trailer,alone=kind==='truck'||noTr(r);
 const c=alone?compute({trailer:NONE,items:S.items.filter(i=>i.zone!=='trailer')}):compute();
 return{truck:t.name||'Custom truck',trailer:alone?null:(r.name||'Custom trailer'),F:Math.round(c.F),R:Math.round(c.R),Ta:Math.round(c.Ta),GCW:Math.round(c.GCW),TW:Math.round(c.TW),range:range(r).slice(0,2),wdh:!alone&&r.type==='bp'&&!!S.wdh.on,
  ratings:{fawr:t.fawr,rawr:t.rawr,gvwr:t.gvwr,gcwr:t.gcwr,tw:t.tw,trAx:alone?0:r.axles*r.axcap,trGvwr:alone?0:r.gvwr}}}})}catch(e){console.error('tickets',e)}
const resetRig=()=>{S.rig={...sample().rig,k:{}}};
$('#fRef').onclick=()=>{try{normalize();save();init();flash('All sections recalculated')}catch(e){console.error(e);flash('Refresh hit an error; try Reset')}};
$('#gReset').onclick=()=>{resetRig();save();init();flash('Rigging options reset')};
let armed=null;
$('#fRst').addEventListener('click',e=>{const b=e.target.closest('[data-rst]');if(!b)return;const k=b.dataset.rst,D=sample();
 if(k==='all'&&armed!==b){armed=b;b.textContent='Tap again to erase everything';setTimeout(()=>{if(armed===b){armed=null;b.textContent='Start over (everything)'}},4000);return}
 armed=null;
 if(k==='rig')resetRig();else if(k==='rck')S.rck={};else if(k==='check')S.check={};
 else if(k==='load'){const g=geo();let x=g.x0+1;for(const it of S.items){it.zone='stage';place(it,x+it.L/2,10.6,g);x+=it.L+.4}sel=null}
 else if(k==='route'){S.route=D.route;S.rent=D.rent;lastStates=null;$('#rOut').innerHTML=''}
 else if(k==='meta')S.meta={};
 else if(k==='all'){try{TowDB.user.deletePlan()}catch(_){}uid=1;S=sample();sel=null;lastStates=null;$('#rOut').innerHTML='';b.textContent='Start over (everything)'}
 save();init();$('#fRst').open=false;flash(k==='all'?'Started over':'Reset done')});
document.addEventListener('click',e=>{if(!e.target.closest('#fRst'))$('#fRst').open=false});

init();
let lastV=null;const ro=new ResizeObserver(()=>{const nv=(svg.clientWidth||0)<600;if(nv!==lastV){lastV=nv;render(false)}});ro.observe(svg.parentNode);

// ---------- data and storage footer ----------
function renderDbInfo(){const STORE_TXT={indexeddb:'On this device (browser database)',localstorage:'On this device (browser storage)',memory:'Not saved: this browser blocks storage'};
 $('#dbVer').textContent=`SQLite, data ${DBINFO.data_version} (schema v${DBINFO.schema_version})`;
 $('#dbCounts').textContent=`${fmt(DBINFO.trucks)} tow vehicles · ${fmt(DBINFO.trailers)} trailers · ${fmt(MY.length)} saved`;
 $('#dbStore').textContent=STORE_TXT[TowDB.user.storage]||TowDB.user.storage}
$('#dbBackup').onclick=async()=>{const fn=`tow-rig-planner-backup_${new Date().toISOString().slice(0,10)}.sqlite`;
 try{save();const blob=TowDB.user.exportFile();if(DL)await DL.save({filename:fn,data:blob});else{const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=fn;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}$('#dbMsg').textContent='Saved '+fn}
 catch(err){$('#dbMsg').textContent='Backup failed: '+err.message}};
$('#dbRestore').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{await TowDB.user.importFile(await f.arrayBuffer());$('#dbMsg').textContent='Restored. Reloading…';setTimeout(()=>location.reload(),600)}
 catch(err){$('#dbMsg').textContent='Restore failed: '+err.message}};
renderDbInfo();
// collapsible sections: each band's h2 becomes a toggle; collapsed ids are remembered per browser
const SEC_KEY='towplanner-collapsed',secs=[];
let secClosed=[];try{secClosed=JSON.parse(localStorage.getItem(SEC_KEY)||'[]')}catch(e){}
function setSec(o,open,keep){o.btn.setAttribute('aria-expanded',open);o.el.classList.toggle('closed',!open);
 if(open)o.body.removeAttribute('hidden');else if('onbeforematch' in document.body)o.body.setAttribute('hidden','until-found');else o.body.hidden=true;
 if(!keep){secClosed=secs.filter(x=>x.el.classList.contains('closed')).map(x=>x.el.id);try{localStorage.setItem(SEC_KEY,JSON.stringify(secClosed))}catch(e){}}}
function openSec(el){const d=el&&el.closest&&el.closest('.drawer,.lpanel');if(d&&d.hidden)showPanel(d.id,true);const o=secs.find(x=>x.el.contains(el));if(o&&o.el.classList.contains('closed'))setSec(o,true)}
document.querySelectorAll('section.band[id], footer.band[id]').forEach(el=>{const wrap=el.firstElementChild,h=wrap&&wrap.querySelector(':scope>h2');if(!h)return;
 const body=document.createElement('div');body.className='sec-b';body.id=el.id+'-body';while(h.nextSibling)body.appendChild(h.nextSibling);wrap.appendChild(body);
 const btn=document.createElement('button');btn.type='button';btn.className='sec-t';btn.setAttribute('aria-controls',body.id);
 btn.append(...h.childNodes);btn.insertAdjacentHTML('beforeend','<span class="chev" aria-hidden="true"></span>');h.appendChild(btn);
 const o={el,btn,body};secs.push(o);setSec(o,!secClosed.includes(el.id),true);
 btn.addEventListener('click',()=>setSec(o,o.el.classList.contains('closed')));
 body.addEventListener('beforematch',()=>setSec(o,true))});
// header drawers (truck/trailer details, ideal-setup finder) and the loose-loads panel: hidden until their button is pressed
const PANEL_KEY='towplanner-panels';let panelsOpen=[];try{panelsOpen=JSON.parse(localStorage.getItem(PANEL_KEY)||'[]')}catch(e){}
function showPanel(id,open){const el=document.getElementById(id);if(!el)return;el.hidden=!open;
 document.querySelectorAll(`[aria-controls="${id}"]`).forEach(b=>{b.setAttribute('aria-expanded',open);b.classList.toggle('on',open)});
 panelsOpen=[...document.querySelectorAll('.drawer,.lpanel')].filter(x=>!x.hidden).map(x=>x.id);if(open&&id==='finder')findSoon();try{localStorage.setItem(PANEL_KEY,JSON.stringify(panelsOpen))}catch(e){}}
{const keep=panelsOpen.slice();document.querySelectorAll('.drawer,.lpanel').forEach(el=>showPanel(el.id,keep.includes(el.id)))}
document.querySelectorAll('[data-drawer],#bulkBtn').forEach(b=>b.addEventListener('click',()=>{const id=b.getAttribute('aria-controls'),el=document.getElementById(id),open=el.hidden;showPanel(id,open);
 if(open&&b.dataset.drawer)el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'})}));
document.querySelectorAll('[data-drawer-close]').forEach(b=>b.addEventListener('click',()=>{const d=b.closest('.drawer');showPanel(d.id,false);const t=document.querySelector(`[aria-controls="${d.id}"]`);if(t){t.focus({preventScroll:true});t.scrollIntoView({block:'nearest'})}}));
$('#secOpen').onclick=()=>secs.forEach(o=>setSec(o,true));
$('#secClose').onclick=()=>secs.forEach(o=>setSec(o,false));
// links, a hash on load and printing all open the sections they need
const hashOpen=()=>{const t=location.hash&&document.getElementById(decodeURIComponent(location.hash.slice(1)));if(t)openSec(t)};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const t=document.getElementById(decodeURIComponent(a.hash.slice(1)));if(t)openSec(t)},true);
addEventListener('hashchange',hashOpen);hashOpen();if(location.hash){const t=document.getElementById(location.hash.slice(1));if(t)t.scrollIntoView()}
let secPrint=null;addEventListener('beforeprint',()=>{secPrint=secs.filter(o=>o.el.classList.contains('closed'));secPrint.forEach(o=>setSec(o,true,true))});
addEventListener('afterprint',()=>{if(secPrint)secPrint.forEach(o=>setSec(o,false,true));secPrint=null});
try{if(localStorage.getItem(VIEW_KEY)==='3d')setView(true)}catch(e){}
boot.hidden = true;
})();
