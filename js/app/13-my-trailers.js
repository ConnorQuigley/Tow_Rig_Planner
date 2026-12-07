// js/app/13-my-trailers.js — trailers the user saves to this device.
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
 if(b.id==='myNew'){if(window.TowAccount&&MY.length>=TowAccount.limit('savedTrailers')){TowAccount.upsell('trailers');return}const t=snapTrailer(name,'my-'+Date.now().toString(36));MY.push(t);saveMY();S.trailer={...t};S.trailerP=t.id;save();trailerOpts();buildForms();render();truckInfo();flash('Saved to my trailers')}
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

