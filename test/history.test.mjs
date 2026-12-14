import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { GENESIS, GROWTH_PCT, append, verify, anchorsOf, diff, findings, entryHash } from '../src/history.mjs';
import { sha, canon } from '../src/hash.mjs';

const rec = (o = {}) => ({ purpose: 'p', limitations: ['a', 'b'], evaluations: [{ id: 'E1' }], population: { size: 1000 }, dataCategories: ['identity'], ...o });
const build = (...versions) => versions.reduce((c, [r, at]) => append(c, r, at).chain, []);
const promise = (amountMinor, madeOn = '2025-03-14') => ({ promise: { amountMinor, currency: 'GBP', period: 'annual', basis: 'gross', madeOn, source: 's' }, actual: { amountMinor: 700000, runningCostMinor: 0, measuredBy: 'independent', asOf: '2026-06-30', currency: 'GBP', period: 'annual' } });

test('a version is chained to the one before it by SHA-256', () => {
  assert.equal(GENESIS, '0'.repeat(64)); assert.equal(GROWTH_PCT, 20);
  const a = append([], rec(), '2025-01-01'); assert.equal(a.ok, true); assert.equal(a.why, ''); const e = a.chain[0];
  assert.deepEqual(Object.keys(e), ['n', 'at', 'prev', 'record', 'hash']); assert.equal(e.n, 1); assert.equal(e.prev, GENESIS); assert.equal(e.hash, sha(canon({ n: 1, at: '2025-01-01', prev: GENESIS, record: rec() }))); assert.equal(e.hash, entryHash(1, '2025-01-01', GENESIS, rec()));
  const b = append(a.chain, rec({ purpose: 'q' }), '2025-01-01'); assert.equal(b.ok, true); assert.equal(b.chain.length, 2); assert.equal(b.chain[1].n, 2); assert.equal(b.chain[1].prev, e.hash); assert.equal(a.chain.length, 1, 'the old chain is not changed');
  assert.deepEqual(b.chain[0], e);
});

test('append refuses a bad date, a date going backwards, and what is not a record', () => {
  const c = build([rec(), '2025-06-01']);
  for (const at of ['2025-02-30', '2025-5-1', '', null, 5]) { const r = append(c, rec(), at); assert.equal(r.ok, false); assert.match(r.why, /not a real date/); assert.equal(r.chain, c); }
  let r = append(c, rec(), '2025-05-31'); assert.equal(r.ok, false); assert.match(r.why, /before the one it follows/); assert.equal(r.chain, c);
  assert.equal(append(c, rec(), '2025-06-01').ok, true, 'the same day is allowed');
  for (const x of [null, 5, 'x', [], undefined]) { r = append(c, x, '2025-07-01'); assert.equal(r.ok, false); assert.match(r.why, /must be a record/); assert.equal(r.chain, c); }
  assert.deepEqual(append('nonsense', rec(), '2025-01-01').chain.length, 1); assert.deepEqual(append(null, rec(), '2025-01-01').chain.length, 1);
  assert.deepEqual(append('x', 5, '2025-01-01').chain, []);
});

test('verify: an untouched chain is whole, and each break is named at its place', () => {
  const c = build([rec(), '2025-01-01'], [rec({ purpose: 'q' }), '2025-02-01'], [rec({ purpose: 'r' }), '2025-03-01']);
  assert.deepEqual(verify(c), { ok: true, brokenAt: 0, why: '' }); assert.equal(verify([]).ok, true);
  assert.deepEqual(verify(c, anchorsOf(c)), { ok: true, brokenAt: 0, why: '' });
  const edit = JSON.parse(JSON.stringify(c)); edit[1].record.purpose = 'x'; let v = verify(edit); assert.equal(v.ok, false); assert.equal(v.brokenAt, 2); assert.match(v.why, /edited/);
  const num = JSON.parse(JSON.stringify(c)); num[2].n = 9; v = verify(num); assert.equal(v.brokenAt, 3); assert.match(v.why, /numbers/);
  const prev = JSON.parse(JSON.stringify(c)); prev[1].prev = GENESIS; v = verify(prev); assert.equal(v.brokenAt, 2); assert.match(v.why, /point at the one before/);
  const dated = JSON.parse(JSON.stringify(c)); dated[1].at = '2025-02-30'; v = verify(dated); assert.equal(v.brokenAt, 2); assert.match(v.why, /dated wrongly/);
  const back = JSON.parse(JSON.stringify(c)); back[1].at = '2024-12-31'; v = verify(back); assert.equal(v.brokenAt, 2); assert.match(v.why, /dated wrongly/);
  const first = JSON.parse(JSON.stringify(c)); first[0].prev = 'x'; assert.equal(verify(first).brokenAt, 1);
  for (const x of [null, 'x', {}, 5, undefined]) { v = verify(x); assert.deepEqual(v, { ok: false, brokenAt: 0, why: 'not a chain' }); }
  assert.equal(verify([null]).ok, false); assert.equal(verify([{}]).brokenAt, 1);
  const same = build([rec(), '2025-01-01'], [rec(), '2025-01-01']); assert.equal(verify(same).ok, true, 'two versions on one day verify');
});

test('anchors: a rewrite and a cut-back are caught only when the published hashes are held', () => {
  const c = build([rec(), '2025-01-01'], [rec({ purpose: 'q' }), '2025-02-01'], [rec({ purpose: 'r' }), '2025-03-01']);
  const anchors = anchorsOf(c); assert.deepEqual(anchors.map((a) => a.n), [1, 2, 3]); assert.deepEqual(Object.keys(anchors[0]), ['n', 'hash']);
  const cut = c.slice(0, 2); assert.equal(verify(cut).ok, true); let v = verify(cut, anchors); assert.equal(v.ok, false); assert.equal(v.brokenAt, 3); assert.match(v.why, /cut back/);
  const re = JSON.parse(JSON.stringify(c)); re[1].record.purpose = 'rewritten'; re[1].hash = entryHash(2, re[1].at, re[1].prev, re[1].record); re[2].prev = re[1].hash; re[2].hash = entryHash(3, re[2].at, re[2].prev, re[2].record);
  assert.equal(verify(re).ok, true); v = verify(re, anchors); assert.equal(v.ok, false); assert.equal(v.brokenAt, 2); assert.match(v.why, /rewritten/);
  assert.equal(verify(c, anchors.slice(0, 1)).ok, true); assert.equal(verify(c, [anchors[2]]).ok, true);
  for (const n of [0, -1, 1.5, 'x', null, 4]) { v = verify(c, [{ n, hash: 'x' }]); assert.equal(v.ok, false, String(n)); assert.match(v.why, /cut back/); }
  assert.equal(verify(c, [{ n: 1, hash: 'x' }]).ok, false);
  assert.equal(verify(c, 'x').ok, true); assert.equal(verify(c, null).ok, true);
  assert.deepEqual(verify(c, [{ n: 0 }]).brokenAt, 0); assert.deepEqual(verify(c, [{ n: 4 }]).brokenAt, 4); assert.deepEqual(verify(c, [{ n: 1.5 }]).brokenAt, 0);
  assert.deepEqual(anchorsOf(null), []); assert.deepEqual(anchorsOf('x'), []); assert.equal(K.verify, verify);
});

test('diff: what changed between two records, by path, in order', () => {
  assert.deepEqual(diff({ a: 1, b: { c: 2 } }, { a: 1, b: { c: 2 } }), []);
  assert.deepEqual(diff({ a: 1 }, { a: 2 }), [{ path: 'a', kind: 'changed', from: '1', to: '2' }]);
  assert.deepEqual(diff({ a: 1 }, { a: 1, z: 'x' }), [{ path: 'z', kind: 'added', from: null, to: '"x"' }]);
  assert.deepEqual(diff({ a: 1, y: 2 }, { a: 1 }), [{ path: 'y', kind: 'removed', from: '2', to: null }]);
  assert.deepEqual(diff({ l: ['a', 'b'] }, { l: ['a', 'c', 'd'] }), [{ path: 'l[1]', kind: 'changed', from: '"b"', to: '"c"' }, { path: 'l[2]', kind: 'added', from: null, to: '"d"' }]);
  assert.deepEqual(diff({ p: { q: { r: 1 } } }, { p: { q: { r: 2 } } }), [{ path: 'p.q.r', kind: 'changed', from: '1', to: '2' }]);
  assert.deepEqual(diff({ a: 1, b: 1 }, { b: 2, a: 2 }).map((d) => d.path), ['a', 'b']);
  assert.deepEqual(diff({ o: {} }, { o: { k: 1 } }), [{ path: 'o', kind: 'removed', from: '{}', to: null }, { path: 'o.k', kind: 'added', from: null, to: '1' }]);
  assert.deepEqual(diff(1, 2), [{ path: '', kind: 'changed', from: '1', to: '2' }]); assert.deepEqual(diff(null, null), []);
  assert.deepEqual(diff({ x: [] }, { x: [] }), []);
  let deepA = 1, deepB = 2; for (let i = 0; i < 20; i++) { deepA = { k: deepA }; deepB = { k: deepB }; }
  assert.equal(diff(deepA, deepB).length, 1); assert.equal(diff(deepA, deepB)[0].path.split('.').length, 12, 'depth is capped, the rest is compared as one value');
  assert.doesNotThrow(() => diff({ get v() { throw new Error('x'); } }, { v: 1 }));
});

test('findings: a promise restated, and a goalpost moved', () => {
  const short = rec({ savings: promise(1000000) }), met = rec({ savings: promise(500000) });
  let f = findings(build([short, '2025-04-01'], [met, '2026-07-15']));
  assert.deepEqual(f.map((x) => x.code), ['promise-restated', 'goalpost-moved']); assert.equal(f[0].n, 2); assert.equal(f[0].at, '2026-07-15'); assert.match(f[0].detail, /promised 1000000 on 2025-03-14, now 500000 on 2025-03-14/); assert.match(f[1].detail, /goalpost|promise was short/);
  f = findings(build([short, '2025-04-01'], [rec({ savings: promise(1000000, '2026-01-01') }), '2026-07-15'])); assert.deepEqual(f.map((x) => x.code), ['promise-restated'], 'a new date for the same amount is a restatement');
  f = findings(build([short, '2025-04-01'], [rec({ savings: promise(800000) }), '2026-07-15'])); assert.deepEqual(f.map((x) => x.code), ['promise-restated'], 'lowered but still short: not moved to met');
  f = findings(build([met, '2025-04-01'], [short, '2026-07-15'])); assert.deepEqual(f.map((x) => x.code), ['promise-restated'], 'raised: restated, not a goalpost');
  f = findings(build([short, '2025-04-01'], [rec({ savings: promise(1000000) }), '2026-07-15'])); assert.deepEqual(f, []);
  f = findings(build([rec(), '2025-04-01'], [short, '2026-07-15'])); assert.deepEqual(f, [], 'a promise made later is not a restatement');
});

test('findings: a limitation dropped, unless something new was tested', () => {
  let f = findings(build([rec(), '2025-01-01'], [rec({ limitations: ['a'] }), '2025-02-01'])); assert.deepEqual(f.map((x) => [x.code, x.detail]), [['limitation-removed', 'b']]);
  f = findings(build([rec(), '2025-01-01'], [rec({ limitations: [] }), '2025-02-01'])); assert.equal(f[0].detail, 'a | b');
  f = findings(build([rec(), '2025-01-01'], [rec({ limitations: ['a'], evaluations: [{ id: 'E1' }, { id: 'E2' }] }), '2025-02-01'])); assert.deepEqual(f, [], 'a new evaluation came with it');
  f = findings(build([rec(), '2025-01-01'], [rec({ limitations: ['a', 'b', 'c'] }), '2025-02-01'])); assert.deepEqual(f, [], 'adding a limitation is fine');
});

test('findings: an evaluation removed', () => {
  const f = findings(build([rec({ evaluations: [{ id: 'E1' }, { id: 'E2' }] }), '2025-01-01'], [rec({ evaluations: [{ id: 'E2' }] }), '2025-02-01'])); assert.deepEqual(f.map((x) => [x.code, x.detail]), [['evaluation-removed', 'E1']]);
  assert.deepEqual(findings(build([rec(), '2025-01-01'], [rec({ evaluations: [{ id: 'E1' }, { id: 'E3' }] }), '2025-02-01'])), []);
});

test('findings: a population that grew by a fifth with nothing new tested', () => {
  const grow = (size, evals) => findings(build([rec(), '2025-01-01'], [rec({ population: { size }, evaluations: evals || [{ id: 'E1' }] }), '2025-02-01'])).map((x) => [x.code, x.detail]);
  assert.deepEqual(grow(1200), [['population-grew-unevaluated', '1000 to 1200']]); assert.deepEqual(grow(1199), [], 'under a fifth'); assert.deepEqual(grow(1200, [{ id: 'E1' }, { id: 'E9' }]), [], 'a new evaluation came with it');
  assert.deepEqual(grow(900), []); assert.deepEqual(grow(5000), [['population-grew-unevaluated', '1000 to 5000']]);
  assert.deepEqual(findings(build([rec({ population: { size: 0 } }), '2025-01-01'], [rec({ population: { size: 50 } }), '2025-02-01'])), [], 'from nothing is not a percentage');
  assert.deepEqual(findings(build([rec({ population: { size: null } }), '2025-01-01'], [rec({ population: { size: 50 } }), '2025-02-01'])), []);
  assert.deepEqual(findings(build([rec(), '2025-01-01'], [rec({ population: { size: null } }), '2025-02-01'])), []);
});

test('findings: a data category added, a special one said so', () => {
  const f = findings(build([rec(), '2025-01-01'], [rec({ dataCategories: ['identity', 'health', 'financial'] }), '2025-02-01'])); assert.deepEqual(f.map((x) => [x.code, x.detail]), [['data-category-added', 'health (special) | financial']]);
  assert.deepEqual(findings(build([rec({ dataCategories: ['identity', 'health'] }), '2025-01-01'], [rec({ dataCategories: ['identity'] }), '2025-02-01'])), [], 'taking data away is not reported here');
});

test('findings: every pair of neighbours, in order, and nothing from a short or odd chain', () => {
  const c = build([rec(), '2025-01-01'], [rec({ limitations: ['a'] }), '2025-02-01'], [rec({ limitations: ['a'], dataCategories: ['identity', 'tax'] }), '2025-03-01']);
  assert.deepEqual(findings(c).map((x) => [x.n, x.code]), [[2, 'limitation-removed'], [3, 'data-category-added']]);
  assert.deepEqual(findings([]), []); assert.deepEqual(findings(build([rec(), '2025-01-01'])), []);
  for (const x of [null, 'x', 5, {}, [null, null], [{}, {}]]) assert.deepEqual(findings(x), []);
  assert.doesNotThrow(() => findings([{ get record() { throw new Error('x'); } }, { record: rec() }]));
});
