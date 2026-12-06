/*
 * Tow Rig Planner — 3D load plan.
 *
 * A three.js scene of the tow vehicle, trailer and every cargo item, built from the same plan geometry
 * as the 2D view (feet; x rearward from the truck's front axle, y toward the driver side). Drag an item
 * to move it between the trailer, the bed and the staging area; drag empty space to orbit, right-drag or
 * Shift-drag (two fingers on a phone) to pan, and scroll or pinch to zoom. three.js loads the first time
 * the 3D view opens, so the 2D page stays light.
 *
 * World mapping: three X = plan x, three Y = height above the road, three Z = plan y.
 */
(function () {
  'use strict';
  const THREE_SRC = 'vendor/three/three.min.js';
  let threeP = null;
  function loadThree() {
    if (window.THREE) return Promise.resolve(window.THREE);
    if (!threeP)
      threeP = new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = THREE_SRC;
        s.onload = () => (window.THREE ? res(window.THREE) : rej(new Error('The 3D engine did not start.')));
        s.onerror = () => { threeP = null; rej(new Error('Could not load the 3D engine. Check the connection and try again.')); };
        document.head.appendChild(s);
      });
    return threeP;
  }
  const webglOK = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (_) { return false; } };

  // Heights (ft) for the tow vehicle: the truck's own height, load-floor and bed-depth / interior figures (inches in
  // the data, editable in the details form); category-typical shapes fill in the parts the data doesn't cover.
  function truckSpec(t, g, api) {
    const nm = String(t.name || t.model || ''), cat = t.cat, box = !!t.box && g.bedLen > 0;
    const encl = api.encl(t) && !box, cabBack = +t.cabb > 0 ? t.cabb / 12 : null;
    const split = box || (!!cabBack && !encl && g.bedLen > 0), com = cat === 'com', uh = /U-Haul/.test(nm);
    const wr = com ? 1.65 : split ? 1.45 : ({ cuv: 1.12, msuv: 1.22, bof: 1.32, van: 1.25, mid: 1.3, half: 1.35, hd: 1.4, drw: 1.4 })[cat] || 1.3;
    const floor0 = box ? (uh ? 2.6 : com ? 3.6 : 3.0) : split ? (com ? 3.6 : 3.3) : ({ mid: 2.6, half: 2.9, hd: 3.1, drw: 3.2, cuv: 2.2, msuv: 2.4, bof: 2.7, van: 2.3 })[cat] || 2.8;
    const highRoof = /Transit|Sprinter|ProMaster/.test(nm);
    const roof0 = t.coe ? 8.6 : split ? (com ? 8.6 : 7.5) : ({ mid: 5.9, half: 6.4, hd: 6.7, drw: 6.7, cuv: 5.4, msuv: 5.8, bof: 6.3 })[cat] || (highRoof ? 9.1 : 7.2);
    const hood0 = com ? 5.4 : split ? 4.7 : ({ cuv: 3.5, msuv: 3.8, bof: 4.2, van: 4.1, mid: 4.0 })[cat] || 4.5;
    const floor = +t.floorh > 0 ? t.floorh / 12 : floor0, ht = +t.ht > 0 ? t.ht / 12 : null;
    // box trucks: the data height is the top of the box; the cab keeps its typical height below it
    const boxTop = box ? Math.max(ht ?? floor + (g.bedLen >= 22 ? 8.4 : g.bedLen >= 14 ? 7.4 : 6.4), floor + (+t.cargoh > 0 ? t.cargoh / 12 + .25 : 4)) : floor + 6.4;
    const roof = box ? Math.min(roof0, boxTop - .4) : ht ?? roof0, hood = Math.min(hood0, roof * .7);
    let cabB, cabF;
    if (split) { cabB = cabBack ?? Math.max(1.5, g.bedFront - .35); cabF = t.coe ? g.truckFront + .35 : Math.max(g.truckFront + 2.2, cabB - 4.4); }
    else { cabB = g.bedLen > 0 && !encl ? Math.min(cabBack ?? Infinity, g.bedFront - .25) : g.tail - 1; cabF = cabBack && !encl ? Math.max(.6, cabB - 4.5) : 2.1; }
    if (encl) cabF = Math.min(cabF, highRoof ? .2 : 1.4);
    return { box, encl, split, com, uh, wr, floor, roof, hood, boxTop, cabB, cabF, wall: +t.cargoh > 0 && !encl && !split ? t.cargoh / 12 : cat === 'mid' ? 1.55 : 1.75, hb: split ? g.bodyW / 2 : Math.max(g.bodyW / 2, encl ? 0 : g.bedW / 2 + .25) };
  }
  function trailerSpec(r, g, api) {
    const env = api.env('trailer'), nm = String(r.name || '');
    const deck0 = /dump/i.test(nm) ? 2.5 : r.cat === 'tt' || r.cat === 'fw' ? 2.0 : r.cat === 'boat' ? 2.2 : 1.8;
    const wall0 = env === 'enc' ? (r.cat === 'tt' || r.cat === 'fw' ? 7.8 : r.cat === 'horse' ? 7.2 : g.tw >= 8 ? 7 : 6.5) : api.sideH(r);
    const deck = +r.dh > 0 ? r.dh / 12 : deck0, wallH = r.ih != null && r.ih !== '' && (+r.ih > 0 || env !== 'enc') ? +r.ih / 12 : wall0;
    return { env, deck, wallH, wr: r.axcap >= 6000 ? 1.25 : 1.1, ball: 1.7 };
  }

  window.TowPlan3D = function (host, api) {
    let T, renderer, scene, camera, sun, rig, itemsG, band, raycaster, rigKey = '', ready = false, frame = 0, err = null;
    const meshes = new Map(); // item id -> group
    const view = { tx: 0, ty: 2, tz: 0, r: 40, th: .62, ph: 1.02 };
    let spec = null, tspec = null, pivot = null, trlItems = null, exag = 1;

    function init() {
      T = window.THREE;
      renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
      const cv = renderer.domElement;
      cv.className = 'p3-canvas';
      cv.tabIndex = 0;
      cv.setAttribute('role', 'application');
      cv.setAttribute('aria-label', '3D load plan. Drag an item to move it; drag empty space to turn the view; scroll or pinch to zoom. Arrow keys turn the view, plus and minus zoom.');
      host.querySelector('.p3-stage').appendChild(cv);
      scene = new T.Scene();
      scene.background = new T.Color(0x1d2226);
      scene.fog = new T.Fog(0x1d2226, 120, 260);
      camera = new T.PerspectiveCamera(40, 1, .3, 600);
      scene.add(new T.HemisphereLight(0xe8f0ff, 0x3a3226, 1.5));
      sun = new T.DirectionalLight(0xffffff, 2.2);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 30, bottom: -30, near: 1, far: 160 });
      sun.shadow.bias = -.0005;
      scene.add(sun, sun.target);
      // road
      const road = new T.Mesh(new T.PlaneGeometry(400, 160), new T.MeshStandardMaterial({ color: 0x2b3135, roughness: .95 }));
      road.rotation.x = -Math.PI / 2;
      road.receiveShadow = true;
      scene.add(road);
      rig = new T.Group();
      itemsG = new T.Group();
      scene.add(rig, itemsG);
      raycaster = new T.Raycaster();
      bind(cv);
      new ResizeObserver(size).observe(host.querySelector('.p3-stage'));
      size();
      ready = true;
    }
    function size() {
      if (!renderer) return;
      const st = host.querySelector('.p3-stage'), w = st.clientWidth || 600, h = st.clientHeight || 400;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      req();
    }
    const req = () => { if (!frame) frame = requestAnimationFrame(draw); };
    function draw() {
      frame = 0;
      const s = Math.sin(view.ph);
      camera.position.set(view.tx + view.r * s * Math.sin(view.th), view.ty + view.r * Math.cos(view.ph), view.tz + view.r * s * Math.cos(view.th));
      camera.lookAt(view.tx, view.ty, view.tz);
      sun.position.set(view.tx - 18, 42, view.tz + 22);
      sun.target.position.set(view.tx, 0, view.tz);
      renderer.render(scene, camera);
    }

    // ---------- building blocks ----------
    const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: o.rough ?? .6, metalness: o.metal ?? .1, transparent: o.op != null, opacity: o.op ?? 1, depthWrite: o.op == null, side: o.op != null ? T.DoubleSide : T.FrontSide });
    function blk(parent, x0, x1, y0, y1, z0, z1, m, shadow = true) {
      if (x1 - x0 <= 0 || y1 - y0 <= 0 || z1 - z0 <= 0) return null;
      const me = new T.Mesh(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
      me.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      me.castShadow = shadow && !m.transparent;
      me.receiveShadow = !m.transparent;
      parent.add(me);
      return me;
    }
    function edges(parent, x0, x1, y0, y1, z0, z1, color = 0xdfe6ea, op = .55) {
      const ge = new T.EdgesGeometry(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0));
      const l = new T.LineSegments(ge, new T.LineBasicMaterial({ color, transparent: true, opacity: op }));
      l.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      parent.add(l);
    }
    function glassBox(parent, x0, x1, y0, y1, z0, z1, tint = 0xbfd4e2, op = .14, roof = true) {
      const m = mat(tint, { op });
      blk(parent, x0, x1, y0, y1, z0, z0 + .06, m); blk(parent, x0, x1, y0, y1, z1 - .06, z1, m);
      blk(parent, x0, x0 + .06, y0, y1, z0, z1, m); blk(parent, x1 - .06, x1, y0, y1, z0, z1, m);
      if (roof) blk(parent, x0, x1, y1 - .06, y1, z0, z1, mat(tint, { op: op * .6 }));
      edges(parent, x0, x1, y0, y1, z0, z1);
    }
    const tireM = () => mat(0x111416, { rough: .9 }), hubM = () => mat(0x9aa4ab, { metal: .6, rough: .35 });
    function wheel(parent, x, z, r, w) {
      const tg = new T.CylinderGeometry(r, r, w, 28); tg.rotateX(Math.PI / 2);
      const tire = new T.Mesh(tg, tireM()); tire.position.set(x, r, z); tire.castShadow = true; parent.add(tire);
      const hg = new T.CylinderGeometry(r * .55, r * .55, w + .04, 20); hg.rotateX(Math.PI / 2);
      const hub = new T.Mesh(hg, hubM()); hub.position.set(x, r, z); parent.add(hub);
    }
    function label(text, sub, color = '#ffffff', bg = 'rgba(16,19,21,.78)') {
      const c = document.createElement('canvas'), k = 2, fs = 26 * k, pad = 10 * k;
      const x = c.getContext('2d');
      const font = (w) => `${w} ${fs}px Overpass, Arial, sans-serif`;
      x.font = font(600); const w1 = x.measureText(text).width; x.font = font(800); const w2 = sub ? x.measureText(sub).width : 0;
      c.width = Math.ceil(Math.max(w1, w2) + pad * 2); c.height = Math.ceil(fs * (sub ? 2.3 : 1.25) + pad);
      x.fillStyle = bg; const rr = 10 * k;
      x.beginPath(); x.roundRect ? x.roundRect(0, 0, c.width, c.height, rr) : x.rect(0, 0, c.width, c.height); x.fill();
      x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'top';
      x.font = font(600); x.fillText(text, c.width / 2, pad * .7);
      if (sub) { x.font = font(800); x.fillText(sub, c.width / 2, pad * .7 + fs * 1.1); }
      const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
      const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
      const hgt = sub ? 1.15 : .62; sp.scale.set(hgt * c.width / c.height, hgt, 1); sp.renderOrder = 10;
      return sp;
    }
    function dispose(o) {
      o.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.material) { if (n.material.map) n.material.map.dispose(); n.material.dispose(); } });
    }

    // ---------- the rig ----------
    function buildRig(c) {
      const { S } = api.state(), t = S.truck, r = S.trailer, g = c.g;
      dispose(rig); rig.clear(); band = null; pivot = null; trlItems = null;
      spec = truckSpec(t, g, api);
      const P = spec, paint = mat(0xe6eaed, { rough: .45, metal: .15 }), trim = mat(0x3a4247, { rough: .7 }), glass = mat(0x24343e, { rough: .15, metal: .4 });
      const hb = P.hb, wz = hb - .45, ww = t.drw ? .75 : .85, low = P.wr * .75;
      // wheels
      wheel(rig, 0, -wz, P.wr, ww); wheel(rig, 0, wz, P.wr, ww);
      wheel(rig, g.WB, -wz, P.wr, ww); wheel(rig, g.WB, wz, P.wr, ww);
      if (t.drw) { wheel(rig, g.WB, -wz - .8, P.wr, ww); wheel(rig, g.WB, wz + .8, P.wr, ww); }
      // lower body panels get a wheel arch at each axle (so the tyres show), with a dark wheel-well liner behind the tyre
      const aw = P.wr + .3, aTop = P.wr * 2 + .2, liner = mat(0x15191c, { rough: .9 }), inner = Math.max(.2, wz - ww / 2 - .02);
      const body = (x0, x1, y0, y1, z0, z1, m) => {
        if (y0 >= aTop) return blk(rig, x0, x1, y0, y1, z0, z1, m);
        let x = x0;
        for (const ax of [0, g.WB]) {
          const a0 = ax - aw, a1 = ax + aw;
          if (a1 <= x || a0 >= x1) continue;
          if (a0 > x) blk(rig, x, a0, y0, y1, z0, z1, m);
          const c0 = Math.max(x, a0), c1 = Math.min(x1, a1);
          if (y1 > aTop) blk(rig, c0, c1, aTop, y1, z0, z1, m);
          blk(rig, c0, c1, y0, Math.min(y1, aTop), -inner, inner, liner, false);
          x = c1;
        }
        if (x < x1) blk(rig, x, x1, y0, y1, z0, z1, m);
      };
      const front = g.truckFront, tail = g.tail;
      blk(rig, front - .25, front + .1, .9, 1.7, -hb + .1, hb - .1, trim); // front bumper
      if (P.split) {
        // frame rails under the cab and body
        blk(rig, P.cabB - .6, tail + .1, P.wr - .2, P.wr + .35, -1.5, -1.1, trim); blk(rig, P.cabB - .6, tail + .1, P.wr - .2, P.wr + .35, 1.1, 1.5, trim);
        if (t.coe) { body(front, P.cabB, low, P.roof * .55, -hb, hb, paint); blk(rig, front, P.cabB, P.roof * .55, P.roof - .3, -hb + .1, hb - .1, glass); blk(rig, front + .3, P.cabB, P.roof - .3, P.roof, -hb + .1, hb - .1, paint); }
        else {
          body(front, P.cabF, low, P.hood, -hb + .25, hb - .25, paint); // hood
          body(P.cabF, P.cabB, low, P.hood + .2, -hb, hb, paint);
          blk(rig, P.cabF + .25, P.cabB, P.hood + .2, P.roof - .25, -hb + .12, hb - .12, glass);
          blk(rig, P.cabF + .35, P.cabB, P.roof - .25, P.roof, -hb + .12, hb - .12, paint);
        }
        const bw = g.bedW / 2 + (P.box ? 2 : 1) / 12;
        blk(rig, g.bedFront - .1, tail + .2, P.floor - .3, P.floor, -bw, bw, mat(0x4a5258)); // body floor
        if (P.box) {
          const over = g.bedFront < P.cabB - .3;
          glassBox(rig, g.bedFront - .15, tail + .2, P.floor, P.boxTop, -bw, bw, 0xe6eaed, .16);
          if (over) blk(rig, g.bedFront - .1, P.cabB, P.roof + .05, P.roof + .3, -g.bedW / 2, g.bedW / 2, mat(0x6a747b)); // over-cab "attic" floor
          blk(rig, tail + .2, tail + .5, P.floor - .5, P.floor - .25, -bw + .2, bw - .2, trim); // rear step
        } else {
          blk(rig, g.bedFront - .1, g.bedFront + .12, P.floor, P.floor + 2.6, -bw, bw, mat(0x7b858c, { op: .55 })); // headache rack
          for (const k of [-1, 1]) blk(rig, g.bedFront, tail + .2, P.floor, P.floor + .25, k * bw - .08, k * bw + .08, mat(0x7b858c)); // stake-pocket rails
        }
      } else if (P.encl) {
        // SUV or van: one body; the cargo area behind the seats is drawn see-through so the load shows
        const cargoF = g.bedLen > 0 ? g.bedFront : tail - 1;
        body(front, P.cabF + .6, low, P.hood, -hb + .2, hb - .2, paint);
        body(P.cabF, tail + .2, low, P.floor, -hb, hb, paint);
        blk(rig, P.cabF + .6, cargoF, P.floor, P.roof * .6, -hb, hb, paint);
        blk(rig, P.cabF + .9, cargoF, P.roof * .6, P.roof - .25, -hb + .12, hb - .12, glass);
        blk(rig, P.cabF + 1.1, cargoF, P.roof - .25, P.roof, -hb + .15, hb - .15, paint);
        glassBox(rig, cargoF, tail + .2, P.floor, P.roof, -hb + .05, hb - .05, 0xe6eaed, .18);
        blk(rig, cargoF, tail + .2, P.floor - .02, P.floor, -g.bedW / 2, g.bedW / 2, mat(0x384046), false);
      } else {
        // pickup: hood, cab, then an open bed with wheel wells
        body(front, P.cabF, low, P.hood, -hb + .2, hb - .2, paint);
        body(P.cabF, P.cabB, low, P.hood + .1, -hb, hb, paint);
        blk(rig, P.cabF + .3, P.cabB, P.hood + .1, P.roof - .25, -hb + .15, hb - .15, glass);
        blk(rig, P.cabF + .55, P.cabB, P.roof - .25, P.roof, -hb + .15, hb - .15, paint);
        if (g.bedLen > 0) {
          const bw = g.bedW / 2, top = P.floor + P.wall;
          body(g.bedFront - .1, tail + .1, low, P.floor, -hb, hb, paint);
          blk(rig, g.bedFront, tail, P.floor - .02, P.floor, -bw, bw, mat(0x30373c), false);
          for (const k of [-1, 1]) blk(rig, g.bedFront - .1, tail + .1, P.floor, top, k > 0 ? bw : -hb, k > 0 ? hb : -bw, paint);
          blk(rig, g.bedFront - .15, g.bedFront, P.floor, top, -bw, bw, paint);
          blk(rig, tail, tail + .15, P.floor, top - .05, -bw, bw, paint); // tailgate
          if (g.wellW < g.bedW - .05) {
            const a = Math.max(g.bedFront, g.wellX[0]), b = Math.min(tail, g.wellX[1]), d = (g.bedW - g.wellW) / 2;
            for (const k of [-1, 1]) if (b > a) blk(rig, a, b, P.floor, P.floor + 1, k > 0 ? g.wellW / 2 : -bw, k > 0 ? bw : -g.wellW / 2, mat(0x30373c));
          }
        } else body(P.cabB, tail + .2, low, P.floor, -hb, hb, paint);
      }
      blk(rig, tail + .1, tail + .3, .9, 1.6, -hb + .1, hb - .1, trim); // rear bumper
      if (g.none) {
        if (g.hitchX > tail + .4) blk(rig, tail + .2, g.hitchX, 1.45, 1.75, -.15, .15, mat(0x9aa4ab, { metal: .5 })); // empty receiver
        tspec = null; staging(g); return;
      }
      // ---------- trailer ----------
      tspec = trailerSpec(r, g, api);
      // the trailer body pivots about its axle centre (wheels stay on the road) so it can show the pitch from the level calc
      pivot = new T.Group(); pivot.position.set(g.axleX, tspec.wr, 0); rig.add(pivot);
      const tgIn = new T.Group(); tgIn.position.set(-g.axleX, -tspec.wr, 0); pivot.add(tgIn);
      trlItems = new T.Group(); tgIn.add(trlItems);
      const tg = tgIn, D = tspec.deck, tw = g.tw / 2, steel = mat(0x5b656c, { metal: .4, rough: .5 });
      const deckM = r.cat === 'util' || r.cat === 'car' || r.cat === 'gn' ? mat(0x8a7356, { rough: .85 }) : mat(0x6d757b, { rough: .7 });
      blk(tg, g.boxFront, g.boxEnd, D - .25, D, -tw, tw, deckM);
      blk(tg, g.boxFront, g.boxEnd, D - .55, D - .25, -tw + .3, -tw + .65, steel); blk(tg, g.boxFront, g.boxEnd, D - .55, D - .25, tw - .65, tw - .3, steel);
      const ax = []; for (let i = 0; i < r.axles; i++) ax.push(g.axleX + (i - (r.axles - 1) / 2) * 2.9);
      const twz = tw >= 3.9 ? tw - .45 : tw + .4;
      for (const a of ax) { wheel(rig, a, -twz, tspec.wr, .7); wheel(rig, a, twz, tspec.wr, .7); }
      if (tw < 3.9 && ax.length) for (const k of [-1, 1]) blk(tg, ax[0] - tspec.wr - .3, ax[ax.length - 1] + tspec.wr + .3, Math.max(D, tspec.wr * 2 + .15), Math.max(D, tspec.wr * 2 + .15) + .08, k * tw + (k > 0 ? 0 : -.85), k * tw + (k > 0 ? .85 : 0), steel); // fenders
      if (r.type === 'bp') {
        // A-frame tongue to the coupler on the ball
        const y = tspec.ball, len = g.boxFront - g.hitchX;
        for (const k of [-1, 1]) {
          const dz = k * (tw - .5), L = Math.hypot(len, dz), m = new T.Mesh(new T.BoxGeometry(L, .3, .25), steel);
          m.position.set(g.hitchX + len / 2, y, dz / 2); m.rotation.y = -Math.atan2(dz, len); m.castShadow = true; tg.add(m);
        }
        blk(tg, g.hitchX - .35, g.hitchX + .5, y - .1, y + .3, -.25, .25, steel);
        blk(rig, tail + .2, g.hitchX, y - .35, y - .1, -.15, .15, mat(0x9aa4ab, { metal: .5 })); // receiver and ball mount (truck side)
        if (g.boxFront - g.hitchX > 1.6) blk(tg, g.hitchX + 1.2, g.hitchX + 1.45, .2, y, -.12, .12, steel); // jack
      } else {
        // gooseneck / fifth wheel: neck over the truck bed
        const neckY = Math.max((spec.floor || 3) + 2.1, 4.6), nz = r.type === 'gn' && tspec.env !== 'enc' ? 1.4 : tw;
        blk(tg, g.hitchX - .6, g.boxFront, neckY - .5, neckY, -nz, nz, r.type === 'gn' && tspec.env !== 'enc' ? steel : deckM);
        blk(tg, g.boxFront - .3, g.boxFront, D, neckY, -nz, nz, steel);
        blk(tg, g.hitchX - .3, g.hitchX + .3, (spec.floor || 3) + .3, neckY - .5, -.3, .3, steel); // pin box
        if (tspec.env === 'enc') glassBox(tg, g.hitchX - .6, g.boxFront, neckY, Math.max(neckY + 3.5, D + tspec.wallH), -tw, tw, 0xe6eaed, .16);
      }
      if (tspec.env === 'enc') glassBox(tg, g.boxFront, g.boxEnd, D, D + tspec.wallH, -tw, tw, 0xe6eaed, .15);
      else if (tspec.wallH > 0) {
        const wm = mat(0x7b858c, { op: .7 }), h = D + tspec.wallH;
        for (const k of [-1, 1]) blk(tg, g.boxFront, g.boxEnd, D, h, k * tw - .06, k * tw + .06, wm);
        blk(tg, g.boxFront, g.boxFront + .12, D, h, -tw, tw, wm);
        if (/dump/i.test(r.name)) blk(tg, g.boxEnd - .12, g.boxEnd, D, h, -tw, tw, wm);
      } else if (r.cat === 'car' || r.cat === 'util') {
        blk(tg, g.boxEnd, g.boxEnd + .15, D, D + (r.cat === 'util' ? 3.2 : .6), -tw + .2, tw - .2, mat(0x7b858c, { op: .6 })); // gate / ramp stub
      }
      // target CG band and axle line on the deck
      band = new T.Group(); tg.add(band);
      for (const a of ax) blk(tg, a - .04, a + .04, D + .005, D + .015, -tw, tw, new T.MeshBasicMaterial({ color: 0x9aa4ab }), false);
      staging(g);
    }
    function staging(g) {
      const m = new T.Mesh(new T.PlaneGeometry(g.x1 - g.x0 - .4, g.y1 - 7.6), new T.MeshStandardMaterial({ color: 0x343b40, roughness: .95 }));
      m.rotation.x = -Math.PI / 2; m.position.set((g.x0 + g.x1) / 2, .01, (7.4 + g.y1 - .2) / 2); m.receiveShadow = true; rig.add(m);
      edges(rig, g.x0 + .2, g.x1 - .2, .01, .03, 7.4, g.y1 - .2, 0x7b858c, .7);
      const lb = label('Staging area: not counted', null, '#c4ccd1'); lb.position.set(g.x0 + 5, .6, 7.9); rig.add(lb);
      // road markings like the 2D plan
      const lm = new T.MeshBasicMaterial({ color: 0xe9ecee, transparent: true, opacity: .45 });
      const e = new T.Mesh(new T.PlaneGeometry(g.x1 - g.x0 + 40, .16), lm); e.rotation.x = -Math.PI / 2; e.position.set((g.x0 + g.x1) / 2, .012, g.y0 + .3); rig.add(e);
      for (let x = g.x0 - 18; x < g.x1 + 18; x += 6) { const d = new T.Mesh(new T.PlaneGeometry(3, .2), lm); d.rotation.x = -Math.PI / 2; d.position.set(x + 1.5, .012, 6.55); rig.add(d); }
    }
    function updBand(c) {
      if (!band) return;
      dispose(band); band.clear();
      if (c.g.none || !tspec) return;
      const [lo, hi] = api.range(), g = c.g, b1 = g.hitchX + c.axU * (1 - hi / 100), b2 = g.hitchX + c.axU * (1 - lo / 100);
      blk(band, Math.max(b1, g.boxFront), Math.min(b2, g.boxEnd), tspec.deck + .004, tspec.deck + .02, -g.tw / 2, g.tw / 2, new T.MeshBasicMaterial({ color: 0x2fbf7a, transparent: true, opacity: .3, depthWrite: false }), false);
    }

    // ---------- cargo ----------
    function baseY(it, g) {
      if (it.zone === 'trailer') return tspec ? tspec.deck : 1.8;
      if (it.zone === 'bed' && spec) {
        if (spec.box && api.absX(it, g) < spec.cabB - .3) return spec.roof + .3; // over-cab attic
        return spec.floor;
      }
      return 0;
    }
    const COL = { trailer: [0xffc81e, '#1a1a1a'], bed: [0x7cc0ff, '#0b1a2a'], stage: [0x5f686e, '#ffffff'] };
    function itemMesh(it) {
      const g0 = new T.Group(), H = api.itemH(it), pile = it.pile && it.zone !== 'stage';
      const col = pile ? 0xa47a4f : COL[it.zone][0];
      const m = new T.MeshStandardMaterial({ color: col, roughness: pile ? .95 : .55, metalness: .05 });
      let body;
      if (pile) { // loose load: a mound with sloped sides
        const gq = new T.CylinderGeometry(.5, .5, 1, 4, 1); gq.rotateY(Math.PI / 4);
        const pos = gq.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); const s = y > 0 ? .78 : 1; pos.setX(i, pos.getX(i) * Math.SQRT2 * s); pos.setZ(i, pos.getZ(i) * Math.SQRT2 * s); }
        gq.computeVertexNormals(); body = new T.Mesh(gq, m);
      } else body = new T.Mesh(new T.BoxGeometry(1, 1, 1), m);
      body.scale.set(it.L, H, it.W); body.position.y = H / 2; body.castShadow = body.receiveShadow = true; body.userData.id = it.id;
      const ed = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)), new T.LineBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: .45 }));
      ed.scale.copy(body.scale); ed.position.copy(body.position); ed.userData.edge = true;
      const lb = label(it.name.length > 26 ? it.name.slice(0, 25) + '…' : it.name, api.fmt(it.w) + ' lb'); lb.position.y = H + .85;
      g0.add(body, ed, lb);
      g0.userData = { id: it.id, key: [it.name, it.w, it.L, it.W, H, it.zone, !!it.pile].join('|'), body, edge: ed, H };
      return g0;
    }
    function syncItems(g) {
      const { S, sel } = api.state(), seen = new Set();
      for (const it of S.items) {
        seen.add(it.id);
        let o = meshes.get(it.id);
        const key = [it.name, it.w, it.L, it.W, api.itemH(it), it.zone, !!it.pile].join('|');
        if (o && o.userData.key !== key) { o.removeFromParent(); dispose(o); o = null; }
        if (!o) { o = itemMesh(it); meshes.set(it.id, o); }
        const home = it.zone === 'trailer' && trlItems ? trlItems : itemsG; if (o.parent !== home) home.add(o);
        o.position.set(api.absX(it, g), baseY(it, g), it.y);
        const on = it.id === sel, em = o.userData.body.material;
        em.emissive.setHex(on ? 0x6b5200 : 0x000000);
        o.userData.edge.material.color.setHex(on ? 0xffffff : 0x1a1a1a); o.userData.edge.material.opacity = on ? 1 : .45;
      }
      for (const [id, o] of meshes) if (!seen.has(id)) { o.removeFromParent(); dispose(o); meshes.delete(id); }
    }

    // ---------- camera presets ----------
    function frameRig(g, keep) {
      view.tx = (g.x0 + g.x1) / 2; view.ty = 2.5; view.tz = (g.y0 + g.y1) / 2;
      if (keep) return;
      // far enough back that the whole rig and the staging area fit the canvas
      const vf = camera.fov * Math.PI / 360, hf = Math.atan(Math.tan(vf) * camera.aspect);
      view.r = Math.max(18, Math.max((g.x1 - g.x0 + 2) / 2 / Math.tan(hf), (g.y1 - g.y0 + 8) / 2 / Math.tan(vf)) * (camera.aspect < 1 ? .82 : 1.18));
    }
    const PRE = { iso: [.62, 1.02], top: [0, .02], side: [Math.PI, Math.PI / 2 - .08], rear: [Math.PI / 2, 1.22], front: [-Math.PI / 2, 1.22] };
    function preset(k) {
      const { c } = api.state(); frameRig(c.g);
      [view.th, view.ph] = PRE[k] || PRE.iso;
      if (k === 'rear' || k === 'front') { view.r *= .5; view.tz = 0; }
      if (k === 'side') view.tz = 0;
      host.querySelectorAll('[data-p3]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.p3 === k));
      req();
    }

    // ---------- interaction ----------
    function bind(cv) {
      const ptrs = new Map();
      let mode = null, drag = null, moved = 0, last = null, pinch = null;
      const ndc = (e) => { const r = cv.getBoundingClientRect(); return new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
      const hitItem = (e) => { raycaster.setFromCamera(ndc(e), camera); const h = raycaster.intersectObjects([...meshes.values()].map((o) => o.userData.body), false)[0]; return h ? h.object.userData.id : null; };
      const onPlane = (e, y) => { raycaster.setFromCamera(ndc(e), camera); const p = new T.Vector3(); return raycaster.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -y), p) ? p : null; };
      cv.addEventListener('contextmenu', (e) => e.preventDefault());
      cv.addEventListener('pointerdown', (e) => {
        cv.focus({ preventScroll: true });
        ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        try { cv.setPointerCapture(e.pointerId); } catch (_) {}
        moved = 0; last = { x: e.clientX, y: e.clientY };
        if (ptrs.size === 2) { // second finger: pinch / two-finger pan (drops any item drag)
          if (drag) { api.dropped(); drag = null; }
          const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; mode = 'pinch'; return;
        }
        if (e.button === 2 || e.shiftKey) { mode = 'pan'; return; }
        const id = hitItem(e);
        if (id != null) {
          const { S, c } = api.state(), it = S.items.find((i) => i.id === id), g = c.g, y = baseY(it, g), p = onPlane(e, y);
          if (p) { drag = { it, g, dx: p.x - api.absX(it, g), dz: p.z - it.y, y }; api.select(id); mode = 'item'; cv.style.cursor = 'grabbing'; return; }
        }
        mode = 'orbit';
      });
      cv.addEventListener('pointermove', (e) => {
        if (!ptrs.has(e.pointerId)) { if (e.pointerType === 'mouse') cv.style.cursor = hitItem(e) != null ? 'grab' : ''; return; }
        ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY }; moved += Math.abs(dx) + Math.abs(dy);
        if (mode === 'item' && drag) {
          const p = onPlane(e, drag.y); if (!p) return;
          const { it, g } = drag; api.place(it, api.snap(p.x - drag.dx), api.snap(p.z - drag.dz), g);
          const y = baseY(it, g); if (Math.abs(y - drag.y) > .01) { drag.y = y; }
          syncItems(g); api.moved(); req();
        } else if (mode === 'orbit') {
          view.th -= dx * .008; view.ph = Math.min(1.5, Math.max(.02, view.ph - dy * .008));
          host.querySelectorAll('[data-p3]').forEach((b) => b.setAttribute('aria-pressed', 'false')); req();
        } else if (mode === 'pan') pan(dx, dy);
        else if (mode === 'pinch' && ptrs.size >= 2) {
          const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          if (pinch.d > 0) zoom(pinch.d / d);
          pan(mx - pinch.mx, my - pinch.my); pinch = { d, mx, my };
        }
      });
      const up = (e) => {
        if (!ptrs.has(e.pointerId)) return;
        ptrs.delete(e.pointerId);
        if (mode === 'item' && drag) { api.dropped(); drag = null; }
        else if (mode === 'orbit' && moved < 5 && ptrs.size === 0) api.select(null);
        if (ptrs.size === 0) { mode = null; pinch = null; cv.style.cursor = ''; }
        else if (ptrs.size === 1) { mode = 'orbit'; const p = [...ptrs.values()][0]; last = { x: p.x, y: p.y }; }
      };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * (e.deltaMode ? .05 : .0015))); }, { passive: false });
      cv.addEventListener('keydown', (e) => {
        const k = e.key;
        if (k === 'ArrowLeft' || k === 'ArrowRight') { view.th += (k === 'ArrowLeft' ? 1 : -1) * .12; req(); }
        else if (k === 'ArrowUp' || k === 'ArrowDown') { view.ph = Math.min(1.5, Math.max(.02, view.ph + (k === 'ArrowUp' ? -1 : 1) * .08)); req(); }
        else if (k === '+' || k === '=') zoom(.88);
        else if (k === '-' || k === '_') zoom(1.14);
        else return;
        e.preventDefault();
      });
    }
    function zoom(f) { view.r = Math.min(160, Math.max(6, view.r * f)); req(); }
    function pan(dx, dy) {
      const s = view.r * .0016, th = view.th;
      // screen right and screen "into the picture" projected onto the road
      view.tx -= (Math.cos(th) * dx - Math.sin(th) * dy) * s;
      view.tz -= (-Math.sin(th) * dx - Math.cos(th) * dy) * s;
      req();
    }

    // ---------- public ----------
    function update() {
      if (!ready) return;
      const { S, c } = api.state(), t = S.truck, r = S.trailer, g = c.g;
      const key = JSON.stringify([t.cat, t.name, t.model, t.wb, t.oh, t.bed, t.bedw, t.wellw, t.bodyw, t.cabb, t.coe, t.box, t.drw, t.ht, t.floorh, t.cargoh, r.dh, r.ih, r.id, r.name, r.type, r.cat, r.len, r.wid, r.tng, r.axp, r.axles, r.axcap, g.x0, g.x1, g.y0, g.y1, api.env('trailer'), api.env('bed')]);
      if (key !== rigKey) {
        const first = !rigKey; rigKey = key; buildRig(c);
        for (const [, o] of meshes) { o.removeFromParent(); dispose(o); } meshes.clear();
        if (first) { frameRig(g); [view.th, view.ph] = PRE.iso; } else frameRig(g, true);
      }
      updBand(c); syncItems(g); tilt(c); req();
    }
    // trailer pitch from the leveling calc (nose up = front up); optionally exaggerated so a degree or two is visible
    function tilt(c) {
      const lv = c.level, deg = lv ? lv.deg : 0, hud = host.querySelector('.p3-lv');
      if (pivot) pivot.rotation.z = -deg * exag * Math.PI / 180;
      if (hud) { hud.hidden = !lv; if (lv) { hud.textContent = `Trailer ${Math.abs(deg) < .05 ? 'level' : (deg > 0 ? 'nose up ' : 'nose down ') + Math.abs(deg).toFixed(1) + '°'}${exag > 1 ? ` (shown ×${exag})` : ''}`; hud.className = 'p3-lv ' + ({ ok: 'ok', near: 'warn', off: 'bad' })[lv.band]; } }
    }
    async function show() {
      host.hidden = false;
      const msg = host.querySelector('.p3-msg');
      if (ready) { size(); update(); return true; }
      if (err) return false;
      if (!webglOK()) { err = 'This browser or device has 3D graphics (WebGL) turned off, so only the 2D plan is available.'; msg.textContent = err; msg.hidden = false; return false; }
      msg.textContent = 'Loading the 3D view…'; msg.hidden = false;
      try { await loadThree(); init(); msg.hidden = true; update(); return true; }
      catch (e) { msg.textContent = e.message || 'The 3D view could not start.'; threeP = null; return false; }
    }
    host.addEventListener('click', (e) => {
      const b = e.target.closest('[data-p3]'); if (b && ready) preset(b.dataset.p3);
      const z = e.target.closest('[data-p3z]'); if (z && ready) zoom(z.dataset.p3z === 'in' ? .8 : 1.25);
      const x = e.target.closest('[data-p3x]'); if (x && ready) { exag = exag > 1 ? 1 : 5; x.setAttribute('aria-pressed', exag > 1); update(); }
    });
    return { show, update, hide() { host.hidden = true; }, get ready() { return ready; } };
  };
})();
