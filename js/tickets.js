/*
 * Tow Rig Planner — scale tickets.
 *
 * Capture a photo of a CAT Scale (or other certified scale) ticket, read it on the device with Tesseract.js,
 * pull out the weights and ticket details, and keep the photo, the text and the figures in the user database.
 * Saved tickets can be compared with the plan's predicted axle loads and ratings, or with each other (a hooked-up
 * weigh against a truck-alone reweigh gives the real tongue and trailer weight).
 *
 * CAT tickets list STEER (truck front axle, platform 1), DRIVE (truck rear axle, platform 2), TRAILER (trailer
 * axles, platform 3) and GROSS, plus the scale location, date and time, ticket number and weigh number
 * (a reweigh within 24 hours at the same scale is discounted).
 */
(function () {
  'use strict';
  const BASE = new URL('vendor/tesseract/', document.baseURI).href;
  let tessP = null, workerP = null;
  const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load failed')); document.head.appendChild(s); });
  function getWorker(progress) {
    if (location.protocol === 'file:') return Promise.reject(new Error('Reading tickets needs the app opened from its web address (the single offline file cannot start the reader). Type the figures in instead.'));
    if (!tessP) tessP = window.Tesseract ? Promise.resolve() : loadScript(BASE + 'tesseract.min.js');
    if (!workerP)
      workerP = tessP.then(() => window.Tesseract.createWorker('eng', 1, {
        workerPath: BASE + 'worker.min.js', corePath: BASE, langPath: BASE.replace(/\/$/, ''), gzip: true,
        logger: (m) => workerP && workerP.progress && workerP.progress(m),
      })).then(async (w) => { await w.setParameters({ tessedit_pageseg_mode: '4', preserve_interword_spaces: '1' }); return w; })
        .catch((e) => { workerP = null; tessP = null; throw new Error('The ticket reader could not start (' + (e.message || e) + '). Type the figures in instead.'); });
    workerP.progress = progress;
    return workerP;
  }

  // ---------- images ----------
  function loadImage(file) {
    return new Promise((res, rej) => { const url = URL.createObjectURL(file), im = new Image(); im.onload = () => res({ im, url }); im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('That file is not an image this browser can open.')); }; im.src = url; });
  }
  // a copy to keep (JPEG, long side up to 1600 px) and a grey, contrast-stretched copy for the reader
  function prepare(im) {
    const W = im.naturalWidth, H = im.naturalHeight;
    const k1 = Math.min(1, 1600 / Math.max(W, H)), keep = document.createElement('canvas');
    keep.width = Math.round(W * k1); keep.height = Math.round(H * k1);
    keep.getContext('2d').drawImage(im, 0, 0, keep.width, keep.height);
    const k2 = Math.min(2400 / Math.max(W, H), Math.max(1, 1400 / Math.min(W, H))), rd = document.createElement('canvas');
    rd.width = Math.round(W * k2); rd.height = Math.round(H * k2);
    const x = rd.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, rd.width, rd.height);
    const d = x.getImageData(0, 0, rd.width, rd.height), p = d.data, hist = new Uint32Array(256);
    for (let i = 0; i < p.length; i += 4) { const g = (p[i] * 299 + p[i + 1] * 587 + p[i + 2] * 114) / 1000 | 0; p[i] = g; hist[g]++; }
    const n = p.length / 4; let lo = 0, hi = 255, c = 0;
    for (; lo < 255 && (c += hist[lo]) < n * .02; lo++); c = 0;
    for (; hi > 0 && (c += hist[hi]) < n * .02; hi--);
    const sc = 255 / Math.max(1, hi - lo);
    for (let i = 0; i < p.length; i += 4) { const g = Math.max(0, Math.min(255, (p[i] - lo) * sc)); p[i] = p[i + 1] = p[i + 2] = g; }
    x.putImageData(d, 0, 0);
    return { keep, read: rd };
  }
  const toJpeg = (cv) => new Promise((res) => cv.toBlob((b) => b.arrayBuffer().then((a) => res(new Uint8Array(a))), 'image/jpeg', .8));

  // ---------- reading the text ----------
  const STATES = 'AL AK AZ AR CA CO CT DE FL GA ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AB BC MB NB NL NS ON PE QC SK'.split(' ');
  // OCR slips inside numbers: O→0, I/l/|→1, S→5, B→8, Z→2
  const fixNum = (s) => s.replace(/[Oo]/g, '0').replace(/[Il|!]/g, '1').replace(/S/g, '5').replace(/B/g, '8').replace(/Z/g, '2');
  function numAfter(str) {
    const m = fixNum(str).match(/(\d[\d,.' ]{1,8}\d|\d{3,6})/);
    if (!m) return null;
    let s = m[1].replace(/[^\d]/g, '');
    const v = +s;
    return v >= 100 && v <= 200000 ? v : null;
  }
  function parseTicket(text) {
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean), U = lines.map((l) => l.toUpperCase());
    const out = {}, found = {};
    const AX = [['steer_lb', /ST[E3]{1,2}R/], ['drive_lb', /DR[I1L]V[E3]/], ['trailer_lb', /TRA[I1L]L[E3]R/], ['gross_lb', /GR[O0]SS/]];
    for (const [k, re] of AX) {
      for (let i = 0; i < U.length && out[k] == null; i++) {
        const m = U[i].match(re); if (!m) continue;
        const rest = U[i].slice(m.index + m[0].length);
        if (k === 'trailer_lb' && /^\s*(#|NO\b|NUM|ID)/.test(rest) && !/AXLE|LB/.test(rest)) continue; // "TRAILER #", not a weight
        let v = numAfter(rest.replace(/AXLES?|WEIGHT|WT|GROUP/g, ' '));
        if (v == null && i + 1 < U.length && !AX.some(([, r]) => r.test(U[i + 1]))) v = numAfter(U[i + 1]);
        if (v != null) { out[k] = v; found[k] = 'read'; }
      }
    }
    const all = U.join('\n');
    let m;
    if ((m = all.match(/TICKET\s*(?:#|NO\.?|NUM(?:BER)?)?\s*[:#.]?\s*([0-9OIl]{4,})/))) { out.ticket_no = fixNum(m[1]); found.ticket_no = 'read'; }
    if ((m = all.match(/WEIGH\s*(?:#|NO\.?|NUM(?:BER)?)\s*[:#.]?\s*([0-9OIl]{1,2})\b/))) { out.weigh_no = +fixNum(m[1]); found.weigh_no = 'read'; }
    if (out.weigh_no == null && /RE-?\s?WEIGH/.test(all)) { out.weigh_no = 2; found.weigh_no = 'read'; }
    if ((m = all.match(/SCALE\s*(?:#|NO\.?|NUM(?:BER)?)\s*[:#.]?\s*([0-9OIl]{1,6})\b/))) { out.scale_no = fixNum(m[1]); found.scale_no = 'read'; }
    const dm = all.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/), tm = all.match(/\b(\d{1,2}):(\d{2})(?::\d{2})?\s*([AP]\.?M\.?)?/);
    if (dm || tm) {
      out.weighed_at = [dm ? `${dm[1].padStart(2, '0')}/${dm[2].padStart(2, '0')}/${dm[3].length === 2 ? '20' + dm[3] : dm[3]}` : '', tm ? `${tm[1]}:${tm[2]}${tm[3] ? ' ' + tm[3].replace(/\./g, '') : ''}` : ''].filter(Boolean).join(' ');
      found.weighed_at = 'read';
    }
    // location: "CITY, ST" (optionally with a ZIP), plus the truck stop's name when it is on the line above
    for (let i = 0; i < lines.length; i++) {
      const lm = U[i].match(/([A-Z][A-Z .'\-]{2,}),?\s+([A-Z]{2})\b(?:\s+\d{5})?/);
      if (lm && STATES.includes(lm[2]) && !/STEER|DRIVE|TRAILER|GROSS|TICKET|WEIGH|SCALE|CAT SCALE|GUARANTEE/.test(U[i])) {
        const city = lm[1].trim().replace(/\s+/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
        const tc = (x) => x.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bTa\b/, 'TA');
        const prev = i > 0 && /PILOT|FLYING J|LOVE'?S|PETRO|TRAVEL ?CENTER|\bTA\b|SAPP|KWIK|BUC-?EE|AMBEST|ROADY|LITTLE AMERICA|TRUCK ?STOP|PLAZA/.test(U[i - 1]) ? tc(lines[i - 1].replace(/\s+/g, ' ').trim()) + ', ' : '';
        out.location = prev + city + ', ' + lm[2]; found.location = 'read'; break;
      }
    }
    return { out, found };
  }
  // fill a missing figure from the others and report how well the axles add up to the gross
  function reconcile(t, found) {
    const v = (k) => (t[k] === '' || t[k] == null ? null : +t[k]);
    const ax = ['steer_lb', 'drive_lb', 'trailer_lb'], have = ax.filter((k) => v(k) != null);
    if (v('gross_lb') == null && have.length >= 2) { t.gross_lb = have.reduce((s, k) => s + v(k), 0); if (found) found.gross_lb = 'calc'; }
    else if (v('gross_lb') != null && have.length === 2) {
      const miss = ax.find((k) => v(k) == null), rest = v('gross_lb') - have.reduce((s, k) => s + v(k), 0);
      if (rest >= 0 && (miss !== 'trailer_lb' || rest > 300)) { t[miss] = rest; if (found) found[miss] = 'calc'; }
      else if (miss === 'trailer_lb' && rest >= 0 && rest <= 300) { t.trailer_lb = 0; if (found) found.trailer_lb = 'calc'; }
    }
  }
  const sumOff = (t) => { const a = ['steer_lb', 'drive_lb', 'trailer_lb'].map((k) => +t[k] || 0), g = +t.gross_lb; return g > 0 && a.some(Boolean) ? a[0] + a[1] + a[2] - g : null; };

  window.TowTickets = function (root, api) {
    const { fmt, esc } = api, $ = (s) => root.querySelector(s), store = () => window.TowDB.user;
    let draft = null, list = [], cmp = new Set(), urls = [];
    const lb = (v) => (v === '' || v == null || !isFinite(+v) ? '–' : fmt(+v) + ' lb');
    const KIND = { combo: 'Truck + trailer', truck: 'Truck alone', other: 'Other' };
    const title = (t) => t.weighed_at || new Date(t.created_at).toLocaleString();

    // ---------- editor ----------
    async function fromFile(file) {
      if (!file) return;
      let img;
      try { img = await loadImage(file); } catch (e) { api.flash(e.message); return; }
      const { keep, read } = prepare(img.im);
      URL.revokeObjectURL(img.url);
      const bytes = await toJpeg(keep);
      draft = { t: { kind: 'combo' }, found: {}, bytes, preview: URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' })), reading: 0, status: 'Starting the ticket reader…' };
      editor();
      try {
        const w = await getWorker((m) => { if (!draft) return; if (m.status === 'recognizing text') { draft.reading = m.progress; draft.status = `Reading the ticket… ${Math.round(m.progress * 100)}%`; } else if (/load|initializ/i.test(m.status)) draft.status = 'Loading the ticket reader (first time only)…'; prog(); });
        const { data } = await w.recognize(read);
        if (!draft) return;
        const { out, found } = parseTicket(data.text);
        Object.assign(draft.t, out, { ocr_text: data.text.trim() });
        draft.found = found; reconcile(draft.t, draft.found);
        if (+draft.t.trailer_lb > 0) draft.t.kind = 'combo'; else if (draft.t.trailer_lb != null && +draft.t.trailer_lb === 0) draft.t.kind = 'truck';
        const n = ['steer_lb', 'drive_lb', 'trailer_lb', 'gross_lb'].filter((k) => draft.found[k] === 'read').length;
        draft.status = n ? `Read ${n} of 4 weights${draft.found.ticket_no ? ' and the ticket number' : ''}. Check each figure against the ticket before saving.` : 'Couldn\'t pick out the weights. Type them in from the ticket (the text that was read is below).';
      } catch (e) { if (draft) draft.status = e.message; }
      if (draft) { draft.reading = null; editor(); }
    }
    function prog() { const p = $('#tkProg'); if (!p || !draft) return; p.querySelector('span').textContent = draft.status; const b = p.querySelector('i'); if (b) b.style.width = Math.round((draft.reading || 0) * 100) + '%'; }
    function editor() {
      const box = $('#tkEdit');
      if (!draft) { box.innerHTML = ''; return; }
      const t = draft.t, f = draft.found, tag = (k) => (f[k] === 'read' ? '<small class="tk-read">read</small>' : f[k] === 'calc' ? '<small class="tk-calc">calculated</small>' : '');
      const inp = (k, label, type = 'text', x = '') => `<label>${label} ${tag(k)}<input data-k="${k}" type="${type}" ${type === 'number' ? 'min="0" step="10" inputmode="numeric"' : ''} value="${esc(t[k] ?? '')}" ${x}></label>`;
      const off = sumOff(t);
      box.innerHTML = `<div class="tk-ed">
${draft.preview ? `<a class="tk-shot" href="${draft.preview}" target="_blank" rel="noopener" title="Open the photo full size"><img src="${draft.preview}" alt="Scale ticket photo"></a>` : ''}
<div>
${draft.reading != null ? `<div class="tk-prog" id="tkProg" role="status"><span>${esc(draft.status)}</span><b><i style="width:${Math.round((draft.reading || 0) * 100)}%"></i></b></div>` : draft.status ? `<p class="hint" role="status">${esc(draft.status)}</p>` : ''}
<div class="grid">
<label>What was weighed<select data-k="kind">${Object.entries(KIND).map(([k, v]) => `<option value="${k}" ${t.kind === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
${inp('steer_lb', 'Steer axle (truck front), lb', 'number')}${inp('drive_lb', 'Drive axle (truck rear), lb', 'number')}${inp('trailer_lb', 'Trailer axle(s), lb', 'number')}${inp('gross_lb', 'Gross, lb', 'number')}
</div>
<p class="tk-sum ${off == null ? '' : Math.abs(off) <= 20 ? 'ok' : 'warn'}" id="tkSum">${off == null ? '' : Math.abs(off) <= 20 ? 'Axles add up to the gross.' : `Axles add up to ${fmt(Math.abs(off))} lb ${off > 0 ? 'more' : 'less'} than the gross: check the figures against the ticket.`}</p>
<div class="grid">${inp('weighed_at', 'Date and time on the ticket')}${inp('location', 'Scale location')}${inp('ticket_no', 'Ticket #')}${inp('weigh_no', 'Weigh # (2+ = reweigh)', 'number', 'step="1" max="9"')}${inp('scale_no', 'Scale #')}</div>
<label>Notes<textarea data-k="notes" rows="2" placeholder="e.g. loaded for the Saturday job, WDH bars on 5 links">${esc(t.notes || '')}</textarea></label>
<details ${t.ocr_text ? '' : 'hidden'}><summary>Text read from the photo</summary><textarea data-k="ocr_text" rows="8" class="tk-ocr">${esc(t.ocr_text || '')}</textarea><button type="button" id="tkReparse">Read the weights from this text again</button></details>
<div class="btns"><button type="button" class="pri" id="tkSave" ${draft.reading != null ? 'disabled' : ''}>${t.id ? 'Save changes' : 'Save ticket'}</button><button type="button" id="tkCancel">Cancel</button>${t.id ? '<button type="button" id="tkDel" class="danger">Delete</button>' : ''}</div>
</div></div>`;
      box.querySelectorAll('[data-k]').forEach((el) => el.addEventListener('input', () => {
        const k = el.dataset.k; t[k] = el.value; if (f[k]) delete f[k];
        if (/_lb$/.test(k)) { const o = sumOff(t), s = $('#tkSum'); s.className = 'tk-sum ' + (o == null ? '' : Math.abs(o) <= 20 ? 'ok' : 'warn'); s.textContent = o == null ? '' : Math.abs(o) <= 20 ? 'Axles add up to the gross.' : `Axles add up to ${fmt(Math.abs(o))} lb ${o > 0 ? 'more' : 'less'} than the gross: check the figures against the ticket.`; }
      }));
      $('#tkCancel').onclick = () => { if (draft && draft.preview && !draft.t.id) URL.revokeObjectURL(draft.preview); draft = null; editor(); };
      $('#tkSave').onclick = save;
      if ($('#tkDel')) $('#tkDel').onclick = () => del(t.id);
      if ($('#tkReparse')) $('#tkReparse').onclick = () => { const { out, found } = parseTicket(t.ocr_text); for (const k of ['steer_lb', 'drive_lb', 'trailer_lb', 'gross_lb']) { delete t[k]; delete f[k]; } Object.assign(t, out); Object.assign(f, found); reconcile(t, f); editor(); };
    }
    function save() {
      const t = draft.t;
      if (!['steer_lb', 'drive_lb', 'trailer_lb', 'gross_lb'].some((k) => +t[k] > 0)) { api.flash('Enter at least one weight from the ticket'); return; }
      if (!t.id) { const s = api.snapshot(t.kind); t.plan = s; t.truck_name = s.truck; t.trailer_name = s.trailer; }
      try {
        const id = store().saveTicket(t, draft.bytes, 'image/jpeg');
        if (draft.preview && !t.id) URL.revokeObjectURL(draft.preview);
        cmp = new Set([id]); draft = null; editor(); renderList(); api.flash('Ticket saved');
      } catch (e) { console.error(e); api.flash('Could not save the ticket'); }
    }
    function del(id) {
      if (!confirm('Delete this scale ticket and its photo?')) return;
      store().deleteTicket(id); cmp.delete(id); if (draft && draft.t.id === id) draft = null; editor(); renderList(); api.flash('Ticket deleted');
    }
    function edit(id) {
      const t = list.find((x) => x.id === id); if (!t) return;
      const blob = store().ticketImage(id);
      draft = { t: { ...t }, found: {}, bytes: undefined, preview: blob ? URL.createObjectURL(blob) : null, reading: null, status: '' };
      urls.push(draft.preview); editor(); $('#tkEdit').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // ---------- catalog ----------
    function renderList() {
      urls.forEach((u) => u && URL.revokeObjectURL(u)); urls = [];
      try { list = store().listTickets(); } catch (e) { console.error(e); list = []; }
      for (const id of [...cmp]) if (!list.some((t) => t.id === id)) cmp.delete(id);
      const box = $('#tkList');
      box.innerHTML = list.length ? `<p class="hint" style="margin:0 0 8px">Tick tickets to compare. One ticket is checked against the plan; two or more are lined up side by side.</p><ul class="tk-list">${list.map((t) => {
        let thumb = ''; if (t.has_image) { const b = store().ticketImage(t.id); if (b) { const u = URL.createObjectURL(b); urls.push(u); thumb = `<img src="${u}" alt="" loading="lazy">`; } }
        return `<li class="${cmp.has(t.id) ? 'on' : ''}"><label class="tk-pick"><input type="checkbox" data-cmp="${t.id}" ${cmp.has(t.id) ? 'checked' : ''} aria-label="Compare the ticket from ${esc(title(t))}"></label><div class="tk-th">${thumb || '<span>No photo</span>'}</div>
<div class="tk-info"><b>${esc(title(t))}</b>${t.weigh_no > 1 ? ' <small class="tk-calc">reweigh</small>' : ''}<br><span>${esc([KIND[t.kind], t.location, t.ticket_no ? 'Ticket ' + t.ticket_no : ''].filter(Boolean).join(' · '))}</span><br>
<span>Steer ${lb(t.steer_lb)} · Drive ${lb(t.drive_lb)}${t.kind !== 'truck' ? ' · Trailer ' + lb(t.trailer_lb) : ''} · <b>Gross ${lb(t.gross_lb)}</b></span></div>
<div class="tk-act"><button type="button" data-edit="${t.id}">Open</button></div></li>`;
      }).join('')}</ul>` : '<p class="hint" style="margin:0">No tickets yet. Weigh the rig, then photograph the ticket.</p>';
      renderCmp();
    }
    root.addEventListener('change', (e) => { const c = e.target.closest('[data-cmp]'); if (!c) return; const id = +c.dataset.cmp; if (c.checked) cmp.add(id); else cmp.delete(id); c.closest('li').classList.toggle('on', c.checked); renderCmp(); });
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-edit]'); if (b) edit(+b.dataset.edit); });

    // ---------- compare ----------
    const pct = (a, b) => (b > 0 ? Math.round(a / b * 100) + '%' : '–');
    const diff = (a, b) => (a == null || b == null || !isFinite(a) || !isFinite(b) ? '–' : (a - b > 0 ? '+' : a - b < 0 ? '−' : '') + fmt(Math.abs(Math.round(a - b))) + ' lb');
    const st = (v, cap) => (!(cap > 0) || v == null ? '' : v > cap ? 'bad' : v > cap * .92 ? 'warn' : 'ok');
    function renderCmp() {
      const box = $('#tkCmp'), sel = list.filter((t) => cmp.has(t.id)).reverse(); // oldest first
      if (!sel.length) { box.innerHTML = ''; return; }
      const n = (v) => (v === '' || v == null ? null : +v);
      if (sel.length === 1) {
        const t = sel[0], p = t.plan || api.snapshot(t.kind), R = p.ratings || {}, combo = t.kind !== 'truck';
        const truckW = n(t.steer_lb) != null && n(t.drive_lb) != null ? n(t.steer_lb) + n(t.drive_lb) : null;
        const rows = [
          ['Front axle (steer)', n(t.steer_lb), p.F, R.fawr, 'FAWR'],
          ['Rear axle (drive)', n(t.drive_lb), p.R, R.rawr, 'RAWR'],
          ['Truck total (steer + drive)', truckW, p.F + p.R, R.gvwr, 'GVWR'],
        ].concat(combo ? [['Trailer axles', n(t.trailer_lb), p.Ta, R.trAx, 'axle ratings'], ['Gross (whole rig)', n(t.gross_lb), p.GCW, R.gcwr, 'GCWR']] : [['Gross', n(t.gross_lb), p.F + p.R, R.gvwr, 'GVWR']]);
        const bad = rows.filter(([, v, , cap]) => st(v, cap) === 'bad');
        box.innerHTML = `<h3>${esc(title(t))}: ticket against the plan</h3><p class="hint" style="margin:0 0 8px">Planned figures are the planner's prediction for ${esc(p.truck || 'the truck')}${combo && p.trailer ? ' towing ' + esc(p.trailer) : ''}, saved with the ticket.</p>
<div class="scroll"><table class="stack tk-tab"><thead><tr><th>Measure</th><th>Scale</th><th>Planned</th><th>Scale − plan</th><th>Rating</th><th>Use</th></tr></thead><tbody>${rows.map(([lab, v, pl, cap, cn]) => `<tr class="${st(v, cap)}"><td>${lab}</td><td class="n"><b>${lb(v)}</b></td><td class="n">${lb(Math.round(pl))}</td><td class="n">${diff(v, pl)}</td><td class="n">${cap > 0 ? fmt(cap) + ' lb ' + cn : '–'}</td><td class="n">${v != null ? pct(v, cap) : '–'}</td></tr>`).join('')}</tbody></table></div>
${combo && p.TW > 0 ? `<p class="hint">The plan expects about ${fmt(Math.round(p.TW))} lb of tongue weight. A single hooked-up ticket can't show tongue weight: unhook the trailer, reweigh the truck alone, then compare the two tickets.</p>` : ''}
<ul class="checks">${bad.length ? bad.map(([lab, v, , cap, cn]) => `<li class="bad"><span>${lab} is ${fmt(v - cap)} lb over the ${cn}.</span></li>`).join('') : rows.some(([, v, , cap]) => cap > 0 && v != null) ? '<li class="ok"><span>Every weighed figure is within its rating.</span></li>' : ''}</ul>`;
        return;
      }
      // two or more tickets side by side
      const F = [['Steer (front axle)', 'steer_lb'], ['Drive (rear axle)', 'drive_lb'], ['Trailer axles', 'trailer_lb'], ['Gross', 'gross_lb']];
      const two = sel.length === 2;
      let html = `<h3>${sel.length} tickets side by side</h3><div class="scroll"><table class="stack tk-tab"><thead><tr><th>Measure</th>${sel.map((t) => `<th>${esc(title(t))}<br><small>${esc(KIND[t.kind])}</small></th>`).join('')}${two ? '<th>Change (2nd − 1st)</th>' : ''}</tr></thead><tbody>${F.map(([lab, k]) => `<tr><td>${lab}</td>${sel.map((t) => `<td class="n">${lb(t[k])}</td>`).join('')}${two ? `<td class="n">${diff(n(sel[1][k]), n(sel[0][k]))}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
      // hooked up vs truck alone: the real tongue and trailer weights
      const hook = sel.find((t) => t.kind === 'combo' && +t.trailer_lb > 0), alone = sel.find((t) => t.kind === 'truck' || (t !== hook && !(+t.trailer_lb > 0)));
      if (two && hook && alone && hook !== alone) {
        const tw = (+hook.steer_lb + +hook.drive_lb) - (+alone.steer_lb + +alone.drive_lb), trailerW = +hook.gross_lb - +alone.gross_lb, fl = +alone.steer_lb - +hook.steer_lb;
        const p = hook.plan || {}, lo = p.range ? p.range[0] : 10, hi = p.range ? p.range[1] : 15, twp = trailerW > 0 ? tw / trailerW * 100 : 0;
        html += `<h3>From these two weighs</h3><ul class="checks">
<li class="${twp >= lo && twp <= hi ? 'ok' : twp < lo ? 'bad' : 'warn'}"><span>Tongue weight about <b>${fmt(Math.round(tw))} lb</b>, ${twp.toFixed(1)}% of a ${fmt(Math.round(trailerW))} lb trailer (target ${lo}–${hi}%).${p.TW > 0 ? ` The plan predicted ${fmt(Math.round(p.TW))} lb.` : ''}</span></li>
<li class="${p.ratings && ((p.ratings.tw > 0 && tw > p.ratings.tw) || (p.ratings.trGvwr > 0 && trailerW > p.ratings.trGvwr)) ? 'bad' : 'ok'}"><span>Trailer weight ${fmt(Math.round(trailerW))} lb${p.ratings && p.ratings.trGvwr ? ` (trailer GVWR ${fmt(p.ratings.trGvwr)} lb${trailerW > p.ratings.trGvwr ? `: ${fmt(Math.round(trailerW - p.ratings.trGvwr))} lb over` : ''})` : ''}${p.ratings && p.ratings.tw > 0 ? `; hitch rated for ${fmt(p.ratings.tw)} lb tongue` : ''}.</span></li>
<li class="${fl > 0 && p.wdh ? (fl / Math.max(1, (+alone.steer_lb)) > .1 ? 'warn' : 'ok') : 'ok'}"><span>Hooking up ${fl >= 0 ? 'took' : 'added'} ${fmt(Math.abs(Math.round(fl)))} lb ${fl >= 0 ? 'off' : 'onto'} the front axle${p.wdh ? '. With a weight-distribution hitch, aim to put back at least half of what the tongue removes (adjust the bars and reweigh)' : ''}.</span></li></ul>`;
      } else if (two) html += '<p class="hint">For real tongue weight, compare a hooked-up ticket with a truck-alone ticket from the same day.</p>';
      box.innerHTML = html;
    }

    // ---------- wiring ----------
    const pick = (inp) => inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; inp.value = ''; fromFile(f); });
    pick($('#tkCam')); pick($('#tkFile'));
    $('#tkManual').onclick = () => { draft = { t: { kind: api.snapshot('combo').trailer ? 'combo' : 'truck' }, found: {}, bytes: undefined, preview: null, reading: null, status: '' }; editor(); };
    const zone = $('#tkCap');
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drop'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drop'));
    zone.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('drop'); const f = [...(e.dataTransfer.files || [])].find((x) => /^image\//.test(x.type)); if (f) fromFile(f); });
    renderList();
    return { refresh: renderList, parse: parseTicket, list: () => list };
  };
  window.TowTickets.parse = parseTicket;
  window.TowTickets.reconcile = reconcile;
})();
