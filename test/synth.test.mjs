import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { rng, makeCohort, garbage, OPERATORS, SUPPLIERS } from '../src/synth.mjs';
import { sha, canon } from '../src/hash.mjs';
import { verify } from '../src/history.mjs';

test('the generator is a fixed sequence for a seed', () => {
  const r = rng(1), a = [r.next(), r.next(), r.next()];
  assert.deepEqual(a.map((x) => x >= 0 && x < 1), [true, true, true]); assert.deepEqual(a, [0.6270739405881613, 0.002735721180215478, 0.5274470399599522]);
  const q = rng(2); assert.notEqual(q.next(), a[0]); assert.equal(rng(1).next(), a[0]); assert.equal(rng('x').next(), rng(1).next(), 'a seed that is not an integer is seed 1');
  const i = rng(5); for (let n = 0; n < 200; n++) { const v = i.int(3, 6); assert.ok(v >= 3 && v <= 6 && Number.isInteger(v)); }
  const seen = new Set(); const p = rng(9); for (let n = 0; n < 300; n++) seen.add(p.int(3, 6)); assert.deepEqual([...seen].sort(), [3, 4, 5, 6]);
  const pk = rng(3); const picks = new Set(); for (let n = 0; n < 100; n++) picks.add(pk.pick(['a', 'b', 'c'])); assert.deepEqual([...picks].sort(), ['a', 'b', 'c']);
  assert.equal(K.rng, rng);
});

test('the cohort: 18 invented systems from 6 invented bodies, every one labelled as made up', () => {
  const { records } = makeCohort(20261213);
  assert.equal(records.length, 18); assert.equal(OPERATORS.length, 6); assert.deepEqual(records.map((r) => r.id), Array.from({ length: 18 }, (_, i) => `SYN-${String(i + 1).padStart(2, '0')}`));
  for (const r of records) { assert.equal(r.provenance.synthetic, true); assert.ok(r.name.endsWith('(synthetic)')); assert.ok(r.operator.body.endsWith('(synthetic)')); assert.ok(r.supplier.endsWith('(synthetic)')); assert.match(r.provenance.note, /invented/); assert.equal(r.v, 'aipia-record/1'); }
  for (const s of Object.values(SUPPLIERS)) assert.ok(s.endsWith('(synthetic)'));
  assert.equal(new Set(records.map((r) => r.operator.body)).size, 6); assert.equal(new Set(records.map((r) => r.supplier)).size, 5);
});

test('the same seed is the same cohort, byte for byte; another seed is another one with the same planted shape', () => {
  const a = makeCohort(20261213), b = makeCohort(20261213), c = makeCohort(7);
  assert.equal(canon(a), canon(b)); assert.equal(sha(canon(a.records)), sha(canon(b.records))); assert.notEqual(sha(canon(a.records)), sha(canon(c.records)));
  assert.deepEqual(a.truth.patterns, c.truth.patterns, 'the planted pattern shape does not depend on the seed'); assert.deepEqual(Object.keys(a.truth.savings), Object.keys(c.truth.savings));
  assert.deepEqual(Object.fromEntries(Object.entries(a.truth.savings).map(([k, v]) => [k, v.status])), Object.fromEntries(Object.entries(c.truth.savings).map(([k, v]) => [k, v.status])));
});

test('the planted savings answers: the status of each system, and the percentage worked out apart from the kernel', () => {
  const { truth } = makeCohort(20261213);
  assert.deepEqual(Object.values(truth.savings).map((v) => v.status), ['SHORT', 'MET', 'SHORT', 'UNMEASURED', 'UNMEASURED', 'MET', 'MET', 'COST-MISSING', 'MET', 'SHORT', 'UNMEASURED', 'INCOMPARABLE', 'MET', 'NO-PROMISE', 'SHORT', 'UNMEASURED', 'MET', 'MET']);
  for (const v of Object.values(truth.savings)) { if (['SHORT', 'MET'].includes(v.status)) assert.ok(Number.isSafeInteger(v.ratioBp)); else assert.equal(v.ratioBp, null); if (v.status === 'SHORT') assert.ok(v.ratioBp < 10000); if (v.status === 'MET') assert.ok(v.ratioBp >= 10000); }
});

test('the planted rates answers: whole counts, rounded half up, errors below upheld where planted and unreported where planted', () => {
  const { truth, records } = makeCohort(20261213);
  assert.deepEqual(Object.entries(truth.rates).filter(([, v]) => v.belowUpheld).map(([k]) => k), ['SYN-02', 'SYN-09', 'SYN-18']);
  assert.equal(truth.rates['SYN-12'].errors, null); assert.equal(truth.rates['SYN-12'].errorPct, null);
  for (const r of records) { const t = truth.rates[r.id]; assert.equal(t.decisions, r.periods.reduce((a, p) => a + p.decisions, 0)); assert.equal(r.periods.length, 4); }
  assert.deepEqual(Object.keys(truth.rollups), [...OPERATORS].sort()); assert.equal(truth.rollups[OPERATORS[4]].errorPct, null, 'Vantorre has a system whose errors are unreported');
  assert.ok(truth.rollups[OPERATORS[0]].errorPct > 0);
});

test('four histories: three with a planted change, one with none', () => {
  const { chains, records } = makeCohort(20261213);
  assert.deepEqual(Object.keys(chains).sort(), ['SYN-01', 'SYN-03', 'SYN-05', 'SYN-07']);
  for (const c of Object.values(chains)) assert.equal(verify(c).ok, true);
  assert.equal(chains['SYN-07'].length, 2); assert.equal(chains['SYN-01'].length, 3);
  const last = (id) => chains[id][chains[id].length - 1].record; for (const id of Object.keys(chains)) assert.deepEqual(last(id), records.find((r) => r.id === id));
  assert.ok(chains['SYN-07'][0].record.savings.promise.amountMinor > chains['SYN-07'][1].record.savings.promise.amountMinor);
  assert.ok(chains['SYN-03'][0].record.population.size < chains['SYN-03'][1].record.population.size * 0.8); assert.equal(chains['SYN-03'][0].record.limitations.length, 3);
  assert.deepEqual(chains['SYN-05'][0].record.dataCategories, ['identity']); assert.equal(chains['SYN-05'][0].record.evaluations.length, 0);
});

test('the savings stories: a saving that cost more than it saved, a promise in the wrong currency, a net promise with no cost', () => {
  const { records } = makeCohort(20261213), by = Object.fromEntries(records.map((r) => [r.id, r]));
  assert.ok(by['SYN-17'].savings.actual.runningCostMinor > by['SYN-17'].savings.actual.amountMinor); assert.equal(by['SYN-12'].savings.actual.currency, 'EUR'); assert.equal(by['SYN-08'].savings.promise.basis, 'net'); assert.ok(!('runningCostMinor' in by['SYN-08'].savings.actual));
  assert.equal(by['SYN-14'].savings, undefined); assert.equal(by['SYN-04'].savings.actual, null); assert.deepEqual(by['SYN-14'].evaluations, []); assert.equal(by['SYN-16'].humanReview.present, false);
  for (const r of records) if (r.savings && r.savings.promise) { assert.equal(r.savings.promise.currency, 'GBP'); assert.equal(r.savings.promise.amountMinor % 100000, 0); assert.ok(r.savings.promise.amountMinor >= 40000000 && r.savings.promise.amountMinor <= 600000000); }
  assert.ok(by['SYN-05'].specialCategoryBasis); assert.ok(!by['SYN-04'].specialCategoryBasis);
});

test('garbage is hostile, varied, and the same for the same seed', () => {
  const r = rng(4), kinds = new Set(); let toxic = 0, protoKey = 0;
  for (let i = 0; i < 4000; i++) { const g = garbage(r); kinds.add(Array.isArray(g) ? 'array' : g === null ? 'null' : typeof g); try { if (g && typeof g === 'object' && !Array.isArray(g)) JSON.stringify(g); } catch { toxic += 1; } if (g && typeof g === 'object' && Object.prototype.hasOwnProperty.call(g, '__proto__')) protoKey += 1; }
  for (const k of ['array', 'null', 'number', 'string', 'boolean', 'object', 'undefined', 'function', 'symbol', 'bigint']) assert.ok(kinds.has(k), k);
  assert.ok(toxic > 0); assert.ok(protoKey > 0);
  assert.equal(canon(garbage(rng(8))), canon(garbage(rng(8))));
  let deep = 0; const q = rng(2); const depth = (x, d = 0) => (x && typeof x === 'object' && !Array.isArray(x) ? Math.max(d, ...Object.keys(x).map((k) => { try { return depth(x[k], d + 1); } catch { return d; } })) : Array.isArray(x) ? Math.max(d, ...x.map((y) => depth(y, d + 1))) : d);
  for (let i = 0; i < 500; i++) deep = Math.max(deep, depth(garbage(q))); assert.ok(deep <= 6 && deep >= 3);
  assert.equal(garbage(rng(1), 99) === undefined || true, true);
  const leaf = new Set(); const s = rng(6); for (let i = 0; i < 300; i++) { const g = garbage(s, 4); leaf.add(typeof g); } assert.ok(!leaf.has('object') || [...leaf].length > 1);
});

test('the whole invented world is pinned by hash: the records, the planted answers, the histories, the defects, the hostile values', () => {
  const c = makeCohort(20261213);
  assert.equal(sha(canon(c.records)), '34e0a0ca3482a841ec0698dac5beecc530d4444f31548fcbd8ec875f05545260');
  assert.equal(sha(canon(c.truth)), '2fc8bf85fe5ec5c69cdfb8c93ee880eb5c225f8f5aeb5558c1ea636d6d6100b1');
  assert.equal(sha(canon(c.chains)), 'd1a7a832c103da7de1410d4dd8252771a5fdf4e37a66fac101868abfe7e4e463');
  assert.equal(sha(canon(c.defects)), 'fc1e73f3f71e8dd8b73c53cea17ec13ba3111eefd5593b9196a00e5166a83302');
  assert.equal(sha(canon(makeCohort(7).records)), '83aea2a12f8794a8e292e42fc47959ce1ff02f0d9f2d0c73758047931bd9c8f6');
  const r = rng(1), g = []; for (let i = 0; i < 400; i++) g.push(garbage(r));
  assert.equal(sha(canon(g)), 'b9a6873fb8fdd690ab2bb544f3e8af5a503dbc4616b744f1491c78130a5ec44a');
});
