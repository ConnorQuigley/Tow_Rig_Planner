// js/app/02-library-and-state.js — reference library from the database, truck/trailer defaults, the saved plan (S) and shared state.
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
 route:{from:'Boston, MA',via:'',to:'Orlando, FL',mph:58,mpg:10},rent:{truck:false,trailer:false,days:1,trip:'local',miles:40,prot:false},bulk:{m:0,wet:1,yd:2,depth:1.5},showDims:false,filt:{truck:[],trailer:[]},hitch:{mount:null,head:null},cust:{check:[],rck:[]},find:{truck:false,trailer:false,cat:'personal',same:true,staged:false},check:{},meta:{},pdf:{check:true,laws:true,plan:true,rig:true,tickets:true},rig:{pref:'auto',unm:false,show:true,anc:'',k:{}},rck:{}});
let S;
try{S=TowDB.user.loadPlan()}catch(e){console.error(e)}
const firstRun=!S;// no saved plan yet: a new visitor (offered the tour)
if(!S||!S.truck||!S.items)S=sample();else uid=Math.max(0,...S.items.map(i=>i.id))+1;
fillDims(S.truck,S.truckP);if(S.trailerP==='none')S.trailer={...NONE};else fillTr(S.trailer,S.trailerP);MY.forEach(t=>fillTr(t));
if(S.truck&&S.truck.cat==='suv')S.truck.cat='bof';if(S.find&&S.find.cat==='suv')S.find.cat='suvs';
if(!S.cust||typeof S.cust!=='object')S.cust={check:[],rck:[]};
if(!S.hitch||typeof S.hitch!=='object')S.hitch={mount:null,head:null};
if(!S.filt||!Array.isArray(S.filt.truck)||!Array.isArray(S.filt.trailer))S.filt={truck:[],trailer:[]};
const D=sample();for(const k of ['find','check','meta','pdf','route','bulk','rent','rig','rck'])S[k]={...D[k],...(S[k]||{})};
const save=()=>{try{TowDB.user.savePlan(S)}catch(e){console.error(e)}};
let sel=null,V=false,lastStates=null,p3on=false,tickets=null;

