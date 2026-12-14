import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { checkSavings, portfolioSavings } from '../src/savings.mjs';

const rec = (promise, actual) => ({ savings: { promise: { amountMinor: 1000000, currency: 'GBP', period: 'annual', basis: 'gross', madeOn: '2025-03-14', source: 's', ...promise }, actual: actual === undefined ? undefined : actual === null ? null : { amountMinor: 700000, runningCostMinor: 100000, measuredBy: 'independent', asOf: '2026-06-30', currency: 'GBP', period: 'annual', ...actual } } });
const KEYS = ['status', 'promisedMinor', 'measuredMinor', 'runningCostMinor', 'netMinor', 'gapMinor', 'ratioBp', 'currency', 'flags', 'why'];

test('no promise, and a promise that is not a promise', () => {
  for (const x of [undefined, null, {}, { savings: null }, { savings: undefined }]) { const s = checkSavings(x); assert.equal(s.status, 'NO-PROMISE'); assert.deepEqual(Object.keys(s), KEYS); assert.equal(s.netMinor, null); assert.equal(s.currency, null); assert.deepEqual(s.flags, []); }
  for (const bad of [{ amountMinor: 0 }, { amountMinor: -1 }, { amountMinor: 1.5 }, { amountMinor: 2e12 }, { currency: 'JPY' }, { period: 'x' }, { basis: 'x' }, { madeOn: 'x' }, { madeOn: '2025-02-30' }]) assert.equal(checkSavings(rec(bad, null)).status, 'INVALID', JSON.stringify(bad));
  assert.equal(checkSavings({ savings: { promise: 'x' } }).status, 'INVALID'); assert.equal(checkSavings({ savings: {} }).status, 'INVALID'); assert.equal(checkSavings({ savings: 7 }).status, 'INVALID');
  assert.equal(checkSavings(rec({ amountMinor: 1e12 }, { amountMinor: 1e12 })).status, 'MET', 'the biggest allowed promise');
});

test('a promise nobody measured is UNMEASURED, and says so: no number is made up', () => {
  for (const a of [undefined, null, { amountMinor: null }, { amountMinor: undefined }]) {
    const s = checkSavings(rec({}, a)); assert.equal(s.status, 'UNMEASURED', JSON.stringify(a)); assert.equal(s.promisedMinor, 1000000); assert.equal(s.currency, 'GBP');
    assert.equal(s.netMinor, null); assert.equal(s.gapMinor, null); assert.equal(s.ratioBp, null); assert.equal(s.measuredMinor, null); assert.deepEqual(s.flags, []); assert.match(s.why, /no measured figure/);
  }
  const s = checkSavings({ savings: { promise: rec({}, null).savings.promise, actual: 'x' } }); assert.equal(s.status, 'UNMEASURED');
});

test('a measured figure that cannot be used is INVALID', () => {
  for (const bad of [{ amountMinor: -1 }, { amountMinor: 1.5 }, { amountMinor: 2e12 }, { amountMinor: 'x' }, { asOf: '2026-02-30' }, { asOf: undefined }]) { const s = checkSavings(rec({}, bad)); assert.equal(s.status, 'INVALID', JSON.stringify(bad)); assert.equal(s.promisedMinor, 1000000); assert.equal(s.ratioBp, null); }
  const s = checkSavings(rec({ madeOn: '2026-07-01' }, {})); assert.equal(s.status, 'INVALID'); assert.match(s.why, /before the promise/); assert.equal(s.measuredMinor, 700000); assert.equal(s.currency, 'GBP');
  assert.equal(checkSavings(rec({ madeOn: '2026-06-30' }, {})).status, 'SHORT', 'measured on the day of the promise is allowed');
});

test('two currencies or two periods are never converted: INCOMPARABLE, with both named', () => {
  let s = checkSavings(rec({}, { currency: 'EUR' })); assert.equal(s.status, 'INCOMPARABLE'); assert.match(s.why, /promised in GBP per annual, measured in EUR per annual/); assert.equal(s.measuredMinor, 700000); assert.equal(s.netMinor, null); assert.equal(s.ratioBp, null);
  s = checkSavings(rec({}, { period: 'one-off' })); assert.equal(s.status, 'INCOMPARABLE'); assert.match(s.why, /GBP per annual, measured in GBP per one-off/);
  s = checkSavings(rec({}, { currency: undefined })); assert.equal(s.status, 'INCOMPARABLE');
});

test('a promise net of running cost needs the cost: COST-MISSING, never assumed zero', () => {
  for (const c of [null, undefined, -1, 1.5, 'x']) { const s = checkSavings(rec({ basis: 'net' }, { runningCostMinor: c })); assert.equal(s.status, 'COST-MISSING', String(c)); assert.equal(s.measuredMinor, 700000); assert.equal(s.netMinor, null); assert.equal(s.ratioBp, null); assert.match(s.why, /net of running cost/); }
  const s = checkSavings(rec({ basis: 'net' }, { runningCostMinor: 0 })); assert.equal(s.status, 'SHORT', 'a cost of 0 is a cost, not a blank'); assert.equal(s.runningCostMinor, 0);
  assert.equal(checkSavings(rec({ basis: 'gross' }, { runningCostMinor: undefined })).status, 'SHORT', 'gross needs no cost'); assert.equal(checkSavings(rec({ basis: 'gross' }, { runningCostMinor: undefined })).runningCostMinor, null);
});

test('gross: the measured saving against the promise, to the whole basis point', () => {
  let s = checkSavings(rec({ amountMinor: 1000000 }, { amountMinor: 700000, runningCostMinor: 50000 }));
  assert.deepEqual({ status: s.status, net: s.netMinor, gap: s.gapMinor, bp: s.ratioBp, m: s.measuredMinor, c: s.runningCostMinor, p: s.promisedMinor, cur: s.currency }, { status: 'SHORT', net: 700000, gap: 300000, bp: 7000, m: 700000, c: 50000, p: 1000000, cur: 'GBP' });
  assert.match(s.why, /below the promise/); assert.deepEqual(s.flags, []);
  s = checkSavings(rec({ amountMinor: 1000000 }, { amountMinor: 1000000 })); assert.equal(s.status, 'MET'); assert.equal(s.gapMinor, 0); assert.equal(s.ratioBp, 10000); assert.match(s.why, /reaches the promise/);
  s = checkSavings(rec({ amountMinor: 1000000 }, { amountMinor: 999999 })); assert.equal(s.status, 'SHORT'); assert.equal(s.gapMinor, 1); assert.equal(s.ratioBp, 9999, 'floor, so one short is never rounded up to met');
  s = checkSavings(rec({ amountMinor: 1000000 }, { amountMinor: 1250000 })); assert.equal(s.status, 'MET'); assert.equal(s.gapMinor, -250000); assert.equal(s.ratioBp, 12500);
  s = checkSavings(rec({ amountMinor: 3 }, { amountMinor: 1 })); assert.equal(s.ratioBp, 3333);
  s = checkSavings(rec({}, { amountMinor: 0 })); assert.equal(s.status, 'SHORT'); assert.equal(s.ratioBp, 0); assert.equal(s.netMinor, 0);
});

test('net: the running cost comes off before the comparison', () => {
  let s = checkSavings(rec({ basis: 'net', amountMinor: 500000 }, { amountMinor: 700000, runningCostMinor: 150000 }));
  assert.equal(s.netMinor, 550000); assert.equal(s.status, 'MET'); assert.equal(s.gapMinor, -50000); assert.equal(s.ratioBp, 11000);
  s = checkSavings(rec({ basis: 'net', amountMinor: 500000 }, { amountMinor: 700000, runningCostMinor: 250000 })); assert.equal(s.status, 'SHORT'); assert.equal(s.netMinor, 450000); assert.equal(s.ratioBp, 9000);
  s = checkSavings(rec({ basis: 'net', amountMinor: 500000 }, { amountMinor: 100000, runningCostMinor: 300000 })); assert.equal(s.netMinor, -200000); assert.equal(s.ratioBp, -4000); assert.ok(s.flags.includes('cost-exceeds-saving'));
});

test('flags: self-measured, and a saving that costs more than it saved', () => {
  assert.deepEqual(checkSavings(rec({}, { measuredBy: 'operator' })).flags, ['self-measured']);
  assert.deepEqual(checkSavings(rec({}, { measuredBy: 'independent' })).flags, []);
  assert.deepEqual(checkSavings(rec({}, { measuredBy: 'operator', runningCostMinor: 700001 })).flags, ['self-measured', 'cost-exceeds-saving']);
  assert.deepEqual(checkSavings(rec({}, { runningCostMinor: 700000 })).flags, [], 'cost equal to the saving is not more');
  assert.deepEqual(checkSavings(rec({}, { runningCostMinor: 700001 })).flags, ['cost-exceeds-saving']);
  const met = checkSavings(rec({ basis: 'gross', amountMinor: 100 }, { amountMinor: 700000, runningCostMinor: 900000 })); assert.equal(met.status, 'MET'); assert.deepEqual(met.flags, ['cost-exceeds-saving']);
});

test('the portfolio adds up only what was measured, keeps currencies apart, and shows what no one measured', () => {
  const recs = [rec({ amountMinor: 1000 }, { amountMinor: 800, runningCostMinor: 0 }), rec({ amountMinor: 2000 }, { amountMinor: 2500 }), rec({ amountMinor: 4000 }, null), rec({ amountMinor: 500, basis: 'net' }, { runningCostMinor: null }), rec({}, { currency: 'EUR' }), {}, { savings: { promise: 'x' } },
    rec({ currency: 'EUR', amountMinor: 900 }, { currency: 'EUR', amountMinor: 900, runningCostMinor: 0 })];
  const p = portfolioSavings(recs);
  assert.deepEqual(p.counts, { 'NO-PROMISE': 1, INVALID: 1, UNMEASURED: 1, 'COST-MISSING': 1, INCOMPARABLE: 1, MET: 2, SHORT: 1 });
  assert.deepEqual(p.currencies.GBP, { promisedMeasuredMinor: 3000, netDeliveredMinor: 3300, measured: 2, promisedUnmeasuredMinor: 4500, unmeasured: 2, ratioBp: 11000 });
  assert.deepEqual(p.currencies.EUR, { promisedMeasuredMinor: 900, netDeliveredMinor: 900, measured: 1, promisedUnmeasuredMinor: 0, unmeasured: 0, ratioBp: 10000 });
  assert.deepEqual(Object.keys(p.currencies), ['EUR', 'GBP'], 'sorted');
  assert.deepEqual(portfolioSavings([rec({}, null)]).currencies.GBP.ratioBp, null, 'nothing measured: no percentage');
  assert.deepEqual(portfolioSavings([]), { counts: { 'NO-PROMISE': 0, INVALID: 0, UNMEASURED: 0, 'COST-MISSING': 0, INCOMPARABLE: 0, MET: 0, SHORT: 0 }, currencies: {} });
  for (const x of [null, undefined, 7, 'x', {}]) assert.deepEqual(portfolioSavings(x).currencies, {});
  assert.equal(K.checkSavings, checkSavings);
});

test('an array with the right properties is not a promise or a measurement', () => {
  const p = Object.assign([], rec({}, null).savings.promise); assert.equal(checkSavings({ savings: { promise: p, actual: null } }).status, 'INVALID');
  const a = Object.assign([], { amountMinor: 700000, runningCostMinor: 0, measuredBy: 'independent', asOf: '2026-06-30', currency: 'GBP', period: 'annual' }); assert.equal(checkSavings({ savings: { promise: rec({}, null).savings.promise, actual: a } }).status, 'INVALID');
});

test('total: hostile input is a verdict, never a throw', () => {
  assert.doesNotThrow(() => checkSavings({ get savings() { throw new Error('x'); } }));
  assert.equal(checkSavings({ get savings() { throw new Error('x'); } }).status, 'NO-PROMISE');
  assert.doesNotThrow(() => portfolioSavings([{ get savings() { throw new Error('x'); } }, null, 3]));
});
