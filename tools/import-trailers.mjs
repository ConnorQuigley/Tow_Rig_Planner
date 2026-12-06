// Converts the "Trailers" sheet of data/trailer-library.xlsx into db/seed_trailers.sql.
// Usage: node tools/import-trailers.mjs [path/to/workbook.xlsx]   (Node 22.5+, no npm dependencies)
// Then run `npm run build` to rebuild data/towplanner.sqlite and the offline file.
//
// The sheet's first 16 columns use the trailers table's column names (id … sort_order). The
// reference columns brand, model, estimated_fields, data_basis, source_url, notes and checked go
// into trailer_details and trailer_estimated_fields. Other columns (category_label,
// cargo_capacity_lb) are ignored. Rows whose id is blank are skipped. Optional deck_h_in / interior_h_in / coupler_h_in columns set the
// trailer's heights; when absent they're typical for the type and flagged as estimated. Names shared by several rows
// get the box length added so every menu entry is distinct.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.resolve(process.argv[2] || path.join(root, 'data', 'trailer-library.xlsx'));
const out = path.join(root, 'db', 'seed_trailers.sql');

// ---------------------------------------------------------------- minimal .xlsx reader
// An .xlsx file is a zip of XML parts. Read the central directory and inflate the parts we need.
function unzip(buf) {
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error('not a zip/xlsx file');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = {};
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('bad zip directory');
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28), extraLen = buf.readUInt16LE(p + 30), commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const dataStart = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(dataStart, dataStart + size);
    files[name] = () => (method === 0 ? raw : zlib.inflateRawSync(raw)).toString('utf8');
    p += 46 + nameLen + extraLen + commentLen;
  }
  return files;
}
const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');
const textOf = (xml) => decode([...xml.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(''));
const colIndex = (ref) => [...ref.replace(/\d+/g, '')].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

function readSheet(file, sheetName) {
  const zip = unzip(fs.readFileSync(file));
  const shared = zip['xl/sharedStrings.xml'] ? [...zip['xl/sharedStrings.xml']().matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1])) : [];
  const wb = zip['xl/workbook.xml']();
  const sheet = [...wb.matchAll(/<sheet\b[^>]*>/g)].map((m) => m[0]).find((t) => decode(/name="([^"]*)"/.exec(t)[1]) === sheetName);
  if (!sheet) throw new Error(`no sheet named "${sheetName}" in ${path.basename(file)}`);
  const rid = /r:id="([^"]*)"/.exec(sheet)[1];
  const rels = zip['xl/_rels/workbook.xml.rels']();
  const rel = [...rels.matchAll(/<Relationship\b[^>]*>/g)].map((m) => m[0]).find((t) => t.includes(`Id="${rid}"`));
  const target = /Target="([^"]*)"/.exec(rel)[1].replace(/^\/?(xl\/)?/, '');
  const xml = zip['xl/' + target]();
  const rows = [];
  for (const [, body] of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const row = [];
    for (const [, attrs, inner = ''] of body.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = /r="([A-Z]+\d+)"/.exec(attrs)[1], type = (/t="(\w+)"/.exec(attrs) || [])[1];
      const v = (/<v>([\s\S]*?)<\/v>/.exec(inner) || [])[1];
      let val = null;
      if (type === 's') val = shared[+v];
      else if (type === 'inlineStr') val = textOf(inner);
      else if (type === 'str') val = v == null ? null : decode(v);
      else if (type === 'b') val = v === '1';
      else if (v != null) val = Number(v);
      row[colIndex(ref)] = val;
    }
    rows.push(row);
  }
  return rows;
}

// ---------------------------------------------------------------- convert
const COLS = ['id', 'category', 'name', 'hitch', 'length_ft', 'width_ft', 'axles', 'axle_capacity_lb', 'dry_lb', 'gvwr_lb',
  'brakes', 'tongue_ft', 'axle_pos_ft', 'empty_tongue_pct', 'source', 'sort_order'];
const NUM = new Set(['length_ft', 'width_ft', 'axles', 'axle_capacity_lb', 'dry_lb', 'gvwr_lb', 'tongue_ft', 'axle_pos_ft', 'empty_tongue_pct', 'sort_order']);
const INT = new Set(['axles', 'axle_capacity_lb', 'dry_lb', 'gvwr_lb', 'sort_order']);
const EST_FIELDS = new Set(['length_ft', 'width_ft', 'axles', 'axle_capacity_lb', 'dry_lb', 'gvwr_lb', 'brakes', 'tongue_ft', 'axle_pos_ft', 'empty_tongue_pct', 'deck_h_in', 'interior_h_in', 'coupler_h_in']);
// Coupler height with the trailer level (in): top of the ball for bumper pulls (typically 16-20 in) and gooseneck
// couplers, bottom of the pin plate for fifth wheels. Used when the workbook has no coupler_h_in column or leaves it blank.
function typicalCoupler(t) {
  const n = t.name.toLowerCase(), c = t.category;
  if (t.hitch === 'fw') return 52;
  if (t.hitch === 'gn') return 44;
  if (c === 'util') return /dump/.test(n) ? (/low[- ]?pro|low[- ]profile/.test(n) ? 18 : 19) : /deck-?\s?over/.test(n) ? 21 : /landscape/.test(n) || t.axles > 1 ? 17 : 16;
  if (c === 'enc') return t.width_ft >= 8.5 ? 19 : t.axles > 1 ? 18 : 17;
  if (c === 'car') return /deck-?\s?over/.test(n) ? 21 : /tilt|equipment|i-beam/.test(n) ? 19 : 18;
  if (c === 'tt') return /toy hauler/.test(n) ? 21 : 20;
  if (c === 'horse') return /stock/.test(n) ? 19 : 20;
  if (c === 'boat') return /pontoon|wake/.test(n) || t.gvwr_lb > 7000 ? 17 : 16;
  return 18;
}
// Deck height and interior (enclosed) / side (open) height in inches, typical for the type, used when the workbook has
// no deck_h_in / interior_h_in columns or leaves them blank (and then flagged as estimated).
function typicalHeights(t) {
  const n = t.name.toLowerCase(), c = t.category, w = t.width_ft;
  const over = /deck-?\s?over/.test(n), low = /low[- ]?pro|low[- ]profile/.test(n);
  if (c === 'util') return /dump/.test(n) ? [over ? 36 : low ? 30 : 32, 24] : /landscape|high[- ]side/.test(n) ? [22, 24] : over ? [36, 0] : [19, 16];
  if (c === 'enc') return [t.axles >= 2 ? 20 : 18, w <= 5 ? 60 : w <= 6 ? 72 : w <= 7.5 ? 78 : 84];
  if (c === 'car') return over ? [36, 0] : /tilt|equipment|i-beam/.test(n) ? [24, 0] : [22, 0];
  if (c === 'tt') return /toy hauler/.test(n) ? [28, 90] : [30, 78];
  if (c === 'fw') return /toy hauler/.test(n) ? [30, 90] : [34, 84];
  if (c === 'horse') return /stock/.test(n) ? [16, 78] : [18, w >= 7.5 || /warmblood|living/.test(n) ? 90 : 84];
  if (c === 'boat') return [/pontoon/.test(n) ? 26 : 22, 0];
  if (c === 'gn') return /dump/.test(n) ? [low ? 30 : 34, 24] : /stock/.test(n) ? [18, 78] : /tilt/.test(n) ? [26, 0] : [low ? 33 : 38, 0];
  return [20, 0];
}
const ENUM = { category: ['util', 'enc', 'car', 'tt', 'horse', 'boat', 'fw', 'gn'], hitch: ['bp', 'fw', 'gn'],
  brakes: ['none', 'electric', 'surge', 'eoh'], source: ['chart', 'spec', 'approx', 'rental', 'typical', 'maker'] };

const [header, ...body] = readSheet(src, 'Trailers');
const at = Object.fromEntries(header.map((h, i) => [String(h || '').trim(), i]));
for (const c of COLS) if (!(c in at)) throw new Error(`Trailers sheet is missing the column "${c}"`);

// ids already used by the hand-written trailers in db/seed.sql
const seed = fs.readFileSync(path.join(root, 'db', 'seed.sql'), 'utf8');
const taken = new Set([...seed.slice(seed.indexOf('INSERT INTO trailers')).split(/;\s*\n/)[0].matchAll(/^\s*\('([^']+)'/gm)].map((m) => m[1]));
const q = (v) => (v == null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

const errors = [], seen = new Set(), trailers = [], details = [], est = [];
body.forEach((r, i) => {
  const line = i + 2, get = (c) => r[at[c]];
  if (get('id') == null || String(get('id')).trim() === '') return;
  const t = {};
  for (const c of COLS) {
    let v = get(c);
    if (NUM.has(c)) {
      v = typeof v === 'number' ? v : Number(String(v ?? '').replace(/,/g, ''));
      if (!Number.isFinite(v)) { errors.push(`row ${line}: ${c} is not a number`); return; }
      if (INT.has(c)) v = Math.round(v);
    } else v = String(v ?? '').trim();
    t[c] = v;
  }
  for (const [c, ok] of Object.entries(ENUM)) if (!ok.includes(t[c])) errors.push(`row ${line}: ${c} "${t[c]}" must be one of ${ok.join(', ')}`);
  if (taken.has(t.id)) errors.push(`row ${line}: id "${t.id}" is already used in db/seed.sql`);
  if (seen.has(t.id)) errors.push(`row ${line}: duplicate id "${t.id}"`);
  seen.add(t.id);
  if (t.dry_lb >= t.gvwr_lb) errors.push(`row ${line}: dry_lb must be below gvwr_lb`);
  if (t.axles < 1 || t.axles > 4) errors.push(`row ${line}: axles must be 1–4`);
  if (t.length_ft <= 0 || t.width_ft <= 0) errors.push(`row ${line}: length and width must be positive`);
  const hv = (c) => (c in at && get(c) != null && String(get(c)).trim() !== '' ? Number(get(c)) : null), typ = typicalHeights(t);
  t.deck_h_in = hv('deck_h_in') ?? typ[0]; t.interior_h_in = hv('interior_h_in') ?? typ[1];
  if (hv('deck_h_in') == null) est.push([t.id, 'deck_h_in']);
  if (hv('interior_h_in') == null) est.push([t.id, 'interior_h_in']);
  t.coupler_h_in = hv('coupler_h_in') ?? typicalCoupler(t);
  if (hv('coupler_h_in') == null) est.push([t.id, 'coupler_h_in']);
  trailers.push(t);
  const ref = (c) => (c in at ? String(get(c) ?? '').trim() : '');
  if (ref('source_url')) {
    details.push({ trailer_id: t.id, brand: ref('brand') || t.name.split(' ')[0], model: ref('model') || t.name,
      data_basis: ref('data_basis') || 'Imported', source_url: ref('source_url'), notes: ref('notes'), checked: ref('checked') || new Date().toISOString().slice(0, 10) });
  }
  for (const f of ref('estimated_fields').split(/[,\s]+/).filter(Boolean)) {
    if (EST_FIELDS.has(f)) est.push([t.id, f]); else errors.push(`row ${line}: unknown estimated field "${f}"`);
  }
});
{
  const n = trailers.reduce((m, t) => m.set(t.name, (m.get(t.name) || 0) + 1), new Map());
  for (const t of trailers) if (n.get(t.name) > 1) t.name = `${t.name}, ${t.length_ft} ft`;
}
if (errors.length) {
  console.error(`${errors.length} problem(s) in ${path.basename(src)}:\n` + errors.slice(0, 50).join('\n'));
  process.exit(1);
}

const chunks = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));
let sql = `-- Generated by tools/import-trailers.mjs from ${path.relative(root, src)} — do not edit by hand.\n` +
  `-- Edit the workbook, then run: npm run import:trailers && npm run build\n\n`;
for (const part of chunks(trailers, 200)) {
  const OC = [...COLS, 'deck_h_in', 'interior_h_in', 'coupler_h_in'];
  sql += `INSERT INTO trailers (${OC.join(', ')}) VALUES\n` + part.map((t) => ` (${OC.map((c) => q(t[c])).join(', ')})`).join(',\n') + ';\n\n';
}
const DC = ['trailer_id', 'brand', 'model', 'data_basis', 'source_url', 'notes', 'checked'];
for (const part of chunks(details, 200)) {
  sql += `INSERT INTO trailer_details (${DC.join(', ')}) VALUES\n` + part.map((d) => ` (${DC.map((c) => q(d[c])).join(', ')})`).join(',\n') + ';\n\n';
}
for (const part of chunks(est, 400)) {
  sql += 'INSERT INTO trailer_estimated_fields (trailer_id, field) VALUES\n' + part.map(([a, b]) => ` (${q(a)}, ${q(b)})`).join(',\n') + ';\n\n';
}
fs.writeFileSync(out, sql);
const byCat = trailers.reduce((m, t) => ((m[t.category] = (m[t.category] || 0) + 1), m), {});
console.log(`Wrote ${path.relative(root, out)}: ${trailers.length} trailers, ${details.length} with sources, ${est.length} estimated fields`);
console.log(Object.entries(byCat).map(([k, n]) => `  ${k} ${n}`).join('\n'));
