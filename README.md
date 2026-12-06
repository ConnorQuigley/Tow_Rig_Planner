# Tow Rig Planner

A single-page web app for planning a tow: pick a truck and trailer, drag cargo around a top-down plan, and see tongue weight, axle loads and every rating update as you go. It also plans the route, the tie-downs, the rental and the paperwork.

No account and no backend. The app is a static site: the vehicle library lives in a SQLite database that runs in the browser (via [sql.js](https://sql.js.org)), and your plans are saved in a second SQLite database on your device.

## Run it

| Option | How |
|---|---|
| **Online (GitHub Pages)** | Settings → Pages → Deploy from branch → `main` / root. The app is then at `https://connorquigley.github.io/Tow_Rig_Planner/`. Works on phones. |
| **Offline** | Download [`offline/tow-rig-planner-offline.html`](offline/tow-rig-planner-offline.html) and double-click it. Everything is built in (database, SQLite engine, PDF library), so it works with no internet. |
| **Local development** | `npm start`, then open http://localhost:8080. Needs Node 22.5 or newer; there are no npm dependencies. |

Opening `index.html` straight from disk won't work: browsers block loading the database file from a `file://` page. Use `npm start` or the offline file.

On a phone, open the hosted link in Safari or Chrome. File previewers (iPhone Files, most Android viewers) show HTML without running it, so the lists come up empty.

## Features

- **Truck and trailer database**: 231 tow vehicles (compact crossovers to Class 7 commercial, 1990 on, tagged by GVWR class) and 63 trailers (utility, dump, enclosed, car hauler, travel trailers, horse and stock, boat, fifth wheel, gooseneck). Custom numbers for anything not listed.
- **Interactive load plan**: drag items on the trailer, in the bed or in the cab. Live tongue weight, steer and drive axle loads, trailer axles, GVWR, payload, GCWR and hitch rating, each with an explanation. Auto-balance, un-overlap and exact X/Y placement callouts.
- **Bulk materials**: convert cubic yards of loam, stone, mulch, sand and more to weight (dry, typical, wet) and see how many yards the rig can carry.
- **Finders**: suggest the truck or the trailer that best fits the load.
- **Route planner**: states crossed, distance and time, with the trailer brake threshold and other towing rules for each state.
- **Rental calculator**: matches the setup to U-Haul, Penske, Home Depot and others, with day counts, price estimates and pickup/drop-off links from the route.
- **Rigging and tie-downs**: strap or chain count, size and rating per item, positions on the plan, and tarp sizing for loose loads, based on FMCSA 49 CFR 393.100–393.136 and WSTDA T-1. Separate rules for open and enclosed trailers, vehicles, heavy equipment and live animals.
- **Checklists**: gear checks and rigging checks, saved as you tick them.
- **PDF report**: load plan, ratings, warnings, rigging plan, checklists and state laws, named by document ID and date.
- **Saved trailers**: save custom trailers, reuse them, and export or import them as JSON to move between browsers.

## Repository layout

```
index.html                     Page markup
css/styles.css                 Styles
js/db.js                       Database layer: loads SQLite, reads the library, saves your plans
js/app.js                      Planner logic (calculations, load plan, rigging, route, rentals, PDF)
js/plan3d.js                   3D load plan (three.js scene, orbit camera, drag-to-place cargo)
js/tickets.js                  Scale tickets: photo capture, on-device text reading (Tesseract.js), ticket catalog and comparisons
db/schema.sql                  Reference database schema (tables, keys, constraints, views)
db/seed.sql                    Reference data: edit this to add or fix trucks, trailers, laws, etc.
db/seed_dimensions.sql         Bed / cargo widths, wheel-well widths, body widths and cab position per vehicle
db/seed_heights.sql            Overall height, load-floor height and bed depth / cargo interior height per vehicle; deck and interior / side height per trailer
db/seed_trailers_expanded.sql  941 more trailers from manufacturer pages (brand, model, source page, date checked), with each estimated figure listed in trailer_estimated_fields
data/towplanner.sqlite         Built reference database (generated from db/, committed for hosting)
data/tow-rig-planner-database.xlsx  Spreadsheet read-out of the library (not used by the app)
offline/tow-rig-planner-offline.html  Single-file offline build (generated)
tools/build-db.mjs             Builds data/towplanner.sqlite and checks foreign keys and sanity rules
tools/build-offline.mjs        Builds the offline file with everything inlined
tools/stamp.mjs                Adds content-hash version tags to the asset links in index.html
tools/serve.mjs                Local static server
vendor/                        sql.js 1.10.3, jsPDF 2.5.1 and three.js r159 and Tesseract.js 5.1.1 with its English model (with their licenses); three.js and Tesseract load only when first used
```

## Database

**Reference database** (`data/towplanner.sqlite`, read-only in the app):

| Table | Holds |
|---|---|
| `vehicle_categories`, `trucks`, `truck_estimated_fields` | 231 tow vehicles; which figures are estimates |
| `trailer_categories`, `trailers` | 63 trailers |
| `cargo_items`, `bulk_materials` | Cargo presets and loose-material densities |
| `states`, `state_borders`, `cities` | Brake thresholds, speed notes, statutes, routing graph |
| `rental_providers`, `rental_vehicles`, `rental_trailers` | Rental fleets, linked to the truck and trailer libraries |
| `tiedown_types` | Strap and chain ratings |
| `checklists`, `checklist_sections`, `checklist_items` | Gear and rigging checklists |
| `data_sources`, `db_info` | Source labels and data version |

Views `v_trucks` and `v_trailers` join in category labels and derived values. Try it from the browser console: `TowDB.query('SELECT full_name, tow_lb FROM v_trucks ORDER BY tow_lb DESC LIMIT 5')`.

**User database** (created on each device, saved in IndexedDB): `plans`, `plan_items`, `checklist_ticks`, `saved_trailers` and `scale_tickets` (ticket figures, the text read from the photo and the photo itself). Its schema and migrations are in `js/db.js`. The footer has **Back up my data** (downloads a `.sqlite` file) and **Restore from backup**. Data saved by the earlier version of the app (browser local storage) is imported automatically the first time.

### Changing the data

1. Edit `db/seed.sql`, `db/seed_dimensions.sql`, `db/seed_heights.sql`, `db/seed_trailers_expanded.sql` (or `db/schema.sql`).
2. `npm run build` rebuilds `data/towplanner.sqlite` (with foreign-key and sanity checks), stamps version tags on the CSS, JS and database links in `index.html` so browsers don't mix new and cached files, and rebuilds the offline file. After editing only `css/` or `js/`, run `npm run stamp && npm run build:offline`.
3. Commit the `db/` changes together with the rebuilt files.

## Data and accuracy

Vehicle and trailer figures come from manufacturer towing guides, published spec sheets and class-typical values; each entry is labeled with its source, and estimated fields are marked in the app and in the spreadsheet. Rental prices are estimates. State laws change, so confirm anything critical with the state.

This is a planning aid, not a certification. Always check the door-jamb and VIN-plate ratings on your own truck and trailer, and weigh the loaded rig at a scale before a heavy trip.
