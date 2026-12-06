-- Tow Rig Planner reference database (SQLite)
-- Built into data/towplanner.sqlite by `npm run build:db`.
-- Every weight is in pounds, every length in feet unless the column says _in (inches).

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------- metadata
CREATE TABLE db_info (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE data_sources (
  code  TEXT PRIMARY KEY,           -- chart, spec, approx, rental, typical, maker
  label TEXT NOT NULL
);

-- ---------------------------------------------------------------- tow vehicles
CREATE TABLE vehicle_categories (
  code              TEXT PRIMARY KEY,
  label             TEXT NOT NULL,
  body              TEXT NOT NULL CHECK (body IN ('open','enclosed')),  -- open bed or enclosed cargo area
  front_pct_default REAL NOT NULL,  -- typical share of curb weight on the steer axle, %
  front_axle_share  REAL NOT NULL,  -- typical FAWR as a share of GVWR (used to derive estimates)
  rear_axle_share   REAL NOT NULL,  -- typical RAWR as a share of GVWR
  sort_order        INTEGER NOT NULL
);

CREATE TABLE trucks (
  id          TEXT PRIMARY KEY,
  category    TEXT NOT NULL REFERENCES vehicle_categories(code),
  model       TEXT NOT NULL,
  trim        TEXT NOT NULL,
  engine      TEXT NOT NULL,
  curb_lb     INTEGER NOT NULL,
  gvwr_lb     INTEGER NOT NULL,
  gcwr_lb     INTEGER NOT NULL,
  tow_lb      INTEGER NOT NULL,     -- max conventional (bumper-pull) tow rating
  fifth_wheel_tow_lb INTEGER NOT NULL DEFAULT 0,
  tongue_lb   INTEGER NOT NULL,     -- max hitch / tongue weight
  front_axle_rating_lb INTEGER NOT NULL,
  rear_axle_rating_lb  INTEGER NOT NULL,
  wheelbase_in REAL NOT NULL,
  bed_ft      REAL NOT NULL,        -- bed or cargo-floor length
  rear_overhang_in REAL NOT NULL,   -- rear axle to hitch ball
  front_pct   REAL NOT NULL,        -- share of curb weight on the steer axle, %
  dually      INTEGER NOT NULL DEFAULT 0 CHECK (dually IN (0,1)),
  box_body    INTEGER NOT NULL DEFAULT 0 CHECK (box_body IN (0,1)),
  bed_width_in  REAL NOT NULL DEFAULT 0,  -- bed / cargo floor width, wall to wall
  wheelwell_in  REAL NOT NULL DEFAULT 0,  -- width between the wheel wells (= bed width on a flat floor)
  body_width_in REAL NOT NULL DEFAULT 0,  -- body or cab width without mirrors (drawing scale)
  cab_back_in   REAL,                     -- front axle to back of cab (box trucks and chassis cabs)
  cab_over      INTEGER NOT NULL DEFAULT 0 CHECK (cab_over IN (0,1)),  -- cab sits over the engine (no hood)
  height_in     REAL NOT NULL DEFAULT 0,  -- overall unladen height (top of the box on box trucks)
  floor_in      REAL NOT NULL DEFAULT 0,  -- load floor above the ground (bed, cargo floor, box or flatbed deck)
  cargo_h_in    REAL NOT NULL DEFAULT 0,  -- bed depth (pickups), cargo / box interior height; 0 = open flatbed
  ball_h_in     REAL NOT NULL DEFAULT 0,  -- unloaded, level ground: top of a 2-5/16 in ball on a flat (0 rise/drop) ball mount
  hitch_sag_in  REAL NOT NULL DEFAULT 0,  -- how far the hitch drops per 1,000 lb of tongue weight, no weight distribution
  gvwr_class  TEXT NOT NULL,        -- FHWA class: 1, 2a, 2b, 3 ... 8
  source      TEXT NOT NULL REFERENCES data_sources(code),
  sort_order  INTEGER NOT NULL
);
CREATE INDEX trucks_category ON trucks(category);

-- Which figures on a truck are estimates rather than published specs.
CREATE TABLE truck_estimated_fields (
  truck_id TEXT NOT NULL REFERENCES trucks(id) ON DELETE CASCADE,
  field    TEXT NOT NULL CHECK (field IN ('curb','gvwr','gcwr','tow','fw','tw','fawr','rawr','wb','bed','oh','fp','bedw','wellw','ht','floorh','cargoh','hitchh','sag')),
  PRIMARY KEY (truck_id, field)
);

-- ---------------------------------------------------------------- trailers
CREATE TABLE trailer_categories (
  code       TEXT PRIMARY KEY,
  label      TEXT NOT NULL,
  empty_tongue_pct_default REAL NOT NULL,
  sort_order INTEGER NOT NULL
);

CREATE TABLE trailers (
  id          TEXT PRIMARY KEY,
  category    TEXT NOT NULL REFERENCES trailer_categories(code),
  name        TEXT NOT NULL,
  hitch       TEXT NOT NULL CHECK (hitch IN ('bp','fw','gn')),   -- bumper pull, fifth wheel, gooseneck
  length_ft   REAL NOT NULL,        -- deck or box length
  width_ft    REAL NOT NULL,
  axles       INTEGER NOT NULL,
  axle_capacity_lb INTEGER NOT NULL, -- per axle
  dry_lb      INTEGER NOT NULL,
  gvwr_lb     INTEGER NOT NULL,
  brakes      TEXT NOT NULL CHECK (brakes IN ('none','electric','surge','eoh')),
  tongue_ft   REAL NOT NULL,        -- coupler to front of box (negative = fifth-wheel overhang)
  axle_pos_ft REAL NOT NULL,        -- front of box to axle center
  empty_tongue_pct REAL NOT NULL,   -- empty trailer weight carried on the tongue, %
  deck_h_in   REAL NOT NULL DEFAULT 0,  -- deck / floor above the ground
  interior_h_in REAL NOT NULL DEFAULT 0, -- enclosed interior height, or side height of an open trailer; 0 = flat deck
  coupler_h_in REAL NOT NULL DEFAULT 0,  -- trailer level: ground to the top of the ball in the coupler (bumper pull, gooseneck) or to the bottom of the pin plate (fifth wheel)
  source      TEXT NOT NULL REFERENCES data_sources(code),
  sort_order  INTEGER NOT NULL
);
CREATE INDEX trailers_category ON trailers(category);

-- Where each library trailer's figures came from (rows imported from data/trailer-library.xlsx).
CREATE TABLE trailer_details (
  trailer_id   TEXT PRIMARY KEY REFERENCES trailers(id) ON DELETE CASCADE,
  brand        TEXT NOT NULL,
  model        TEXT NOT NULL,
  data_basis   TEXT NOT NULL,       -- how the numbers were obtained
  source_url   TEXT NOT NULL,
  notes        TEXT NOT NULL DEFAULT '',
  checked      TEXT NOT NULL        -- date the source page was read (YYYY-MM-DD)
);

-- Which figures on a trailer are estimates rather than published specs.
CREATE TABLE trailer_estimated_fields (
  trailer_id TEXT NOT NULL REFERENCES trailers(id) ON DELETE CASCADE,
  field      TEXT NOT NULL CHECK (field IN ('length_ft','width_ft','axles','axle_capacity_lb','dry_lb','gvwr_lb','brakes','tongue_ft','axle_pos_ft','empty_tongue_pct','deck_h_in','interior_h_in','coupler_h_in')),
  PRIMARY KEY (trailer_id, field)
);

-- ---------------------------------------------------------------- cargo
CREATE TABLE cargo_items (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE,
  weight_lb  INTEGER NOT NULL,
  length_ft  REAL NOT NULL,
  width_ft   REAL NOT NULL,
  sort_order INTEGER NOT NULL
);

CREATE TABLE bulk_materials (
  id          INTEGER PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,
  dry_lb_per_yd3     INTEGER NOT NULL,
  typical_lb_per_yd3 INTEGER NOT NULL,
  wet_lb_per_yd3     INTEGER NOT NULL,
  sort_order  INTEGER NOT NULL
);

-- ---------------------------------------------------------------- states and routing
CREATE TABLE states (
  code        TEXT PRIMARY KEY CHECK (length(code) = 2),
  name        TEXT NOT NULL UNIQUE,
  brake_lb    INTEGER,              -- trailer weight that requires brakes (NULL = performance rule only)
  rv_brake_lb INTEGER,              -- lower threshold for travel/camp trailers, where one applies
  brake_basis TEXT NOT NULL DEFAULT 'gross' CHECK (brake_basis IN ('gross','unladen')),
  brake_rule  TEXT NOT NULL DEFAULT 'std',  -- std, nh, pa, mo, perf: special rules handled in code
  brake_text  TEXT,                 -- plain-language summary when the rule is not a single number
  speed_note  TEXT,                 -- reduced towing speed limit, if any
  note        TEXT,                 -- statute reference or exemption
  hub_lat     REAL,                 -- routing hub (NULL for AK and HI: not routable)
  hub_lng     REAL,
  sort_order  INTEGER NOT NULL
);

CREATE TABLE state_borders (
  state_code    TEXT NOT NULL REFERENCES states(code),
  neighbor_code TEXT NOT NULL REFERENCES states(code),
  sort_order    INTEGER NOT NULL,
  PRIMARY KEY (state_code, neighbor_code)
);

CREATE TABLE cities (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  state_code TEXT NOT NULL REFERENCES states(code),
  lat        REAL NOT NULL,
  lng        REAL NOT NULL,
  sort_order INTEGER NOT NULL,
  UNIQUE (name, state_code)
);

-- ---------------------------------------------------------------- rentals
CREATE TABLE rental_providers (
  id   INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE rental_vehicles (
  id            TEXT PRIMARY KEY,
  provider_id   INTEGER NOT NULL REFERENCES rental_providers(id),
  name          TEXT NOT NULL,
  tow_lb        INTEGER NOT NULL,   -- 0 = cannot tow
  payload_lb    INTEGER NOT NULL,
  day_rate      REAL NOT NULL,
  per_mile      REAL NOT NULL,
  free_miles    INTEGER,            -- miles per day included
  tow_fee       REAL,               -- towing package fee per day
  first_75_min  REAL,               -- short-rental price (first 75 minutes)
  one_way       INTEGER NOT NULL DEFAULT 0 CHECK (one_way IN (0,1)),
  tows          TEXT,               -- which trailers it may tow: uhaul, any, hd, penske, budget
  truck_id      TEXT REFERENCES trucks(id),   -- matching entry in the truck library
  url           TEXT,
  note          TEXT,
  sort_order    INTEGER NOT NULL
);

CREATE TABLE rental_trailers (
  id            TEXT PRIMARY KEY,
  provider_id   INTEGER NOT NULL REFERENCES rental_providers(id),
  name          TEXT NOT NULL,
  kind          TEXT NOT NULL CHECK (kind IN ('enc','util','dump','car','equip','rv','rvfw','boat','dolly')),
  length_ft     REAL NOT NULL,
  width_ft      REAL NOT NULL,
  empty_lb      INTEGER NOT NULL,
  payload_lb    INTEGER NOT NULL,
  half_day_rate REAL,
  day_rate      REAL NOT NULL,
  week_rate     REAL,
  one_way       INTEGER NOT NULL DEFAULT 0 CHECK (one_way IN (0,1)),
  local_yard    INTEGER NOT NULL DEFAULT 0 CHECK (local_yard IN (0,1)),
  peer_to_peer  INTEGER NOT NULL DEFAULT 0 CHECK (peer_to_peer IN (0,1)),  -- RV rented from a private owner
  price_estimated INTEGER NOT NULL DEFAULT 0 CHECK (price_estimated IN (0,1)),
  rent_with     TEXT,               -- must be rented with this provider's truck
  trailer_id    TEXT REFERENCES trailers(id),  -- matching entry in the trailer library
  url           TEXT,
  url2          TEXT,
  note          TEXT,
  sort_order    INTEGER NOT NULL
);

-- ---------------------------------------------------------------- rigging
CREATE TABLE tiedown_types (
  code           TEXT PRIMARY KEY,
  name           TEXT NOT NULL,
  wll_lb         INTEGER NOT NULL,  -- working load limit when tagged
  break_lb       INTEGER NOT NULL,  -- 0 = not published
  dot_default_lb INTEGER NOT NULL,  -- 49 CFR 393.108 default when untagged (0 = none)
  is_chain       INTEGER NOT NULL CHECK (is_chain IN (0,1)),
  sort_order     INTEGER NOT NULL
);

-- ---------------------------------------------------------------- checklists
CREATE TABLE checklists (
  code  TEXT PRIMARY KEY,           -- gear, rigging
  title TEXT NOT NULL
);

CREATE TABLE checklist_sections (
  id         INTEGER PRIMARY KEY,
  checklist  TEXT NOT NULL REFERENCES checklists(code),
  title      TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  UNIQUE (checklist, sort_order)
);

CREATE TABLE checklist_items (
  id         INTEGER PRIMARY KEY,
  section_id INTEGER NOT NULL REFERENCES checklist_sections(id) ON DELETE CASCADE,
  text       TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  needs_trailer INTEGER NOT NULL DEFAULT 0 CHECK (needs_trailer IN (0,1)),  -- hidden when not towing
  UNIQUE (section_id, sort_order)
);

-- ---------------------------------------------------------------- views
CREATE VIEW v_trucks AS
SELECT t.*, c.label AS category_label, c.body,
       t.model || ' ' || t.trim || ', ' || t.engine AS full_name,
       (SELECT group_concat(field, ' ') FROM truck_estimated_fields e WHERE e.truck_id = t.id) AS estimated_fields
FROM trucks t JOIN vehicle_categories c ON c.code = t.category;

CREATE VIEW v_trailers AS
SELECT r.*, c.label AS category_label, r.gvwr_lb - r.dry_lb AS payload_lb
FROM trailers r JOIN trailer_categories c ON c.code = r.category;
