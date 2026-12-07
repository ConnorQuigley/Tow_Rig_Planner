// js/app/12-render.js — the plan display toggle, render() that refreshes every section, finder timing and init().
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
