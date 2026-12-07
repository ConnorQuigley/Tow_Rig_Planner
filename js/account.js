/*
 * Tow Rig Planner — user account, plans and licenses.
 *
 * Profile: name and company, kept on the device and, once signed in, in Supabase (table profiles).
 * Sign-in: Supabase Auth (email magic link, optionally Google), loaded only when it's configured and used.
 * Plans: Free, Pro (one-time) and Enterprise (one-time, more devices), unlocked by a Lemon Squeezy license key checked
 * from the browser with Lemon Squeezy's license API. The key is saved to the profile so a signed-in user can unlock a
 * new device. Cloud backup (Pro): the user database file in Supabase Storage (bucket backups, one folder per user).
 * Settings: js/config.js. With enforcePlans off (preview), every feature stays unlocked and plans are only shown.
 */
(function () {
  'use strict';
  const C = window.TOWRIG_CONFIG || {}, LSC = C.lemonSqueezy || {};
  const PKEY = 'towplanner-profile', LKEY = 'towplanner-license';
  const RANK = { free: 0, pro: 1, enterprise: 2 }, NAME = { free: 'Free', pro: 'Pro', enterprise: 'Enterprise' };
  const LS_API = 'https://api.lemonsqueezy.com/v1/licenses/';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} } };

  // ---------- what each plan includes ----------
  // [feature key, what it is, lowest plan that has it, optional per-plan text]
  const FEATURES = [
    ['planner', 'Truck and trailer library, search and type filters', 'free'],
    ['plan2d', '2D load plan, weigh ticket, every rating and warning', 'free'],
    ['level', 'Hitch height and trailer leveling', 'free'],
    ['rigging', 'Rigging plan, route and state laws, rentals, checklists', 'free'],
    ['pdf', 'PDF report', 'free'],
    ['trailers', 'Saved trailers', 'pro', { free: `Up to ${C.freeLimits?.savedTrailers ?? 3}`, pro: 'Unlimited', enterprise: 'Unlimited' }],
    ['tickets', 'Scale tickets', 'pro', { free: `Typed in, up to ${C.freeLimits?.scaleTickets ?? 3}`, pro: 'Unlimited', enterprise: 'Unlimited' }],
    ['ocr', 'Read scale tickets from a photo', 'pro'],
    ['3d', '3D view', 'pro'],
    ['finder', 'Find the ideal truck or trailer', 'pro'],
    ['cloud', 'Back up to your account and restore on any device', 'pro'],
    ['seats', 'Devices', 'pro', { free: 'This device', pro: 'Up to 3', enterprise: '5 or more (per license)' }],
    ['brand', 'Your company name on PDF reports', 'enterprise'],
    ['fleet', 'Shared company fleet library and team ticket archive (coming soon)', 'enterprise'],
  ];
  const need = (f) => (FEATURES.find((x) => x[0] === f) || [, , 'free'])[2];

  // ---------- state ----------
  let profile = Object.assign({ name: '', company: '' }, ls.get(PKEY) || {});
  let license = ls.get(LKEY);           // { key, instanceId, tier, product, limit, usage, validatedAt, status }
  let user = null, sbClient = null, sbP = null, flash = () => {}, note = '';
  const tier = () => (license && license.tier && license.status !== 'invalid' ? license.tier : 'free');
  const has = (f) => RANK[tier()] >= RANK[need(f)];
  const can = (f) => !C.enforcePlans || has(f);
  const limit = (k) => (C.enforcePlans && tier() === 'free' ? (C.freeLimits || {})[k] ?? Infinity : Infinity);
  const configured = () => !!(C.supabaseUrl && C.supabaseAnonKey) && location.protocol !== 'file:';
  const listeners = new Set(), changed = () => { render(); listeners.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); };

  // ---------- Supabase (loaded on demand) ----------
  function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load the sign-in service.')); document.head.appendChild(s); }); }
  function supa() {
    if (!configured()) return Promise.reject(new Error('Accounts are not set up on this site yet.'));
    if (!sbP) sbP = (window.supabase ? Promise.resolve() : loadScript(new URL('vendor/supabase/supabase.js', document.baseURI).href)).then(() => {
      sbClient = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
      sbClient.auth.onAuthStateChange((_e, session) => setUser(session && session.user));
      return sbClient.auth.getSession().then(({ data }) => { setUser(data.session && data.session.user); return sbClient; });
    }).catch((e) => { sbP = null; throw e; });
    return sbP;
  }
  let userKey = '';
  async function setUser(u) {
    const k = u ? u.id : '';
    if (k === userKey) return; userKey = k; user = u || null;
    if (user) {
      profile.email = user.email || '';
      try {
        const { data } = await sbClient.from('profiles').select('*').eq('id', user.id).maybeSingle();
        if (data) {
          profile.name = data.display_name || profile.name; profile.company = data.company || profile.company; profile.backupAt = data.backup_at || null;
          // a license saved on the account unlocks this device too
          if (data.license_key && (!license || license.key !== data.license_key)) await activate(data.license_key, { quiet: true });
        }
        await saveRemote();
      } catch (e) { console.error(e); }
    } else delete profile.email;
    ls.set(PKEY, { name: profile.name, company: profile.company });
    changed();
  }
  async function saveRemote(extra = {}) {
    if (!user || !sbClient) return;
    const row = { id: user.id, display_name: profile.name || null, company: profile.company || null, updated_at: new Date().toISOString(), ...extra };
    if (license && license.key) row.license_key = license.key;
    const { error } = await sbClient.from('profiles').upsert(row);
    if (error) throw error;
  }

  // ---------- Lemon Squeezy licenses ----------
  async function lsCall(action, body) {
    const r = await fetch(LS_API + action, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body) });
    return r.json();
  }
  function tierOf(meta) {
    const ids = [meta.product_id, meta.variant_id].map(Number);
    if ((LSC.enterpriseProductIds || []).some((x) => ids.includes(Number(x)))) return 'enterprise';
    if ((LSC.proProductIds || []).some((x) => ids.includes(Number(x)))) return 'pro';
    return /enterprise/i.test(`${meta.product_name} ${meta.variant_name}`) ? 'enterprise' : 'pro';
  }
  async function activate(key, o = {}) {
    key = String(key || '').trim();
    if (!key) throw new Error('Enter the license key from your receipt.');
    const j = await lsCall('activate', { license_key: key, instance_name: `Tow Rig Planner · ${navigator.platform || 'browser'} · ${new Date().toISOString().slice(0, 10)}` });
    if (!j || !j.activated) throw new Error(j && j.error ? `That key wasn't accepted: ${j.error}` : 'That key could not be checked. Try again when online.');
    const meta = j.meta || {};
    if (LSC.storeId && Number(meta.store_id) !== Number(LSC.storeId)) {
      try { await lsCall('deactivate', { license_key: key, instance_id: j.instance.id }); } catch (_) {}
      throw new Error("That key isn't for Tow Rig Planner.");
    }
    const lk = j.license_key || {};
    license = { key, instanceId: j.instance.id, tier: tierOf(meta), product: [meta.product_name, meta.variant_name].filter((x) => x && x !== 'Default').join(' · '), limit: lk.activation_limit, usage: lk.activation_usage, status: lk.status || 'active', validatedAt: Date.now() };
    ls.set(LKEY, license);
    if (!o.quiet) { try { await saveRemote(); } catch (e) { console.error(e); } }
    changed();
    return license;
  }
  async function validate() {
    if (!license || !license.instanceId || Date.now() - (license.validatedAt || 0) < 864e5) return;
    try {
      const j = await lsCall('validate', { license_key: license.key, instance_id: license.instanceId });
      if (j && j.valid) { license.status = (j.license_key || {}).status || 'active'; license.validatedAt = Date.now(); }
      else if (j && j.license_key) { license.status = 'invalid'; }
      ls.set(LKEY, license); changed();
    } catch (_) { /* offline: keep the last good check */ }
  }
  async function deactivate() {
    if (!license) return;
    try { await lsCall('deactivate', { license_key: license.key, instance_id: license.instanceId }); } catch (_) {}
    license = null; ls.set(LKEY, null);
    try { await saveRemote({ license_key: null }); } catch (_) {}
    changed();
  }

  // ---------- cloud backup (Pro) ----------
  const backupPath = () => `${user.id}/towplanner-user.sqlite`;
  async function cloudBackup() {
    await supa(); if (!user) throw new Error('Sign in first.');
    const blob = window.TowDB.user.exportFile();
    const { error } = await sbClient.storage.from('backups').upload(backupPath(), blob, { upsert: true, contentType: 'application/vnd.sqlite3' });
    if (error) throw error;
    profile.backupAt = new Date().toISOString(); await saveRemote({ backup_at: profile.backupAt }); changed();
  }
  async function cloudRestore() {
    await supa(); if (!user) throw new Error('Sign in first.');
    const { data, error } = await sbClient.storage.from('backups').download(backupPath());
    if (error) throw new Error(/not.?found|404/i.test(error.message || '') ? 'There is no backup on your account yet.' : error.message);
    await window.TowDB.user.importFile(await data.arrayBuffer());
    location.reload();
  }
  async function cloudDelete() {
    await supa(); if (!user) return;
    await sbClient.storage.from('backups').remove([backupPath()]);
    await sbClient.from('profiles').delete().eq('id', user.id);
    profile.backupAt = null; changed();
  }

  // ---------- UI: the profile button (top right) ----------
  const initials = () => (profile.name || profile.email || '').split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  const AV_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="4" fill="currentColor"/><path d="M4 20c1.2-4 4.4-6 8-6s6.8 2 8 6" fill="currentColor"/></svg>';
  const avatar = () => `<span class="acct-av">${initials() ? esc(initials()) : AV_SVG}</span>`;
  const slot = document.createElement('div');
  slot.className = 'acct-slot';
  slot.innerHTML = `<button type="button" id="acctBtn" aria-haspopup="menu" aria-expanded="false"></button><div class="acct-menu" id="acctMenu" role="menu" hidden></div>`;
  const page = document.createElement('section');
  page.id = 'account'; page.className = 'acct-page'; page.hidden = true;
  page.setAttribute('role', 'dialog'); page.setAttribute('aria-modal', 'true'); page.setAttribute('aria-labelledby', 'acctTitle');

  function renderButton() {
    const b = $('#acctBtn', slot), t = tier(), who = profile.name || (user ? user.email : '');
    b.innerHTML = `${avatar()}<span class="acct-nm">${who ? esc(who.split(' ')[0]) : 'Account'}</span><span class="acct-tier t-${t}">${NAME[t]}</span>`;
    b.setAttribute('aria-label', `Account: ${who || 'not signed in'}, ${NAME[t]} plan`);
    $('#acctMenu', slot).innerHTML = `<div class="acct-mh">${avatar()}<div><b>${esc(profile.name || 'Your profile')}</b><span>${user ? esc(user.email) : configured() ? 'Not signed in' : 'Saved on this device'}</span></div></div>
<button type="button" role="menuitem" data-acct="open">Account and plan</button>
${t === 'free' ? '<button type="button" role="menuitem" data-acct="plans">Upgrade to Pro</button>' : ''}
${configured() ? (user ? '<button type="button" role="menuitem" data-acct="out">Sign out</button>' : '<button type="button" role="menuitem" data-acct="in">Sign in</button>') : ''}`;
  }
  function menu(open) {
    const m = $('#acctMenu', slot), b = $('#acctBtn', slot);
    m.hidden = !open; b.setAttribute('aria-expanded', open);
    if (open) { const f = m.querySelector('[role=menuitem]'); f && f.focus(); }
  }
  slot.addEventListener('click', (e) => {
    if (e.target.closest('#acctBtn')) { menu($('#acctMenu', slot).hidden); return; }
    const a = e.target.closest('[data-acct]'); if (!a) return;
    menu(false);
    const k = a.dataset.acct;
    if (k === 'open') openPage();
    else if (k === 'plans') openPage('plans');
    else if (k === 'in') openPage('signin');
    else if (k === 'out') signOut();
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.acct-slot')) menu(false); });
  slot.addEventListener('keydown', (e) => {
    const items = [...slot.querySelectorAll('[role=menuitem]')], i = items.indexOf(document.activeElement);
    if (e.key === 'Escape') { menu(false); $('#acctBtn', slot).focus(); }
    else if (e.key === 'ArrowDown' && i >= 0) { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  });

  // ---------- UI: the account page ----------
  const cell = (f, col) => { const v = f[3] && f[3][col]; if (v) return esc(v); return RANK[col] >= RANK[f[2]] ? '<span class="yes" aria-label="Included">✓</span>' : '<span class="no" aria-label="Not included">—</span>'; };
  const checkout = (url) => { if (!url) return ''; const u = new URL(url); if (user && user.email) u.searchParams.set('checkout[email]', user.email); if (user) u.searchParams.set('checkout[custom][user_id]', user.id); return u.href; };
  function renderPage() {
    const t = tier(), lic = license, signedIn = !!user;
    const buy = (pl) => { const url = pl === 'pro' ? LSC.proCheckoutUrl : LSC.enterpriseCheckoutUrl; if (t === pl) return '<span class="acct-cur">Your plan</span>'; if (RANK[t] > RANK[pl]) return ''; return url ? `<a class="btn pri" href="${esc(checkout(url))}" target="_blank" rel="noopener">Get ${NAME[pl]}</a>` : '<span class="hint">Coming soon</span>'; };
    page.innerHTML = `<div class="wrap acct-wrap">
<div class="acct-top"><h2 id="acctTitle">Account</h2><button type="button" class="acct-x" data-ap="close" aria-label="Close the account page">Close</button></div>
<div class="acct-hero">${avatar()}<div><b>${esc(profile.name || 'Your profile')}</b><span>${signedIn ? esc(user.email) : configured() ? 'Not signed in' : 'Saved on this device'}</span></div><span class="acct-tier t-${t}">${NAME[t]} plan</span></div>
${note ? `<p class="acct-note" role="status">${esc(note)}</p>` : ''}
<div class="acct-grid">
<section class="card" aria-labelledby="apP"><h3 id="apP">Profile</h3>
<div class="grid"><label>Name<input id="apName" autocomplete="name" value="${esc(profile.name)}" maxlength="60"></label><label>Company <small>(on PDF reports with Enterprise)</small><input id="apCo" autocomplete="organization" value="${esc(profile.company)}" maxlength="80"></label></div>
<div class="btns"><button type="button" class="pri" data-ap="save">Save profile</button></div></section>
<section class="card" id="apSignin" aria-labelledby="apS"><h3 id="apS">Sign in</h3>
${!configured() ? `<p class="hint">Accounts aren't switched on for this site yet, so your profile and plans stay on this device. ${location.protocol === 'file:' ? 'The offline file always works this way.' : ''}</p>`
  : signedIn ? `<p>Signed in as <b>${esc(user.email)}</b>. Your profile${lic ? ' and license' : ''} follow you to any device you sign in on.</p><div class="btns"><button type="button" data-ap="out">Sign out</button></div>`
  : `<p class="hint">Sign in to keep your profile and license with you on every device${has('cloud') ? ' and back up your plans' : ''}. We email you a link; no password needed.</p>
<form class="grid" data-ap="magic"><label>Email<input id="apEmail" type="email" autocomplete="email" required placeholder="you@example.com"></label><div class="btns" style="align-self:end"><button class="pri" type="submit">Email me a sign-in link</button></div></form>
${C.googleSignIn ? '<div class="btns"><button type="button" data-ap="google">Continue with Google</button></div>' : ''}`}
</section></div>
<section class="card acct-plans" id="apPlans" aria-labelledby="apPl"><h3 id="apPl">Plan</h3>
${C.enforcePlans ? '' : '<p class="acct-note">Preview: every feature is unlocked for everyone while plans are being set up. Badges show what will be Pro.</p>'}
<div class="scroll"><table class="acct-tab"><thead><tr><th>Feature</th><th>Free</th><th>Pro <small>one-time</small></th><th>Enterprise <small>one-time</small></th></tr></thead><tbody>
${FEATURES.map((f) => `<tr><td>${esc(f[1])}</td><td>${cell(f, 'free')}</td><td>${cell(f, 'pro')}</td><td>${cell(f, 'enterprise')}</td></tr>`).join('')}
<tr class="acct-buy"><td></td><td>${t === 'free' ? '<span class="acct-cur">Your plan</span>' : ''}</td><td>${buy('pro')}</td><td>${buy('enterprise')}</td></tr></tbody></table></div>
<h4>License key</h4>
${lic ? `<p>${esc(NAME[lic.tier])} license${lic.product ? ` (${esc(lic.product)})` : ''}, key ending <b>${esc(lic.key.slice(-6))}</b>${lic.limit ? `, used on ${lic.usage ?? '?'} of ${lic.limit} devices` : ''}${lic.status === 'invalid' ? ' — <b class="bad">no longer valid</b>' : ''}.</p><div class="btns"><button type="button" data-ap="deact">Remove from this device</button></div>`
  : `<p class="hint">Bought Pro or Enterprise? Paste the license key from your receipt email to unlock this device.</p><form class="grid" data-ap="lic"><label>License key<input id="apKey" autocomplete="off" spellcheck="false" placeholder="XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX"></label><div class="btns" style="align-self:end"><button class="pri" type="submit">Activate</button></div></form>`}
</section>
<section class="card" aria-labelledby="apD"><h3 id="apD">Your data</h3>
<p class="hint">Plans, saved trailers, checklists and scale tickets are stored on this device.</p>
<div class="btns"><button type="button" data-ap="dl">Download a backup (.sqlite)</button></div>
${configured() ? `<h4>Account backup ${has('cloud') ? '' : '<span class="pro-pill">PRO</span>'}</h4>
${signedIn ? `<p class="hint">${profile.backupAt ? `Last backed up ${esc(new Date(profile.backupAt).toLocaleString())}.` : 'No backup on your account yet.'} Restoring replaces what's on this device.</p>
<div class="btns"><button type="button" class="pri" data-ap="cb" ${can('cloud') ? '' : 'disabled'}>Back up to my account</button><button type="button" data-ap="cr" ${can('cloud') ? '' : 'disabled'}>Restore from my account</button><button type="button" class="danger" data-ap="cd">Delete my account data</button></div>`
  : '<p class="hint">Sign in to back up to your account and restore on another device.</p>'}` : ''}
</section>
<section class="card" aria-labelledby="apH"><h3 id="apH">Help</h3><div class="btns"><button type="button" data-ap="tour">Take the tour</button>${C.supportEmail ? `<a class="btn" href="mailto:${esc(C.supportEmail)}">Email support</a>` : ''}</div></section>
</div>`;
  }
  function render() { renderButton(); if (!page.hidden) renderPage(); badges(); }
  function openPage(part) {
    renderPage(); page.hidden = false; document.body.classList.add('acct-open');
    if (location.hash !== '#account') history.pushState(null, '', '#account');
    const el = part === 'plans' ? $('#apPlans', page) : part === 'signin' ? $('#apSignin', page) : null;
    requestAnimationFrame(() => { if (el) el.scrollIntoView({ block: 'start' }); const f = el ? el.querySelector('input,button,a') : $('#acctTitle', page); if (f) { if (!el) f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: !!el }); } });
  }
  function closePage(fromHash) {
    if (page.hidden) return; page.hidden = true; note = ''; document.body.classList.remove('acct-open');
    if (!fromHash && location.hash === '#account') history.back();
    $('#acctBtn', slot).focus({ preventScroll: true });
  }
  const busy = async (btn, fn) => { if (btn) btn.disabled = true; try { await fn(); } catch (e) { note = e.message || String(e); renderPage(); } finally { if (btn && btn.isConnected) btn.disabled = false; } };
  page.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ap]'); if (!b || b.tagName === 'FORM') return;
    const k = b.dataset.ap;
    if (k === 'close') closePage();
    else if (k === 'save') busy(b, async () => {
      profile.name = $('#apName', page).value.trim(); profile.company = $('#apCo', page).value.trim();
      ls.set(PKEY, { name: profile.name, company: profile.company }); await saveRemote(); note = 'Profile saved.'; changed();
    });
    else if (k === 'out') busy(b, signOut);
    else if (k === 'google') busy(b, async () => { const s = await supa(); await s.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } }); });
    else if (k === 'deact') busy(b, async () => { if (confirm('Remove the license from this device? You can activate it again later.')) { await deactivate(); note = 'License removed from this device.'; } });
    else if (k === 'dl') { const a = document.createElement('a'); a.href = URL.createObjectURL(window.TowDB.user.exportFile()); a.download = `tow-rig-planner-backup-${new Date().toISOString().slice(0, 10)}.sqlite`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
    else if (k === 'cb') busy(b, async () => { await cloudBackup(); note = 'Backed up to your account.'; renderPage(); });
    else if (k === 'cr') busy(b, async () => { if (confirm('Replace everything on this device with the backup from your account?')) await cloudRestore(); });
    else if (k === 'cd') busy(b, async () => { if (confirm('Delete your backup and profile from your account? Data on this device stays.')) { await cloudDelete(); note = 'Account data deleted. Sign out to finish; to close the sign-in itself, contact support.'; renderPage(); } });
    else if (k === 'tour') { closePage(); const t = document.getElementById('tourBtn'); if (t) setTimeout(() => t.click(), 200); }
  });
  page.addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target, btn = f.querySelector('button[type=submit]');
    if (f.dataset.ap === 'magic') busy(btn, async () => {
      const s = await supa(), email = $('#apEmail', page).value.trim();
      const { error } = await s.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
      if (error) throw error;
      note = `Check ${email} for a sign-in link, then open it on this device.`; renderPage();
    });
    else if (f.dataset.ap === 'lic') busy(btn, async () => { const l = await activate($('#apKey', page).value); note = `${NAME[l.tier]} unlocked on this device.`; renderPage(); });
  });
  page.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePage(); });
  addEventListener('popstate', () => { if (location.hash === '#account') { if (page.hidden) openPage(); } else closePage(true); });
  async function signOut() { if (sbClient) await sbClient.auth.signOut(); user = null; userKey = ''; delete profile.email; note = ''; changed(); }

  // ---------- Pro badges on the features that will need a plan ----------
  function badges() {
    document.querySelectorAll('[data-feature]').forEach((el) => {
      const f = el.dataset.feature, show = !has(f), pill = el.querySelector(':scope > .pro-pill');
      if (show && !pill) el.insertAdjacentHTML('beforeend', ` <span class="pro-pill" aria-label="${NAME[need(f)]} feature">${need(f) === 'enterprise' ? 'ENT' : 'PRO'}</span>`);
      else if (!show && pill) pill.remove();
    });
  }
  // a feature the plan doesn't include (only when plans are enforced): open the plans with a note
  function upsell(f) {
    const x = FEATURES.find((y) => y[0] === f);
    note = `${x ? x[1] : 'That feature'} is part of ${NAME[need(f)]}. Upgrade, or activate your license key below.`;
    openPage('plans'); flash(note);
  }

  // ---------- start ----------
  function mount(o = {}) {
    if (o.flash) flash = o.flash;
    const head = document.querySelector('header.band .wrap');
    if (head) head.prepend(slot); else document.body.prepend(slot);
    document.body.appendChild(page);
    render();
    // finish a sign-in that just came back from the email link or Google, or restore a saved session
    const back = /access_token=|refresh_token=|[?&]code=|error_description=/.test(location.hash + location.search);
    let saved = false; try { saved = Object.keys(localStorage).some((k) => /^sb-.*-auth-token$/.test(k)); } catch (_) {}
    if (configured() && (back || saved)) supa().then(() => { if (back) { history.replaceState(null, '', location.pathname); openPage(); } }).catch((e) => console.error(e));
    if (location.hash === '#account') openPage();
    validate();
  }
  window.TowAccount = { mount, can, has, limit, upsell, tier, profile: () => ({ ...profile }), onChange: (f) => listeners.add(f), features: FEATURES, open: openPage };
})();
