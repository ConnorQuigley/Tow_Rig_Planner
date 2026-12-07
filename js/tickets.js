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
      }))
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
    if (!m) return /^\D{0,30}\b0{1,2}\s*(LB|L8|1B|IB)\b/i.test(fixNum(str)) ? 0 : null;
    let s = m[1].replace(/[^\d]/g, '');
    const v = +s;
    return (v >= 100 || v === 0) && v <= 200000 ? v : null;
  }
  function parseTicket(text) {
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean), U = lines.map((l) => l.toUpperCase());
    const out = {}, found = {};
    const AX = [['steer_lb', /ST[E3]{1,2}R\s*AX/], ['drive_lb', /DR[I1L]V[E3]\s*AX/], ['trailer_lb', /TRA[I1L]L[E3]R\s*AX/], ['gross_lb', /GR[O0]SS\s*WE[I1L]GHT(?!\s+IS)/]];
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
    if ((m = all.match(/WEIGH\s*(?:#|NO\.?|NUM(?:BER)?)\s*[:#.]?\s*\n?\s*([0-9OIl]{1,6})\b/))) { out.weigh_no = +fixNum(m[1]); found.weigh_no = 'read'; }
    if ((m = all.match(/SCALE\s*(?:#|NO\.?|NUM(?:BER)?)\s*[:#.]?\s*([0-9OIl]{1,6})\b/))) { out.scale_no = fixNum(m[1]); found.scale_no = 'read'; }
    let dm = all.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/); const tm = all.match(/\b(\d{1,2}):(\d{2})(?::\d{2})?\s*([AP]\.?M\.?)?/);
    if (dm && (+dm[1] > 12 || +dm[1] < 1 || +dm[2] > 31)) dm = null;
    if (dm || tm) {
      out.weighed_at = [dm ? `${dm[1].padStart(2, '0')}/${dm[2].padStart(2, '0')}/${dm[3].length === 2 ? '20' + dm[3] : dm[3]}` : '', tm ? `${tm[1]}:${tm[2]}${tm[3] ? ' ' + tm[3].replace(/\./g, '') : ''}` : ''].filter(Boolean).join(' ');
      found.weighed_at = 'read';
    }
    // location: "CITY, ST" (optionally with a ZIP), plus the truck stop's name when it is on the line above
    for (let i = 0; i < lines.length; i++) {
      const lm = U[i].match(/([A-Z][A-Z .'\-]{2,}),?\s+([A-Z]{2})(?:\s+\d{5}(?:-\d{4})?)?\s*$/);
      const stop = i > 0 && /PILOT|FLYING J|LOVE'?S|PETRO|TRAVEL ?CENTER|\bTA\b|SAPP|KWIK|BUC-?EE|AMBEST|ROADY|LITTLE AMERICA|TRUCK ?STOP|PLAZA/.test(U[i - 1]);
      if (lm && STATES.includes(lm[2]) && (/,|\d{5}/.test(U[i]) || stop) && !/STEER|DRIVE|TRAILER|GROSS|TICKET|WEIGH|SCALE|CAT SCALE|GUARANTEE|WALCOTT/.test(U[i])) {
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
  // ---------- CAT Scale ticket layout ----------
  // CAT tickets are pre-printed forms: the dot-matrix values sit beside fixed labels (STEER AXLE, DRIVE AXLE, TRAILER AXLE,
  // GROSS WEIGHT, DATE:, SCALE:, LOCATION:, TICKET NUMBER, WEIGH NUMBER, TICKET # OF FULL $ WEIGH). The first pass finds
  // the labels; each value is then read again from just its own patch, digits only, with the printer's dots joined up.
  // CAT scales weigh in 20 lb steps and the three axle groups add up to the gross, which settles most misreads.
  const norm = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9#:$]/g, '');
  function findLabels(words) {
    const W = words.map((w) => ({ t: norm(w.text), b: w.bbox })).filter((w) => w.t);
    const next = (w) => W.filter((v) => v !== w && v.b.x0 >= w.b.x1 - 4 && v.b.x0 - w.b.x1 < (w.b.y1 - w.b.y0) * 3 && Math.abs((v.b.y0 + v.b.y1) / 2 - (w.b.y0 + w.b.y1) / 2) < (w.b.y1 - w.b.y0) * .8).sort((a, c) => a.b.x0 - c.b.x0)[0];
    const box = (a, c) => ({ x0: Math.min(a.b.x0, c ? c.b.x0 : 1e9), y0: Math.min(a.b.y0, c ? c.b.y0 : 1e9), x1: Math.max(a.b.x1, c ? c.b.x1 : 0), y1: Math.max(a.b.y1, c ? c.b.y1 : 0) });
    const pair = (re, re2, merged) => {
      const out = [];
      for (const w of W) {
        if (merged && merged.test(w.t)) { out.push(box(w)); continue; }
        if (!re.test(w.t)) continue;
        const n = next(w); if (n && re2.test(n.t)) out.push(box(w, n));
      }
      return out;
    };
    const L = {
      steer: pair(/^ST[E3]{1,2}R$/, /^AX/, /^ST[E3]{1,2}RAX/), drive: pair(/^DR[I1L]V[E3]$/, /^AX/, /^DR[I1L]V[E3]AX/),
      trailer: pair(/^TRA[I1L]L[E3]R$/, /^AX/, /^TRA[I1L]L[E3]RAX/), gross: pair(/GR[O0]SS$/, /^W[E3][I1L]GHT/, /GR[O0]SSW[E3][I1L]GHT/),
      date: W.filter((w) => /^DATE:?$/.test(w.t)).map((w) => box(w)), scale: W.filter((w) => /^SCALE:$/.test(w.t)).map((w) => box(w)), loc: W.filter((w) => /^LOCAT[I1L]ON:?$/.test(w.t)).map((w) => box(w)),
      ticket: pair(/^T[I1L]CKET$/, /^NUMB/, /^T[I1L]CKETNUMB/), weigh: pair(/^WE[I1L]GH$/, /^NUMB/, /^WE[I1L]GHNUMB/),
      full: W.filter((w) => /F[UI1L]{1,3}L?\$?WE[I1L]GH|^RE-?WE[I1L]GH\)?$/.test(w.t)).map((w) => box(w)),
    };
    // the axle and gross labels form one column: the "GROSS WEIGHT" that matters is the lowest one (the boxed notice above uses the same words)
    const st = L.steer[0] || L.trailer[0] || L.drive[0];
    if (st) L.date = L.date.filter((d) => d.x1 < st.x0 && d.y0 > st.y0 - (st.y1 - st.y0) * 4).sort((a, c) => Math.abs(a.y0 - st.y0) - Math.abs(c.y0 - st.y0));
    L.gross = L.gross.filter((g) => !st || (g.y0 > st.y1 && Math.abs(g.x0 - st.x0) < (st.y1 - st.y0) * 12)).sort((a, c) => c.y0 - a.y0).slice(0, 1);
    for (const k of ['drive', 'trailer']) if (st) L[k] = L[k].filter((g) => g.y0 >= st.y0 - 2 && Math.abs(g.x0 - st.x0) < (st.y1 - st.y0) * 6);
    return L;
  }
  function crop(src, x0, y0, x1, y1, h, enhance) {
    x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0)); x1 = Math.min(src.width, Math.round(x1)); y1 = Math.min(src.height, Math.round(y1));
    if (x1 - x0 < 4 || y1 - y0 < 4) return null;
    const k = Math.max(1, Math.min(4, 44 / Math.max(6, h))), pad = 16, cv = document.createElement('canvas');
    const w = Math.round((x1 - x0) * k), ht = Math.round((y1 - y0) * k);
    cv.width = w + pad * 2; cv.height = ht + pad * 2;
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(src, x0, y0, x1 - x0, y1 - y0, pad, pad, w, ht);
    { const d = c.getImageData(pad, pad, w, ht).data, hs = new Uint32Array(256); for (let i = 0; i < d.length; i += 4) hs[d[i]]++;
      let n = 0, med = 255; for (let i = 0; i < 256; i++) { n += hs[i]; if (n >= d.length / 8) { med = i; break; } } // paper is the lighter majority: use the 50th percentile of the light half
      n = 0; const half = d.length / 4 / 2; for (let i = 255; i >= 0; i--) { n += hs[i]; if (n >= half) { med = i; break; } }
      c.fillStyle = `rgb(${med},${med},${med})`; c.fillRect(0, 0, cv.width, pad); c.fillRect(0, pad + ht, cv.width, pad); c.fillRect(0, 0, pad, cv.height); c.fillRect(pad + w, 0, pad, cv.height); }
    if (enhance) { // local-mean threshold (copes with shadows across the paper); mode 2 first blurs to join dot-matrix dots
      const d = c.getImageData(0, 0, cv.width, cv.height), p = d.data, W = cv.width, H = cv.height, g = new Float64Array(W * H);
      for (let i = 0; i < W * H; i++) g[i] = p[i * 4];
      const ch = h * k, br = enhance === 2 ? Math.max(1, Math.round(ch * .045)) : 0, win = Math.max(6, Math.round(ch * (enhance === 2 ? .55 : .35)));
      if (br) {
        const t = new Float64Array(W * H);
        for (let pass = 0; pass < 2; pass++) {
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let a = 0, n = 0; for (let q = -br; q <= br; q++) { const xx = x + q; if (xx >= 0 && xx < W) { a += g[y * W + xx]; n++; } } t[y * W + x] = a / n; }
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let a = 0, n = 0; for (let q = -br; q <= br; q++) { const yy = y + q; if (yy >= 0 && yy < H) { a += t[yy * W + x]; n++; } } g[y * W + x] = a / n; }
        }
      }
      const I = new Float64Array((W + 1) * (H + 1));
      for (let y = 0; y < H; y++) { let row = 0; for (let x = 0; x < W; x++) { row += g[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + row; } }
      const kk = enhance === 2 ? .85 : .82;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const xa = Math.max(0, x - win), xb = Math.min(W, x + win + 1), ya = Math.max(0, y - win), yb = Math.min(H, y + win + 1);
        const m = (I[yb * (W + 1) + xb] - I[ya * (W + 1) + xb] - I[yb * (W + 1) + xa] + I[ya * (W + 1) + xa]) / ((xb - xa) * (yb - ya));
        const v = g[y * W + x] < m * kk ? 0 : 255, o = (y * W + x) * 4; p[o] = p[o + 1] = p[o + 2] = v;
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < pad || y < pad || x >= pad + w || y >= pad + ht) { const o = (y * W + x) * 4; p[o] = p[o + 1] = p[o + 2] = 255; }
      c.putImageData(d, 0, 0);
    }
    cv.meta = { x0, y0, k, pad };
    return cv;
  }
  async function ocrCrop(w, cv, psm, white) {
    if (!cv) return null;
    await w.setParameters({ tessedit_pageseg_mode: String(psm), tessedit_char_whitelist: white || '', preserve_interword_spaces: '1' });
    const { data } = await w.recognize(cv);
    if (window.__tkDebug) window.__tkDebug.push({ img: cv.toDataURL('image/png'), text: data.text, psm, white });
    return data;
  }
  // a weight from one printed line: "5560 1b", "5 0 8 0 lb", "40601b" (the unit read as 1b), "00 lb"
  function weightOf(line) {
    let s = String(line || '').replace(/[^0-9lbIo ]/g, ' ').replace(/\s+(l|1)?\s*b\b.*$/i, '').replace(/[lbIo]+.*$/, '');
    let d = s.replace(/\s+/g, '');
    if (!d) return null;
    // values end in 0 (20 lb steps); drop a stray "1" from a unit glued to the number
    if (!/0$/.test(d) && /0[1l]$/.test(d)) d = d.slice(0, -1);
    const v = +d;
    return isFinite(v) && v <= 200000 ? v : null;
  }
  const isCat = (v) => v != null && v % 20 === 0;
  async function readCat(w, src, words, done, textWeights) {
    const L = findLabels(words), out = {}, found = {};
    const vote = (arr) => { const m = new Map(); arr.forEach((v) => m.set(v, (m.get(v) || 0) + 1)); return [...m.entries()].sort((a, c) => c[1] - a[1]).map((e) => e[0]); };
    const ax = ['steer', 'drive', 'trailer', 'gross'], key = { steer: 'steer_lb', drive: 'drive_lb', trailer: 'trailer_lb', gross: 'gross_lb' };
    const lab = {}; for (const k of ax) if (L[k][0]) lab[k] = L[k][0];
    const have = ax.filter((k) => lab[k]);
    if (have.length) {
      const h = Math.max(...have.map((k) => lab[k].y1 - lab[k].y0)), idx = (k) => ax.indexOf(k);
      // row spacing from the labels found (about 3.6 label heights on a CAT ticket), then fill in any label the first pass missed
      let gap = h * 3.6; if (have.length > 1) { const a = lab[have[0]], c = lab[have[have.length - 1]]; gap = ((c.y0 + c.y1) - (a.y0 + a.y1)) / 2 / (idx(have[have.length - 1]) - idx(have[0])); }
      const ref = lab[have[0]], yc = (k) => (lab[k] ? (lab[k].y0 + lab[k].y1) / 2 : (ref.y0 + ref.y1) / 2 + (idx(k) - idx(have[0])) * gap);
      const xL = Math.max(...have.map((k) => lab[k].x1)) + h * .4, xR = xL + src.width * .26;
      const yTop = yc('steer') - gap * .62, yBot = yc('gross') + gap * .45;
      const pick = (data) => { // assign each printed line to the nearest label row
        const lines = (data && data.lines || []).map((l) => ({ v: weightOf(l.text), y: data.meta.y0 + ((l.bbox.y0 + l.bbox.y1) / 2 - data.meta.pad) / data.meta.k })).filter((l) => l.v != null);
        // one line per row: closest pairs first, no line used twice
        const pairs = []; for (const k of ax) for (const l of lines) { const dd = Math.abs(l.y - (yc(k) - h * .35)); if (dd < gap * .5) pairs.push([dd, k, l]); }
        const r = {}, used = new Set(); for (const [, k, l] of pairs.sort((a, c) => a[0] - c[0])) if (!(k in r) && !used.has(l)) { r[k] = l.v; used.add(l); }
        // also: any four lines top to bottom that add up (a missed label can throw the row positions off)
        const ls = lines.slice().sort((a, c) => a.y - c.y);
        for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) for (let k = j + 1; k < ls.length; k++) for (let m = k + 1; m < ls.length; m++)
          if (Math.abs(ls[i].v + ls[j].v + ls[k].v - ls[m].v) <= 20 && ls[m].v > 0) seqs.push([ls[i].v, ls[j].v, ls[k].v, ls[m].v]);
        return r;
      };
      const seqs = [];
      const sets = [];
      for (const enh of [1, 2, 0]) {
        const cv = crop(src, xL, yTop, xR, yBot, h, enh), d = await ocrCrop(w, cv, 6, '0123456789lb ');
        if (d) { d.meta = cv.meta; sets.push(pick(d)); }
        done();
      }
      if (textWeights) sets.push(textWeights);
      // choose per row among the readings so the axles add up to the gross, preferring 20 lb steps
      const cand = (k) => [...new Set(sets.map((r) => r[k]).filter((v) => v != null))];
      let best = null;
      var C = ax.map((k) => { const c = cand(k); return c.length ? c : [null]; });
      // a top-to-bottom run that adds up wins over row positions; the most often seen, preferring 20 lb steps
      if (seqs.length) { const vs = vote(seqs.map((q) => q.join(','))).sort((a, c) => a.split(',').filter((v) => isCat(+v)).length < c.split(',').filter((v) => isCat(+v)).length ? 1 : 0); best = { vals: vs[0].split(',').map(Number), ok: true, score: 1e9 }; }
      if (!best) for (const a of C[0]) for (const b of C[1]) for (const c of C[2]) for (const g of C[3]) {
        const vals = [a, b, c, g], n = vals.filter((v) => v != null).length, cat = vals.filter(isCat).length;
        const ok = a != null && b != null && c != null && g != null && Math.abs(a + b + c - g) <= 20;
        const score = (ok ? 100 : 0) + cat * 3 + n;
        if (!best || score > best.score) best = { score, vals, ok };
      }
      let fixed = -1;
      if (best && !best.ok) { // one misread digit (or a stray one) that the other three settle: 8/3/6/5/0/9 and 1/7 mix-ups
        const CONF = { 0: '869', 1: '74', 2: '7', 3: '89', 4: '1', 5: '638', 6: '580', 7: '12', 8: '36095', 9: '830' };
        const variants = (v) => { const s = String(v), o = new Set(); if (s.length > 1) for (let i = 0; i < s.length; i++) o.add(+(s.slice(0, i) + s.slice(i + 1))); for (let i = 0; i < s.length; i++) for (const c of CONF[s[i]] || '') o.add(+(s.slice(0, i) + c + s.slice(i + 1))); return o; };
        const sols = [];
        for (const a of C[0]) for (const b of C[1]) for (const c of C[2]) for (const g of C[3]) {
          const vals = [a, b, c, g]; if (vals.some((v) => v == null)) continue;
          for (let i = 0; i < 4; i++) { const need = i === 3 ? a + b + c : g - vals.slice(0, 3).reduce((s, v, j) => s + (j === i ? 0 : v), 0); if (need >= 0 && isCat(need) && variants(vals[i]).has(need)) sols.push([vals.map((v, j) => (j === i ? need : v)), i]); }
        }
        const uniq = [...new Map(sols.map((x) => [x[0].join(','), x])).values()];
        if (uniq.length === 1) { best = { vals: uniq[0][0], ok: true }; fixed = uniq[0][1]; }
      }
      if (best) ax.forEach((k, i) => { if (best.vals[i] != null) { out[key[k]] = best.vals[i]; found[key[k]] = best.ok && i !== fixed ? 'read' : 'check'; } });
      out._sumOk = best && best.ok && fixed < 0;
    }
    const h0 = (b) => b.y1 - b.y0;
    // every reading of one patch that passes a check, trying the plain, thresholded and dot-joined versions
    const reads = async (b, x0, y0, x1, y1, white, psm, ok, th) => {
      const r = [];
      for (const enh of [1, 2, 0]) { const d = await ocrCrop(w, crop(src, x0, y0, x1, y1, th || h0(b), enh), psm, white); done(); const t = d ? d.text.trim() : ''; const v = ok(t); if (v != null) r.push(v); }
      return r;
    };
    const digits = (min, max) => (t) => { const m = t.replace(/[^\d\n ]/g, '').split(/\n/).map((x) => x.replace(/\s/g, '')).find((x) => x.length >= min && x.length <= max); return m || null; };
    if (L.date[0]) { // DATE:  12-09-18 (month-day-year)
      const b = L.date[0], hh = h0(b);
      const ds = await reads(b, b.x1 + hh * .3, b.y0 - hh * .9, b.x1 + src.width * .16, b.y1 + hh * .9, '0123456789-/.', 6, (t) => { const m = t.match(/(\d{1,2})\s*[-\/.]\s*(\d{1,2})\s*[-\/.]\s*(\d{2,4})/); return m && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= 31 ? `${m[1].padStart(2, '0')}/${m[2].padStart(2, '0')}/${m[3].length === 2 ? '20' + m[3] : m[3]}` : null; });
      if (ds.length) { out.date = vote(ds)[0]; found.weighed_at = 'read'; }
    }
    const sc = L.scale[0], lc = L.loc[0];
    if (sc) {
      const hh = h0(sc), v = await reads(sc, sc.x1 + hh * .3, sc.y0 - hh * .7, sc.x1 + src.width * .1, sc.y1 + hh * .5, '0123456789', 6, digits(2, 6));
      if (v.length) { out.scale_no = vote(v)[0]; found.scale_no = 'read'; }
    }
    if (!out.scale_no && lc) { // SCALE: label missed: its number is on the row just above LOCATION:
      const hh = h0(lc), v = await reads(lc, lc.x1 + hh * .3, lc.y0 - hh * 2.3, lc.x1 + src.width * .1, lc.y0 + hh * .1, '0123456789', 6, digits(3, 5));
      if (v.length) { out.scale_no = vote(v)[0]; found.scale_no = 'read'; }
    }
    // the time sits at the left, on or just above the SCALE: row (one row above LOCATION:)
    const tAnchor = sc || (lc && { x0: lc.x1 - h0(lc) * 4.3, y0: lc.y0 - h0(lc) * 1.75, x1: lc.x1, y1: lc.y1 - h0(lc) * 1.75 });
    if (tAnchor) {
      const hh = h0(tAnchor), v = await reads(tAnchor, tAnchor.x0 - src.width * .19, tAnchor.y0 - hh * 2.6, tAnchor.x0 - hh * .5, tAnchor.y1 + hh * .6, '0123456789:', 6, (t) => { const m = t.match(/\b([01]?\d|2[0-3])\s*:\s*([0-5]\d)\b/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : null; });
      if (v.length) { out.time = vote(v)[0]; found.weighed_at = 'read'; }
    }
    // LOCATION: three lines (stop, road, city and state) right of the label, up to the weight-label column; when the
    // label itself was missed, they start one row below SCALE:
    const right = have.length ? Math.min(...have.map((k) => lab[k].x0)) : null;
    const locBox = lc ? { x0: lc.x1 + h0(lc) * .3, y0: lc.y0 - h0(lc) * .7, h: h0(lc), n: 5.6 } : sc ? { x0: sc.x1 + h0(sc) * .3, y0: sc.y0 - h0(sc) * .1, h: Math.min(h0(sc), 24), n: 7 } : null;
    if (locBox) {
      const hh = locBox.h, x1 = right ? Math.max(locBox.x0 + hh * 6, right - hh * .4) : locBox.x0 + src.width * .3;
      const d = await ocrCrop(w, crop(src, locBox.x0, locBox.y0, x1, locBox.y0 + hh * locBox.n, hh, 1), 6, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 /@&#.-\'');
      done();
      let ls = (d ? d.text : '').split(/\n/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
      if (ls.length && /^\d{2,6}$/.test(ls[0].replace(/\s/g, ''))) { if (!out.scale_no) { out.scale_no = ls[0].replace(/\s/g, ''); found.scale_no = 'read'; } ls.shift(); }
      ls = ls.filter((x) => /[A-Z]{2}/.test(x));
      const end = ls.findIndex((x) => { const m = x.match(/[ ,]([A-Z]{2})$/); return m && STATES.includes(m[1]); });
      if (end >= 0) ls = ls.slice(0, end + 1); else ls = ls.slice(0, 3);
      if (ls.length) {
        const tc = (x) => x.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()), last = ls[ls.length - 1].match(/^(.*?)[ ,]+([A-Z]{2})$/), parts = end >= 0 ? ls.slice(0, -1) : ls;
        if (parts.length) parts[0] = tc(parts[0]);
        if (end >= 0 && last) parts.push(tc(last[1]) + ', ' + last[2]);
        out.location = parts.join(', '); found.location = 'read';
      }
    }
    // ticket number: above "TICKET NUMBER" (or right of it), and again under the time; the weigh number (bottom left)
    // repeats its last four digits, or those of the full-price ticket on a reweigh
    const tks = [], wns = [], fulls = [];
    if (L.ticket[0]) {
      const b = L.ticket[0], hh = h0(b);
      tks.push(...await reads(b, b.x0 - hh * 4, b.y0 - hh * 4.2, b.x1 + hh * 2, b.y0 - hh * .05, '0123456789 ', 6, digits(6, 14), hh * 2));
      if (!tks.length) tks.push(...await reads(b, b.x0 - hh, b.y1 + hh * .05, b.x1 + hh * 6, b.y1 + hh * 2.6, '0123456789 ', 6, digits(6, 14)));
      if (!tks.length) tks.push(...await reads(b, b.x1 + hh * .3, b.y0 - hh * .8, b.x1 + src.width * .22, b.y1 + hh * .8, '0123456789 ', 6, digits(6, 14)));
    }
    const under = lc || sc;
    if (under) { const hh = h0(under); tks.push(...await reads(under, under.x0 - src.width * .2, under.y0 - hh * 1.2, under.x0 - hh * .3, under.y1 + hh * .4, '0123456789 ', 6, digits(6, 14))); }
    if (L.weigh[0]) { const b = L.weigh[0], hh = h0(b); wns.push(...await reads(b, b.x0 - hh, b.y1 + hh * .1, b.x1 + hh, b.y1 + hh * 2.4, '0123456789 ', 6, digits(3, 6))); }
    if (L.full.length) {
      const b = L.full.reduce((a, c) => ({ x0: Math.min(a.x0, c.x0), y0: Math.min(a.y0, c.y0), x1: Math.max(a.x1, c.x1), y1: Math.max(a.y1, c.y1) })), hh = Math.min(...L.full.map(h0));
      fulls.push(...await reads(b, b.x1 + hh * .4, b.y0 - hh * 3.6, Math.min(src.width, b.x1 + src.width * .22), b.y1 + hh * .3, '0123456789 ', 6, digits(6, 14)));
    }
    const wn = vote(wns)[0];
    // complete a number cut off at the page edge from the weigh number it should end with (2727680 + 6805 -> 27276805)
    const fit = (n) => { if (!n || !wn || n.endsWith(wn)) return n; for (let q = wn.length - 1; q >= 1; q--) if (n.endsWith(wn.slice(0, q))) return n + wn.slice(q); return n; };
    const score = (n) => tks.filter((x) => x === n).length * 2 + (wn && n.endsWith(wn) ? 3 : 0) + (n.length === 8 || n.length === 13 ? 2 : 0);
    let full = vote(fulls.map(fit))[0];
    let tk = vote(tks).sort((a, c) => score(c) - score(a))[0];
    if (tk) { out.ticket_no = tk; found.ticket_no = new Set(tks).size > 1 && !(wn && tk.endsWith(wn)) ? 'check' : 'read'; }
    if (wn) { out.weigh_no = +wn; found.weigh_no = 'read'; }
    if (full && full !== tk) { out.full_ticket_no = full; found.full_ticket_no = 'read'; }
    const anchored = [];
    if (have.length) anchored.push('steer_lb', 'drive_lb', 'trailer_lb', 'gross_lb');
    if (L.loc[0] || L.scale[0]) anchored.push('location');
    if (L.ticket[0]) anchored.push('ticket_no');
    if (L.weigh[0]) anchored.push('weigh_no');
    return { out, found, labels: have.length, anchored };
  }
  function skewOf(data) {
    const a = (data.lines || []).filter((l) => l.baseline && l.bbox.x1 - l.bbox.x0 > 200 && (l.text || '').trim().length > 8).map((l) => Math.atan2(l.baseline.y1 - l.baseline.y0, l.baseline.x1 - l.baseline.x0)).filter((v) => Math.abs(v) < .35).sort((x, y) => x - y);
    return a.length >= 3 ? a[a.length >> 1] : 0;
  }
  function rotate(src, rad) {
    const c = Math.abs(Math.cos(rad)), s = Math.abs(Math.sin(rad)), W = Math.round(src.width * c + src.height * s), H = Math.round(src.width * s + src.height * c);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, W, H); x.translate(W / 2, H / 2); x.rotate(rad); x.drawImage(src, -src.width / 2, -src.height / 2);
    return cv;
  }
  function sharpen(src) { // unsharp mask (amount 1.2, radius ~2 px)
    const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
    const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0);
    const d = x.getImageData(0, 0, cv.width, cv.height), p = d.data, W = cv.width, H = cv.height, g = new Float32Array(W * H), t = new Float32Array(W * H), r = 2;
    for (let i = 0; i < W * H; i++) g[i] = p[i * 4];
    for (let y = 0; y < H; y++) { let a = 0; for (let q = -r; q <= r; q++) a += g[y * W + Math.min(W - 1, Math.max(0, q))]; for (let xx = 0; xx < W; xx++) { t[y * W + xx] = a / (2 * r + 1); a += g[y * W + Math.min(W - 1, xx + r + 1)] - g[y * W + Math.max(0, xx - r)]; } }
    for (let xx = 0; xx < W; xx++) { let a = 0; for (let q = -r; q <= r; q++) a += t[Math.min(H - 1, Math.max(0, q)) * W + xx]; for (let y = 0; y < H; y++) { const b = a / (2 * r + 1), v = Math.max(0, Math.min(255, g[y * W + xx] + 1.2 * (g[y * W + xx] - b))), o = (y * W + xx) * 4; p[o] = p[o + 1] = p[o + 2] = v; a += t[Math.min(H - 1, y + r + 1) * W + xx] - t[Math.max(0, y - r) * W + xx]; } }
    x.putImageData(d, 0, 0); return cv;
  }
  // the whole read: one pass over the page, then the CAT-layout pass; falls back to the text when no labels are found
  async function readTicket(w, src, onStep) {
    let steps = 0; const done = () => onStep(++steps);
    const page = async (cv) => { await w.setParameters({ tessedit_pageseg_mode: '4', tessedit_char_whitelist: '', preserve_interword_spaces: '1' }); const { data } = await w.recognize(cv); done(); return data; };
    const labelCount = (d) => { const L = findLabels(d.words || []); return ['steer', 'drive', 'trailer', 'gross'].filter((k) => L[k].length).length + (L.date.length ? 1 : 0) + (L.ticket.length ? 1 : 0); };
    let data = await page(src);
    // straighten a tilted photo: the median slope of the text lines found
    const ang = skewOf(data);
    if (Math.abs(ang) > .006) { const r = rotate(src, -ang); const d2 = await page(r); if (labelCount(d2) >= labelCount(data)) { src = r; data = d2; } }
    // blurry or dim photo: try again sharpened when the printed labels weren't found
    if (labelCount(data) < 3) { const sh = sharpen(src); const d3 = await page(sh); if (labelCount(d3) > labelCount(data)) { data = d3; src = sh; } }
    if (window.__tkDebug) window.__tkDebug.push({ labels: findLabels(data.words || []), W: src.width, H: src.height });
    const base = parseTicket(data.text), tw = {}; for (const k of ['steer', 'drive', 'trailer', 'gross']) if (base.out[k + '_lb'] != null) tw[k] = base.out[k + '_lb'];
    const cat = await readCat(w, src, data.words || [], done, tw);
    await w.setParameters({ tessedit_pageseg_mode: '4', tessedit_char_whitelist: '' });
    const out = { ...base.out }, found = { ...base.found };
    for (const k of Object.keys(cat.out)) if (!k.startsWith('_') && k !== 'date' && k !== 'time' && cat.out[k] != null) { out[k] = cat.out[k]; found[k] = cat.found[k]; }
    // when the layout pass found the weight labels, trust only its weights (the text pass can pick up stray numbers)
    for (const k of cat.anchored) if (cat.out[k] == null && base.found[k]) { delete out[k]; delete found[k]; }
    if (cat.out.date || cat.out.time) { out.weighed_at = [cat.out.date || (base.out.weighed_at || '').split(' ')[0], cat.out.time || ''].filter(Boolean).join(' '); found.weighed_at = 'read'; }
    return { text: data.text, out, found, sumOk: cat.out._sumOk };
  }
  const sumOff = (t) => { const a = ['steer_lb', 'drive_lb', 'trailer_lb'].map((k) => +t[k] || 0), g = +t.gross_lb; return g > 0 && a.some(Boolean) ? a[0] + a[1] + a[2] - g : null; };

  window.TowTickets = function (root, api) {
    const { fmt, esc } = api, $ = (s) => root.querySelector(s), store = () => window.TowDB.user;
    let draft = null, list = [], cmp = new Set(), urls = [];
    const lb = (v) => (v === '' || v == null || !isFinite(+v) ? '–' : fmt(+v) + ' lb');
    const KIND = { combo: 'Truck + trailer', truck: 'Truck alone', other: 'Other' };
    const title = (t) => t.weighed_at || new Date(t.created_at).toLocaleString();

    // ---------- editor ----------
    const gate = (f) => { const A = window.TowAccount; if (!A || A.can(f)) return true; A.upsell(f); return false; };
    async function fromFile(file) {
      if (file && !gate('ocr')) return;
      if (!file) return;
      let img;
      try { img = await loadImage(file); } catch (e) { api.flash(e.message); return; }
      const { keep, read } = prepare(img.im);
      URL.revokeObjectURL(img.url);
      const bytes = await toJpeg(keep);
      draft = { t: { kind: 'combo' }, found: {}, bytes, preview: URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' })), reading: 0, status: 'Starting the ticket reader…' };
      editor();
      try {
        const w = await getWorker((m) => { if (!draft) return; if (m.status === 'recognizing text' && !draft.checking) { draft.reading = m.progress; draft.status = `Reading the ticket… ${Math.round(m.progress * 100)}%`; } else if (/load|initializ/i.test(m.status)) draft.status = 'Loading the ticket reader (first time only)…'; prog(); });
        const res = await readTicket(w, read, (n) => { if (!draft) return; draft.checking = true; draft.reading = Math.min(.99, .9 + n * .01); draft.status = 'Checking each figure…'; prog(); });
        if (!draft) return;
        const { out, found } = res;
        Object.assign(draft.t, out, { ocr_text: res.text.trim() });
        draft.found = found; reconcile(draft.t, draft.found);
        if (+draft.t.trailer_lb > 0) draft.t.kind = 'combo'; else if (draft.t.trailer_lb != null && +draft.t.trailer_lb === 0) draft.t.kind = 'truck';
        const n = ['steer_lb', 'drive_lb', 'trailer_lb', 'gross_lb'].filter((k) => draft.found[k] === 'read' || draft.found[k] === 'check').length;
        draft.status = n ? `Read ${n} of 4 weights${draft.found.ticket_no ? ' and the ticket number' : ''}${res.sumOk ? '; the axles add up to the gross' : ''}. Check each figure against the ticket before saving.` : 'Couldn\'t pick out the weights. Type them in from the ticket (the text that was read is below).';
      } catch (e) { if (draft) draft.status = e.message; }
      if (draft) { draft.reading = null; editor(); }
    }
    function prog() { const p = $('#tkProg'); if (!p || !draft) return; p.querySelector('span').textContent = draft.status; const b = p.querySelector('i'); if (b) b.style.width = Math.round((draft.reading || 0) * 100) + '%'; }
    function editor() {
      const box = $('#tkEdit');
      if (!draft) { box.innerHTML = ''; return; }
      const t = draft.t, f = draft.found, tag = (k) => (f[k] === 'read' ? '<small class="tk-read">read</small>' : f[k] === 'check' ? '<small class="tk-calc" title="Read, but not certain: compare with the paper ticket">check</small>' : f[k] === 'calc' ? '<small class="tk-calc">calculated</small>' : '');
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
<div class="grid">${inp('weighed_at', 'Date and time on the ticket')}${inp('location', 'Scale location')}${inp('ticket_no', 'Ticket #')}${inp('weigh_no', 'Weigh number', 'number', 'step="1"')}${inp('scale_no', 'Scale #')}${inp('full_ticket_no', 'Ticket # of full weigh (reweighs only)')}</div>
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
      if (!t.id && window.TowAccount) { let n = 0; try { n = store().listTickets().length; } catch (_) {} if (n >= window.TowAccount.limit('scaleTickets')) { window.TowAccount.upsell('tickets'); return; } }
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
    let lastStale = '';
    function renderList() {
      urls.forEach((u) => u && URL.revokeObjectURL(u)); urls = [];
      try { list = store().listTickets(); } catch (e) { console.error(e); list = []; }
      for (const id of [...cmp]) if (!list.some((t) => t.id === id)) cmp.delete(id);
      lastStale = list.map((t) => (t.plan && stale(t) ? 1 : 0)).join('');
      const box = $('#tkList');
      box.innerHTML = list.length ? `<p class="hint" style="margin:0 0 8px">Tick tickets to compare. One ticket is checked against the plan; two or more are lined up side by side.</p><ul class="tk-list">${list.map((t) => {
        let thumb = ''; if (t.has_image) { const b = store().ticketImage(t.id); if (b) { const u = URL.createObjectURL(b); urls.push(u); thumb = `<img src="${u}" alt="" loading="lazy">`; } }
        return `<li class="${cmp.has(t.id) ? 'on' : ''}"><label class="tk-pick"><input type="checkbox" data-cmp="${t.id}" ${cmp.has(t.id) ? 'checked' : ''} aria-label="Compare the ticket from ${esc(title(t))}"></label><div class="tk-th">${thumb || '<span>No photo</span>'}</div>
<div class="tk-info"><b>${esc(title(t))}</b>${t.full_ticket_no ? ' <small class="tk-calc">reweigh</small>' : ''}${t.plan && stale(t) ? ' <small class="tk-calc" title="The load plan has changed since this ticket was saved">plan changed</small>' : ''}<br><span>${esc([KIND[t.kind], t.location, t.ticket_no ? 'Ticket ' + t.ticket_no : ''].filter(Boolean).join(' · '))}</span><br>
<span>Steer ${lb(t.steer_lb)} · Drive ${lb(t.drive_lb)}${t.kind !== 'truck' ? ' · Trailer ' + lb(t.trailer_lb) : ''} · <b>Gross ${lb(t.gross_lb)}</b></span></div>
<div class="tk-act"><button type="button" data-edit="${t.id}">Open</button></div></li>`;
      }).join('')}</ul>` : '<p class="hint" style="margin:0">No tickets yet. Weigh the rig, then photograph the ticket.</p>';
      renderCmp();
    }
    root.addEventListener('change', (e) => { const c = e.target.closest('[data-cmp]'); if (!c) return; const id = +c.dataset.cmp; if (c.checked) cmp.add(id); else cmp.delete(id); c.closest('li').classList.toggle('on', c.checked); renderCmp(); });
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-edit]'); if (b) edit(+b.dataset.edit);
      const r = e.target.closest('[data-replan]'); if (r) replan(+r.dataset.replan);
      if (e.target.closest('[data-newtk]')) { $('#tkCap').scrollIntoView({ behavior: 'smooth', block: 'start' }); $('#tkCamBtn').focus({ preventScroll: true }); }
    });

    // ---------- compare ----------
    const pct = (a, b) => (b > 0 ? Math.round(a / b * 100) + '%' : '–');
    const diff = (a, b) => (a == null || b == null || !isFinite(a) || !isFinite(b) ? '–' : (a - b > 0 ? '+' : a - b < 0 ? '−' : '') + fmt(Math.abs(Math.round(a - b))) + ' lb');
    const st = (v, cap) => (!(cap > 0) || v == null ? '' : v > cap ? 'bad' : v > cap * .92 ? 'warn' : 'ok');
    // a ticket compares against the plan as it was when the ticket was saved; when the plan's figures or ratings change
    // afterwards (cargo moved, truck or trailer edited), the comparison is flagged and can be switched to the current plan
    const sig = (p) => (p ? JSON.stringify([p.truck, p.trailer, p.F, p.R, p.Ta, p.GCW, p.TW, p.ratings]) : '');
    const stale = (t) => sig(t.plan) !== sig(api.snapshot(t.kind));
    function replan(id) {
      const t = list.find((x) => x.id === id); if (!t) return;
      const s = api.snapshot(t.kind);
      try { store().saveTicket({ ...t, plan: s, truck_name: s.truck, trailer_name: s.trailer }); } catch (e) { console.error(e); api.flash('Could not update the ticket'); return; }
      renderList(); api.flash('Comparing with the current plan');
    }
    const staleNote = (ts) => ts.length ? `<div class="tk-stale" role="status"><b>The load plan has changed since ${ts.length > 1 ? 'these tickets were' : 'this ticket was'} saved.</b> The planned figures below are from the plan at the time of weighing. If you changed the load itself, weigh again and add the new ticket; if you only updated the plan to match what you hauled, refresh the comparison.
<div class="btns">${ts.map((t) => `<button type="button" class="pri" data-replan="${t.id}">Compare ${ts.length > 1 ? esc(title(t)) + ' ' : ''}with the current plan</button>`).join('')}<button type="button" data-newtk>Add a new ticket</button></div></div>` : '';
    function renderCmp() {
      const box = $('#tkCmp'), sel = list.filter((t) => cmp.has(t.id)).reverse(); // oldest first
      if (!sel.length) { box.innerHTML = ''; return; }
      const n = (v) => (v === '' || v == null ? null : +v);
      if (sel.length === 1) {
        const t = sel[0], p = t.plan || api.snapshot(t.kind), R = p.ratings || {}, combo = t.kind !== 'truck', old = stale(t);
        const truckW = n(t.steer_lb) != null && n(t.drive_lb) != null ? n(t.steer_lb) + n(t.drive_lb) : null;
        const rows = [
          ['Front axle (steer)', n(t.steer_lb), p.F, R.fawr, 'FAWR'],
          ['Rear axle (drive)', n(t.drive_lb), p.R, R.rawr, 'RAWR'],
          ['Truck total (steer + drive)', truckW, p.F + p.R, R.gvwr, 'GVWR'],
        ].concat(combo ? [['Trailer axles', n(t.trailer_lb), p.Ta, R.trAx, 'axle ratings'], ['Gross (whole rig)', n(t.gross_lb), p.GCW, R.gcwr, 'GCWR']] : [['Gross', n(t.gross_lb), p.F + p.R, R.gvwr, 'GVWR']]);
        const bad = rows.filter(([, v, , cap]) => st(v, cap) === 'bad');
        box.innerHTML = `<h3>${esc(title(t))}: ticket against the plan</h3><p class="hint" style="margin:0 0 8px">Planned figures are the planner's prediction for ${esc(p.truck || 'the truck')}${combo && p.trailer ? ' towing ' + esc(p.trailer) : ''}, saved with the ticket.</p>
${old ? staleNote([t]) : ''}
<div class="scroll"><table class="stack tk-tab"><thead><tr><th>Measure</th><th>Scale</th><th>Planned</th><th>Scale − plan</th><th>Rating</th><th>Use</th></tr></thead><tbody>${rows.map(([lab, v, pl, cap, cn]) => `<tr class="${st(v, cap)}"><td>${lab}</td><td class="n"><b>${lb(v)}</b></td><td class="n">${lb(Math.round(pl))}</td><td class="n">${diff(v, pl)}</td><td class="n">${cap > 0 ? fmt(cap) + ' lb ' + cn : '–'}</td><td class="n">${v != null ? pct(v, cap) : '–'}</td></tr>`).join('')}</tbody></table></div>
${combo && p.TW > 0 ? `<p class="hint">The plan expects about ${fmt(Math.round(p.TW))} lb of tongue weight. A single hooked-up ticket can't show tongue weight: unhook the trailer, reweigh the truck alone, then compare the two tickets.</p>` : ''}
<ul class="checks">${bad.length ? bad.map(([lab, v, , cap, cn]) => `<li class="bad"><span>${lab} is ${fmt(v - cap)} lb over the ${cn}.</span></li>`).join('') : rows.some(([, v, , cap]) => cap > 0 && v != null) ? '<li class="ok"><span>Every weighed figure is within its rating.</span></li>' : ''}</ul>`;
        return;
      }
      // two or more tickets side by side
      const F = [['Steer (front axle)', 'steer_lb'], ['Drive (rear axle)', 'drive_lb'], ['Trailer axles', 'trailer_lb'], ['Gross', 'gross_lb']];
      const two = sel.length === 2;
      let html = `<h3>${sel.length} tickets side by side</h3>${staleNote(sel.filter((t) => t.plan && stale(t)))}<div class="scroll"><table class="stack tk-tab"><thead><tr><th>Measure</th>${sel.map((t) => `<th>${esc(title(t))}<br><small>${esc(KIND[t.kind])}</small></th>`).join('')}${two ? '<th>Change (2nd − 1st)</th>' : ''}</tr></thead><tbody>${F.map(([lab, k]) => `<tr><td>${lab}</td>${sel.map((t) => `<td class="n">${lb(t[k])}</td>`).join('')}${two ? `<td class="n">${diff(n(sel[1][k]), n(sel[0][k]))}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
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

    // ---------- CAT Scale locator ----------
    // Opens catscale.com's locator; with a town and state it goes straight to the locator's results for that town.
    const LOC_KEY = 'towplanner-catloc', CAT_LOCATOR = 'https://catscale.com/cat-scale-locator/';
    // the locator's own search: city and state, "miles=4" (the 5-nearest search the locator's form submits)
    const catUrl = (town, st) => (town && st ? CAT_LOCATOR + '?' + new URLSearchParams({ postalcode: '', city: town, state: st, miles: '4', unit: 'miles', cmdSearch: '' }) : CAT_LOCATOR);
    const fT = $('#clTown'), fS = $('#clState'), go = $('#clGo'), map = $('#clMap'), msg = $('#clMsg');
    fS.insertAdjacentHTML('beforeend', STATES.map((c) => `<option value="${c}">${c}</option>`).join(''));
    try { const v = JSON.parse(localStorage.getItem(LOC_KEY) || 'null'); if (v) { fT.value = v.town || ''; fS.value = v.st || ''; } } catch (e) {}
    if (!fT.value && api.homeTown) { const m = String(api.homeTown() || '').match(/^\s*([^,]+),\s*([A-Za-z]{2})\b/); if (m && STATES.includes(m[2].toUpperCase())) { fT.value = m[1].trim(); fS.value = m[2].toUpperCase(); } }
    const where = () => { const t = fT.value.trim().replace(/\s+/g, ' '), st = fS.value; return t && st ? { t, st, q: `${t}, ${st}` } : null; };
    function syncLoc() {
      const w = where();
      go.href = catUrl(w && w.t, w && w.st);
      go.textContent = w ? `Find the 5 nearest CAT Scales to ${w.q}` : 'Open the CAT Scale locator';
      map.hidden = !w; if (w) map.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('CAT Scale near ' + w.q);
      try { localStorage.setItem(LOC_KEY, JSON.stringify({ town: fT.value.trim(), st: fS.value })); } catch (e) {}
    }
    fT.addEventListener('input', syncLoc); fS.addEventListener('change', syncLoc);
    fT.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go.click(); } });
    go.addEventListener('click', () => {
      const w = where(); if (!w) { msg.textContent = ''; return; }
      msg.textContent = `Opened the CAT Scale locator's results for ${w.q} in a new tab.`;
    });
    syncLoc();

    // ---------- wiring ----------
    // ---------- camera: a live view in the page (asks the browser for camera permission); the phone's own camera
    // picker (file input with capture) is the fallback where the live camera isn't available or is blocked
    let cam = null;
    const camMsg = (html) => { const m = $('#tkCamMsg'); m.innerHTML = html || ''; m.hidden = !html; };
    function closeCam() { if (!cam) return; cam.stream && cam.stream.getTracks().forEach((t) => t.stop()); cam.el.remove(); document.removeEventListener('keydown', cam.key); document.body.style.overflow = cam.ov; cam = null; $('#tkCamBtn').focus({ preventScroll: true }); }
    async function startStream(facing) {
      const tries = [{ video: { facingMode: { ideal: facing }, width: { ideal: 3840 }, height: { ideal: 2160 } }, audio: false }, { video: { facingMode: facing }, audio: false }, { video: true, audio: false }];
      let err; for (const c of tries) { try { return await navigator.mediaDevices.getUserMedia(c); } catch (e) { err = e; if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) break; } }
      throw err;
    }
    async function openCam() {
      if (!gate('ocr')) return;
      camMsg('');
      if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) || !window.isSecureContext) { $('#tkCam').click(); return; }
      const el = document.createElement('div');
      el.className = 'tk-camwrap'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Photograph the scale ticket');
      el.innerHTML = `<video playsinline muted autoplay></video><div class="tk-frame" aria-hidden="true"></div><p class="tk-camtip">Starting the camera…</p>
<div class="tk-cambar"><button type="button" data-cam="cancel">Cancel</button><button type="button" class="pri tk-shutter" data-cam="shot" disabled aria-label="Take the photo"></button><button type="button" data-cam="flip">Switch camera</button></div>`;
      document.body.appendChild(el);
      cam = { el, facing: 'environment', ov: document.body.style.overflow, key: (e) => { if (e.key === 'Escape') closeCam(); } };
      document.body.style.overflow = 'hidden'; document.addEventListener('keydown', cam.key);
      const video = el.querySelector('video'), tip = el.querySelector('.tk-camtip'), shot = el.querySelector('[data-cam="shot"]');
      const start = async () => {
        try {
          if (cam.stream) cam.stream.getTracks().forEach((t) => t.stop());
          cam.stream = await startStream(cam.facing); if (!cam) return;
          video.srcObject = cam.stream; await video.play().catch(() => {});
          shot.disabled = false; tip.textContent = 'Fit the ticket in the frame, flat and in good light, then tap the button.'; shot.focus();
        } catch (e) {
          const blocked = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
          closeCam();
          camMsg(blocked
            ? `<b>Camera access is blocked for this site.</b> To allow it, open your browser's site settings (on iPhone: the <b>aA</b> or shield icon in the address bar, or Settings › your browser › Camera) and allow the camera, then tap Take a photo again.<div class="btns"><label class="btn pri" for="tkCam">Use the phone's camera app instead</label><button type="button" data-cam="retry">Try again</button></div>`
            : `<b>The camera couldn't start${e && e.name === 'NotFoundError' ? ' (no camera found)' : ''}.</b> You can use the phone's camera app or pick a photo instead.<div class="btns"><label class="btn pri" for="tkCam">Use the phone's camera app</label><button type="button" data-cam="retry">Try again</button></div>`);
        }
      };
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-cam]'); if (!b) return;
        if (b.dataset.cam === 'cancel') closeCam();
        else if (b.dataset.cam === 'flip') { cam.facing = cam.facing === 'environment' ? 'user' : 'environment'; shot.disabled = true; start(); }
        else if (b.dataset.cam === 'shot' && video.videoWidth) {
          // a full-resolution still where the browser offers one (sharper digits than a preview frame), else the frame
          const frame = () => new Promise((res) => { const cv = document.createElement('canvas'); cv.width = video.videoWidth; cv.height = video.videoHeight; cv.getContext('2d').drawImage(video, 0, 0); cv.toBlob(res, 'image/jpeg', .92); });
          const track = cam.stream && cam.stream.getVideoTracks()[0];
          shot.disabled = true; tip.textContent = 'Taking the photo…';
          (window.ImageCapture && track ? new ImageCapture(track).takePhoto().catch(frame) : frame()).then((blob) => {
            closeCam(); if (blob) fromFile(new File([blob], 'ticket.jpg', { type: blob.type || 'image/jpeg' }));
          });
        }
      });
      start();
    }
    $('#tkCamBtn').onclick = openCam;
    $('#tkCamMsg').addEventListener('click', (e) => { if (e.target.closest('[data-cam="retry"]')) openCam(); });
    const pick = (inp) => inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; inp.value = ''; fromFile(f); });
    pick($('#tkCam')); pick($('#tkFile'));
    $('#tkCam').addEventListener('change', () => camMsg(''));
    $('#tkManual').onclick = () => { draft = { t: { kind: api.snapshot('combo').trailer ? 'combo' : 'truck' }, found: {}, bytes: undefined, preview: null, reading: null, status: '' }; editor(); };
    const zone = $('#tkCap');
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drop'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drop'));
    zone.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('drop'); const f = [...(e.dataTransfer.files || [])].find((x) => /^image\//.test(x.type)); if (f) fromFile(f); });
    renderList();
    return { refresh: renderList, planChanged: () => { const k = list.map((t) => (t.plan && stale(t) ? 1 : 0)).join(''); if (k !== lastStale) renderList(); else if (cmp.size) renderCmp(); }, parse: parseTicket, list: () => list };
  };
  window.TowTickets.parse = parseTicket;
  window.TowTickets.reconcile = reconcile;
})();
