import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { percent, systemRates, rollup, LOW_VOLUME } from '../src/rates.mjs';

const p = (o = {}) => ({ period: '2026-Q1', decisions: 1000, errors: 50, appealsLodged: 100, appealsUpheld: 30, ...o });
const sys = (...periods) => ({ periods });

test('percent: n over d to two places, or null, never zero for nothing', () => {
  assert.equal(percent(1, 3), 33.33); assert.equal(percent(2, 3), 66.67); assert.equal(percent(0, 5), 0); assert.equal(percent(5, 5), 100); assert.equal(percent(1, 8), 12.5); assert.equal(percent(1, 200), 0.5); assert.equal(percent(7, 2), 350);
  assert.equal(percent(5, 0), null); assert.equal(percent(0, 0), null); assert.equal(percent(null, 5), null); assert.equal(percent(5, null), null); assert.equal(percent(-1, 5), null); assert.equal(percent(1, -5), null); assert.equal(percent(1.5, 5), null); assert.equal(percent('1', 5), null); assert.equal(percent(1, 'x'), null);
  assert.equal(percent(2 ** 53, 5), null);
});

test('a system: counts pooled over its periods, rates from the pooled counts', () => {
  const r = systemRates(sys(p(), p({ period: '2026-Q2', decisions: 3000, errors: 150, appealsLodged: 300, appealsUpheld: 90 })));
  assert.deepEqual({ n: r.n, d: r.decisions, e: r.errors, l: r.appealsLodged, u: r.appealsUpheld }, { n: 2, d: 4000, e: 200, l: 400, u: 120 });
  assert.deepEqual({ e: r.errorPct, a: r.appealPct, u: r.upheldPct, o: r.overturnedPct }, { e: 5, a: 10, u: 30, o: 3 });
  assert.deepEqual(r.flags, []);
  const two = systemRates(sys(p({ decisions: 100, errors: 50, appealsLodged: 10, appealsUpheld: 5 }), p({ decisions: 900, errors: 0, appealsLodged: 90, appealsUpheld: 0 })));
  assert.equal(two.errorPct, 5, 'pooled: 50 of 1000, not the mean of 50% and 0%');
});

test('a period whose errors are not reported makes the error rate unreported, not low', () => {
  const r = systemRates(sys(p(), p({ errors: null })));
  assert.equal(r.errors, null); assert.equal(r.errorPct, null); assert.equal(r.decisions, 2000); assert.equal(r.appealPct, 10); assert.deepEqual(r.flags, []);
  assert.equal(systemRates(sys(p({ errors: 0 }))).errors, 0); assert.equal(systemRates(sys(p({ errors: 0 }))).errorPct, 0);
  assert.equal(systemRates(sys(p({ errors: 'x' }))).errors, null);
});

test('no periods: nothing is a rate, nothing is a flag', () => {
  for (const x of [null, undefined, {}, sys(), { periods: 'x' }, 5]) {
    const r = systemRates(x); assert.equal(r.n, 0); assert.equal(r.decisions, 0); assert.equal(r.errors, null); assert.equal(r.errorPct, null); assert.equal(r.appealPct, null); assert.equal(r.upheldPct, null); assert.deepEqual(r.flags, []); assert.deepEqual(r.series, []);
  }
});

test('a period with counts that are not counts is left out, not counted as zero', () => {
  const r = systemRates(sys(p(), p({ decisions: -1 }), p({ appealsLodged: 'x' }), p({ appealsUpheld: null }), null, 4));
  assert.equal(r.n, 1); assert.equal(r.decisions, 1000);
});

test('flags: errors-below-upheld, no-appeals-lodged, low-volume', () => {
  assert.deepEqual(systemRates(sys(p({ errors: 29, appealsUpheld: 30 }))).flags, ['errors-below-upheld']);
  assert.deepEqual(systemRates(sys(p({ errors: 30, appealsUpheld: 30 }))).flags, [], 'as many errors as overturned is not below');
  assert.deepEqual(systemRates(sys(p({ errors: null, appealsUpheld: 30 }))).flags, [], 'unreported is not below');
  assert.deepEqual(systemRates(sys(p({ errors: 0, appealsLodged: 0, appealsUpheld: 0 }))).flags, ['no-appeals-lodged']);
  assert.deepEqual(systemRates(sys(p({ decisions: 0, errors: 0, appealsLodged: 0, appealsUpheld: 0 }))).flags, ['low-volume'], 'no decisions: no appeals flag, but low volume');
  assert.equal(LOW_VOLUME, 100);
  assert.deepEqual(systemRates(sys(p({ decisions: 99, errors: 1, appealsLodged: 1, appealsUpheld: 0 }))).flags, ['low-volume']);
  assert.deepEqual(systemRates(sys(p({ decisions: 100, errors: 1, appealsLodged: 1, appealsUpheld: 0 }))).flags, []);
  assert.deepEqual(systemRates(sys(p({ decisions: 50, errors: 1, appealsLodged: 5, appealsUpheld: 3 }))).flags, ['errors-below-upheld', 'low-volume']);
});

test('the series is the periods in order, each with its own rates', () => {
  const r = systemRates(sys(p({ period: '2026-Q2', errors: 100 }), p({ period: '2026-Q1', errors: 50, decisions: 500 }), p({ period: '2025-Q4', errors: null })));
  assert.deepEqual(r.series, [{ period: '2025-Q4', errorPct: null, appealPct: 10 }, { period: '2026-Q1', errorPct: 10, appealPct: 20 }, { period: '2026-Q2', errorPct: 10, appealPct: 10 }]);
  assert.deepEqual(systemRates(sys(p({ period: 5 }), p({ decisions: 'x' }))).series, []);
  assert.deepEqual(systemRates(sys(p({ period: 'b' }), p({ period: 'a' }), p({ period: 'b' }))).series.map((s) => s.period), ['a', 'b', 'b']);
});

test('periods with the same name keep the order they were filed in', () => {
  const same = (e) => p({ period: '2026-Q1', errors: e });
  assert.deepEqual(systemRates(sys(same(1), same(2), same(3), same(4))).series.map((x) => x.errorPct), [0.1, 0.2, 0.3, 0.4]);
});

test('a roll-up pools the counts of every system in a group, keyed and sorted', () => {
  const a = { op: 'B', periods: [p({ decisions: 100, errors: 50, appealsLodged: 10, appealsUpheld: 5 })] }, b = { op: 'B', periods: [p({ decisions: 900, errors: 0, appealsLodged: 90, appealsUpheld: 0 })] }, c = { op: 'A', periods: [p()] };
  const out = rollup([a, b, c], (r) => r.op);
  assert.deepEqual(Object.keys(out), ['A', 'B']);
  assert.deepEqual(out.B, { systems: 2, n: 2, decisions: 1000, errors: 50, appealsLodged: 100, appealsUpheld: 5, errorPct: 5, appealPct: 10, upheldPct: 5, overturnedPct: 0.5, naiveErrorPct: 25 });
  assert.equal(out.A.systems, 1); assert.equal(out.A.errorPct, 5); assert.equal(out.A.naiveErrorPct, 5);
});

test('a roll-up with one system unreported has no error rate, and the mean skips it', () => {
  const out = rollup([{ g: 'x', periods: [p({ errors: null })] }, { g: 'x', periods: [p({ errors: 100 })] }], (r) => r.g);
  assert.equal(out.x.errors, null); assert.equal(out.x.errorPct, null); assert.equal(out.x.decisions, 2000); assert.equal(out.x.naiveErrorPct, 10);
  const none = rollup([{ g: 'x', periods: [p({ errors: null })] }], (r) => r.g); assert.equal(none.x.naiveErrorPct, null);
  const empty = rollup([{ g: 'e' }], (r) => r.g); assert.equal(empty.e.errors, null); assert.equal(empty.e.errorPct, null); assert.equal(empty.e.systems, 1); assert.equal(empty.e.n, 0);
});

test('a roll-up skips what has no key, and never throws on a bad key function', () => {
  assert.deepEqual(rollup([{ periods: [p()] }], (r) => r.nothing), {});
  assert.deepEqual(rollup([{ k: '', periods: [p()] }, { k: 3 }], (r) => r.k), {});
  assert.deepEqual(rollup([{ periods: [p()] }], () => { throw new Error('x'); }), {});
  for (const x of [null, undefined, 'x', {}]) assert.deepEqual(rollup(x, (r) => r.k), {});
  assert.deepEqual(Object.keys(rollup([{ k: 'b' }, { k: 'a' }, { k: 'c' }], (r) => r.k)), ['a', 'b', 'c']);
  assert.equal(K.systemRates, systemRates);
});

test('total on hostile input', () => {
  assert.doesNotThrow(() => systemRates({ get periods() { throw new Error('x'); } }));
  assert.doesNotThrow(() => systemRates({ periods: [{ get decisions() { throw new Error('x'); } }] }));
  assert.doesNotThrow(() => rollup([{ get periods() { throw new Error('x'); } }], () => 'k'));
});
