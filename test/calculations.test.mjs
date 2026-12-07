// Unit tests for the weight and rating maths in js/app/03-calculations.js: tongue weight, truck axle loads, payload,
// GVWR, GCWR, hitch and tow ratings, weight distribution, trailer level, and the warnings built from them.
// Run with: npm test   (Node's built-in test runner; no packages needed)
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadCalculations } from './load-calculations.mjs';

const C = loadCalculations();

// A heavy-duty pickup with round numbers. Lengths are inches on the truck (as in the database) and feet on the trailer.
// 12 ft wheelbase, ball 4 ft behind the rear axle, 6,000 lb curb with 60% on the front axle.
const truck = (over = {}) => ({
  name: 'Test truck', cat: 'hd', wb: 144, oh: 48, curb: 6000, fp: 60,
  tow: 10000, fw: 14000, tw: 1000, gvwr: 9000, fawr: 4500, rawr: 5500, gcwr: 20000,
  bed: 6.5, bedw: 69, wellw: 51, bodyw: 80, ht: 80, floorh: 38, cargoh: 21, hitchh: 20, sag: 1, ...over,
});
// A bumper-pull trailer: 4 ft tongue, 16 ft deck, axles 10 ft back on the deck, so the axles are 14 ft behind the ball.
// Empty, 10% of its 2,000 lb rides on the tongue.
const trailer = (over = {}) => ({
  name: 'Test utility trailer', type: 'bp', cat: 'util', tng: 4, len: 16, wid: 7, axp: 10, dry: 2000, ep: 10,
  gvwr: 7000, axles: 2, axcap: 3500, brakes: 'electric', dh: 19, ih: 0, cplh: 18, ...over,
});
const fifth = (over = {}) => trailer({ name: 'Test gooseneck', type: 'gn', cat: 'gn', tng: 8, axp: 18, len: 24, wid: 8, dry: 4000, ep: 20, gvwr: 16000, axles: 2, axcap: 8000, dh: 36, cplh: 44, ...over });
const NONE = { id: 'none', name: 'No trailer', type: 'none', cat: 'none', len: 0, wid: 0, axles: 0, axcap: 0, dry: 0, gvwr: 0, brakes: 'none', tng: 0, axp: 0, ep: 0 };

// An item placed on the trailer deck with its centre `fromFront` ft behind the front of the deck.
const onDeck = (w, fromFront, over = {}) => ({ id: 1, name: 'Crate', w, L: 2, W: 2, H: 2, zone: 'trailer', u: fromFront, y: 0, ...over });
// Defaults to no level correction so the numbers are the straight statics.
const calc = (o = {}, plan = {}) => { C.setPlan(plan); return C.compute0({ truck: truck(), trailer: trailer(), items: [], ...o }); };
const close = (actual, expected, tol = 1e-6, msg) => assert.ok(Math.abs(actual - expected) <= tol, `${msg ? msg + ': ' : ''}expected ${expected}, got ${actual}`);
const messages = (c) => [...C.checks(c)].map(([level, text, kind]) => ({ level, text, kind }));
const find = (c, re) => messages(c).find((m) => re.test(m.text));

describe('rig geometry', () => {
  test('bumper pull: ball behind the bumper, axles a tongue plus axle position behind it', () => {
    const g = C.geo(truck(), trailer());
    close(g.WB, 12); close(g.hitchX, 16); close(g.boxFront, 20); close(g.axleX, 30); close(g.boxEnd, 36);
    assert.equal(g.conv, true);
  });
  test('gooseneck and fifth wheel: hitch just ahead of the rear axle', () => {
    for (const type of ['gn', 'fw']) {
      const g = C.geo(truck(), fifth({ type }));
      close(g.hitchX, 12 - 0.2); assert.equal(g.conv, false);
    }
  });
  test('no trailer', () => { assert.equal(C.geo(truck(), NONE).none, true); });
});

describe('ratings that apply', () => {
  test('conventional tow rating for a bumper pull, fifth-wheel rating for a gooseneck or fifth wheel', () => {
    assert.equal(C.rating(truck(), trailer()), 10000);
    assert.equal(C.rating(truck(), fifth()), 14000);
    assert.equal(C.rating(truck(), fifth({ type: 'fw' })), 14000);
  });
  test('falls back to the conventional rating when the truck has no fifth-wheel rating', () => {
    assert.equal(C.rating(truck({ fw: 0 }), fifth()), 10000);
  });
  test('tongue weight target range: 10-15% bumper pull, 15-25% gooseneck / fifth wheel', () => {
    assert.deepEqual([...C.range(trailer())], [10, 15, 12]);
    assert.deepEqual([...C.range(fifth())], [15, 25, 20]);
  });
});

describe('tongue weight', () => {
  test('empty trailer: the empty tongue share of the dry weight', () => {
    const c = calc();
    close(c.G, 2000); close(c.TW, 200); close(c.twPct, 10); close(c.Ta, 1800);
  });
  test('cargo centred over the axles adds nothing to the tongue', () => {
    const c = calc({ items: [onDeck(1000, 10)] });
    close(c.G, 3000); close(c.TW, 200); close(c.Ta, 2800);
  });
  test('cargo ahead of the axles adds by the lever rule: w x distance ahead / ball-to-axle distance', () => {
    const c = calc({ items: [onDeck(1000, 3)] });// 7 ft ahead of the axles, which are 14 ft behind the ball
    close(c.TW, 200 + 1000 * 7 / 14); close(c.G, 3000); close(c.TW + c.Ta, c.G);
  });
  test('cargo behind the axles takes weight off the tongue', () => {
    const c = calc({ items: [onDeck(500, 14)] });
    close(c.TW, 200 - 500 * 4 / 14);
  });
  test('a tail-heavy load can lift the tongue, floored at -30% of the trailer weight', () => {
    const c = calc({ trailer: trailer({ len: 30 }), items: [onDeck(5000, 29)] });
    close(c.TW, -0.3 * c.G);
  });
  test('cargo in the truck bed or left staged does not count toward the trailer', () => {
    const c = calc({ items: [onDeck(300, 1, { zone: 'bed', u: 2 }), onDeck(400, 0, { zone: 'stage', u: 0 })] });
    close(c.G, 2000); close(c.TW, 200); close(c.cargoB, 300);
  });
  test('the trailer-pitch correction (dTW) adds straight onto tongue weight', () => {
    close(calc({ dTW: 75 }).TW, 275);
  });
});

describe('truck axle loads, payload and combined weight', () => {
  test('tongue weight on a bumper pull: rear axle gains more than the tongue, the front axle is lifted', () => {
    const c = calc();// TW 200 lb, 4 ft behind the 12 ft wheelbase
    close(c.R, 2400 + 200 * 16 / 12); close(c.F, 3600 - 200 * 4 / 12); close(c.frontLoss, 200 * 4 / 12);
    close(c.truck, 6200); close(c.pay, 200); close(c.payCap, 3000);
    close(c.GCW, 8000);
  });
  test('weights are conserved: truck + trailer axles = curb + everything aboard', () => {
    const c = calc({ items: [onDeck(1200, 4), onDeck(300, 3, { id: 2, zone: 'bed', u: 3 })] }, { cab: { n: 3, avg: 180, cargo: 60 }, hw: 90 });
    close(c.truck, c.F + c.R); close(c.GCW, c.truck + c.Ta, 1e-6);
    close(c.GCW, 6000 + 3 * 180 + 60 + 90 + 300 + 3200, 1e-6);
  });
  test('front-seat passengers split by their position in the wheelbase', () => {
    const c = calc({ trailer: NONE }, { cab: { n: 2, avg: 200, cargo: 0 } });
    close(c.R, 2400 + 400 * 0.27); close(c.F, 3600 + 400 * 0.73); close(c.pay, 400);
  });
  test('bed cargo over the rear axle all goes on the rear axle', () => {
    const c = calc({ trailer: NONE, items: [onDeck(500, 0, { zone: 'bed', u: 3.6 })] });// bed starts 8.4 ft back, so 3.6 ft in is the rear axle
    close(c.R, 2900); close(c.F, 3600);
  });
  test('no trailer: hitch hardware is assumed off and there is no tongue, trailer or GCW beyond the truck', () => {
    const c = calc({ trailer: NONE }, { hw: 90 });
    assert.equal(c.none, true); close(c.TW, 0); close(c.Ta, 0); close(c.truck, 6000); close(c.GCW, 6000);
  });
  test('gooseneck: the kingpin load sits just ahead of the rear axle and adds a little to the front axle', () => {
    C.setPlan({});
    const c = C.compute0({ truck: truck(), trailer: fifth(), items: [] });
    close(c.TW, 800); close(c.twPct, 20);
    close(c.R, 2400 + 800 * 11.8 / 12); close(c.F, 3600 + 800 * 0.2 / 12); close(c.truck, 6800);
    close(c.rate, 14000);
  });
});

describe('weight-distribution hitch', () => {
  const base = calc();
  test('restores the set share of the load lifted off the steer axle', () => {
    const half = calc({}, { wdh: { on: true, f: 50 } }), full = calc({}, { wdh: { on: true, f: 100 } });
    close(half.frontLoss, base.frontLoss / 2); close(full.frontLoss, 0, 1e-9); close(full.F, 3600);
  });
  test('moves weight to the trailer axles without changing the combined weight or the scale tongue weight', () => {
    const w = calc({}, { wdh: { on: true, f: 50 } });
    assert.ok(w.Ta > base.Ta); close(w.GCW, base.GCW); close(w.TW, base.TW);
  });
  test('does nothing on a gooseneck', () => {
    C.setPlan({}); const a = C.compute0({ truck: truck(), trailer: fifth() });
    C.setPlan({ wdh: { on: true, f: 100 } }); const b = C.compute0({ truck: truck(), trailer: fifth() });
    close(a.F, b.F); close(a.R, b.R);
  });
});

describe('rating checks', () => {
  test('a light, well-matched rig raises no rating or load problems', () => {
    const bad = messages(calc({ items: [onDeck(1000, 8)] })).filter((m) => m.level !== 'info');
    assert.deepEqual(bad, []);
  });
  test('tongue weight under 10% is flagged', () => {
    const m = find(calc({ items: [onDeck(1000, 13)] }), /Tongue weight .* below 10%/);
    assert.equal(m?.level, 'bad');
  });
  test('tongue weight just over 15% warns, well over is bad', () => {
    assert.equal(find(calc({ trailer: trailer({ ep: 17 }) }), /above 15%/)?.level, 'warn');
    assert.equal(find(calc({ trailer: trailer({ ep: 25 }) }), /above 15%/)?.level, 'bad');
  });
  test('trailer over its GVWR', () => {
    const m = find(calc({ trailer: trailer({ gvwr: 1500 }) }), /over its GVWR/);
    assert.equal(m?.level, 'bad'); assert.match(m.text, /500 lb over/);
  });
  test("trailer over the truck's tow rating, and the 80% margin warning", () => {
    assert.match(find(calc({ truck: truck({ tow: 1800 }) }), /tow rating/)?.text, /200 lb over the truck's conventional tow rating/);
    assert.match(find(calc({ truck: truck({ tow: 2400 }) }), /tow rating/)?.text, /83% of tow rating/);
  });
  test('gooseneck is checked against the fifth-wheel/gooseneck rating, not the conventional one', () => {
    C.setPlan({});
    assert.equal(find(C.compute0({ truck: truck({ tow: 1000 }), trailer: fifth() }), /tow rating/), undefined);
    assert.match(find(C.compute0({ truck: truck({ fw: 3000 }), trailer: fifth() }), /tow rating/)?.text, /fifth-wheel\/gooseneck tow rating/);
  });
  test('tongue weight over the hitch / receiver rating (bumper pull only)', () => {
    assert.equal(find(calc({ truck: truck({ tw: 150 }) }), /hitch\/receiver rating/)?.level, 'bad');
    C.setPlan({});
    assert.equal(find(C.compute0({ truck: truck({ tw: 150 }), trailer: fifth() }), /hitch\/receiver rating/), undefined);
  });
  test('payload, axle ratings and GCWR', () => {
    const c = calc({ truck: truck({ gvwr: 6100, rawr: 2600, fawr: 3500, gcwr: 7500 }) });
    assert.match(find(c, /payload exceeded/)?.text, /exceeded by 100 lb/);
    assert.match(find(c, /Rear axle/)?.text, /67 lb over/);
    assert.ok(find(c, /Front axle is over/));
    assert.match(find(c, /GCWR/)?.text, /500 lb over GCWR/);
  });
  test('trailer axles over their combined rating', () => {
    assert.ok(find(calc({ trailer: trailer({ axles: 1, axcap: 1500 }) }), /Trailer axles are over/));
  });
  test('a gooseneck needs an open bed of about 5.5 ft or longer', () => {
    C.setPlan({});
    assert.ok(find(C.compute0({ truck: truck({ bed: 5 }), trailer: fifth() }), /needs an open pickup bed/));
    assert.ok(find(C.compute0({ truck: truck({ cat: 'bof' }), trailer: fifth() }), /needs an open pickup bed/));
    assert.equal(find(C.compute0({ truck: truck(), trailer: fifth() }), /needs an open pickup bed/), undefined);
  });
  test('trailer brakes: required over 3,000 lb, a warning from 1,500 lb', () => {
    assert.equal(find(calc({ trailer: trailer({ brakes: 'none', dry: 3200 }) }), /No trailer brakes/)?.level, 'bad');
    assert.equal(find(calc({ trailer: trailer({ brakes: 'none' }) }), /No trailer brakes/)?.level, 'warn');
    assert.equal(find(calc({ trailer: trailer({ brakes: 'none', dry: 1200 }) }), /No trailer brakes/), undefined);
  });
  test('weight distribution recommended over about 5,000 lb on a bumper pull', () => {
    assert.ok(find(calc({ items: [onDeck(3500, 10)] }), /weight-distribution hitch/));
    assert.equal(find(calc({ items: [onDeck(3500, 10)] }, { wdh: { on: true, f: 50 } }), /weight-distribution hitch/), undefined);
  });
  test('truck only: payload and axles, no tongue or trailer checks', () => {
    const c = calc({ trailer: NONE, truck: truck({ gvwr: 6300 }) }, { cab: { n: 2, avg: 200, cargo: 0 } });
    const m = messages(c);
    assert.ok(m.some((x) => /payload exceeded by 100 lb/.test(x.text)));
    assert.ok(!m.some((x) => /Tongue|Trailer|GCWR/.test(x.text)));
  });
  test('licence notes by GVWR', () => {
    assert.ok(find(calc({ trailer: NONE, truck: truck({ gvwr: 11000 }) }), /USDOT number/));
    assert.ok(find(calc({ trailer: NONE, truck: truck({ gvwr: 26001 }) }), /Class B CDL/));
    assert.ok(find(calc({ trailer: trailer({ gvwr: 12000 }), truck: truck({ gvwr: 15000 }) }), /Class A CDL/));
  });
});

describe('summary helpers', () => {
  test('status: ok, warn above 92% of the cap, bad over it', () => {
    assert.equal(C.status(900, 1000), 'ok'); assert.equal(C.status(930, 1000), 'warn'); assert.equal(C.status(1001, 1000), 'bad');
    assert.equal(C.status(850, 1000, 0.8), 'warn');
  });
  test('util is the highest share of any rating, and tier labels it', () => {
    const c = calc({ truck: truck({ tw: 250 }) });// tongue 200 of 250 lb is the tightest rating
    close(C.util(c), 0.8);
    assert.deepEqual([...C.tier(0.8)], ['Best fit', 'ok']);
    assert.deepEqual([...C.tier(0.9)], ['Good', 'ok']);
    assert.deepEqual([...C.tier(0.95)], ['Tight', 'warn']);
  });
});

describe('trailer level', () => {
  test('the recommended ball mount leaves the coupler about 1/2 in low', () => {
    C.setPlan({});
    const c = C.compute({ truck: truck(), trailer: trailer(), items: [onDeck(1000, 8)] });
    assert.ok(c.level, 'level is computed for a trailer');
    assert.ok(Math.abs(c.level.off + 0.5) <= 0.5, `coupler offset ${c.level.off}`);
    assert.equal(c.level.band, 'ok'); assert.equal(c.level.auto, true);
  });
  test('a nose-high trailer is flagged and carries less tongue weight', () => {
    const items = [onDeck(1000, 8)];
    C.setPlan({});
    const flat = C.compute0({ truck: truck(), trailer: trailer(), items });
    C.setPlan({ hitch: { mount: 6, head: null } });
    const high = C.compute({ truck: truck(), trailer: trailer(), items });
    assert.ok(high.level.off > 3, `coupler offset ${high.level.off}`);
    assert.ok(high.TW < flat.TW, `tongue ${high.TW} should be under ${flat.TW}`);
    assert.equal(C.levelChecks(high).find(([, t]) => /nose-high/.test(t))?.[0], 'bad');
  });
  test('a nose-down trailer carries more tongue weight', () => {
    const items = [onDeck(1000, 8)];
    C.setPlan({});
    const flat = C.compute0({ truck: truck(), trailer: trailer(), items });
    C.setPlan({ hitch: { mount: -6, head: null } });
    const low = C.compute({ truck: truck(), trailer: trailer(), items });
    assert.ok(low.level.off < -4); assert.ok(low.TW > flat.TW);
  });
  test('no level for a truck on its own', () => {
    C.setPlan({}); assert.equal(C.compute({ truck: truck(), trailer: NONE }).level, undefined);
  });
});

describe('packing and balancing', () => {
  test('balancing moves the load so tongue weight lands on the 12% bumper-pull target', () => {
    const items = [onDeck(1500, 14, { L: 6, W: 5 })];
    C.setPlan({ items });
    C.balanceList(items, truck(), trailer());
    close(C.compute0({ truck: truck(), trailer: trailer(), items }).twPct, 12, 0.3);
  });
  test('packing reports whether everything fits on the deck', () => {
    const box = (id) => ({ id, name: 'Pallet', w: 500, L: 4, W: 4, H: 4, zone: 'stage', u: 0, y: 0 });
    C.setPlan({});
    // 4 ft pallets on a 7 ft wide, 16 ft deck go one per row, packed from 0.2 ft behind the front wall
    assert.equal(C.pack([1, 2, 3].map(box), truck(), trailer()), true);
    assert.equal(C.pack([1, 2, 3, 4].map(box), truck(), trailer()), false);
    assert.equal(C.pack([1, 2, 3, 4].map(box), truck(), trailer({ len: 18 })), true);
  });
});
