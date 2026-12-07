// Builds offline/tow-rig-planner-offline.html: one self-contained file with the stylesheet, scripts,
// jsPDF, three.js, sql.js (WebAssembly) and the reference database all inlined, so it opens with no server or internet.
// Usage: node tools/build-offline.mjs   (run build-db first if db/ changed)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p, enc = 'utf8') => fs.readFileSync(path.join(root, p), enc);
const inlineScript = (code) => `<script>${code.replace(/<\/script/gi, '<\\/script')}</script>`;

// version tags added by tools/stamp.mjs aren't needed once everything is inlined
let html = read('index.html').replace(/\?v=[0-9a-f]+"/g, '"').replace(/ data-db-version="[0-9a-f]*"/, '');
const swap = (tag, replacement) => {
  if (!html.includes(tag)) throw new Error(`index.html is missing: ${tag}`);
  html = html.replace(tag, () => replacement);
};

swap('<link rel="stylesheet" href="css/styles.css">', `<style>\n${read('css/styles.css')}</style>`);
// brand artwork inlined; the web-app manifest needs a web address, so it's left out here
html = html.replace(/(src|srcset|href)="(img\/brand\/[a-z0-9-]+\.(png|webp))"/g, (_, a, p, ext) => `${a}="data:image/${ext};base64,${read(p, null).toString('base64')}"`);
swap('<link rel="manifest" href="manifest.webmanifest">\n', '');
swap('<script src="vendor/jspdf/jspdf.umd.min.js"></script>', inlineScript(read('vendor/jspdf/jspdf.umd.min.js')));
swap('<script src="vendor/sql.js/sql-wasm.js"></script>',
  inlineScript(`window.TOWDB_EMBED={wasm:"${read('vendor/sql.js/sql-wasm.wasm', null).toString('base64')}",db:"${read('data/towplanner.sqlite', null).toString('base64')}"};`) +
  '\n' + inlineScript(read('vendor/sql.js/sql-wasm.js')));
swap('<script src="js/db.js"></script>', inlineScript(read('js/db.js')));
// three.js is lazy-loaded on the web; inline it here so the 3D view works with no server
swap('<script src="js/plan3d.js"></script>', inlineScript(read('vendor/three/three.min.js')) + '\n' + inlineScript(read('js/plan3d.js')));
// scale tickets: the ticket reader (Tesseract, ~11 MB) is not inlined; the offline file asks for typed figures instead
swap('<script src="js/tickets.js"></script>', inlineScript(read('js/tickets.js')));
// accounts need a web address, so the offline file keeps the profile and plan on the device only
swap('<script src="js/config.js"></script>', inlineScript(read('js/config.js')));
swap('<script src="js/account.js"></script>', inlineScript(read('js/account.js')));
swap('<script src="js/tour.js"></script>', inlineScript(read('js/tour.js')));
swap('<script src="js/app.js"></script>', inlineScript(read('js/app.js')));

const out = path.join(root, 'offline', 'tow-rig-planner-offline.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`Wrote ${path.relative(root, out)} (${fs.statSync(out).size.toLocaleString()} bytes)`);
