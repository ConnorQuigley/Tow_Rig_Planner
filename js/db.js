/*
 * Tow Rig Planner — database layer.
 *
 * Two SQLite databases run in the browser through sql.js (SQLite compiled to WebAssembly):
 *
 *   reference  data/towplanner.sqlite, read-only. Trucks, trailers, cargo, materials, state laws,
 *              rentals, tie-down ratings and checklists. Built from db/schema.sql + db/seed.sql.
 *   user       Created on the device. The working plan, its cargo items, checklist ticks and the
 *              user's saved trailers. Saved to IndexedDB (falls back to localStorage).
 *
 * Exposes a single global, TowDB. Call `await TowDB.open()` once before using it.
 */
(function () {
  'use strict';

  const IDB_NAME = 'tow-rig-planner';
  const IDB_STORE = 'files';
  const USER_FILE = 'user.sqlite';
  const LS_FALLBACK = 'towplanner-userdb';
  const LEGACY_PLAN_KEY = 'towplanner-v2';
  const LEGACY_TRAILERS_KEY = 'towplanner-mytrailers';
  const ACTIVE_PLAN = 1;

  // ------------------------------------------------------------------ user database schema
  // Each entry migrates the database from version i to i+1 (PRAGMA user_version).
  const USER_MIGRATIONS = [
    `CREATE TABLE plans (
       id          INTEGER PRIMARY KEY,
       name        TEXT NOT NULL,
       truck_id    TEXT,               -- library id (trucks.id in the reference database) or 'custom'
       trailer_id  TEXT,               -- library id, saved trailer id ('my-…') or 'custom'
       settings    TEXT NOT NULL,      -- JSON: truck/trailer figures, cab, hitch, route, rental, report and rigging options
       created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
       updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
     );
     CREATE TABLE plan_items (
       plan_id    INTEGER NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
       item_id    INTEGER NOT NULL,
       name       TEXT NOT NULL,
       weight_lb  REAL NOT NULL,
       length_ft  REAL NOT NULL,
       width_ft   REAL NOT NULL,
       zone       TEXT NOT NULL CHECK (zone IN ('trailer','bed','cab','stage')),
       pos_u      REAL NOT NULL,       -- along the deck / bed, ft
       pos_y      REAL NOT NULL,       -- side to side, ft
       extra      TEXT,                -- JSON for anything else (e.g. bulk-pile material)
       sort_order INTEGER NOT NULL,
       PRIMARY KEY (plan_id, item_id)
     );
     CREATE TABLE checklist_ticks (
       plan_id   INTEGER NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
       checklist TEXT NOT NULL CHECK (checklist IN ('gear','rigging')),
       item_key  TEXT NOT NULL,        -- section.item index, matching the reference checklist order
       PRIMARY KEY (plan_id, checklist, item_key)
     );
     CREATE TABLE saved_trailers (
       id               TEXT PRIMARY KEY,
       name             TEXT NOT NULL,
       category         TEXT,
       hitch            TEXT NOT NULL CHECK (hitch IN ('bp','fw','gn')),
       length_ft        REAL NOT NULL,
       width_ft         REAL NOT NULL,
       tongue_ft        REAL NOT NULL,
       axle_pos_ft      REAL NOT NULL,
       axles            INTEGER NOT NULL,
       axle_capacity_lb REAL NOT NULL,
       dry_lb           REAL NOT NULL,
       gvwr_lb          REAL NOT NULL,
       empty_tongue_pct REAL NOT NULL,
       brakes           TEXT NOT NULL,
       sort_order       INTEGER NOT NULL,
       updated_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
     );`,
    // v2: deck and interior / side heights (in) for saved trailers; NULL = use the default for the type
    `ALTER TABLE saved_trailers ADD COLUMN deck_h_in REAL;
     ALTER TABLE saved_trailers ADD COLUMN interior_h_in REAL;`,
    // v3: CAT scale (and other certified scale) tickets: photo, the text read from it, and the weights
    `CREATE TABLE scale_tickets (
       id          INTEGER PRIMARY KEY,
       created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
       weighed_at  TEXT,                -- date and time printed on the ticket, as entered
       location    TEXT,                -- truck stop / city and state
       scale_no    TEXT,
       ticket_no   TEXT,
       weigh_no    INTEGER,             -- the scale's weigh number printed on the ticket
       kind        TEXT NOT NULL DEFAULT 'combo' CHECK (kind IN ('combo','truck','other')),  -- truck + trailer, truck alone
       steer_lb    REAL,                -- steer axle (truck front axle)
       drive_lb    REAL,                -- drive axle(s) (truck rear axle)
       trailer_lb  REAL,                -- trailer axle(s)
       gross_lb    REAL,
       truck_name  TEXT,                -- what the plan had selected when the ticket was saved
       trailer_name TEXT,
       plan        TEXT,                -- JSON: the plan's predicted axle loads and ratings at save time
       notes       TEXT,
       ocr_text    TEXT,                -- full text read from the photo (editable)
       image       BLOB,                -- JPEG, downscaled
       image_type  TEXT
     );`,
    // v4: on a reweigh, the ticket number of the full-price weigh it follows
    `ALTER TABLE scale_tickets ADD COLUMN full_ticket_no TEXT;`,
    // v5: coupler (or pin box) height with the trailer level, in; NULL = typical for the type
    `ALTER TABLE saved_trailers ADD COLUMN coupler_h_in REAL;`,
  ];

  let SQL = null;
  let ref = null;
  let user = null;
  let storage = 'memory';
  let persistTimer = 0;

  // ------------------------------------------------------------------ helpers
  const rows = (db, sql, params) => {
    const st = db.prepare(sql);
    try {
      if (params) st.bind(params);
      const out = [];
      while (st.step()) out.push(st.getAsObject());
      return out;
    } finally {
      st.free();
    }
  };
  const scalar = (db, sql, params) => {
    const r = rows(db, sql, params)[0];
    return r ? Object.values(r)[0] : undefined;
  };
  const b64ToBytes = (b64) => {
    const bin = atob(b64);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  };
  const bytesToB64 = (u) => {
    let s = '';
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const scriptBase = (() => {
    const s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/js\/db\.js(\?.*)?$/, '') : '';
  })();
  // Content version of the reference database (set by tools/stamp.mjs) so browsers never pair a new
  // page with a stale cached database, or the reverse.
  const refVersion = (document.currentScript && document.currentScript.dataset.dbVersion) || '';

  // ------------------------------------------------------------------ IndexedDB file store
  function idb() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('IndexedDB unavailable'));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function idbGet(key) {
    const db = await idb();
    return new Promise((resolve, reject) => {
      const r = db.transaction(IDB_STORE).objectStore(IDB_STORE).get(key);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  }
  async function idbPut(key, value) {
    const db = await idb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function loadUserBytes() {
    try {
      const v = await idbGet(USER_FILE);
      storage = 'indexeddb';
      if (v) return new Uint8Array(v);
    } catch (_) {
      storage = 'localstorage';
    }
    try {
      const b = localStorage.getItem(LS_FALLBACK);
      if (b) return b64ToBytes(b);
    } catch (_) {
      if (storage === 'localstorage') storage = 'memory';
    }
    return null;
  }

  async function persistNow() {
    clearTimeout(persistTimer);
    persistTimer = 0;
    if (!user) return;
    const bytes = user.export();
    // sql.js closes open statements on export; foreign keys must be re-enabled per connection.
    user.run('PRAGMA foreign_keys = ON');
    if (storage === 'indexeddb') {
      try {
        await idbPut(USER_FILE, bytes);
        return;
      } catch (_) {
        storage = 'localstorage';
      }
    }
    if (storage === 'localstorage') {
      try {
        localStorage.setItem(LS_FALLBACK, bytesToB64(bytes));
      } catch (_) {
        storage = 'memory';
      }
    }
  }
  const schedulePersist = () => {
    clearTimeout(persistTimer);
    persistTimer = setTimeout(persistNow, 400);
  };
  const flushIfPending = () => {
    if (persistTimer) persistNow();
  };
  addEventListener('pagehide', flushIfPending);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushIfPending();
  });

  // ------------------------------------------------------------------ user database
  function migrate(db) {
    let v = scalar(db, 'PRAGMA user_version');
    while (v < USER_MIGRATIONS.length) {
      db.exec('BEGIN;' + USER_MIGRATIONS[v] + `;PRAGMA user_version = ${v + 1};COMMIT;`);
      v++;
    }
  }

  const ITEM_COLS = { id: 1, name: 1, w: 1, L: 1, W: 1, zone: 1, u: 1, y: 1 };
  const SPLIT_KEYS = { items: 1, check: 1, rck: 1 };

  const UserStore = {
    /** The saved working plan in the shape the app uses, or null if none. */
    loadPlan() {
      const p = rows(user, 'SELECT * FROM plans WHERE id = ?', [ACTIVE_PLAN])[0];
      if (!p) return null;
      let S;
      try {
        S = JSON.parse(p.settings);
      } catch (_) {
        return null;
      }
      S.items = rows(user, 'SELECT * FROM plan_items WHERE plan_id = ? ORDER BY sort_order', [ACTIVE_PLAN]).map((r) => {
        let extra = {};
        try {
          extra = r.extra ? JSON.parse(r.extra) : {};
        } catch (_) {}
        return { ...extra, id: r.item_id, name: r.name, w: r.weight_lb, L: r.length_ft, W: r.width_ft, zone: r.zone, u: r.pos_u, y: r.pos_y };
      });
      S.check = {};
      S.rck = {};
      for (const t of rows(user, 'SELECT checklist, item_key FROM checklist_ticks WHERE plan_id = ?', [ACTIVE_PLAN]))
        (t.checklist === 'gear' ? S.check : S.rck)[t.item_key] = true;
      return S;
    },

    /** Writes the whole plan (settings, items, checklist ticks) in one transaction. */
    savePlan(S) {
      const settings = {};
      for (const k in S) if (!SPLIT_KEYS[k]) settings[k] = S[k];
      user.exec('BEGIN');
      try {
        user.run(
          `INSERT INTO plans (id, name, truck_id, trailer_id, settings) VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET truck_id = excluded.truck_id, trailer_id = excluded.trailer_id,
             settings = excluded.settings, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`,
          [ACTIVE_PLAN, 'Current plan', S.truckP || null, S.trailerP || null, JSON.stringify(settings)]
        );
        user.run('DELETE FROM plan_items WHERE plan_id = ?', [ACTIVE_PLAN]);
        const ins = user.prepare(
          'INSERT INTO plan_items (plan_id, item_id, name, weight_lb, length_ft, width_ft, zone, pos_u, pos_y, extra, sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?)'
        );
        (S.items || []).forEach((it, i) => {
          const extra = {};
          let any = false;
          for (const k in it) if (!ITEM_COLS[k]) { extra[k] = it[k]; any = true; }
          ins.run([ACTIVE_PLAN, it.id, String(it.name ?? ''), +it.w || 0, +it.L || 0, +it.W || 0, it.zone, +it.u || 0, +it.y || 0, any ? JSON.stringify(extra) : null, i]);
        });
        ins.free();
        user.run('DELETE FROM checklist_ticks WHERE plan_id = ?', [ACTIVE_PLAN]);
        const tick = user.prepare('INSERT INTO checklist_ticks (plan_id, checklist, item_key) VALUES (?,?,?)');
        for (const [list, obj] of [['gear', S.check], ['rigging', S.rck]])
          for (const k in obj || {}) if (obj[k]) tick.run([ACTIVE_PLAN, list, k]);
        tick.free();
        user.exec('COMMIT');
      } catch (e) {
        user.exec('ROLLBACK');
        throw e;
      }
      schedulePersist();
    },

    deletePlan() {
      user.run('DELETE FROM plans WHERE id = ?', [ACTIVE_PLAN]);
      schedulePersist();
    },

    /** Saved trailers in the app's trailer shape. */
    loadTrailers() {
      return rows(user, 'SELECT * FROM saved_trailers ORDER BY sort_order').map((r) => ({
        type: r.hitch, len: r.length_ft, wid: r.width_ft, tng: r.tongue_ft, axp: r.axle_pos_ft, axles: r.axles,
        axcap: r.axle_capacity_lb, dry: r.dry_lb, gvwr: r.gvwr_lb, ep: r.empty_tongue_pct, brakes: r.brakes,
        cat: r.category || 'mine', id: r.id, name: r.name, src: 'mine', dh: r.deck_h_in || 0, ih: r.interior_h_in ?? null, cplh: r.coupler_h_in || 0,
      }));
    },

    /** Replaces the saved-trailer list. */
    saveTrailers(list) {
      user.exec('BEGIN');
      try {
        user.run('DELETE FROM saved_trailers');
        const st = user.prepare(
          `INSERT INTO saved_trailers (id, name, category, hitch, length_ft, width_ft, tongue_ft, axle_pos_ft, axles,
             axle_capacity_lb, dry_lb, gvwr_lb, empty_tongue_pct, brakes, sort_order, deck_h_in, interior_h_in, coupler_h_in) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
        );
        list.forEach((t, i) =>
          st.run([String(t.id), String(t.name || 'My trailer'), t.cat || 'mine', ['bp', 'fw', 'gn'].includes(t.type) ? t.type : 'bp',
            +t.len || 0, +t.wid || 0, +t.tng || 0, +t.axp || 0, Math.round(+t.axles || 0), +t.axcap || 0, +t.dry || 0,
            +t.gvwr || 0, +t.ep || 0, t.brakes || 'none', i, +t.dh > 0 ? +t.dh : null, t.ih == null || t.ih === '' ? null : Math.max(0, +t.ih || 0), +t.cplh > 0 ? +t.cplh : null])
        );
        st.free();
        user.exec('COMMIT');
      } catch (e) {
        user.exec('ROLLBACK');
        throw e;
      }
      schedulePersist();
    },

    /** The user database file, for backup. */
    exportFile() {
      const bytes = user.export();
      user.run('PRAGMA foreign_keys = ON');
      return new Blob([bytes], { type: 'application/vnd.sqlite3' });
    },

    /** Replaces the user database with a backup file. Throws if it isn't one. */
    async importFile(buf) {
      const db = new SQL.Database(new Uint8Array(buf));
      try {
        const t = rows(db, "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('plans','plan_items','saved_trailers')");
        if (t.length < 3) throw new Error('not a Tow Rig Planner backup');
        migrate(db);
      } catch (e) {
        db.close();
        throw e;
      }
      user.close();
      user = db;
      user.run('PRAGMA foreign_keys = ON');
      await persistNow();
    },

    /** Scale tickets without their photos, newest weigh first. */
    listTickets() {
      return rows(user, `SELECT id, created_at, weighed_at, location, scale_no, ticket_no, weigh_no, full_ticket_no, kind, steer_lb, drive_lb,
        trailer_lb, gross_lb, truck_name, trailer_name, plan, notes, ocr_text, image IS NOT NULL AS has_image
        FROM scale_tickets ORDER BY created_at DESC, id DESC`).map((r) => ({ ...r, plan: (() => { try { return r.plan ? JSON.parse(r.plan) : null; } catch (_) { return null; } })() }));
    },
    /** A ticket's photo as a Blob, or null. */
    ticketImage(id) {
      const st = user.prepare('SELECT image, image_type FROM scale_tickets WHERE id = ?');
      try {
        st.bind([id]);
        if (!st.step()) return null;
        const [img, type] = st.get();
        return img ? new Blob([img], { type: type || 'image/jpeg' }) : null;
      } finally {
        st.free();
      }
    },
    /** Inserts (no id) or updates a ticket; image is a Uint8Array, or undefined to keep the stored one. Returns the id. */
    saveTicket(t, image, imageType) {
      const f = ['weighed_at', 'location', 'scale_no', 'ticket_no', 'weigh_no', 'full_ticket_no', 'kind', 'steer_lb', 'drive_lb', 'trailer_lb', 'gross_lb', 'truck_name', 'trailer_name', 'plan', 'notes', 'ocr_text'];
      const num = (v) => (v === '' || v == null || !isFinite(+v) ? null : +v);
      const val = (k) => (k.endsWith('_lb') || k === 'weigh_no' ? num(t[k]) : k === 'plan' ? (t.plan ? JSON.stringify(t.plan) : null) : k === 'kind' ? (['combo', 'truck', 'other'].includes(t.kind) ? t.kind : 'other') : t[k] == null ? null : String(t[k]));
      let id = t.id;
      if (id) {
        user.run(`UPDATE scale_tickets SET ${f.map((k) => k + ' = ?').join(', ')} WHERE id = ?`, [...f.map(val), id]);
        if (image !== undefined) user.run('UPDATE scale_tickets SET image = ?, image_type = ? WHERE id = ?', [image, imageType || 'image/jpeg', id]);
      } else {
        user.run(`INSERT INTO scale_tickets (${f.join(', ')}, image, image_type) VALUES (${f.map(() => '?').join(', ')}, ?, ?)`, [...f.map(val), image || null, image ? imageType || 'image/jpeg' : null]);
        id = scalar(user, 'SELECT last_insert_rowid()');
      }
      schedulePersist();
      return id;
    },
    deleteTicket(id) {
      user.run('DELETE FROM scale_tickets WHERE id = ?', [id]);
      schedulePersist();
    },

    flush: persistNow,
    get storage() {
      return storage;
    },
  };

  // Moves data from the pre-database version (JSON in localStorage) into the user database.
  function importLegacy() {
    let plan = null;
    let trailers = null;
    try {
      plan = JSON.parse(localStorage.getItem(LEGACY_PLAN_KEY) || 'null');
      trailers = JSON.parse(localStorage.getItem(LEGACY_TRAILERS_KEY) || 'null');
    } catch (_) {}
    if (Array.isArray(trailers) && trailers.length) UserStore.saveTrailers(trailers);
    if (plan && plan.truck && Array.isArray(plan.items)) UserStore.savePlan(plan);
  }

  // ------------------------------------------------------------------ reference library
  // Reads the reference tables into the in-memory shapes the planner's calculations use.
  function buildLibrary() {
    const L = {};
    const cats = rows(ref, 'SELECT * FROM vehicle_categories ORDER BY sort_order');
    L.CATS = Object.fromEntries(cats.map((c) => [c.code, c.label]));
    L.OPEN = new Set(cats.filter((c) => c.body === 'open').map((c) => c.code));
    L.ENCL = new Set(cats.filter((c) => c.body === 'enclosed').map((c) => c.code));
    L.SRC = Object.fromEntries(rows(ref, "SELECT code, label FROM data_sources WHERE code IN ('chart','spec','approx')").map((s) => [s.code, s.label]));

    const est = {};
    for (const e of rows(ref, 'SELECT truck_id, field FROM truck_estimated_fields')) (est[e.truck_id] = est[e.truck_id] || []).push(e.field);
    L.TDB = rows(ref, 'SELECT * FROM trucks ORDER BY sort_order').map((t) => {
      const o = {
        id: t.id, cat: t.category, model: t.model, trim: t.trim, eng: t.engine, name: `${t.model} ${t.trim}, ${t.engine}`,
        curb: t.curb_lb, gvwr: t.gvwr_lb, gcwr: t.gcwr_lb, tow: t.tow_lb, fw: t.fifth_wheel_tow_lb, fawr: t.front_axle_rating_lb,
        rawr: t.rear_axle_rating_lb, wb: t.wheelbase_in, bed: t.bed_ft, drw: !!t.dually, src: t.source, tw: t.tongue_lb,
        fp: t.front_pct, oh: t.rear_overhang_in,
        bedw: t.bed_width_in || 0, wellw: t.wheelwell_in || 0, bodyw: t.body_width_in || 0, cabb: t.cab_back_in || 0, coe: !!t.cab_over,
        ht: t.height_in || 0, floorh: t.floor_in || 0, cargoh: t.cargo_h_in || 0, hitchh: t.ball_h_in || 0, sag: t.hitch_sag_in || 0,
      };
      if (t.box_body) o.box = 1;
      o.cls = t.gvwr_class;
      o.est = est[t.id] || [];
      return o;
    });

    L.TCATS = Object.fromEntries(rows(ref, 'SELECT code, label FROM trailer_categories ORDER BY sort_order').map((c) => [c.code, c.label]));
    // Library trailers imported from data/trailer-library.xlsx carry their source page and estimated fields.
    // Both tables are optional so an older cached database still loads.
    const has = new Set(rows(ref, "SELECT name FROM sqlite_master WHERE type='table'").map((t) => t.name));
    const TKEY = { length_ft: 'len', width_ft: 'wid', axles: 'axles', axle_capacity_lb: 'axcap', dry_lb: 'dry', gvwr_lb: 'gvwr',
      brakes: 'brakes', tongue_ft: 'tng', axle_pos_ft: 'axp', empty_tongue_pct: 'ep', deck_h_in: 'dh', interior_h_in: 'ih', coupler_h_in: 'cplh' };
    const trEst = {}, trRef = {};
    if (has.has('trailer_estimated_fields')) for (const e of rows(ref, 'SELECT trailer_id, field FROM trailer_estimated_fields')) (trEst[e.trailer_id] = trEst[e.trailer_id] || []).push(TKEY[e.field] || e.field);
    if (has.has('trailer_details')) for (const d of rows(ref, 'SELECT * FROM trailer_details')) trRef[d.trailer_id] = d;
    L.TR = rows(ref, 'SELECT * FROM trailers ORDER BY sort_order').map((r) => {
      const o = {
        id: r.id, cat: r.category, name: r.name, type: r.hitch, len: r.length_ft, wid: r.width_ft, axles: r.axles,
        axcap: r.axle_capacity_lb, dry: r.dry_lb, gvwr: r.gvwr_lb, brakes: r.brakes, src: r.source, tng: r.tongue_ft,
        axp: r.axle_pos_ft, ep: r.empty_tongue_pct, dh: r.deck_h_in || 0, ih: r.interior_h_in || 0, cplh: r.coupler_h_in || 0,
      };
      if (trEst[r.id]) o.est = trEst[r.id];
      const d = trRef[r.id];
      if (d) { o.brand = d.brand; o.url = d.source_url; o.basis = d.data_basis; o.checked = d.checked; }
      return o;
    });

    L.ITEMS = rows(ref, 'SELECT name, weight_lb, length_ft, width_ft FROM cargo_items ORDER BY sort_order').map((x) => [x.name, x.weight_lb, x.length_ft, x.width_ft]);
    L.MATS = rows(ref, 'SELECT * FROM bulk_materials ORDER BY sort_order').map((m) => [m.name, m.dry_lb_per_yd3, m.typical_lb_per_yd3, m.wet_lb_per_yd3]);

    const checklist = (code) => {
      // i.* rather than named columns so an older cached database (no needs_trailer) still loads
      const items = rows(ref, `SELECT i.* FROM checklist_items i JOIN checklist_sections s ON s.id = i.section_id
                               WHERE s.checklist = ? ORDER BY s.sort_order, i.sort_order`, [code]);
      return rows(ref, 'SELECT id, title FROM checklist_sections WHERE checklist = ? ORDER BY sort_order', [code]).map((s) => {
        const mine = items.filter((i) => i.section_id === s.id);
        return [s.title, mine.map((i) => i.text), mine.map((i) => !!i.needs_trailer)];  // [title, items, towing-only flags]
      });
    };
    L.CHECK = checklist('gear');
    L.RCHECK = checklist('rigging');

    const states = rows(ref, 'SELECT * FROM states ORDER BY sort_order');
    L.NAMES = {}; L.SPD = {}; L.NOTE = {}; L.HUB = {}; L.LAW = {};
    for (const s of states) {
      L.NAMES[s.code] = s.name;
      if (s.speed_note) L.SPD[s.code] = s.speed_note;
      if (s.note) L.NOTE[s.code] = s.note;
      if (s.hub_lat != null) L.HUB[s.code] = [s.hub_lat, s.hub_lng];
      const law = { all: s.brake_lb ?? undefined, basis: s.brake_basis, rule: s.brake_rule };
      if (s.rv_brake_lb != null) law.rv = s.rv_brake_lb;
      if (s.brake_text) law.txt = s.brake_text;
      L.LAW[s.code] = law;
    }
    L.ADJ = {};
    for (const b of rows(ref, 'SELECT state_code, neighbor_code FROM state_borders ORDER BY state_code, sort_order'))
      (L.ADJ[b.state_code] = L.ADJ[b.state_code] || []).push(b.neighbor_code);
    L.CITIES = rows(ref, 'SELECT name, state_code, lat, lng FROM cities ORDER BY sort_order').map((c) => ({
      label: `${c.name}, ${c.state_code}`, st: c.state_code, lat: c.lat, lon: c.lng,
    }));

    const put = (o, k, v) => { if (v != null) o[k] = v; };
    L.RK = rows(ref, `SELECT v.*, p.name AS provider FROM rental_vehicles v JOIN rental_providers p ON p.id = v.provider_id ORDER BY v.sort_order`).map((r) => {
      const o = { id: r.id, prov: r.provider, name: r.name, tow: r.tow_lb, load: r.payload_lb, day: r.day_rate };
      put(o, 'h75', r.first_75_min);
      o.mi = r.per_mile;
      put(o, 'free', r.free_miles);
      put(o, 'towFee', r.tow_fee);
      o.ow = !!r.one_way;
      put(o, 'tows', r.tows);
      put(o, 'lib', r.truck_id);
      put(o, 'url', r.url);
      put(o, 'note', r.note);
      return o;
    });
    L.RR = rows(ref, `SELECT t.*, p.name AS provider FROM rental_trailers t JOIN rental_providers p ON p.id = t.provider_id ORDER BY t.sort_order`).map((r) => {
      const o = { id: r.id, prov: r.provider, name: r.name, kind: r.kind, len: r.length_ft, wid: r.width_ft, empty: r.empty_lb, load: r.payload_lb };
      put(o, 'half', r.half_day_rate);
      o.day = r.day_rate;
      put(o, 'week', r.week_rate);
      if (r.one_way) o.ow = true;
      if (r.local_yard) o.local = 1;
      if (r.peer_to_peer) o.rv = 1;
      if (r.price_estimated) o.est = 1;
      put(o, 'with', r.rent_with);
      put(o, 'lib', r.trailer_id);
      put(o, 'url', r.url);
      put(o, 'url2', r.url2);
      put(o, 'note', r.note);
      return o;
    });

    L.STR = Object.fromEntries(rows(ref, 'SELECT * FROM tiedown_types ORDER BY sort_order').map((s) => [s.code, [s.name, s.wll_lb, s.break_lb, s.dot_default_lb]]));

    L.INFO = Object.fromEntries(rows(ref, 'SELECT key, value FROM db_info').map((r) => [r.key, r.value]));
    L.INFO.trucks = L.TDB.length;
    L.INFO.trailers = L.TR.length;
    return L;
  }

  // ------------------------------------------------------------------ open
  async function fetchBytes(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
    return new Uint8Array(await r.arrayBuffer());
  }

  async function open() {
    if (ref) return TowDB;
    const embed = window.TOWDB_EMBED; // set by the offline build
    if (typeof initSqlJs !== 'function') throw new Error('sql.js did not load');
    SQL = await initSqlJs(
      embed ? { wasmBinary: b64ToBytes(embed.wasm) } : { locateFile: (f) => scriptBase + 'vendor/sql.js/' + f }
    );
    const [refBytes, userBytes] = await Promise.all([
      embed ? b64ToBytes(embed.db) : fetchBytes(scriptBase + 'data/towplanner.sqlite' + (refVersion ? '?v=' + refVersion : '')),
      loadUserBytes(),
    ]);
    ref = new SQL.Database(refBytes);
    TowDB.library = buildLibrary();

    let fresh = !userBytes;
    try {
      user = new SQL.Database(userBytes || undefined);
      migrate(user);
    } catch (e) {
      console.error('User database unreadable; starting a new one', e);
      user = new SQL.Database();
      migrate(user);
      fresh = true;
    }
    user.run('PRAGMA foreign_keys = ON');
    if (fresh) importLegacy();
    return TowDB;
  }

  const TowDB = {
    open,
    user: UserStore,
    library: null,
    /** Run a read-only query against the reference database (handy from the console). */
    query: (sql, params) => rows(ref, sql, params),
  };
  window.TowDB = TowDB;
})();
