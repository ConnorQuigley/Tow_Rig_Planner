// js/app/01-boot.js — start-up: opens the database (js/db.js), small helpers. Opens main(), which 14-panels-and-startup.js closes.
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
// plan check (js/account.js): true when the feature can be used, else opens the plans and returns false
function gate(f){const A=window.TowAccount;if(!A||A.can(f))return true;A.upsell(f);return false}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Math.round(n).toLocaleString('en-US');
const clamp=(v,a,b)=>Math.min(Math.max(v,a),b);
const snap=v=>Math.round(v*4)/4;

