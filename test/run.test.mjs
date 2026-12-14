import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { makeRun, fingerprint, shuffle, SEED, FUZZ } from '../src/run.mjs';
import { rng } from '../src/synth.mjs';
import { canon, sha } from '../src/hash.mjs';
import { readFileSync, existsSync } from 'node:fs';

const run = makeRun(SEED, 25);

test('the seed, and what the run says it is', () => {
  assert.equal(SEED, 20261213); assert.equal(FUZZ, 3000); assert.equal(K.makeRun, makeRun);
  assert.equal(run.v, 'ai-public-interest-auditor-run/1'); assert.equal(run.seed, SEED); assert.equal(run.synthetic, true); assert.match(run.note, /invented/); assert.match(run.note, /nothing is real government data/);
  assert.equal(run.cohortHash.length, 64); assert.deepEqual(Object.keys(run), ['v', 'seed', 'synthetic', 'note', 'cohortHash', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6']);
});

test('the same seed and the same fuzz give the same run, byte for byte; a different seed does not', () => {
  assert.equal(canon(makeRun(SEED, 25)), canon(run)); assert.equal(fingerprint(run), sha(canon(run))); assert.notEqual(fingerprint(makeRun(SEED + 1, 5)), fingerprint(run));
  assert.equal(makeRun(SEED).seed, SEED, 'the default fuzz runs'); 
});

test('A1: eighteen valid records and twenty-five named defects', () => {
  const a = run.a1; assert.equal(a.systems, 18); assert.equal(a.cleanValid, 18); assert.equal(a.problemsOnClean, 0); assert.equal(a.defects, 25); assert.equal(a.defectsInvalid, 25); assert.equal(a.defectsNamed, 25); assert.deepEqual(a.missedDefects, []);
  assert.deepEqual(a.gapTally, { 'errors-not-reported': 1, 'no-evaluation': 1, 'no-human-review': 1, 'no-independent-evaluation': 7, 'no-savings-promise': 1, 'savings-unmeasured': 4 }); assert.equal(a.sectionsFilled, 138); assert.equal(a.sectionsTotal, 144);
});

test('A2: the saving, status and percentage right for all 18, none invented', () => {
  const a = run.a2; assert.equal(a.systems, 18); assert.equal(a.statusRight, 18); assert.equal(a.ratioRight, 18); assert.equal(a.withheld, 7); assert.equal(a.invented, 0); assert.equal(a.selfMeasured, 5); assert.deepEqual(a.costExceeds, ['SYN-17']); assert.equal(a.unverifiable, 5);
  assert.deepEqual(a.byStatus, { 'NO-PROMISE': 1, INVALID: 0, UNMEASURED: 4, 'COST-MISSING': 1, INCOMPARABLE: 1, MET: 7, SHORT: 4 });
  assert.deepEqual(a.portfolio.GBP, { promisedMeasuredMinor: 3460600000, netDeliveredMinor: 2787725000, measured: 11, promisedUnmeasuredMinor: 1662600000, unmeasured: 5, ratioBp: 8055 });
  assert.equal(a.rows.length, 18); assert.deepEqual(Object.keys(a.rows[0]), ['id', 'status', 'ratioBp', 'gapMinor', 'promisedMinor', 'flags']); assert.equal(a.rows[3].status, 'UNMEASURED'); assert.equal(a.rows[3].gapMinor, null);
});

test('A3: the rates right for all 18 and 6 operators, the under-reporting flagged, the mean of rates shown to be wrong', () => {
  const a = run.a3; assert.equal(a.systems, 18); assert.equal(a.rateRight, 18); assert.deepEqual(a.belowUpheld, ['SYN-02', 'SYN-09', 'SYN-18']); assert.deepEqual(a.belowUpheldTruth, a.belowUpheld); assert.deepEqual(a.unreported, ['SYN-12']); assert.equal(a.unreportedHaveRate, 0);
  assert.equal(a.operators, 6); assert.equal(a.operatorsRight, 6); assert.equal(a.naiveDiffers, 5); assert.equal(a.rows.length, 18); assert.equal(a.operatorRows.length, 6);
  assert.deepEqual(a.operatorRows[0], { operator: 'Brindlemoor Council (synthetic)', systems: 3, decisions: a.operatorRows[0].decisions, errorPct: a.operatorRows[0].errorPct, naiveErrorPct: a.operatorRows[0].naiveErrorPct, appealPct: a.operatorRows[0].appealPct });
  assert.equal(a.operatorRows.find((r) => r.operator.startsWith('Vantorre')).errorPct, null);
});

test('A4: 57 tamperings of four histories, all caught with the anchors; and what the changes say', () => {
  const a = run.a4; assert.equal(a.chains, 4); assert.equal(a.untouchedVerify, 4); assert.equal(a.tamperings, 57); assert.equal(a.caughtWithAnchors, 57); assert.equal(a.caughtAlone, 22); assert.equal(a.relinkedTotal, 26); assert.equal(a.relinkedAlone, 0);
  assert.deepEqual(Object.keys(a.byKind), ['edit', 'edit-relink', 'delete', 'delete-relink', 'insert', 'insert-relink', 'truncate', 'reorder', 'reorder-relink']);
  assert.deepEqual(a.byKind.edit, { made: 9, caught: 9, caughtAlone: 9 }); assert.deepEqual(a.byKind['reorder-relink'], { made: 3, caught: 3, caughtAlone: 0 });
  assert.deepEqual(a.findings, { 'SYN-01': [], 'SYN-03': ['limitation-removed', 'population-grew-unevaluated'], 'SYN-05': ['data-category-added'], 'SYN-07': ['promise-restated', 'goalpost-moved'] });
  assert.deepEqual(a.changedFields, { 'SYN-01': 0, 'SYN-03': a.changedFields['SYN-03'], 'SYN-05': a.changedFields['SYN-05'], 'SYN-07': a.changedFields['SYN-07'] }); assert.ok(a.changedFields['SYN-07'] === 1); assert.equal(a.changedFields['SYN-01'], 0);
  assert.equal(a.findingsDetail['SYN-07'][0].n, 2); assert.equal(Object.keys(a.heads).length, 4); assert.equal(a.heads['SYN-01'].length, 64);
});

test('A5: five patterns found exactly and none other, four near-misses, and every control', () => {
  const a = run.a5; assert.equal(a.planted, 5); assert.equal(a.found, 5); assert.equal(a.exact, 5); assert.equal(a.falsePatterns, 0); assert.equal(a.nearPlanted, 4); assert.equal(a.nearExact, 4); assert.equal(a.nearFound, 4);
  assert.equal(a.orders, 20); assert.equal(a.orderInvariant, 20); assert.equal(a.duplicatesOnce, true); assert.equal(a.keptWhenUnrelatedAdded, true); assert.equal(a.demoted, 5); assert.equal(a.looserFinds, 8);
  assert.equal(a.patterns.length, 5); assert.equal(a.near.length, 4);
});

test('A6: every hostile call, none thrown, everything labelled, no blank put down as zero', () => {
  const a = run.a6; assert.equal(a.calls, 25 * 13); assert.equal(a.threw, 0); assert.equal(a.records, 18); assert.equal(a.syntheticLabelled, 18); assert.equal(a.missingFigures, 7); assert.equal(a.missingAsZero, 0); assert.equal(a.fabricated, 0);
  assert.equal(makeRun(SEED, 0).a6.calls, 0);
});

test('the committed run, if there is one, is this run made again', () => {
  if (!existsSync(new URL('../data/run.json', import.meta.url))) return;
  const committed = JSON.parse(readFileSync(new URL('../data/run.json', import.meta.url), 'utf8'));
  assert.equal(committed.seed, SEED); assert.equal(committed.cohortHash, run.cohortHash); assert.equal(canon(committed.a1), canon(run.a1)); assert.equal(canon(committed.a5), canon(run.a5));
});

test('shuffle: a permutation, the same for the same seed, and not the identity', () => {
  const xs = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const s1 = shuffle(xs, rng(3)), s2 = shuffle(xs, rng(3)), s3 = shuffle(xs, rng(4));
  assert.deepEqual(s1, s2); assert.deepEqual([...s1].sort(), xs); assert.notDeepEqual(s1, xs); assert.notDeepEqual(s1, s3);
  assert.deepEqual(s1, ['b', 'd', 'h', 'c', 'f', 'g', 'a', 'e']);
  assert.deepEqual(xs, ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], 'the input is not touched'); assert.deepEqual(shuffle([], rng(1)), []);
});
