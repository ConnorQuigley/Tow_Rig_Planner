// js/app/10-report-pdf.js — report details, the PDF report, copy-as-text report and the load sheet.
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
 let inner=planInner(c,false,true).replace(/ id="(world|ov|dm|rg)"/g,'');for(const[a,b]of PRINT_PLAN)inner=inner.split(a).join(b);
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
 const co=window.TowAccount&&TowAccount.can('brand')?TowAccount.profile().company:'';
 const metaRows=[['Company',co],['Prepared for',mt.name],['Rental company / location',mt.rent],['Reservation / contract #',mt.res],['Truck plate / unit',mt.truck],['Trailer plate / unit',mt.trailer],['Pickup date',mt.pick],['Return date',mt.ret]].filter(x=>x[1]);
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
  table(['Measure','Value'],[[lv.type==='bp'?'Ball height, unloaded (flat mount)':lv.type==='gn'?'Gooseneck ball height, unloaded':'Fifth-wheel saddle height, unloaded',lv.base.toFixed(1)+' in'],...(lv.type==='bp'?[['Ball mount',lv.mode==='std'?'Standard flat mount (no drop or rise); '+mountTxt(lv.rec)+' would level it':lv.auto?mountTxt(lv.rec)+' (recommended)':mountTxt(lv.set)]]:[]),['Truck squat at the hitch under this load',lv.drop.toFixed(1)+' in'],['Loaded height',lv.ball.toFixed(1)+' in'],[lv.type==='fw'?'Pin plate height, trailer level':'Coupler height, trailer level',lv.cpl+' in'],['Trailer pitch',`${lv.off>=0?'nose up':'nose down'} ${Math.abs(lv.deg).toFixed(1)} deg (${Math.abs(lv.off).toFixed(1)} in ${lv.off>=0?'high':'low'}); sweet spot ${lv.sweet[0].toFixed(1)} to +${lv.sweet[1].toFixed(1)} deg`],['Recommendation',levelAdvice(lv).replace(/<[^>]+>/g,'')],...(Math.abs(lv.dTW)>=5?[['Pitch effect on tongue weight',(lv.dTW>0?'+':'-')+fmt(Math.abs(Math.round(lv.dTW)))+' lb (included)']]:[]),...(lv.axl?[['Trailer axles front / rear',fmt(Math.round(lv.axl.front))+' / '+fmt(Math.round(lv.axl.rear))+' lb (each rated '+fmt(lv.axl.cap)+')']]:[]),...(lv.rail!=null?[['Bed-rail clearance under the overhang',lv.rail.toFixed(1)+' in (keep 6+)']]:[])],[220,CW-220])}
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
 // custom checks are merged into their sections; an empty My checks section is left out
 const merged=k=>clMerged(k).filter(([, texts])=>texts.length),lists=[];
 if(S.pdf.check){const m=merged('check');lists.push(['Pre-trip gear checklist',m,S.check,(g,i)=>m[g][3][i],'items checked'])}
 if(S.pdf.rig){const m=merged('rck');lists.push(['Rigging checklist',m,S.rck,(g,i)=>m[g][3][i],'rigging checks ticked'])}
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
$('#copyRep').onclick=e=>{const c=compute(),st=stamp(),mt=S.meta;let n=0,d=0;clMerged('check').forEach(([h,l,fl,keys])=>l.forEach((x,i)=>{if(c.none&&fl[i])return;n++;if(S.check[keys[i]])d++}));
 const txt=`TOW RIG REPORT ${st.id}\nCreated ${st.txt} (${st.tz})\n${verdict(checks(c))[0]}\n`+[['Prepared for',mt.name],['Rental',mt.rent],['Reservation',mt.res],['Truck unit',mt.truck],['Trailer unit',mt.trailer],['Pickup',mt.pick],['Return',mt.ret],['Notes',mt.notes]].filter(x=>x[1]).map(x=>x[0]+': '+x[1]).join('\n')+'\n\n'+summaryText(c)+(lastStates?`\n\nRoute: ${lastStates.states.join(' > ')} (~${fmt(lastStates.mi)} mi)`:'')+`\nChecklist: ${d} of ${n} checked`;
 copyText(txt,e.target,'Copy report as text')};

function renderLoadSheet(){const g=geo(),L=S.items.filter(i=>i.zone!=='stage').map(i=>[i,dimsOf(i,g)]).sort((a,b)=>(a[0].zone>b[0].zone?-1:a[0].zone<b[0].zone?1:0)||a[1].fE-b[1].fE);
 $('#loadSheet').innerHTML=`<thead><tr><th>Item</th><th>Where</th><th>Weight</th><th>Height</th><th>Front edge</th><th>Front to center</th><th>Right edge</th><th>Right to center</th></tr></thead><tbody>`+(L.length?L.map(([i,d])=>`<tr><td>${esc(i.name)}</td><td>${i.zone==='trailer'?'Trailer':'Bed'}</td><td class="n">${fmt(i.w)} lb</td><td class="n">${fi(itemH(i))}${+i.H>0||i.pile?'':' <small>est.</small>'}</td><td class="n">${fi(d.fE)}</td><td class="n">${fi(d.fC)}</td><td class="n">${fi(d.rE)}</td><td class="n">${fi(d.rC)}</td></tr>`).join(''):'<tr><td>No cargo loaded</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>')+'</tbody>'}
