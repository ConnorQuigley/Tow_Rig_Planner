/*
 * Tow Rig Planner — guided tour.
 *
 * A step-through walkthrough in the order a tow is planned: pick the truck and trailer, build the load, read the weigh
 * ticket and the level gauge, fine-tune with the details and finder, then rigging, route, rentals, checklists, scale
 * tickets and the PDF. Each step scrolls to its section (opening it if collapsed), spotlights it, outlines the options
 * it talks about and shows an explainer card with Back / Next / Skip. New visitors are offered the tour once.
 */
(function () {
  'use strict';
  const KEY = 'towplanner-tour';   // 'done' | 'dismissed' once the tour has been taken or declined
  const $ = (s) => document.querySelector(s);
  const store = { get() { try { return localStorage.getItem(KEY); } catch (_) { return null; } }, set(v) { try { localStorage.setItem(KEY, v); } catch (_) {} } };
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.TowTour = function (api) {
    // ---------- the steps ----------
    // sel: what the spotlight frames; hl: the options outlined inside it; open: drawers / panels to open first;
    // skip: leave the step out when it doesn't apply
    const STEPS = [
      { sel: 'header.band .wrap', title: 'Welcome to Tow Rig Planner',
        text: 'Plan a truck and trailer before you hook up: where the load goes, tongue weight, axle loads against every rating, hitch height and whether the trailer rides level, then the route, the rental, the checklists and a printable report. This tour takes about two minutes; everything you change is saved on this device.' },
      { sel: '.picker:nth-of-type(1)', hl: ['#tSearch', '#tCats', '#qTruck'], title: '1. Pick the tow vehicle',
        text: 'Type a make, model or year in Find a truck, or tap the type buttons (Half-ton, 3/4-ton, SUV…) to narrow the list, then choose it in the Truck menu. Set how many people ride in the cab: they count against payload.' },
      { sel: '.picker:nth-of-type(2)', hl: ['#rSearch', '#rCats', '#qTrailer'], title: '2. Pick the trailer',
        text: 'Search over a thousand trailers by size (7x16), brand (Big Tex) or type (gooseneck), or filter with the buttons. Choose No trailer to plan a load in the truck alone.' },
      { sel: '[data-drawer="details"]', hl: ['[data-drawer="details"]'], title: '3. Check the numbers',
        text: 'View or edit truck and trailer opens every figure: weights and ratings, wheelbase, bed size, heights, ball and coupler heights. Values marked est. are estimates: replace them with your door-jamb sticker, VIN plate and tape measure for the best answers.' },
      { sel: '#planner .rig > div:first-child', hl: ['.viewsw', '#planWrap'], title: '4. Build the load',
        text: 'Drag items around the plan: onto the trailer, into the bed, or into the staging area (not counted). Switch to the 3D view to see it in perspective; tap an item to edit its weight, size or height.' },
      { sel: '#planner .tools', hl: ['#addSel', '#addT', '#addB', '#bal', '#bulkBtn'], title: '5. Add cargo',
        text: 'Pick an item and add it to the trailer or the bed. Auto-balance slides trailer cargo to hit the target tongue weight. Loose loads by the yard works out what mulch, stone or sand weighs and how much the rig can carry.' },
      { sel: '#twBox', hl: ['#twBig', '#gauge'], skip: () => api.noTrailer(), title: '6. Tongue weight',
        text: 'The share of the trailer\'s weight on the hitch. Keep it in the green band (10–15% for a bumper pull, 15–25% for a fifth wheel or gooseneck): too light invites sway, too heavy overloads the truck\'s rear axle.' },
      { sel: '#lvBox', skip: () => api.noTrailer(), title: '7. Is the trailer level?',
        text: 'From the truck\'s ball height, how much it squats under this load and the trailer\'s coupler height, the gauge shows the trailer\'s pitch. Aim for the green sweet spot (level to slightly nose-down); it recommends the ball-mount drop or rise to get there.' },
      { sel: '#rows', hl: ['#rows'], title: '8. Every rating at a glance',
        text: 'Each bar compares a weight with its rating: green within it, amber near the limit, red over. Tap the i next to any line to learn what it means.' },
      { sel: '#checks', title: '9. Warnings and fixes',
        text: 'Anything over a rating, a bad tongue weight, a nose-high trailer or an item that doesn\'t fit shows here, with what to change.' },
      { sel: '[data-drawer="finder"]', hl: ['[data-drawer="finder"]'], title: '10. Let it find the setup',
        text: 'Find the ideal setup tests every truck or every trailer in the library against the load you built and ranks the ones that pass every rating with room to spare.' },
      { sel: '#rig', open: ['#rig'], hl: ['#gPref', '#gShow'], title: '11. Rigging and tie-downs',
        text: 'A tie-down plan for every item: how many straps or chains, their rating and where they go, following the federal cargo securement rules. Turn on Show straps to draw them on the plan.' },
      { sel: '#rent', open: ['#rent'], title: '12. Renting?',
        text: 'Tick rent the truck or the trailer to match your load to what U-Haul, Penske, Home Depot and others rent, and estimate the cost for your days and miles.' },
      { sel: '#route', open: ['#route'], title: '13. Route and state laws',
        text: 'Enter where you\'re going to get the states on the way, their trailer-brake thresholds and towing speed limits, and a drive-time estimate.' },
      { sel: '#checklist', open: ['#checklist', '#rigcheck'], title: '14. Pre-trip checklists',
        text: 'Tick through the gear and rigging checklists before you roll. Ticks are saved, and both lists can go into the PDF.' },
      { sel: '#scale', open: ['#scale'], hl: ['#tkFind', '#tkCamBtn'], title: '15. Weigh it for real',
        text: 'Find the nearest CAT Scale, weigh the loaded rig, then photograph the ticket: the planner reads the weights, keeps the ticket and compares it with the plan. A hooked-up weigh plus a truck-alone reweigh gives the real tongue weight.' },
      { sel: '#report', open: ['#report'], hl: ['#pdfGo'], title: '16. Print the report',
        text: 'Fill in the trip details and create a PDF with the plan, every weight against its rating, the hitch and level figures, the rigging plan, the checklists and your scale tickets.' },
      { sel: '#tourBtn', title: 'That\'s it',
        text: 'Run this tour again any time from Take the tour. Expand all / Collapse all tidy the sections, and Reset (bottom right) starts parts of the plan over. Safe towing!' },
    ];

    // ---------- the overlay ----------
    let i = 0, steps = [], on = false, raf = 0, prevFocus = null, panels = null;
    const shade = document.createElement('div'); shade.className = 'tour-shade'; shade.hidden = true;
    const spot = document.createElement('div'); spot.className = 'tour-spot'; spot.hidden = true;
    const card = document.createElement('div'); card.className = 'tour-card'; card.hidden = true;
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'false'); card.setAttribute('aria-labelledby', 'tourTitle');
    card.innerHTML = `<p class="tour-n" id="tourN"></p><h3 id="tourTitle"></h3><p id="tourText" aria-live="polite"></p>
<div class="tour-btns"><button type="button" id="tourSkip">Skip tour</button><span></span><button type="button" id="tourBack">Back</button><button type="button" class="pri" id="tourNext">Next</button></div>`;
    document.body.append(shade, spot, card);

    const vis = (el) => el && el.getClientRects().length > 0;
    function place() {
      raf = 0; if (!on) return;
      const s = steps[i], el = $(s.sel);
      if (!vis(el)) { spot.hidden = true; return; }
      const r0 = el.getBoundingClientRect(), pad = 8, maxH = innerHeight * (innerWidth < 640 ? .42 : .55);
      const r = { left: r0.left, right: r0.right, top: r0.top, width: r0.width, height: Math.min(r0.height, maxH) }; r.bottom = r.top + r.height;
      spot.hidden = false;
      Object.assign(spot.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
      // the card sits beside the spotlight where there's room (a bottom sheet on phones)
      if (innerWidth < 640) { card.style.left = card.style.top = ''; card.classList.add('sheet'); return; }
      card.classList.remove('sheet');
      const cw = card.offsetWidth, ch = card.offsetHeight, gap = 16;
      let top = r.bottom + gap + pad;
      if (top + ch > innerHeight - 12) top = r.top - pad - gap - ch;
      if (top < 12) top = Math.min(innerHeight - ch - 12, Math.max(12, r.top + 12));
      const left = Math.min(innerWidth - cw - 12, Math.max(12, r.left));
      Object.assign(card.style, { left: left + 'px', top: top + 'px' });
    }
    const req = () => { if (!raf) raf = requestAnimationFrame(place); };
    function clearHl() { document.querySelectorAll('.tour-hl').forEach((e) => e.classList.remove('tour-hl')); }
    function show(n) {
      i = Math.max(0, Math.min(steps.length - 1, n));
      const s = steps[i];
      (s.open || [s.sel]).forEach((sel) => { const el = $(sel); if (el) api.reveal(el); });
      const el = $(s.sel);
      clearHl(); (s.hl || []).forEach((sel) => document.querySelectorAll(sel).forEach((e) => e.classList.add('tour-hl')));
      $('#tourN').textContent = `Step ${i + 1} of ${steps.length}`;
      $('#tourTitle').textContent = s.title; $('#tourText').textContent = s.text;
      $('#tourBack').disabled = i === 0;
      $('#tourNext').textContent = i === steps.length - 1 ? 'Finish' : 'Next';
      // scroll once a just-opened section has laid out: the spotlit part near the top on phones (the card is a sheet at
      // the bottom), centred above the card elsewhere; then check it landed (layout can still shift) and settle it
      const target = (r) => { const sheet = innerWidth < 640; return scrollY + r.top - (sheet ? Math.min(innerHeight * .1, 80) : Math.max(70, (innerHeight - Math.min(r.height, innerHeight * .55)) / 2 - 90)); };
      const go = (smooth) => { if (!el || !on || steps[i] !== s) return; const r = el.getBoundingClientRect(); scrollTo({ top: target(r), behavior: smooth && !reduce() ? 'smooth' : 'auto' }); };
      requestAnimationFrame(() => requestAnimationFrame(() => go(true)));
      setTimeout(() => { if (!el || steps[i] !== s) return; const r = el.getBoundingClientRect(); if (Math.abs(scrollY - target(r)) > 30) go(false); req(); }, 650);
      req(); setTimeout(req, 350); setTimeout(req, 800);
      $('#tourNext').focus({ preventScroll: true });
    }
    function start() {
      if (on) return;
      on = true; store.set('done'); hidePrompt();
      prevFocus = document.activeElement; panels = api.panels();
      steps = STEPS.filter((s) => !(s.skip && s.skip()) && $(s.sel));
      document.body.classList.add('touring');
      shade.hidden = spot.hidden = card.hidden = false;
      show(0);
    }
    function stop() {
      if (!on) return;
      on = false; clearHl();
      shade.hidden = spot.hidden = card.hidden = true;
      document.body.classList.remove('touring');
      api.restorePanels(panels);
      if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true });
    }
    $('#tourNext').onclick = () => (i >= steps.length - 1 ? stop() : show(i + 1));
    $('#tourBack').onclick = () => show(i - 1);
    $('#tourSkip').onclick = stop;
    // the shade blocks the page while the tour runs; Skip, Finish or Esc end it
    addEventListener('scroll', req, { passive: true }); addEventListener('resize', req);
    document.addEventListener('keydown', (e) => {
      if (!on) return;
      if (e.key === 'Escape') { e.preventDefault(); stop(); }
      else if (e.key === 'ArrowRight' && !e.target.closest('input,select,textarea')) { e.preventDefault(); $('#tourNext').click(); }
      else if (e.key === 'ArrowLeft' && !e.target.closest('input,select,textarea')) { e.preventDefault(); show(i - 1); }
    });

    // ---------- first-visit prompt ----------
    let prompt = null;
    function hidePrompt() { if (prompt) { prompt.remove(); prompt = null; } }
    function offer() {
      if (store.get() || prompt) return;
      prompt = document.createElement('div'); prompt.className = 'tour-offer'; prompt.setAttribute('role', 'dialog'); prompt.setAttribute('aria-labelledby', 'tourOfferT');
      prompt.innerHTML = `<b id="tourOfferT">New here?</b><p>Take a two-minute tour of how to plan a tow: picking the rig, loading it, reading the weigh ticket and printing the report.</p><div class="tour-btns"><button type="button" id="tourNo">No thanks</button><button type="button" class="pri" id="tourGo">Take the tour</button></div>`;
      document.body.appendChild(prompt);
      $('#tourGo').onclick = start;
      $('#tourNo').onclick = () => { store.set('dismissed'); hidePrompt(); };
    }
    return { start, stop, offer, get active() { return on; } };
  };
})();
