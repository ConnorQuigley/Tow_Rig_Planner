// Adds content-hash version tags to the stylesheet, script and database links in index.html
// (e.g. js/app.js?v=3f9a1c2b) so phones and GitHub Pages never mix a new page with stale cached files.
// Usage: node tools/stamp.mjs   (run after changing css/, js/ or the database; npm run build does it)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hash = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, p))).digest('hex').slice(0, 10);
const file = path.join(root, 'index.html');
let html = fs.readFileSync(file, 'utf8');
const tag = (attr, p) => {
  const re = new RegExp(`${attr}="${p.replace(/[.\/]/g, '\\$&')}(\\?v=[0-9a-f]+)?"`, 'g');
  if (!re.test(html)) throw new Error(`index.html has no ${attr}="${p}"`);
  html = html.replace(re, `${attr}="${p}?v=${hash(p)}"`);
};
tag('href', 'css/styles.css');
tag('src', 'js/db.js');
tag('src', 'js/plan3d.js');
tag('src', 'js/tickets.js');
tag('src', 'js/config.js');
tag('src', 'js/account.js');
tag('src', 'js/tour.js');
tag('src', 'js/app.js');
// brand artwork (img/brand/): replace a file there and re-run this to make browsers fetch the new one
for (const f of ['logo-header.png', 'logo-mark.png']) tag('src', 'img/brand/' + f);
for (const f of ['logo-header-dark.webp', 'logo-mark-dark.webp']) tag('srcset', 'img/brand/' + f);
for (const f of ['favicon-32.png', 'favicon-96.png', 'apple-touch-icon.png']) tag('href', 'img/brand/' + f);
html = html.replace(/(<script src="js\/db\.js\?v=[0-9a-f]+")( data-db-version="[0-9a-f]*")?/, `$1 data-db-version="${hash('data/towplanner.sqlite')}"`);
fs.writeFileSync(file, html);
console.log('Stamped index.html:', [...html.matchAll(/(?:href|src)="([^"]+\?v=[^"]+)"/g)].map((m) => m[1]).join(', '));
