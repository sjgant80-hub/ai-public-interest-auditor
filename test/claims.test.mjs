import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { CLAIMS, verdicts, receipts, pounds } from '../src/claims.mjs';
import { makeRun, SEED } from '../src/run.mjs';

const full = makeRun(SEED, 25); full.a6.calls = 39000;   // the sealed size is 3000 hostile inputs to each of 13 entry points; the claim logic is tested on the same numbers
const run = full;
const clone = (x) => JSON.parse(JSON.stringify(x));
const passes = (r) => verdicts(r).map((v) => v.pass);
const ID = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'];

test('with no run every claim is pending: never passed, never failed, by default', () => {
  for (const bad of [null, undefined, 7, 'x', {}, [], { a1: {} }, { ...clone(run), synthetic: false }, { ...clone(run), a3: null }, { ...clone(run), a6: 4 }, { ...clone(run), synthetic: undefined }]) {
    assert.deepEqual(passes(bad), Array(6).fill(null), JSON.stringify(bad)?.slice(0, 40)); assert.deepEqual(receipts(bad), []);
    for (const v of verdicts(bad)) assert.equal(v.result, 'the run has not been made');
  }
  assert.deepEqual(verdicts(null).map((v) => [v.id, v.name, v.bar]), CLAIMS.map((c) => [c.id, c.name, c.bar])); assert.deepEqual(CLAIMS.map((c) => c.id), ID); assert.equal(K.verdicts, verdicts);
});

test('the sealed run passes every claim, and each verdict gives its numbers', () => {
  const v = verdicts(run); assert.deepEqual(v.map((x) => x.pass), Array(6).fill(true));
  assert.equal(v[0].result, '18 of 18 clean records valid, 0 problems on them; 25 of 25 planted defects named by their own code');
  assert.equal(v[1].result, 'status right 18 of 18, percentage right 18 of 18; 0 figures invented across 7 systems with a figure missing or unusable; 1 saving costs more than it saved');
  assert.equal(v[2].result, 'rates right 18 of 18; under-reporting flagged 3 (planted 3); operators right 6 of 6; a mean of rates would be wrong for 5');
  assert.equal(v[3].result, '4 of 4 untouched histories verify; 57 of 57 tamperings caught with the anchors (without them 22: 0 of 26 relinked ones pass); planted changes reported: 3 of 3');
  assert.equal(v[4].result, '5 of 5 planted patterns found exactly, 0 false; near-misses listed 4 of 4; order-proof 20 of 20; removal test 5 of 5; a looser bar finds 8 (stated bar 5)');
  assert.equal(v[5].result, '0 throws in 39000 hostile calls; 18 of 18 systems labelled synthetic; 0 blanks put down as zero, 0 figures invented');
});

// each bar, broken by the one number that matters, fails ONLY its own claim
const breaks = [
  ['A1', (r) => { r.a1.problemsOnClean = 1; }], ['A1', (r) => { r.a1.cleanValid = 17; }], ['A1', (r) => { r.a1.systems = 17; r.a1.cleanValid = 17; }], ['A1', (r) => { r.a1.defectsNamed = 24; }], ['A1', (r) => { r.a1.defectsInvalid = 24; }], ['A1', (r) => { r.a1.defects = 24; r.a1.defectsNamed = 24; r.a1.defectsInvalid = 24; }],
  ['A2', (r) => { r.a2.statusRight = 17; }], ['A2', (r) => { r.a2.ratioRight = 17; }], ['A2', (r) => { r.a2.invented = 1; }], ['A2', (r) => { r.a2.withheld = 4; }], ['A2', (r) => { r.a2.costExceeds = []; }], ['A2', (r) => { r.a2.systems = 17; r.a2.statusRight = 17; r.a2.ratioRight = 17; }],
  ['A3', (r) => { r.a3.rateRight = 17; }], ['A3', (r) => { r.a3.belowUpheld = ['SYN-02']; }], ['A3', (r) => { r.a3.belowUpheldTruth = ['SYN-02']; r.a3.belowUpheld = ['SYN-02']; }], ['A3', (r) => { r.a3.unreported = []; }], ['A3', (r) => { r.a3.unreportedHaveRate = 1; }],
  ['A3', (r) => { r.a3.operatorsRight = 5; }], ['A3', (r) => { r.a3.operators = 5; r.a3.operatorsRight = 5; }], ['A3', (r) => { r.a3.naiveDiffers = 0; }], ['A3', (r) => { r.a3.systems = 17; r.a3.rateRight = 17; }],
  ['A4', (r) => { r.a4.untouchedVerify = 3; }], ['A4', (r) => { r.a4.caughtWithAnchors = 56; }], ['A4', (r) => { r.a4.tamperings = 49; r.a4.caughtWithAnchors = 49; }], ['A4', (r) => { r.a4.chains = 3; r.a4.untouchedVerify = 3; }],
  ['A4', (r) => { r.a4.findings['SYN-07'] = ['promise-restated']; }], ['A4', (r) => { r.a4.findings['SYN-07'] = ['goalpost-moved']; }], ['A4', (r) => { r.a4.findings['SYN-03'] = ['limitation-removed']; }], ['A4', (r) => { r.a4.findings['SYN-03'] = ['population-grew-unevaluated']; }], ['A4', (r) => { r.a4.findings['SYN-05'] = []; }], ['A4', (r) => { r.a4.findings['SYN-01'] = ['promise-restated']; }],
  ['A5', (r) => { r.a5.exact = 4; }], ['A5', (r) => { r.a5.found = 6; }], ['A5', (r) => { r.a5.falsePatterns = 1; }], ['A5', (r) => { r.a5.nearExact = 3; }], ['A5', (r) => { r.a5.nearFound = 5; }], ['A5', (r) => { r.a5.orderInvariant = 19; }], ['A5', (r) => { r.a5.orders = 19; r.a5.orderInvariant = 19; }],
  ['A5', (r) => { r.a5.duplicatesOnce = false; }], ['A5', (r) => { r.a5.keptWhenUnrelatedAdded = false; }], ['A5', (r) => { r.a5.demoted = 4; }], ['A5', (r) => { r.a5.looserFinds = 5; }], ['A5', (r) => { r.a5.planted = 4; r.a5.exact = 4; r.a5.found = 4; r.a5.demoted = 4; }], ['A5', (r) => { r.a5.nearPlanted = 3; r.a5.nearExact = 3; r.a5.nearFound = 3; }],
  ['A6', (r) => { r.a6.threw = 1; }], ['A6', (r) => { r.a6.calls = 29999; }], ['A6', (r) => { r.a6.syntheticLabelled = 17; }], ['A6', (r) => { r.a6.missingAsZero = 1; }], ['A6', (r) => { r.a6.fabricated = 1; }], ['A6', (r) => { r.a6.records = 17; r.a6.syntheticLabelled = 17; }],
];

test('each bar fails by itself when the one number that matters is wrong, and no other claim moves', () => {
  assert.deepEqual(passes(full), Array(6).fill(true));
  for (const [id, f] of breaks) { const r = clone(full); f(r); const p = passes(r); assert.deepEqual(p, ID.map((x) => (x === id ? false : true)), `${id} ${f}`); }
});

test('the bars are met exactly at the line, and not a step under it', () => {
  const at = (f) => { const r = clone(full); f(r); return passes(r); };
  assert.deepEqual(at((r) => { r.a6.calls = 30000; }), Array(6).fill(true)); assert.deepEqual(at((r) => { r.a4.tamperings = 50; r.a4.caughtWithAnchors = 50; }), Array(6).fill(true));
  assert.deepEqual(at((r) => { r.a2.withheld = 5; }), Array(6).fill(true)); assert.deepEqual(at((r) => { r.a2.costExceeds = ['x']; }), Array(6).fill(true)); assert.deepEqual(at((r) => { r.a3.naiveDiffers = 1; }), Array(6).fill(true));
  assert.deepEqual(at((r) => { r.a5.looserFinds = r.a5.found + 1; }), Array(6).fill(true)); assert.deepEqual(at((r) => { r.a5.looserFinds = r.a5.found; }), [true, true, true, true, false, true]);
  assert.deepEqual(at((r) => { r.a3.unreported = ['x']; }), Array(6).fill(true)); assert.deepEqual(at((r) => { r.a3.belowUpheld = ['a', 'b', 'c']; r.a3.belowUpheldTruth = ['a', 'b', 'c']; }), Array(6).fill(true));
  assert.deepEqual(at((r) => { r.a3.belowUpheld = ['SYN-02', 'SYN-18', 'SYN-09']; }), [true, true, false, true, true, true], 'the same three in another order are not the same list');
});

test('a number that is not a number never passes', () => {
  for (const key of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6']) for (const bad of ['18', null, NaN, 1.5, undefined]) for (const field of Object.keys(full[key]).filter((k) => typeof full[key][k] === 'number')) {
    const r = clone(full); r[key][field] = bad; const v = verdicts(r)[ID.indexOf(key.toUpperCase())];
    if (v.pass !== false) assert.equal(v.pass, true, `${key}.${field}=${bad} left the claim passing: that field is not on the bar`);
  }
});

test('pounds, for people', () => {
  assert.equal(pounds(2787725000), '£27.9m'); assert.equal(pounds(100000000), '£1.0m'); assert.equal(pounds(99999999), '£1000k'); assert.equal(pounds(500000), '£5k'); assert.equal(pounds(99900), '£999'); assert.equal(pounds(100), '£1'); assert.equal(pounds(0), '£0'); assert.equal(pounds(-250000000), '£-2.5m');
  assert.equal(pounds(100000), '£1k'); assert.equal(pounds(null), 'not known'); assert.equal(pounds(1.5), 'not known'); assert.equal(pounds('x'), 'not known'); assert.equal(pounds(undefined), 'not known');
});

test('receipts: the numbers the page shows, each a count of the run', () => {
  assert.deepEqual(receipts(full), [
    { was: '£34.6m', now: '£27.9m', label: 'promised, then delivered, across the 11 of 18 invented systems that measured it' },
    { was: '5', now: '£16.6m', label: 'promises nobody measured, then the savings those promises stand for' },
    { was: '22', now: '57', label: 'of 57 rewrites of a record\'s past caught: a chain alone, then with the auditor\'s anchors' },
    { was: '0', now: '5', label: 'cross-system patterns across 18 invented systems, 0 false' },
  ]);
  const r = clone(full); delete r.a2.portfolio.GBP; assert.equal(receipts(r).length, 2); assert.equal(receipts(r)[0].was, '22');
});
