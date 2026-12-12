// Unit tests for "Your own checks" on the pre-trip gear checklist (js/app/09-rigging-and-checklist.js): adding a
// check, rejecting blanks and duplicates, and cleaning the saved list when a plan is loaded.
// Run with: npm test
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { pick } from './load-calculations.mjs';

const file = '09-rigging-and-checklist.js';
const src = fs.readFileSync(new URL(`../js/app/${file}`, import.meta.url), 'utf8');
const C = vm.runInNewContext(pick(src, ['myCkText', 'myCkClean', 'myCkAdd'], file) + '\n;({myCkText,myCkClean,myCkAdd})');
const plain = (v) => JSON.parse(JSON.stringify(v));

describe('adding your own checks', () => {
  test('adds a trimmed check with the next id', () => {
    const list = [];
    assert.deepEqual(plain(C.myCkAdd(list, '  Spare   bulbs and fuses ')), { id: 1, t: 'Spare bulbs and fuses' });
    assert.deepEqual(plain(C.myCkAdd(list, 'Fire extinguisher')), { id: 2, t: 'Fire extinguisher' });
    assert.equal(list.length, 2);
  });
  test('ids follow the highest id, so a removed check never hands its tick to a new one in between', () => {
    const list = [{ id: 1, t: 'A' }, { id: 5, t: 'B' }];
    assert.equal(C.myCkAdd(list, 'C').id, 6);
  });
  test('rejects blank text and duplicates (ignoring case and spacing)', () => {
    const list = [{ id: 1, t: 'Fire extinguisher' }];
    assert.equal(C.myCkAdd(list, '   '), null);
    assert.equal(C.myCkAdd(list, undefined), null);
    assert.equal(C.myCkAdd(list, ' fire  EXTINGUISHER'), null);
    assert.equal(list.length, 1);
  });
  test('caps a check at 120 characters', () => {
    const list = [];
    assert.equal(C.myCkAdd(list, 'x'.repeat(300)).t.length, 120);
  });
});

describe('cleaning a saved list', () => {
  test('missing or broken saved data becomes an empty list', () => {
    for (const v of [undefined, null, {}, 'text', 3]) assert.deepEqual(plain(C.myCkClean(v)), []);
  });
  test('drops entries without text or a valid id, and repeated ids', () => {
    const saved = [{ id: 1, t: ' Keep me ' }, { id: 2, t: '' }, { t: 'no id' }, { id: -1, t: 'bad id' }, null, { id: 1, t: 'same id' }, { id: '3', t: 'Numeric string id' }];
    assert.deepEqual(plain(C.myCkClean(saved)), [{ id: 1, t: 'Keep me' }, { id: 3, t: 'Numeric string id' }]);
  });
});
