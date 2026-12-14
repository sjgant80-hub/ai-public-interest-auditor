import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { detect, DEFAULTS } from '../src/patterns.mjs';
import { makeCohort, rng } from '../src/synth.mjs';

const { records, truth } = makeCohort(20261213);
const sys = (id, body, tags = [], extra = {}) => ({ id, operator: { body, department: 'd' }, failureModes: tags.map((tag) => ({ tag, evidence: 'operator-report' })), ...extra });
const view = (d) => d.patterns.map((p) => `${p.kind}:${p.key}:${p.systems.join(',')}`);

test('the bar is three systems and two bodies', () => { assert.deepEqual(DEFAULTS, { minSystems: 3, minOperators: 2 }); assert.equal(K.detect, detect); });

test('the same failure in three systems of two bodies is a pattern', () => {
  const d = detect([sys('c', 'B', ['stale-data']), sys('a', 'A', ['stale-data']), sys('b', 'A', ['stale-data']), sys('z', 'A', [])]);
  assert.deepEqual(view(d), ['failure-mode:stale-data:a,b,c']); assert.deepEqual(d.patterns[0].operators, ['A', 'B']); assert.deepEqual(d.near, []); assert.equal(d.considered, 4);
});

test('two systems is near, one body is near, and each says why', () => {
  let d = detect([sys('a', 'A', ['stale-data']), sys('b', 'B', ['stale-data'])]); assert.deepEqual(d.patterns, []); assert.deepEqual(d.near, [{ kind: 'failure-mode', key: 'stale-data', systems: ['a', 'b'], operators: ['A', 'B'], why: 'only 2 systems; a pattern needs 3' }]);
  d = detect([sys('a', 'A', ['stale-data']), sys('b', 'A', ['stale-data']), sys('c', 'A', ['stale-data'])]); assert.deepEqual(d.patterns, []); assert.equal(d.near[0].why, 'all in 1 operator; a pattern needs 2');
  d = detect([sys('a', 'A', ['stale-data']), sys('b', 'B', ['stale-data']), sys('c', 'C', ['stale-data'])], { minOperators: 4 }); assert.equal(d.near[0].why, 'all in 3 operators; a pattern needs 4');
  d = detect([sys('a', 'A', ['stale-data'])]); assert.deepEqual(d.near, []); assert.deepEqual(d.patterns, []);
});

test('the bar can be moved, within reason', () => {
  const two = [sys('a', 'A', ['stale-data']), sys('b', 'B', ['stale-data'])];
  assert.equal(detect(two, { minSystems: 2 }).patterns.length, 1);
  for (const bad of [{ minSystems: 1 }, { minSystems: 0 }, { minSystems: 2.5 }, { minSystems: 'x' }, null, undefined, 5]) assert.equal(detect(two, bad).patterns.length, 0, JSON.stringify(bad));
  const one = [sys('a', 'A', ['stale-data']), sys('b', 'A', ['stale-data']), sys('c', 'A', ['stale-data'])];
  assert.equal(detect(one, { minOperators: 1 }).patterns.length, 1);
  for (const bad of [{ minOperators: 0 }, { minOperators: -1 }, { minOperators: 1.5 }, { minOperators: 'x' }]) assert.equal(detect(one, bad).patterns.length, 0, JSON.stringify(bad));
});

test('tags are read as the list reads them: case, spaces and underscores do not hide a failure', () => {
  const d = detect([sys('a', 'A', [' Stale_Data ']), sys('b', 'B', ['STALE DATA']), sys('c', 'C', ['stale-data'])]); assert.deepEqual(view(d), ['failure-mode:stale-data:a,b,c']);
  assert.deepEqual(detect([sys('a', 'A', ['vibes']), sys('b', 'B', ['vibes']), sys('c', 'C', ['vibes'])]).patterns, [], 'a tag that is not on the list is not counted');
  assert.deepEqual(detect([{ id: 'a', failureModes: [{ tag: 5 }, null, 'x'] }]).patterns, []);
});

test('a promise short, unmeasured, or errors below upheld, in three systems of two bodies', () => {
  const short = (id, body) => sys(id, body, [], { savings: { promise: { amountMinor: 1000, currency: 'GBP', period: 'annual', basis: 'gross', madeOn: '2025-01-01' }, actual: { amountMinor: 10, asOf: '2026-01-01', currency: 'GBP', period: 'annual', measuredBy: 'independent' } } });
  const un = (id, body) => sys(id, body, [], { savings: { promise: { amountMinor: 1000, currency: 'GBP', period: 'annual', basis: 'gross', madeOn: '2025-01-01' }, actual: null } });
  const cm = (id, body) => sys(id, body, [], { savings: { promise: { amountMinor: 1000, currency: 'GBP', period: 'annual', basis: 'net', madeOn: '2025-01-01' }, actual: { amountMinor: 10, asOf: '2026-01-01', currency: 'GBP', period: 'annual' } } });
  const below = (id, body) => sys(id, body, [], { periods: [{ period: 'q', decisions: 1000, errors: 1, appealsLodged: 100, appealsUpheld: 30 }] });
  assert.deepEqual(view(detect([short('a', 'A'), short('b', 'B'), short('c', 'A')])), ['promise-short:savings-below-promise:a,b,c']);
  assert.deepEqual(view(detect([un('a', 'A'), cm('b', 'B'), un('c', 'A')])), ['promise-unmeasured:savings-never-measured:a,b,c']);
  assert.deepEqual(view(detect([below('a', 'A'), below('b', 'B'), below('c', 'A')])), ['errors-below-upheld:errors-below-upheld:a,b,c']);
  assert.deepEqual(detect([short('a', 'A'), un('b', 'B'), below('c', 'A')]).patterns, [], 'three different kinds are not one pattern');
});

test('a shared supplier, the groups they share, and who is counted', () => {
  const mk = (id, body, supplier, groups, size) => sys(id, body, ['stale-data'], { supplier, population: { groups, size }, dataCategories: id === 'a' ? ['health'] : ['identity'] });
  let d = detect([mk('a', 'A', 'S', ['x', 'Y'], 100), mk('b', 'B', ' S ', ['y', 'z'], 50), mk('c', 'B', 'S', ['Y'], 0)]); let p = d.patterns[0];
  assert.equal(p.sharedSupplier, 'S'); assert.deepEqual(p.suppliers, ['S']); assert.deepEqual(p.groupsInCommon, ['y']); assert.equal(p.populationKnown, 150); assert.equal(p.populationUnknown, 0); assert.equal(p.special, true); assert.deepEqual(p.domains, []);
  d = detect([mk('a', 'A', 'S', [], 100), mk('b', 'B', 'T', [], null), mk('c', 'B', null, undefined, 'x')]); p = d.patterns[0];
  assert.equal(p.sharedSupplier, null); assert.deepEqual(p.suppliers, ['S', 'T']); assert.deepEqual(p.groupsInCommon, []); assert.equal(p.populationKnown, 100); assert.equal(p.populationUnknown, 2);
  d = detect([mk('b', 'A', 'S', ['q'], 1), mk('c', 'B', 'S', ['q'], 1), mk('d', 'B', null, ['q'], 1)]); assert.equal(d.patterns[0].sharedSupplier, null, 'one has no supplier named: not shared by all'); assert.equal(d.patterns[0].special, false);
  d = detect([sys('a', 'A', ['stale-data'], { domain: 'tax' }), sys('b', 'B', ['stale-data'], { domain: 'housing' }), sys('c', 'B', ['stale-data'], { domain: 'tax' })]); assert.deepEqual(d.patterns[0].domains, ['housing', 'tax']);
  d = detect([sys('a', 'A', ['stale-data'], { population: { groups: ['x', 3, ' '] } }), sys('b', 'B', ['stale-data'], { population: { groups: ['x'] } }), sys('c', 'B', ['stale-data'], { population: { groups: ['x', 'q'] } })]); assert.deepEqual(d.patterns[0].groupsInCommon, ['x']);
});

test('a system listed twice is counted once, one with no id is skipped, and nothing hostile throws', () => {
  const a = sys('a', 'A', ['stale-data']), b = sys('b', 'B', ['stale-data']);
  const d = detect([a, b, a, { ...a }]); assert.equal(d.duplicates, 2); assert.equal(d.considered, 2); assert.deepEqual(d.patterns, []); assert.equal(d.near[0].systems.length, 2);
  const e = detect([null, 5, 'x', {}, { id: ' ' }, { id: 4 }, [], a]); assert.equal(e.skipped, 7); assert.equal(e.considered, 1);
  for (const x of [null, undefined, 'x', 7, {}]) assert.deepEqual(detect(x), { patterns: [], near: [], duplicates: 0, skipped: 0, considered: 0 });
  assert.doesNotThrow(() => detect([{ id: 'a', get failureModes() { throw new Error('x'); }, get operator() { throw new Error('x'); } }, { id: 'b', failureModes: [{ get tag() { throw new Error('x'); } }] }]));
});

test('a function with an id is not a system', () => {
  const fn = () => 1; fn.id = 'f'; const d = detect([fn, sys('a', 'A')]); assert.equal(d.considered, 1);
  assert.equal(d.skipped, 1);
});

test('order of patterns: kind, then how many systems, then name', () => {
  const t = (id, body, tags) => sys(id, body, tags);
  const d = detect([t('1', 'A', ['stale-data', 'language-barrier']), t('2', 'B', ['stale-data', 'language-barrier']), t('3', 'C', ['stale-data', 'language-barrier', 'threshold-cliff']), t('4', 'A', ['stale-data']), t('5', 'B', ['threshold-cliff']), t('6', 'C', ['threshold-cliff'])]);
  assert.deepEqual(d.patterns.map((p) => p.key), ['stale-data', 'language-barrier', 'threshold-cliff'], 'four systems, then three, then three by name');
  const n = detect([t('1', 'A', ['threshold-cliff', 'stale-data']), t('2', 'B', ['threshold-cliff', 'stale-data'])]); assert.deepEqual(n.near.map((p) => p.key), ['stale-data', 'threshold-cliff']);
  const k = detect([t('1', 'A', ['stale-data', 'threshold-cliff']), t('2', 'B', ['stale-data', 'threshold-cliff']), t('3', 'C', ['stale-data'])], { minSystems: 2 }); assert.deepEqual(k.patterns.map((p) => p.key), ['stale-data', 'threshold-cliff']);
});

test('the invented cohort: every planted pattern and every planted near-miss, and nothing else', () => {
  const d = detect(records);
  assert.deepEqual(d.patterns.map((p) => ({ kind: p.kind, key: p.key, systems: p.systems, operators: p.operators, sharedSupplier: p.sharedSupplier })), truth.patterns);
  assert.deepEqual(d.near.map((p) => ({ kind: p.kind, key: p.key, systems: p.systems })).sort((a, b) => (a.key < b.key ? -1 : 1)), truth.near);
  assert.equal(d.patterns[1].sharedSupplier, 'Dunemark Identity (synthetic)'); assert.equal(d.patterns[0].sharedSupplier, null); assert.equal(d.patterns[0].special, true);
});

test('the answer does not depend on the order, or on the company it keeps', () => {
  const r = rng(11), want = JSON.stringify(detect(records));
  for (let i = 0; i < 10; i++) { const a = [...records]; for (let j = a.length - 1; j > 0; j--) { const k = r.int(0, j); [a[j], a[k]] = [a[k], a[j]]; } assert.equal(JSON.stringify(detect(a)), want); }
  const extra = records.slice(0, 10).map((x, i) => ({ id: `E${i}`, operator: x.operator, failureModes: [] }));
  assert.deepEqual(detect([...records, ...extra]).patterns, detect(records).patterns);
});
