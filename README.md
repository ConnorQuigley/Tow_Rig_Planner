# Tow Rig Planner

A single-page web app for planning a tow: pick a truck and trailer, drag cargo around a top-down plan, and see tongue weight, axle loads and every rating update as you go. It also plans the route, the tie-downs, the rental and the paperwork.

No install, no server, no account. Everything runs in the browser and saves to that browser's local storage.

## Run it

| Option | How |
|---|---|
| **Online (GitHub Pages)** | Settings → Pages → Deploy from branch → `main` / root. The app is then at `https://connorquigley.github.io/Tow_Rig_Planner/`. Works on phones. |
| **Offline** | Download [`offline/tow-rig-planner-offline.html`](offline/tow-rig-planner-offline.html) and double-click it. Everything is built in, including the PDF library, so it works with no internet. |
| **Local copy** | Open `index.html` in a browser. Needs internet only to load the PDF library from cdnjs. |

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
index.html                              The app (loads jsPDF from cdnjs)
offline/tow-rig-planner-offline.html    Same app with jsPDF embedded, for offline use
data/tow-rig-planner-database.xlsx      Read-out of the built-in database (trucks, trailers, items, bulk materials)
```

`index.html` is the source of truth. To rebuild the offline file, replace the jsPDF `<script src=…>` tag with the contents of `jspdf.umd.min.js` (v2.5.1) inline.

## Data and accuracy

Vehicle and trailer figures come from manufacturer towing guides, published spec sheets and class-typical values; each entry is labeled with its source, and estimated fields are marked in the app and in the spreadsheet. Rental prices are estimates. State laws change, so confirm anything critical with the state.

This is a planning aid, not a certification. Always check the door-jamb and VIN-plate ratings on your own truck and trailer, and weigh the loaded rig at a scale before a heavy trip.
