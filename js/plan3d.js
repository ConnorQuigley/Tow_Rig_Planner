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
      renderer.localClippingEnabled = true; // SUVs and vans: the cargo area is drawn see-through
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

    // ---------- shaped parts ----------
    // Side-view outline (x along the rig, y up), traced counter-clockwise: along the bottom front to back, up the rear,
    // along the top back to front, down the nose. ['arc', cx, cy, r, yLine] cuts a wheel arch into the bottom edge;
    // ['c', cx, cy, r, a0, a1, cw] is a rounded corner (counter-clockwise unless cw).
    function shp(path) {
      const s = new T.Shape(); let first = true;
      const go = (x, y) => { if (first) { s.moveTo(x, y); first = false; } else s.lineTo(x, y); };
      for (const p of path) {
        if (p[0] === 'arc') { const [, cx, cy, r, yl] = p; if (cy + r <= yl) continue; const a = Math.asin(Math.max(-1, Math.min(1, (yl - cy) / r))); go(cx - r * Math.cos(a), yl); s.absarc(cx, cy, r, Math.PI - a, a, true); }
        else if (p[0] === 'c') { const [, cx, cy, r, a0, a1, cw] = p; go(cx + r * Math.cos(a0), cy + r * Math.sin(a0)); s.absarc(cx, cy, r, a0, a1, !!cw); }
        else go(p[0], p[1]);
      }
      return s;
    }
    // extrude a side outline across z0..z1 with softly rounded edges
    function ext(parent, shape, z0, z1, m, bev = .05, shadow = true) {
      const d = z1 - z0 - 2 * bev; if (d <= .001) return null;
      const geo = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 2, curveSegments: 14 });
      const me = new T.Mesh(geo, m); me.position.z = z0 + bev; me.castShadow = shadow && !m.transparent; me.receiveShadow = !m.transparent; parent.add(me); return me;
    }
    // extrude a top-view outline ([x, z] points) upward from y0 to y1
    function extY(parent, pts, y0, y1, m) {
      const s = new T.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
      const geo = new T.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
      const me = new T.Mesh(geo, m); me.position.y = y0; me.castShadow = !m.transparent; parent.add(me); return me;
    }
    function outline(parent, me, color = 0xdfe6ea, op = .5) {
      if (!me) return; const l = new T.LineSegments(new T.EdgesGeometry(me.geometry, 28), new T.LineBasicMaterial({ color, transparent: true, opacity: op }));
      l.position.copy(me.position); l.rotation.copy(me.rotation); parent.add(l);
    }
    function cyl(parent, r0, r1, len, m, axis, x, y, z, seg = 18) {
      const geo = new T.CylinderGeometry(r0, r1, len, seg); if (axis === 'x') geo.rotateZ(Math.PI / 2); else if (axis === 'z') geo.rotateX(Math.PI / 2);
      const me = new T.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = !m.transparent; parent.add(me); return me;
    }
    // a frame of square bars along the 12 edges of a box (corner posts and rails of a box body or enclosed trailer)
    function bars(parent, x0, x1, y0, y1, z0, z1, m, t = .1) {
      for (const y of [y0, y1 - t]) { blk(parent, x0, x1, y, y + t, z0, z0 + t, m); blk(parent, x0, x1, y, y + t, z1 - t, z1, m); blk(parent, x0, x0 + t, y, y + t, z0, z1, m); blk(parent, x1 - t, x1, y, y + t, z0, z1, m); }
      for (const x of [x0, x1 - t]) for (const z of [z0, z1 - t]) blk(parent, x, x + t, y0, y1, z, z + t, m);
    }
    const lampM = (c, e) => new T.MeshStandardMaterial({ color: c, emissive: e, roughness: .25, metalness: .1 });
    const tireM = () => mat(0x15181a, { rough: .92 });
    // a wheel: tyre with rounded shoulders, a rim with spokes and a hub; dish = dually / commercial deep-dish
    function wheel(parent, x, z, r, w, o = {}) {
      const g0 = new T.Group(); g0.position.set(x, r, z); parent.add(g0);
      const out = z >= 0 ? 1 : -1, sw = Math.min(w * .22, r * .2);
      const pts = [[r * .66, -w / 2], [r * .9, -w / 2], [r, -w / 2 + sw], [r, w / 2 - sw], [r * .9, w / 2], [r * .66, w / 2]].map(([a, b]) => new T.Vector2(a, b));
      const tg = new T.LatheGeometry(pts, 36); tg.rotateX(Math.PI / 2);
      const tm = tireM(); tm.side = T.DoubleSide;
      const tire = new T.Mesh(tg, tm); tire.castShadow = true; g0.add(tire);
      const rimM = mat(o.rim ?? 0xb9c1c7, { metal: o.paintRim ? .2 : .75, rough: o.paintRim ? .5 : .3 });
      const face = out * w * (o.dish ? .2 : .44);
      const rim = cyl(g0, r * .67, r * .67, w * .9, mat(0x2a2f33, { rough: .6 }), 'z', 0, 0, 0, 28);
      rim.castShadow = false;
      cyl(g0, r * .63, r * .63, .05, rimM, 'z', 0, 0, face, 28);
      const n = o.spokes || 6;
      for (let i = 0; i < n; i++) { const sp = new T.Mesh(new T.BoxGeometry(r * .5, r * .11, .07), rimM); const a = i * 2 * Math.PI / n; sp.position.set(Math.cos(a) * r * .3, Math.sin(a) * r * .3, face + out * .03); sp.rotation.z = a; g0.add(sp); }
      cyl(g0, r * .17, r * .2, .12, mat(0xd8dee2, { metal: .9, rough: .2 }), 'z', 0, 0, face + out * .06, 16);
      if (o.dish) cyl(g0, r * .2, r * .36, w * .5, rimM, 'z', 0, 0, out * w * .45, 16); // dually / commercial hub
      return g0;
    }

    // ---------- the rig ----------
    // each kind of tow vehicle gets its own paint and wheels so the types read at a glance
    const PAINT = { mid: 0xb0392f, half: 0x2f62a8, hd: 0xe8ecef, drw: 0x8f99a1, cuv: 0xc7cdd2, msuv: 0x4c7a5b, bof: 0x3a4757, van: 0xf2f4f5, com: 0xf0f2f3 };
    const RIMS = { mid: [0x2b3035, 6], half: [0xd8dee2, 6], hd: [0xb9c1c7, 8], drw: [0xd8dee2, 8], cuv: [0xc9d0d5, 10], msuv: [0x5b646b, 5], bof: [0x24292d, 6], van: [0x8d969c, 5], com: [0xe9ecee, 10] };
    function buildRig(c) {
      const { S } = api.state(), t = S.truck, r = S.trailer, g = c.g;
      dispose(rig); rig.clear(); band = null; pivot = null; trlItems = null;
      spec = truckSpec(t, g, api);
      const P = spec, cat = t.cat, nm = String(t.name || t.model || ''), hiRoof = /Transit|Sprinter|ProMaster/.test(nm);
      const paint = mat(P.box && !P.com ? 0xf2f4f5 : PAINT[cat] ?? 0xe6eaed, { rough: .32, metal: .35 });
      const trim = mat(0x262b2f, { rough: .75 }), chrome = mat(0xd8dee2, { rough: .18, metal: .9 }), glass = mat(0x18232b, { rough: .06, metal: .55 });
      const lamp = lampM(0xfff4d6, 0x6d6040), red = lampM(0xc0261c, 0x4a0805), amber = lampM(0xf0a630, 0x5a3a05);
      const hb = P.hb, wr = P.wr, WB = g.WB, F = g.truckFront, tail = g.tail;
      const tow = ['hd', 'drw', 'com'].includes(cat) || P.split, bright = ['half', 'hd', 'drw', 'com'].includes(cat);
      const bumpM = bright ? chrome : trim;
      // wheels: duals on the rear of a dually, deep-dish commercial wheels
      const [rimC, spokes] = RIMS[cat] || [0xb9c1c7, 6], wo = { rim: rimC, spokes, paintRim: cat === 'com' || cat === 'van' };
      const ww = t.drw ? .72 : P.com ? .85 : .8, wz = hb - (t.drw ? .45 : .4);
      for (const k of [-1, 1]) {
        wheel(rig, 0, k * wz, wr, ww, { ...wo, dish: P.com || t.drw });
        if (t.drw) { wheel(rig, WB, k * wz, wr, ww, { ...wo, dish: true }); wheel(rig, WB, k * (wz + .78), wr, ww, { ...wo, dish: true }); }
        else wheel(rig, WB, k * wz, wr, ww, { ...wo, dish: P.com });
      }
      const yb = wr * (cat === 'cuv' ? .62 : .72), ar = wr + .24;
      const arches = (x0, x1) => [0, WB].filter((a) => a - ar > x0 + .1 && a + ar < x1 - .1).map((a) => ['arc', a, wr, ar, yb]);
      const H = Math.min(P.hood * (cat === 'hd' || cat === 'drw' ? 1.06 : 1), P.roof - 1.4), R = P.roof;
      const wsK = P.split ? (t.coe ? 0 : P.com ? .38 : .62) : ({ cuv: 1.2, msuv: .95, bof: .72, van: .7, mid: .62, half: .58, hd: .5, drw: .5 })[cat] ?? .6;
      // the cab / body side: hood, windshield and roof, with the wheel arches cut out
      const cabPath = (x1, rear, roofTop = R) => {
        const wsTop = P.cabF + (Math.min(roofTop, H + 3.1) - H) * wsK, nr = cat === 'cuv' ? .5 : P.com || bright ? .22 : .38;
        const p = [[F + .25, yb], ...arches(F, x1), [x1, yb], ...rear];
        if (hiRoof && P.encl && roofTop > H + 3.1) p.push([wsTop + 1.7, roofTop], [wsTop + .3, H + 3.05]);
        else p.push([wsTop + .35, roofTop], [wsTop, roofTop - .08]);
        p.push([P.cabF - .05, H + .12], [F + nr + .5, H], ['c', F + nr, H - nr, nr, Math.PI / 2, Math.PI], [F, yb + .35]);
        return { path: p, wsTop: Math.min(wsTop, x1 - .5) };
      };
      // glass from the windshield back to x1, above the belt line
      const greenhouse = (wsTop, x1, rearSlope = 0) => {
        const C = [P.cabF - .05, H + .12], W = [wsTop, Math.min(R, H + 3.1) - .08], yB = H + .3, yT = Math.min(R, H + 3.1) - .16;
        const xs = (y) => C[0] + (y - C[1]) / (W[1] - C[1]) * (W[0] - C[0]) - .05;
        return shp([[xs(yB), yB], [x1 + .02 - rearSlope, yB], [x1 + .02 - rearSlope * .2, yT - .15], [x1 - .2, yT], [xs(yT), yT]]);
      };
      const side = (x, y0, y1, w = .22, m = paint) => { for (const k of [-1, 1]) blk(rig, x - w / 2, x + w / 2, y0, y1, k > 0 ? hb : -hb - .03, k > 0 ? hb + .03 : -hb, m, false); };
      const seam = (x, y0, y1) => { for (const k of [-1, 1]) blk(rig, x - .015, x + .015, y0, y1, k > 0 ? hb - .005 : -hb - .012, k > 0 ? hb + .012 : -hb + .005, trim, false); };
      const handle = (x, y) => { for (const k of [-1, 1]) blk(rig, x - .3, x, y - .05, y + .05, k > 0 ? hb : -hb - .05, k > 0 ? hb + .05 : -hb, bumpM, false); };
      const mirrors = (x, y) => { const reach = tow ? .8 : .42, h = tow ? .85 : .5; for (const k of [-1, 1]) { blk(rig, x, x + .45, y, y + h, k > 0 ? hb + .08 : -hb - reach, k > 0 ? hb + reach : -hb - .08, cat === 'bof' || cat === 'mid' || tow ? trim : paint); blk(rig, x + .1, x + .3, y + h * .4, y + h * .55, k > 0 ? hb - .05 : -hb - .1, k > 0 ? hb + .1 : -hb + .05, trim); } };
      const front = (x, yTop, wide) => {
        const gh = wide ? .62 : .5;
        blk(rig, x - .05, x + .06, yb + .55, yTop - (wide ? .12 : .3), -hb * gh, hb * gh, mat(0x15191c, { rough: .5, metal: .4 })); // grille
        if (bright) bars(rig, x - .08, x + .02, yb + .5, yTop - (wide ? .08 : .25), -hb * gh - .06, hb * gh + .06, chrome, .08);
        for (const k of [-1, 1]) blk(rig, x - .03, x + .07, yTop - .72, yTop - .3, k > 0 ? hb * (gh + .04) : -hb + .14, k > 0 ? hb - .14 : -hb * (gh + .04), lamp, false);
        blk(rig, x - .32, x + .12, wr * .55, wr * 1.12, -hb + .08, hb - .08, bumpM); // bumper
      };
      const tails = (x, y0, y1) => { for (const k of [-1, 1]) blk(rig, x - .02, x + .1, y0, y1, k > 0 ? hb - .38 : -hb + .02, k > 0 ? hb - .02 : -hb + .38, red, false); };
      const steps = (x0, x1) => { for (const k of [-1, 1]) blk(rig, x0, x1, yb - .34, yb - .2, k > 0 ? hb - .3 : -hb - .14, k > 0 ? hb + .14 : -hb + .3, trim); };
      if (P.split) {
        // chassis cab, box truck or cab-over: a separate cab and body on one frame
        blk(rig, P.cabB - .6, tail + .1, wr - .2, wr + .35, -1.5, -1.1, trim); blk(rig, P.cabB - .6, tail + .1, wr - .2, wr + .35, 1.1, 1.5, trim);
        let wsTop;
        if (t.coe) {
          const p = [[F + .15, yb], ...arches(F, P.cabB), [P.cabB, yb], [P.cabB, R - .2], ['c', P.cabB - .2, R - .2, .2, 0, Math.PI / 2], [F + .4, R], ['c', F + .4, R - .4, .4, Math.PI / 2, Math.PI], [F, yb + .25]];
          ext(rig, shp(p), -hb, hb, paint, .08);
          const yW = R * .52;
          ext(rig, shp([[F - .03, yW], [F + 2.6, yW], [F + 2.6, R - .18], [F + .4, R - .18], [F - .03, R - .55]]), -hb - .012, hb + .012, glass, 0);
          blk(rig, F - .05, F + .05, yb + .5, yW - .25, -hb * .6, hb * .6, mat(0x15191c, { rough: .5, metal: .4 }));
          for (const k of [-1, 1]) blk(rig, F - .04, F + .06, yb + .6, yb + 1.05, k > 0 ? hb * .65 : -hb + .15, k > 0 ? hb - .15 : -hb * .65, lamp, false);
          blk(rig, F - .3, F + .1, wr * .55, wr * 1.1, -hb + .05, hb - .05, trim);
          mirrors(F + .1, R * .55); seam(F + 2.8, yb + .3, R - .2); handle(F + 2.6, R * .48);
          wsTop = F + .6;
        } else {
          const cp = cabPath(P.cabB, [[P.cabB, R - .2], ['c', P.cabB - .2, R - .2, .2, 0, Math.PI / 2]]);
          ext(rig, shp(cp.path), -hb, hb, paint, .08); wsTop = cp.wsTop;
          ext(rig, greenhouse(wsTop, P.cabB - .35), -hb - .012, hb + .012, glass, 0);
          front(F, H, P.com); mirrors(P.cabF + .15, H + .3); seam(P.cabB - .4, yb + .3, R - .2); handle(P.cabB - .55, H + .05);
          if (P.cabB - wsTop > 4.2) side((wsTop + P.cabB) / 2, H + .3, R - .16);
          steps(Math.max(wr + .3, P.cabF), P.cabB - .3);
        }
        const bw = g.bedW / 2 + (P.box ? 2 : 1) / 12;
        blk(rig, g.bedFront - .1, tail + .2, P.floor - .3, P.floor, -bw, bw, mat(0x4a5258)); // body floor
        if (P.box) {
          const over = g.bedFront < P.cabB - .3, alu = mat(0xc9d0d5, { metal: .6, rough: .35 });
          glassBox(rig, g.bedFront - .15, tail + .2, P.floor, P.boxTop, -bw, bw, 0xeef1f3, .2);
          bars(rig, g.bedFront - .2, tail + .25, P.floor - .05, P.boxTop + .05, -bw - .05, bw + .05, alu, .12);
          for (let y = P.floor + .9; y < P.boxTop - .3; y += .9) blk(rig, tail + .2, tail + .24, y, y + .05, -bw + .1, bw - .1, alu, false); // roll-up door slats
          blk(rig, g.bedFront - .2, tail + .25, P.floor - .1, P.floor + .25, -bw - .07, -bw - .02, alu, false); blk(rig, g.bedFront - .2, tail + .25, P.floor - .1, P.floor + .25, bw + .02, bw + .07, alu, false); // rub rails
          for (const k of [-1, 1]) { blk(rig, tail + .2, tail + .3, P.floor + .3, P.floor + 1.1, k > 0 ? bw - .3 : -bw + .05, k > 0 ? bw - .05 : -bw + .3, red, false); blk(rig, g.bedFront, g.bedFront + .2, P.boxTop - .3, P.boxTop - .1, k > 0 ? bw : -bw - .04, k > 0 ? bw + .04 : -bw, amber, false); }
          if (over) blk(rig, g.bedFront - .1, P.cabB, R + .05, R + .3, -g.bedW / 2, g.bedW / 2, mat(0x6a747b)); // over-cab "attic" floor
          blk(rig, tail + .2, tail + .5, P.floor - .5, P.floor - .25, -bw + .2, bw - .2, trim); // rear step
        } else {
          blk(rig, g.bedFront - .1, g.bedFront + .12, P.floor, P.floor + 2.6, -bw, bw, mat(0x7b858c, { op: .55 })); // headache rack
          for (let y = P.floor + .5; y < P.floor + 2.6; y += .5) blk(rig, g.bedFront - .14, g.bedFront - .1, y, y + .08, -bw, bw, mat(0x5b656c, { metal: .5 }), false);
          for (const k of [-1, 1]) blk(rig, g.bedFront, tail + .2, P.floor, P.floor + .25, k * bw - .08, k * bw + .08, mat(0x7b858c)); // stake-pocket rails
          tails(tail + .2, P.floor - .3, P.floor);
        }
        if (P.com) {
          cyl(rig, .55, .55, 2.2, chrome, 'x', P.cabB + 1.4, wr + .25, -hb + .55); // fuel tank
          if (!P.box) cyl(rig, .2, .2, R + .8 - wr, chrome, 'y', P.cabB + .25, (R + .8 + wr) / 2, hb - .5); // exhaust stack
        }
      } else if (P.encl) {
        // SUV or van: one body; behind the seats it's see-through so the load shows
        const cargoF = g.bedLen > 0 ? g.bedFront : tail - 1, x1 = tail + .15, rr = cat === 'bof' ? .25 : .4;
        const rear = cat === 'cuv' ? [[x1, yb + .3], [x1 + .02, H + .2], ['c', tail - 1.5, R - .4, .4, Math.PI / 6, Math.PI / 2]]
          : cat === 'msuv' ? [[x1, yb + .3], [x1, R - .55], ['c', tail - .55, R - .3, .3, Math.PI / 5, Math.PI / 2]]
          : [[x1, yb + .3], [x1, R - rr], ['c', x1 - rr, R - rr, rr, 0, Math.PI / 2]];
        const cp = cabPath(x1, rear);
        const clipF = [new T.Plane(new T.Vector3(-1, 0, 0), cargoF)], clipR = [new T.Plane(new T.Vector3(1, 0, 0), -cargoF)];
        const solid = paint.clone(); solid.clippingPlanes = clipF; solid.clipShadows = true;
        const see = mat(PAINT[cat] ?? 0xe6eaed, { op: .16 }); see.clippingPlanes = clipR;
        const shape = shp(cp.path);
        ext(rig, shape, -hb, hb, solid, .1); ext(rig, shape, -hb, hb, see, .1);
        const gl = glass.clone(); gl.clippingPlanes = clipF;
        const glassEnd = cat === 'van' ? Math.min(cargoF, cp.wsTop + 2.6) : tail - (cat === 'cuv' ? 1.3 : .5);
        ext(rig, greenhouse(cp.wsTop, glassEnd, cat === 'cuv' ? .9 : 0), -hb - .012, hb + .012, gl, 0);
        if (cat !== 'van') { const bp = cp.wsTop + 2.7; if (bp < cargoF - .2) side(bp, H + .3, R - .16); }
        if (cat === 'van') { const bp = cp.wsTop + 2.6; if (bp < cargoF) side(bp + .1, H + .3, R - .16, .3); }
        front(F, H, cat === 'van' && !hiRoof); mirrors(P.cabF + .1, H + .3); seam(P.cabF + .2, yb + .35, H + .25); handle(P.cabF + 2.2, H + .05);
        if (cat === 'msuv' || cat === 'bof') { for (const k of [-1, 1]) blk(rig, cp.wsTop + .6, tail - .7, R, R + .14, k > 0 ? hb - .45 : -hb + .3, k > 0 ? hb - .3 : -hb + .45, trim); steps(wr + .35, WB - wr - .35); }
        tails(x1 - .02, cat === 'van' ? R * .45 : yb + 1.1, cat === 'van' ? R * .7 : yb + 1.75);
        blk(rig, x1 - .1, x1 + .2, wr * .5, wr * 1.05, -hb + .1, hb - .1, bumpM); // rear bumper
        blk(rig, cargoF, tail + .1, P.floor - .02, P.floor, -g.bedW / 2, g.bedW / 2, mat(0x384046), false);
      } else {
        // pickup: hood and cab, then an open bed with wheel arches, fender flares on a dually
        const cp = cabPath(P.cabB, [[P.cabB, R - .18], ['c', P.cabB - .18, R - .18, .18, 0, Math.PI / 2]]);
        ext(rig, shp(cp.path), -hb, hb, paint, .08);
        ext(rig, greenhouse(cp.wsTop, P.cabB - .3), -hb - .012, hb + .012, glass, 0);
        side(P.cabB - .2, H + .3, R - .16, .4);
        blk(rig, P.cabB - .02, P.cabB + .03, H + .45, R - .32, -hb + .5, hb - .5, glass, false); // rear window
        const crew = P.cabB - cp.wsTop > 4.4, bpx = crew ? (cp.wsTop + P.cabB) / 2 + .2 : P.cabB - .45;
        if (crew) side(bpx, H + .3, R - .16);
        seam(P.cabF + .25, yb + .35, H + .25); seam(bpx + .12, yb + .35, H + .25); if (crew) seam(P.cabB - .3, yb + .35, H + .25);
        handle(bpx - .2, H + .02); if (crew) handle(P.cabB - .5, H + .02);
        front(F, H, cat === 'hd' || cat === 'drw'); mirrors(P.cabF + .15, H + .3);
        if (cat !== 'mid') steps(wr + .3, Math.min(P.cabB, WB - ar) - .1);
        if (g.bedLen > 0) {
          const bw = g.bedW / 2, top = P.floor + P.wall, bf = g.bedFront - .1, bt = tail + .1;
          const bedSide = shp([[bf, yb], ['arc', WB, wr, ar, yb], [bt, yb], [bt, top], [bf, top]]);
          ext(rig, bedSide, bw, Math.max(hb, bw + .12), paint, .04); ext(rig, bedSide, -Math.max(hb, bw + .12), -bw, paint, .04);
          for (const k of [-1, 1]) blk(rig, bf, bt, top, top + .06, k > 0 ? bw - .02 : -Math.max(hb, bw + .12), k > 0 ? Math.max(hb, bw + .12) : -bw + .02, trim, false); // bed-rail caps
          blk(rig, g.bedFront, tail, P.floor - .02, P.floor, -bw, bw, mat(0x30373c), false);
          for (let z = -bw + .3; z < bw; z += .42) blk(rig, g.bedFront, tail, P.floor, P.floor + .035, z - .05, z + .05, mat(0x252b2f), false); // corrugation
          blk(rig, g.bedFront - .15, g.bedFront, P.floor, top, -bw, bw, paint);
          blk(rig, tail, tail + .15, P.floor, top - .05, -bw, bw, paint); blk(rig, tail + .15, tail + .18, top - .45, top - .3, -.4, .4, trim, false); // tailgate, handle
          if (g.wellW < g.bedW - .05) {
            const a = Math.max(g.bedFront, g.wellX[0]), b = Math.min(tail, g.wellX[1]);
            for (const k of [-1, 1]) if (b > a) blk(rig, a, b, P.floor, P.floor + 1, k > 0 ? g.wellW / 2 : -bw, k > 0 ? bw : -g.wellW / 2, mat(0x30373c));
          }
          tails(tail + .1, P.floor + .4, P.floor + 1.6);
          if (t.drw) for (const k of [-1, 1]) {
            const ao = ar + .42, a1 = Math.asin((yb - wr) / ao), a2 = Math.asin((yb - wr) / ar), s = new T.Shape();
            s.moveTo(WB + ao * Math.cos(a1), yb); s.absarc(WB, wr, ao, a1, Math.PI - a1, false); s.lineTo(WB - ar * Math.cos(a2), yb); s.absarc(WB, wr, ar, Math.PI - a2, a2, true);
            ext(rig, s, k > 0 ? hb - .1 : -hb - .82, k > 0 ? hb + .82 : -hb + .1, paint, .06);
          }
        } else ext(rig, shp([[P.cabB, yb], [tail + .2, yb], [tail + .2, P.floor], [P.cabB, P.floor]]), -hb, hb, paint, .05);
        blk(rig, tail + .1, tail + .35, wr * .55, wr * 1.05, -hb + .1, hb - .1, bumpM); // rear bumper
      }
      if (g.none) {
        if (g.hitchX > tail + .4) blk(rig, tail + .2, g.hitchX, 1.45, 1.75, -.15, .15, mat(0x9aa4ab, { metal: .5 })); // empty receiver
        tspec = null; staging(g); return;
      }
      buildTrailer(c, r, g, { lamp, red, amber, chrome });
      staging(g);
    }
    // ---------- trailer ----------
    function buildTrailer(c, r, g, L) {
      tspec = trailerSpec(r, g, api);
      // the trailer body pivots about its axle centre (wheels stay on the road) so it can show the pitch from the level calc
      pivot = new T.Group(); pivot.position.set(g.axleX, tspec.wr, 0); rig.add(pivot);
      const tg = new T.Group(); tg.position.set(-g.axleX, -tspec.wr, 0); pivot.add(tg);
      trlItems = new T.Group(); tg.add(trlItems);
      const D = tspec.deck, tw = g.tw / 2, x0 = g.boxFront, x1 = g.boxEnd, cat = r.cat, nm = String(r.name || ''), dump = /dump/i.test(nm), enc = tspec.env === 'enc';
      const steel = mat(0x4f585e, { metal: .45, rough: .5 }), galv = mat(0xaab3b9, { metal: .7, rough: .35 }), alu = mat(0xd2d8dc, { metal: .65, rough: .3 });
      const plate = mat(0x9aa4ab, { metal: .75, rough: .28 }), black = mat(0x22272b, { rough: .6 });
      const wood = mat(0x9a7b55, { rough: .85 }), frame = cat === 'boat' ? galv : steel;
      const twr = tspec.wr, inside = tw >= 3.9;
      // wheels (on the road, outside the pivot) with the rim style of the kind of trailer
      const ax = []; for (let i = 0; i < r.axles; i++) ax.push(g.axleX + (i - (r.axles - 1) / 2) * 2.9);
      const twz = inside ? tw - .45 : tw + .4, rim = cat === 'boat' ? { rim: 0xc5ccd1, spokes: 5 } : cat === 'gn' || dump ? { rim: 0x2b3035, spokes: 8, paintRim: true } : { rim: 0xe9ecee, spokes: 5, paintRim: true };
      for (const a of ax) for (const k of [-1, 1]) wheel(rig, a, k * twz, twr, .68, rim);
      // frame rails and cross-members
      for (const k of [-1, 1]) blk(tg, x0, x1, D - .55, D - .2, k * (tw - .65) - .17, k * (tw - .65) + .17, frame);
      for (let x = x0 + .4; x < x1; x += 2) blk(tg, x, x + .2, D - .45, D - .2, -tw + .3, tw - .3, frame);
      // deck
      if (cat !== 'boat') {
        const dm = dump ? plate : ['util', 'car', 'gn'].includes(cat) && !/alum/i.test(nm) ? wood : mat(0x7d868c, { rough: .7 });
        blk(tg, x0, x1, D - .2, D, -tw, tw, dm);
        if (dm === wood) for (let z = -tw + .55; z < tw; z += .55) blk(tg, x0, x1, D - .002, D + .006, z - .015, z + .015, mat(0x6e5536), false);
      }
      // fenders over tyres that sit outside the deck
      if (!inside && ax.length) {
        const f0 = ax[0] - twr - .35, f1 = ax[ax.length - 1] + twr + .35, Ft = Math.max(twr * 2 + .25, D + .65), rr = .45;
        const s = shp([[f0, D - .1], [f0, Ft - rr], ['c', f0 + rr, Ft - rr, rr, Math.PI, Math.PI / 2, true], [f1 - rr, Ft], ['c', f1 - rr, Ft - rr, rr, Math.PI / 2, 0, true], [f1, D - .1], [f1 - .1, D - .1], [f1 - .1, Ft - rr], ['c', f1 - rr, Ft - rr, rr - .1, 0, Math.PI / 2], [f0 + rr, Ft - .1], ['c', f0 + rr, Ft - rr, rr - .1, Math.PI / 2, Math.PI], [f0 + .1, D - .1]]);
        for (const k of [-1, 1]) ext(tg, s, k > 0 ? tw : -tw - .9, k > 0 ? tw + .9 : -tw, cat === 'boat' ? galv : plate, .03);
      }
      // hitch
      const y = tspec.ball;
      if (r.type === 'bp') {
        const len = x0 - g.hitchX;
        for (const k of [-1, 1]) { const dz = k * (tw - .5), Ln = Math.hypot(len, dz), m = new T.Mesh(new T.BoxGeometry(Ln, .34, .22), frame); m.position.set(g.hitchX + len / 2, y, dz / 2); m.rotation.y = -Math.atan2(dz, len); m.castShadow = true; tg.add(m); }
        blk(tg, g.hitchX - .35, g.hitchX + .6, y - .05, y + .32, -.26, .26, frame); // coupler
        const ball = new T.Mesh(new T.SphereGeometry(.17, 16, 12), L.chrome); ball.position.set(g.hitchX, y - .08, 0); rig.add(ball);
        blk(rig, g.tail + .2, g.hitchX, y - .4, y - .2, -.15, .15, mat(0x9aa4ab, { metal: .5 })); // receiver and ball mount (truck side)
        if (len > 1.6) { const xj = g.hitchX + 1.3, zj = (tw - .5) * 1.3 / len; cyl(tg, .12, .12, y + .4, black, 'y', xj, (y + .4) / 2 + .1, zj); blk(tg, xj - .25, xj + .25, .05, .12, zj - .25, zj + .25, black); } // tongue jack
        if (cat === 'tt' && len > 3) { const xp = Math.max(g.hitchX + 2, x0 - 1.1); for (const k of [-1, 1]) cyl(tg, .42, .42, 1.6, mat(0xf2f4f5, { rough: .4 }), 'y', xp, y + .95, k * .48); blk(tg, xp - 1.4, xp - .7, y + .15, y + .85, -.4, .4, black); } // propane tanks, battery box
      } else {
        // gooseneck / fifth wheel: neck over the truck bed
        const neckY = Math.max((spec.floor || 3) + 2.1, 4.6), gnOpen = r.type === 'gn' && !enc, nz = gnOpen ? 1.4 : tw;
        if (gnOpen) {
          const s = shp([[g.hitchX - .6, neckY - .7], [x0 - 1.2, neckY - .7], [x0, D - .2], [x0 + .6, D - .2], [x0 + .6, D], [x0, D], [x0 - .6, neckY], [g.hitchX - .6, neckY]]);
          for (const k of [-1, 1]) ext(tg, s, k * nz - (k > 0 ? .3 : 0), k * nz + (k > 0 ? 0 : .3), steel, .03);
          blk(tg, g.hitchX - .6, x0 - .5, neckY - .12, neckY, -nz, nz, plate);
        } else if (cat !== 'fw') blk(tg, g.hitchX - .6, x0, neckY - .5, neckY, -nz, nz, steel);
        blk(tg, g.hitchX - .3, g.hitchX + .3, (spec.floor || 3) + .3, neckY - .5, -.3, .3, steel); // pin box / coupler post
        if (enc && cat !== 'fw' && cat !== 'tt') glassBox(tg, g.hitchX - .6, x0, neckY, Math.max(neckY + 3.5, D + tspec.wallH), -tw, tw, 0xe6eaed, .16);
      }
      // body by kind
      const shell = (path, color, op = .18) => { const m = mat(color, { op }), me = ext(tg, shp(path), -tw, tw, m, .12); outline(tg, me, 0xdfe6ea, .45); return me; };
      const top = D + tspec.wallH;
      const archesT = ax.map((a) => ['arc', a, twr, twr + .22, D - .3]);
      if (cat === 'tt' || cat === 'fw') {
        const bot = D - .3;
        if (cat === 'fw') {
          const neckY = Math.max((spec.floor || 3) + 2.1, 4.6), fx = g.hitchX - 1.1, capTop = Math.max(top + .2, neckY + 3.6);
          shell([[x0, bot], ...(inside ? archesT : []), [x1, bot], [x1, capTop - .6], ['c', x1 - .6, capTop - .6, .6, 0, Math.PI / 2], [fx + .9, capTop], ['c', fx + .9, capTop - .9, .9, Math.PI / 2, Math.PI], [fx, neckY - .1], [x0 - .2, neckY - .4], [x0, bot + .6]], 0xf2f4f5);
        } else shell([[x0 + .4, bot], ...(inside ? archesT : []), [x1, bot], [x1, top - .7], ['c', x1 - .7, top - .7, .7, 0, Math.PI / 2], [x0 + .9, top], ['c', x0 + .9, top - .9, .9, Math.PI / 2, Math.PI], [x0, bot + .5]], 0xf2f4f5);
        const stripe = mat(cat === 'fw' ? 0x3c5f8a : 0x8a5a3c, { rough: .5 });
        for (const k of [-1, 1]) { blk(tg, x0 + .4, x1 - .2, D + 1.1, D + 1.35, k > 0 ? tw : -tw - .02, k > 0 ? tw + .02 : -tw, stripe, false); blk(tg, x0 + .4, x1 - .2, D + 1.5, D + 1.58, k > 0 ? tw : -tw - .02, k > 0 ? tw + .02 : -tw, stripe, false); }
        for (const f of [.15, .62]) for (const k of [-1, 1]) blk(tg, x0 + r.len * f, x0 + r.len * f + Math.min(3, r.len * .15), D + 3, D + 5, k > 0 ? tw : -tw - .02, k > 0 ? tw + .02 : -tw, mat(0x1d2a33, { op: .55 }), false); // windows
        const xd = x0 + r.len * (cat === 'fw' ? .42 : .3); bars(tg, xd, xd + 2.2, D, D + 6.3, -tw - .03, -tw + .01, mat(0xb9c1c7, { metal: .5 }), .07); // entry door
        cyl(tg, .22, .22, r.len * .55, mat(0x8d969c, { rough: .5 }), 'x', x0 + r.len * .45, top - .35, -tw - .25); // awning
        blk(tg, x0 + r.len * .45, x0 + r.len * .45 + 2.4, top, top + .8, -1.1, 1.1, mat(0xe9ecee, { rough: .4 })); // roof air conditioner
      } else if (enc || cat === 'horse') {
        const isH = cat === 'horse', skin = isH ? 0xc9d0d5 : 0xe6eaed;
        if (isH) shell([[x0, D - .25], [x1, D - .25], [x1, top - .3], ['c', x1 - .3, top - .3, .3, 0, Math.PI / 2], [x0 + .9, top], ['c', x0 + .9, top - .9, .9, Math.PI / 2, Math.PI], [x0, D + .2]], skin, .2);
        else {
          glassBox(tg, x0, x1, D, top, -tw, tw, skin, .17);
          bars(tg, x0, x1, D - .05, top + .05, -tw - .03, tw + .03, alu, .1);
          if (r.type === 'bp') { // V-nose with a diamond-plate stone guard
            const vn = [[x0, -tw], [x0 - 1.25, 0], [x0, tw]], ve = extY(tg, vn, D, top, mat(skin, { op: .17 })); outline(tg, ve);
            extY(tg, vn, D - .1, D + .55, plate);
          }
          for (const y0 of [D + .2]) blk(tg, x1, x1 + .05, y0, top - .15, -tw + .15, tw - .15, mat(0xb9c1c7, { metal: .5, op: .3 }), false); // rear ramp door
          if (r.len >= 8) { const xd = x0 + Math.min(r.len * .3, 4); bars(tg, xd, xd + Math.min(3, r.len * .25), D, top - .25, -tw - .05, -tw - .01, alu, .07); }
          for (const k of [-1, 1]) for (const x of [x0 + .1, x1 - .25]) blk(tg, x, x + .15, top - .2, top - .05, k > 0 ? tw + .02 : -tw - .06, k > 0 ? tw + .06 : -tw - .02, x > x0 + 1 ? L.red : L.amber, false);
        }
        if (isH) for (const k of [-1, 1]) for (let x = x0 + 1.5; x < x1 - 1.5; x += 2.6) blk(tg, x, x + 1.8, top - 1.6, top - .8, k > 0 ? tw : -tw - .03, k > 0 ? tw + .03 : -tw, mat(0x1d2a33, { op: .6 }), false); // slat windows
      } else if (dump) {
        const h = D + Math.max(tspec.wallH, 2);
        for (const k of [-1, 1]) blk(tg, x0, x1, D, h, k * tw - (k > 0 ? .12 : 0), k * tw + (k > 0 ? 0 : .12), mat(0x3c4f63, { metal: .4, rough: .45 }));
        blk(tg, x0 - .1, x0 + .12, D, h + 1, -tw, tw, mat(0x3c4f63, { metal: .4, rough: .45 })); // headboard
        blk(tg, x1 - .12, x1, D, h, -tw, tw, mat(0x34465a, { metal: .4, rough: .45 }));
        cyl(tg, .25, .25, r.wid - .2, black, 'z', x0 + .2, h + 1.1, 0); // tarp roll
        const cylH = cyl(tg, .22, .22, 2.4, galv, 'y', x0 + 2.5, D - 1.1, 0); cylH.rotation.z = .5; // hoist ram
      } else if (cat === 'boat') {
        for (const k of [-1, 1]) {
          blk(tg, x0 - .3, x1, D - .45, D - .15, k * 1.45 - .15, k * 1.45 + .15, galv);
          blk(tg, x0 + 1, x1 - .4, D - .15, D + .2, k * .95 - .2, k * .95 + .2, mat(0x56677a, { rough: .95 })); // carpeted bunks
          cyl(tg, .09, .09, 3, mat(0xe9ecee, { rough: .4 }), 'y', x1 - .35, D + 1.3, k * (tw - .3)); // guide-on posts
        }
        blk(tg, x0 - .35, x0 + .05, D - .4, D + 2.8, -.2, .2, galv); // winch post
        cyl(tg, .22, .22, .5, black, 'z', x0 - .15, D + 2.4, 0);
        blk(tg, x1 - .45, x1 - .25, D + 2.6, D + 2.8, -tw + .3, tw - .3, galv); // light bar
      } else if (tspec.wallH > 0) {
        // utility / car hauler rails: top rail, posts and spindles; a mesh gate standing up at the rear
        const h = top, m = cat === 'util' ? black : steel;
        for (const k of [-1, 1]) {
          cyl(tg, .07, .07, r.len, m, 'x', (x0 + x1) / 2, h, k * (tw - .05), 10);
          for (let x = x0 + .05; x <= x1; x += cat === 'util' ? .5 : 2) blk(tg, x, x + .06, D, h, k * (tw - .05) - .03, k * (tw - .05) + .03, m, false);
        }
        cyl(tg, .07, .07, r.wid, m, 'z', x0 + .05, h, 0, 10);
        if (cat === 'util') { const gh = Math.max(2.5, h - D + .8); bars(tg, x1, x1 + .12, D, D + gh, -tw + .05, tw - .05, m, .08); for (let z = -tw + .4; z < tw - .2; z += .4) blk(tg, x1 + .03, x1 + .08, D, D + gh, z - .02, z + .02, m, false); }
      } else if (cat === 'car' || cat === 'util') {
        for (const k of [-1, 1]) blk(tg, x0, x1, D, D + .3, k * tw - (k > 0 ? .12 : 0), k * tw + (k > 0 ? 0 : .12), steel); // low rails
        blk(tg, x0, x0 + .15, D, D + 1.2, -tw + .2, tw - .2, steel);
        for (const k of [-1, 1]) blk(tg, x1 - 5, x1, D - .5, D - .25, k * tw * .55 - .5, k * tw * .55 + .5, mat(0x7b858c, { metal: .5 })); // ramps stowed under the deck
      }
      if (cat === 'gn' && !enc) for (const k of [-1, 1]) { const rp = new T.Mesh(new T.BoxGeometry(.25, 4.2, 1.7), plate); rp.position.set(x1 + .5, D + 1.95, k * tw * .55); rp.rotation.z = .3; rp.castShadow = true; tg.add(rp); } // ramps standing up
      // tail and marker lights
      for (const k of [-1, 1]) { blk(tg, x1 - .02, x1 + .1, D - .45, D - .1, k > 0 ? tw - .55 : -tw + .05, k > 0 ? tw - .05 : -tw + .55, L.red, false); blk(tg, x0, x0 + .2, D - .3, D - .12, k > 0 ? tw - .02 : -tw - .06, k > 0 ? tw + .06 : -tw + .02, L.amber, false); }
      // target CG band and axle line on the deck
      band = new T.Group(); tg.add(band);
      for (const a of ax) blk(tg, a - .04, a + .04, D + .005, D + .015, -tw, tw, new T.MeshBasicMaterial({ color: 0x9aa4ab }), false);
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
