// js/app/14-panels-and-startup.js — refresh/reset, scale tickets hookup, data footer, collapsible sections, drawers, then starts the app and closes main().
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
document.querySelectorAll('[data-drawer],#bulkBtn').forEach(b=>b.addEventListener('click',()=>{const id=b.getAttribute('aria-controls'),el=document.getElementById(id),open=el.hidden;if(open&&b.dataset.feature&&!gate(b.dataset.feature))return;showPanel(id,open);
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
// guided tour (js/tour.js): the header button, and an offer to new visitors
if(window.TowTour){const tour=TowTour({reveal:el=>openSec(el),noTrailer:()=>noTr(),panels:()=>panelsOpen.slice(),
  restorePanels:L=>{if(L)document.querySelectorAll('.drawer,.lpanel').forEach(el=>{if(!el.hidden!==L.includes(el.id))showPanel(el.id,L.includes(el.id))})}});
 $('#tourBtn').onclick=()=>tour.start();if(firstRun)setTimeout(()=>tour.offer(),900)}
// account and plan: the profile button at the top right and the account page (js/account.js)
if(window.TowAccount)TowAccount.mount({flash});
boot.hidden = true;
})();
