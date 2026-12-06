// Builds data/towplanner.sqlite from db/schema.sql + db/seed.sql + db/seed_dimensions.sql + db/seed_heights.sql + db/seed_hitch.sql + db/seed_trailers.sql.
// Usage: node tools/build-db.mjs   (Node 22.5+, uses the built-in node:sqlite module)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'data', 'towplanner.sqlite');
const tmp = out + '.tmp';
fs.rmSync(tmp, { force: true });

const db = new DatabaseSync(tmp);
db.exec(fs.readFileSync(path.join(root, 'db', 'schema.sql'), 'utf8'));
db.exec(fs.readFileSync(path.join(root, 'db', 'seed.sql'), 'utf8'));
db.exec(fs.readFileSync(path.join(root, 'db', 'seed_dimensions.sql'), 'utf8'));
db.exec(fs.readFileSync(path.join(root, 'db', 'seed_heights.sql'), 'utf8'));
db.exec(fs.readFileSync(path.join(root, 'db', 'seed_hitch.sql'), 'utf8'));
// Trailer library generated from data/trailer-library.xlsx by tools/import-trailers.mjs
const lib = path.join(root, 'db', 'seed_trailers.sql');
if (fs.existsSync(lib)) db.exec(fs.readFileSync(lib, 'utf8'));

// Integrity checks: foreign keys and basic sanity rules.
const fk = db.prepare('PRAGMA foreign_key_check').all();
if (fk.length) { console.error('Foreign key violations:', fk); process.exit(1); }
const checks = [
  ['trucks with GCWR below GVWR', 'SELECT id FROM trucks WHERE gcwr_lb < gvwr_lb'],
  ['trucks with curb above GVWR', 'SELECT id FROM trucks WHERE curb_lb >= gvwr_lb'],
  ['trucks without cargo widths', 'SELECT id FROM trucks WHERE bed_width_in <= 0 OR wheelwell_in <= 0 OR wheelwell_in > bed_width_in OR body_width_in <= 0'],
  ['trucks without heights', 'SELECT id FROM trucks WHERE height_in <= 0 OR floor_in <= 0 OR floor_in >= height_in OR cargo_h_in < 0 OR floor_in + cargo_h_in > height_in + 1'],
  ['trailers without heights', 'SELECT id FROM trailers WHERE deck_h_in <= 0 OR interior_h_in < 0'],
  ['trailers with axles rated below GVWR', 'SELECT id FROM trailers WHERE axles * axle_capacity_lb < gvwr_lb * 0.75'],
  ['duplicate trailer names', 'SELECT name AS id FROM trailers GROUP BY name HAVING COUNT(*) > 1'],
  ['trucks without a ball height', 'SELECT id FROM trucks WHERE ball_h_in < 12 OR ball_h_in > 40 OR hitch_sag_in <= 0'],
  ['trailers without a coupler height', 'SELECT id FROM trailers WHERE coupler_h_in < 10 OR coupler_h_in > 70'],
  ['trailers with dry weight above GVWR', 'SELECT id FROM trailers WHERE dry_lb >= gvwr_lb'],
  ['trailers with axle position outside the box', 'SELECT id FROM trailers WHERE axle_pos_ft <= 0 OR axle_pos_ft >= length_ft'],
  ['library trailers without a source', 'SELECT id FROM trailers WHERE id NOT IN (SELECT trailer_id FROM trailer_details) AND source IN (\'maker\', \'spec\') AND sort_order >= 100'],
  ['one-way borders', `SELECT a.state_code || '-' || a.neighbor_code AS id FROM state_borders a
    LEFT JOIN state_borders b ON b.state_code = a.neighbor_code AND b.neighbor_code = a.state_code
    WHERE b.state_code IS NULL`],
];
for (const [label, sql] of checks) {
  const rows = db.prepare(sql).all();
  if (rows.length) { console.warn(`warning: ${rows.length} ${label}: ${rows.map(r => r.id).join(', ')}`); }
}
db.exec('PRAGMA journal_mode = DELETE; VACUUM;');
const counts = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' ORDER BY name`).all()
  .map(({ name }) => `${name} ${db.prepare(`SELECT count(*) AS n FROM "${name}"`).get().n}`);
db.close();
fs.renameSync(tmp, out);
console.log(`Wrote ${path.relative(root, out)} (${fs.statSync(out).size.toLocaleString()} bytes)`);
console.log(counts.join('\n'));
