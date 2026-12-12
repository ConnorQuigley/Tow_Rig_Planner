// Loads the planner's calculation code (js/app/03-calculations.js) into a Node sandbox so it can be unit tested
// without a browser, the database or any npm packages.
//
// The js/app/*.js files are pieces of one browser script that share a single main() closure, so they export nothing.
// This loader runs the whole of 03-calculations.js, plus the few helper declarations it uses from the other pieces
// (copied from the real source, not re-written), in a vm context. The plan state S and the category sets that the
// browser gets from the database are supplied by the test.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'js', 'app');
const read = (f) => fs.readFileSync(path.join(appDir, f), 'utf8');

// Helpers 03-calculations.js calls, by the piece that declares them.
const HELPERS = {
  '01-boot.js': ['fmt', 'clamp'],
  '02-library-and-state.js': ['canFifth', 'fi', 'NONE', 'noTr', 'trHtDef', 'cplDef', 'ballDef'],
  '05-ticket-and-setup.js': ['inch', 'mountTxt'],
  '07-route-and-laws.js': ['isRV'],
  '09-rigging-and-checklist.js': ['KINDS', 'itemH', 'rigKind', 'envOf'],
};

// A top-level declaration starts at column 0 with const/let/function and runs on over the indented lines below it.
export function pick(src, names, file) {
  const lines = src.split('\n'), out = [], found = new Set();
  for (let i = 0; i < lines.length; i++) {
    const m = /^(?:const|let|function)\s+([A-Za-z_$][\w$]*)/.exec(lines[i]);
    if (!m || !names.includes(m[1])) continue;
    let j = i + 1;
    while (j < lines.length && /^\s/.test(lines[j]) && lines[j].trim()) j++;
    out.push(lines.slice(i, j).join('\n'));
    found.add(m[1]);
    i = j - 1;
  }
  const missing = names.filter((n) => !found.has(n));
  if (missing.length) throw new Error(`${file} no longer declares ${missing.join(', ')} at the top level; update test/load-calculations.mjs`);
  return out.join('\n');
}

// Category codes and their body style, as in the vehicle_categories table of the reference database.
export const OPEN = new Set(['mid', 'half', 'hd', 'drw', 'com']);
export const ENCL = new Set(['cuv', 'msuv', 'bof', 'van']);

// The plan state the calculations read: people and cargo in the cab, hitch hardware weight, weight distribution.
export function plan(over = {}) {
  return { cab: { n: 0, avg: 0, cargo: 0 }, hw: 0, wdh: { on: false, f: 50 }, hitch: { mount: null, head: null }, rig: { k: {} }, items: [], ...over };
}

const EXPORTS = ['geo', 'base', 'absX', 'place', 'range', 'rating', 'compute0', 'compute', 'levelOf', 'hitchHead', 'LV', 'status', 'checks',
  'bedChecks', 'heightChecks', 'levelChecks', 'rigHeight', 'LEGAL_H', 'util', 'tier', 'balanceList', 'pack'];

export function loadCalculations() {
  let code = '';
  for (const [file, names] of Object.entries(HELPERS)) code += pick(read(file), names, file) + '\n';
  code += read('03-calculations.js') + `\n;({${EXPORTS.join(',')}})`;
  const ctx = vm.createContext({ OPEN, ENCL, S: plan() });
  const calc = vm.runInContext(code, ctx, { filename: 'js/app/03-calculations.js (test sandbox)' });
  // Replace the plan state the calculations see.
  calc.setPlan = (over) => { ctx.S = plan(over); return ctx.S; };
  return calc;
}
