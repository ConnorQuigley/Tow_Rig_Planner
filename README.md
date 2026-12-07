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

**Tests.** `npm test` runs the unit tests for the weight and rating maths (tongue weight, axle loads, payload, GVWR, GCWR, hitch and tow ratings, weight distribution, trailer level) with Node's built-in test runner. GitHub Actions runs the tests and `npm run build` on every pull request and push to `main`, and fails if the build changes any committed file.

On a phone, open the hosted link in Safari or Chrome. File previewers (iPhone Files, most Android viewers) show HTML without running it, so the lists come up empty.

## Features

- **Truck and trailer database**: 231 tow vehicles (compact crossovers to Class 7 commercial, 1990 on, tagged by GVWR class) and about 1,000 trailers: 63 typical and rental trailers plus 941 real models from 18 makers (Big Tex, PJ, Load Trail, Diamond C, Carry-On, KZ, Grand Design, Jayco, Forest River, Featherlite, EZ Loader, MasterCraft and others), each linked to the maker page its figures came from. Custom numbers for anything not listed.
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
js/app/                        Planner logic, one file per area (edit these, not js/app.js):
  01-boot.js                     Start-up: opens the database, small helpers
  02-library-and-state.js        Reference library, truck/trailer defaults, the saved plan
  03-calculations.js             Geometry, axle weights, hitch height and trailer level, checks, packing
  04-load-plan.js                Plan view, dragging, 3D view switch, selected item
  05-ticket-and-setup.js         Weight ticket, truck/trailer pickers and forms, level gauge
  06-finders.js                  Ideal-setup finders
  07-route-and-laws.js           Route planning and state towing laws
  08-rentals.js                  Rental options and prices
  09-rigging-and-checklist.js    Tie-downs, rigging and checklists
  10-report-pdf.js               PDF report, text report, load sheet
  11-bulk-loads.js               Loose loads (gravel, mulch, ...)
  12-render.js                   Refreshing every section, init()
  13-my-trailers.js              Saved trailers
  14-panels-and-startup.js       Reset, footer, collapsible sections and drawers, start-up
js/app.js                      Generated: the js/app/ files joined in order (npm run build:app)
js/plan3d.js                   3D load plan (three.js scene, orbit camera, drag-to-place cargo)
js/tickets.js                  Scale tickets: photo capture, on-device text reading (Tesseract.js), ticket catalog and comparisons
js/tour.js                     Guided tour: step-by-step walkthrough (Take the tour button; offered once to new visitors)
db/schema.sql                  Reference database schema (tables, keys, constraints, views)
db/seed.sql                    Reference data: edit this to add or fix trucks, trailers, laws, etc.
db/seed_dimensions.sql         Bed / cargo widths, wheel-well widths, body widths and cab position per vehicle
db/seed_heights.sql            Overall height, load-floor height and bed depth / cargo interior height per vehicle; deck and interior / side height per trailer
db/seed_hitch.sql              Unloaded ball height and hitch drop per 1,000 lb for every vehicle; level coupler height for the hand-written trailers
db/seed_trailers.sql           Trailer library (generated from data/trailer-library.xlsx; don't edit by hand)
data/trailer-library.xlsx      Trailer library workbook: edit this to add or fix real trailer models
data/towplanner.sqlite         Built reference database (generated from db/, committed for hosting)
data/tow-rig-planner-database.xlsx  Spreadsheet read-out of the library (not used by the app)
offline/tow-rig-planner-offline.html  Single-file offline build (generated)
tools/build-db.mjs             Builds data/towplanner.sqlite and checks foreign keys and sanity rules
tools/import-trailers.mjs      Converts data/trailer-library.xlsx into db/seed_trailers.sql (no npm dependencies)
tools/build-offline.mjs        Builds the offline file with everything inlined
tools/stamp.mjs                Adds content-hash version tags to the asset links in index.html
tools/serve.mjs                Local static server
test/                          Unit tests (npm test); load-calculations.mjs runs js/app/03-calculations.js in a Node sandbox
.github/workflows/ci.yml       Runs the tests and the build on pull requests and pushes to main
img/brand/                     Logos and app icons (see Branding below)
manifest.webmanifest           Web-app manifest: name and icons for Android / installed-app home screens
vendor/                        sql.js 1.10.3, jsPDF 2.5.1 and three.js r159 and Tesseract.js 5.1.1 with its English model (with their licenses); three.js and Tesseract load only when first used
```

## Database

**Reference database** (`data/towplanner.sqlite`, read-only in the app):

| Table | Holds |
|---|---|
| `vehicle_categories`, `trucks`, `truck_estimated_fields` | 231 tow vehicles; which figures are estimates |
| `trailer_categories`, `trailers` | About 1,000 trailers (63 hand-written, the rest from the trailer library) |
| `trailer_details`, `trailer_estimated_fields` | Brand, model, source page and date checked for library trailers; which of their figures are estimates |
| `cargo_items`, `bulk_materials` | Cargo presets and loose-material densities |
| `states`, `state_borders`, `cities` | Brake thresholds, speed notes, statutes, routing graph |
| `rental_providers`, `rental_vehicles`, `rental_trailers` | Rental fleets, linked to the truck and trailer libraries |
| `tiedown_types` | Strap and chain ratings |
| `checklists`, `checklist_sections`, `checklist_items` | Gear and rigging checklists |
| `data_sources`, `db_info` | Source labels and data version |

Views `v_trucks` and `v_trailers` join in category labels and derived values. Try it from the browser console: `TowDB.query('SELECT full_name, tow_lb FROM v_trucks ORDER BY tow_lb DESC LIMIT 5')`.

**User database** (created on each device, saved in IndexedDB): `plans`, `plan_items`, `checklist_ticks`, `saved_trailers` and `scale_tickets` (ticket figures, the text read from the photo and the photo itself). Its schema and migrations are in `js/db.js`. The footer has **Back up my data** (downloads a `.sqlite` file) and **Restore from backup**. Data saved by the earlier version of the app (browser local storage) is imported automatically the first time.

### Changing the data

**Trailer library.** Real trailer models live in `data/trailer-library.xlsx`, sheet *Trailers*. Its first 16 columns are the `trailers` table's columns; `brand`, `model`, `estimated_fields`, `data_basis`, `source_url`, `notes` and `checked` go into `trailer_details` and `trailer_estimated_fields`. Yellow cells are estimates. After editing the workbook (Excel, Numbers or LibreOffice all work), run `npm run import:trailers && npm run build`. The importer checks every row (allowed values, numbers, dry weight below GVWR, ids unique and not clashing with `db/seed.sql`) and stops with row numbers if anything is wrong.

**Everything else:**

1. Edit `db/seed.sql`, `db/seed_dimensions.sql`, `db/seed_heights.sql`, `db/seed_hitch.sql` (or `db/schema.sql`).
2. `npm run build` rebuilds `data/towplanner.sqlite` (with foreign-key and sanity checks), stamps version tags on the CSS, JS and database links in `index.html` so browsers don't mix new and cached files, and rebuilds the offline file. After editing only `css/` or `js/`, run `npm run build:app && npm run stamp && npm run build:offline`.
3. Commit the `db/` changes together with the rebuilt files.

## Data and accuracy

Vehicle and trailer figures come from manufacturer towing guides, published spec sheets and class-typical values; each entry is labeled with its source, and estimated fields are marked in the app and in the spreadsheet. Rental prices are estimates. State laws change, so confirm anything critical with the state.

This is a planning aid, not a certification. Always check the door-jamb and VIN-plate ratings on your own truck and trailer, and weigh the loaded rig at a scale before a heavy trip.

## Branding

All artwork lives in `img/brand/`. To change a logo, replace the file with one of the **same name** (PNG, transparent
background), then run `npm run stamp && npm run build:offline` so browsers fetch the new file and the offline file
picks it up.

| File | Used for | Notes |
|---|---|---|
| `logo-header.png` | Header banner on light backgrounds (light mode, printing); top of the PDF report | Wide logo with the name. About 1000 px wide; navy text, white truck, transparent background. |
| `logo-header-dark.webp` | Header banner in dark mode | Dark-background logo (silver/white lettering, dark truck), transparent. WebP keeps its glow small (about 90 KB). |
| `logo-mark.png` | Footer and loading screen in light mode; every PDF page footer | Small truck-and-trailer mark with the name. About 480 px wide. |
| `logo-mark-dark.webp` | Footer and loading screen in dark mode | Dark-background version of the mark, transparent. |
| `tab-icon.png` | Source for the browser-tab icons (`favicon-32.png`, `favicon-96.png`) | Square, 1024 px. |
| `app-icon.png` | Source for the home-screen icons (`apple-touch-icon.png`, `icon-192.png`, `icon-512.png`) | Square, 1024 px, full-bleed background. |

`python3 tools/brand-icons.py` (needs Pillow) regenerates the icon sizes from `tab-icon.png` and `app-icon.png`;
Each logo spot is a `<picture>`: browsers download only the version they show (dark on screens in dark mode, light
otherwise and when printing); the PDF always uses the light logos. `python3 tools/brand-dark.py` can make stand-in dark
logos by recolouring the light ones; the current dark logos are supplied artwork. Any image editor that exports those sizes works too.

If a new header or mark file has a different shape, update the `width`/`height` attributes on its `<img>` tags in
`index.html` (they only reserve space while the image loads). The PDF reads the images from the page, so it follows
automatically.

## Accounts and plans

The profile button at the top right opens the account page (also at `#account`): name and company, sign-in, plan and
license key, and backups. Everything is set in `js/config.js`. Until it's filled in, the profile is kept on the device
and sign-in is hidden. The offline file always works that way.

| | Free | Pro (one-time) | Enterprise (one-time) |
|---|---|---|---|
| Planner, 2D load plan, ratings and warnings, leveling, rigging, route, rentals, checklists, PDF | ✓ | ✓ | ✓ |
| Saved trailers | 3 | Unlimited | Unlimited |
| Scale tickets | 3, typed in | Unlimited, read from a photo | Unlimited, read from a photo |
| 3D view, ideal-setup finder, cloud backup | | ✓ | ✓ |
| Devices per license | This one | 3 | 5 or more |
| Company name on PDF reports; shared fleet library (planned) | | | ✓ |

The table lives in `FEATURES` in `js/account.js`; features check it with `TowAccount.can('3d')` and the like.
**`enforcePlans: false` is preview mode:** everything stays unlocked and PRO badges only show what will be paid.
Set it to `true` once checkout works.

**Sign-in (Supabase)**
1. Create a project at supabase.com. In SQL Editor, run `supabase/schema.sql` (profiles table and the private `backups` bucket, both limited to each person's own data).
2. Authentication → URL Configuration: set Site URL to the site address, and add it under Redirect URLs.
3. Optional: Authentication → Providers → Google, then set `googleSignIn: true`.
4. Project Settings → API: copy the Project URL and the **anon public** key into `supabaseUrl` and `supabaseAnonKey`. Never put the service-role key in this file.

**Payments (Lemon Squeezy)**
1. Create two products, Pro and Enterprise, as single payments with **license keys** turned on (activation limit 3 for Pro, 5 or more for Enterprise).
2. Put each product's checkout link in `proCheckoutUrl` and `enterpriseCheckoutUrl`. Put the product IDs in `proProductIds` and `enterpriseProductIds`, and your store ID in `storeId`.
3. Buyers paste the key from their receipt on the account page. The page checks the key with Lemon Squeezy's license API and saves it to their profile, so signing in on another device unlocks that device too.

Plan checks run in the browser, which suits a one-time unlock but someone determined could get around them. Anything
that must be secure, such as a shared company library, needs server-side checks (Supabase row rules or an edge function).
