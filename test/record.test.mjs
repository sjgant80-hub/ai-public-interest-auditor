import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { validateRecord, isDate, text, nat, money, VERSION, MAX_MINOR, DOMAINS, DATA_CATEGORIES, SPECIAL, FAILURE_MODES, EVIDENCE, CURRENCIES, SAVING_PERIODS } from '../src/record.mjs';
import { makeCohort } from '../src/synth.mjs';

const { records, defects } = makeCohort(20261213);
const by = Object.fromEntries(records.map((r) => [r.id, r]));
const clone = (x) => JSON.parse(JSON.stringify(x));
const codes = (r) => validateRecord(r).problems.map((p) => p.code);
const gapsOf = (r) => validateRecord(r).gaps.map((g) => g.code);
const base = () => clone(by['SYN-01']);

test('the vocabularies are the ones the page and the claims name', () => {
  assert.equal(VERSION, 'aipia-record/1'); assert.equal(MAX_MINOR, 1e12);
  assert.deepEqual(DOMAINS, ['benefits', 'housing', 'tax', 'immigration', 'health-triage', 'other']);
  assert.equal(DATA_CATEGORIES.length, 13); assert.deepEqual(SPECIAL, ['health', 'biometric', 'criminal-record', 'immigration-status', 'protected-characteristics']);
  for (const s of SPECIAL) assert.ok(DATA_CATEGORIES.includes(s));
  assert.equal(FAILURE_MODES.length, 11); assert.deepEqual(EVIDENCE, ['appeal-sample', 'independent-audit', 'operator-report']);
  assert.deepEqual(CURRENCIES, ['GBP', 'EUR', 'USD']); assert.deepEqual(SAVING_PERIODS, ['annual', 'one-off', 'cumulative']);
  assert.equal(K.validateRecord, validateRecord);
});

test('the small checks: text, nat, money, isDate', () => {
  assert.equal(text('a'), true); assert.equal(text(' '), false); assert.equal(text(''), false); assert.equal(text(3), false); assert.equal(text(null), false);
  assert.equal(nat(0), true); assert.equal(nat(5), true); assert.equal(nat(-1), false); assert.equal(nat(1.5), false); assert.equal(nat('1'), false); assert.equal(nat(2 ** 53), false); assert.equal(nat(NaN), false);
  assert.equal(money(0), true); assert.equal(money(1e12), true); assert.equal(money(1e12 + 1), false); assert.equal(money(-1), false); assert.equal(money(0.5), false);
  assert.equal(isDate('2026-06-30'), true); assert.equal(isDate('2024-02-29'), true); assert.equal(isDate('2025-02-29'), false); assert.equal(isDate('2026-02-30'), false);
  assert.equal(isDate('2026-13-01'), false); assert.equal(isDate('2026-6-30'), false); assert.equal(isDate('2026-06-30x'), false); assert.equal(isDate(' 2026-06-30'), false); assert.equal(isDate(20260630), false); assert.equal(isDate(null), false);
  assert.equal(isDate(Symbol('2026-06-30')), false); assert.equal(isDate(10n), false);
  assert.equal(isDate(['2026-06-30']), false); assert.equal(isDate({ toString: () => '2026-06-30' }), false);
  assert.equal(isDate('2026-00-10'), false); assert.equal(isDate('2026-01-00'), false);
});

test('every one of the 18 invented systems is a valid record, and says which parts it fills', () => {
  for (const r of records) { const v = validateRecord(r); assert.deepEqual(v.problems, [], r.id); assert.equal(v.ok, true); assert.equal(v.total, 8); }
  const v = validateRecord(by['SYN-01']);
  assert.deepEqual(v.sections, { purpose: true, operator: true, population: true, data: true, limitations: true, evaluation: true, errors: true, savings: true });
  assert.equal(v.filled, 8);
  assert.equal(validateRecord(by['SYN-04']).sections.savings, false, 'a promise with no measurement is not a disclosed saving');
  assert.equal(validateRecord(by['SYN-04']).filled, 7);
  assert.equal(validateRecord(by['SYN-14']).sections.evaluation, false);
});

test('each planted defect makes a record invalid and is named by its own code', () => {
  assert.equal(defects.length, 25);
  for (const d of defects) { const v = validateRecord(d.record); assert.equal(v.ok, false, d.code); assert.ok(v.problems.some((p) => p.code === d.code), `${d.code} not named: ${JSON.stringify(v.problems)}`); }
});

test('what is not a record: anything but a plain object', () => {
  for (const x of [null, undefined, 7, 'x', [], true]) { const v = validateRecord(x); assert.deepEqual(v.problems, [{ code: 'not-a-record', path: '' }], String(x)); assert.equal(v.ok, false); assert.equal(v.filled, 0); assert.equal(v.total, 8); assert.deepEqual(v.sections, {}); }
  assert.doesNotThrow(() => validateRecord({ get v() { throw new Error('x'); } }));
});

test('top-level fields: version, id, name, provenance, domain, purpose', () => {
  let r = base(); r.v = 'x'; assert.deepEqual(codes(r), ['bad-version']);
  r = base(); r.id = 3; assert.deepEqual(codes(r), ['id-missing']);
  r = base(); r.name = ''; assert.deepEqual(codes(r), ['name-missing']);
  r = base(); r.provenance = { synthetic: 'yes' }; assert.deepEqual(codes(r), ['provenance-missing']);
  r = base(); r.provenance = { synthetic: false }; assert.deepEqual(codes(r), [], 'a real system may say synthetic: false');
  r = base(); r.provenance = []; assert.deepEqual(codes(r), ['provenance-missing']);
  r = base(); r.domain = 'tax'; assert.deepEqual(codes(r), []);
  r = base(); r.domain = 'x'; assert.deepEqual(codes(r), ['domain-unknown']);
  r = base(); r.purpose = ' '; assert.deepEqual(codes(r), ['purpose-missing']); assert.equal(validateRecord(r).sections.purpose, false);
  assert.equal(validateRecord(base()).problems.length, 0);
});

test('operator and supplier', () => {
  let r = base(); r.operator = { body: 'B', department: ' ' }; assert.deepEqual(codes(r), ['operator-missing']); assert.equal(validateRecord(r).sections.operator, false);
  r = base(); r.operator = { body: '', department: 'D' }; assert.deepEqual(codes(r), ['operator-missing']);
  r = base(); r.operator = []; assert.deepEqual(codes(r), ['operator-missing']);
  r = base(); r.supplier = null; assert.deepEqual(codes(r), []);
  r = base(); delete r.supplier; assert.deepEqual(codes(r), []);
  r = base(); r.supplier = ' '; assert.deepEqual(codes(r), ['supplier-bad']);
});

test('population: description, size, groups', () => {
  let r = base(); r.population = { description: 'd' }; assert.deepEqual(codes(r), []); assert.deepEqual(gapsOf(r).filter((g) => g === 'population-size-unknown'), ['population-size-unknown']);
  r = base(); r.population.size = null; assert.ok(gapsOf(r).includes('population-size-unknown')); assert.deepEqual(codes(r), []);
  r = base(); r.population.size = 0; assert.deepEqual(codes(r), []); assert.ok(!gapsOf(r).includes('population-size-unknown'));
  r = base(); r.population.size = 1.5; assert.deepEqual(codes(r), ['population-size-bad']);
  r = base(); r.population.groups = 'x'; assert.deepEqual(codes(r), ['population-groups-bad']);
  r = base(); r.population.groups = []; assert.deepEqual(codes(r), []);
  r = base(); delete r.population.groups; assert.deepEqual(codes(r), []);
  r = base(); r.population = { description: ' ', size: 4 }; assert.deepEqual(codes(r), ['population-missing']); assert.equal(validateRecord(r).sections.population, false);
  r = base(); r.population = 'x'; assert.deepEqual(codes(r), ['population-missing']);
});

test('data categories, and a basis for the special ones', () => {
  let r = base(); r.dataCategories = ['identity']; assert.deepEqual(codes(r), []);
  r = base(); r.dataCategories = 'identity'; assert.deepEqual(codes(r), ['data-categories-missing']);
  r = base(); r.dataCategories = []; assert.deepEqual(codes(r), ['data-categories-missing']); assert.equal(validateRecord(r).sections.data, false);
  r = base(); r.dataCategories = ['identity', 'x']; assert.deepEqual(codes(r), ['data-category-unknown']); assert.equal(validateRecord(r).sections.data, false);
  for (const s of SPECIAL) { r = base(); r.dataCategories = ['identity', s]; delete r.specialCategoryBasis; assert.deepEqual(codes(r), ['special-data-no-basis'], s); r.specialCategoryBasis = 'x'; assert.deepEqual(codes(r), [], s); }
  r = base(); r.dataCategories = ['identity']; delete r.specialCategoryBasis; assert.deepEqual(codes(r), []);
  r = base(); r.dataCategories = ['health']; r.specialCategoryBasis = ' '; assert.deepEqual(codes(r), ['special-data-no-basis']);
  assert.equal(validateRecord(r).sections.data, true, 'the section is filled; the missing basis is a problem');
});

test('limitations and human review', () => {
  let r = base(); r.limitations = []; assert.deepEqual(codes(r), []); assert.deepEqual(gapsOf(r), ['no-limitations-declared', 'no-independent-evaluation'].filter((g) => gapsOf(r).includes(g)).sort((a, b) => gapsOf(r).indexOf(a) - gapsOf(r).indexOf(b))); assert.ok(gapsOf(r).includes('no-limitations-declared')); assert.equal(validateRecord(r).sections.limitations, false);
  r = base(); r.limitations = ['a', ' ']; assert.deepEqual(codes(r), ['limitations-bad']);
  r = base(); r.limitations = null; assert.deepEqual(codes(r), ['limitations-bad']);
  assert.equal(validateRecord(base()).sections.limitations, true);
  r = base(); r.humanReview = { present: false }; assert.deepEqual(codes(r), []); assert.ok(gapsOf(r).includes('no-human-review'));
  r = base(); r.humanReview = { present: true }; assert.ok(!gapsOf(r).includes('no-human-review'));
  r = base(); r.humanReview = { present: 'no' }; assert.deepEqual(codes(r), ['human-review-missing']);
  r = base(); delete r.humanReview; assert.deepEqual(codes(r), ['human-review-missing']);
});

test('evaluations: each one whole, and independent or not', () => {
  const ev = (o = {}) => ({ id: 'E', metric: 'm', value: 0.5, date: '2025-01-01', by: 'independent', ...o });
  let r = base(); r.evaluations = [ev()]; assert.deepEqual(codes(r), []); assert.ok(!gapsOf(r).includes('no-independent-evaluation')); assert.equal(validateRecord(r).sections.evaluation, true);
  r = base(); r.evaluations = [ev({ by: 'operator' })]; assert.ok(gapsOf(r).includes('no-independent-evaluation'));
  r = base(); r.evaluations = [ev({ by: 'operator' }), ev({ id: 'F' })]; assert.ok(!gapsOf(r).includes('no-independent-evaluation'));
  r = base(); r.evaluations = []; assert.deepEqual(codes(r), []); assert.deepEqual(gapsOf(r).filter((g) => g.includes('evaluation')), ['no-evaluation']); assert.equal(validateRecord(r).sections.evaluation, false);
  r = base(); r.evaluations = null; assert.deepEqual(codes(r), ['evaluations-bad']);
  for (const bad of [{ id: ' ' }, { metric: '' }, { value: '0.5' }, { value: NaN }, { value: Infinity }, { date: '2025-13-01' }, { by: 'vendor' }]) {
    r = base(); r.evaluations = [ev(), ev(bad)]; const v = validateRecord(r);
    assert.deepEqual(v.problems, [{ code: 'evaluation-bad', path: 'evaluations[1]' }], JSON.stringify(bad)); assert.equal(v.sections.evaluation, false);
  }
  r = base(); r.evaluations = [7]; assert.deepEqual(codes(r), ['evaluation-bad']);
  r = base(); r.evaluations = [ev({ value: 0 })]; assert.deepEqual(codes(r), []);
});

test('periods: counts that can be true, errors that may be unreported', () => {
  const pr = (o = {}) => ({ period: '2026-Q1', decisions: 100, errors: 5, appealsLodged: 10, appealsUpheld: 4, ...o });
  let r = base(); r.periods = [pr()]; assert.deepEqual(codes(r), []); assert.equal(validateRecord(r).sections.errors, true); assert.ok(!gapsOf(r).includes('errors-not-reported'));
  r = base(); r.periods = [pr({ errors: null })]; assert.deepEqual(codes(r), []); assert.ok(gapsOf(r).includes('errors-not-reported')); assert.equal(validateRecord(r).sections.errors, true);
  r = base(); r.periods = []; assert.deepEqual(codes(r), []); assert.ok(gapsOf(r).includes('no-appeal-statistics')); assert.equal(validateRecord(r).sections.errors, false);
  r = base(); r.periods = 'x'; assert.deepEqual(codes(r), ['periods-bad']);
  r = base(); r.periods = [pr({ decisions: 10, appealsLodged: 10, appealsUpheld: 10, errors: 10 })]; assert.deepEqual(codes(r), [], 'the edges are allowed');
  r = base(); r.periods = [pr({ decisions: 0, appealsLodged: 0, appealsUpheld: 0, errors: 0 })]; assert.deepEqual(codes(r), []);
  for (const bad of [{ period: ' ' }, { decisions: -1 }, { decisions: 1.5 }, { errors: -1 }, { errors: 'x' }, { errors: 101 }, { appealsLodged: 101 }, { appealsUpheld: 11 }, { appealsLodged: 'x' }, { appealsUpheld: 'x' }, { appealsLodged: undefined }]) {
    r = base(); r.periods = [pr(), pr(bad)]; const v = validateRecord(r);
    assert.deepEqual(v.problems, [{ code: 'period-bad', path: 'periods[1]' }], JSON.stringify(bad)); assert.equal(v.sections.errors, false);
  }
  r = base(); r.periods = [null]; assert.deepEqual(codes(r), ['period-bad']);
});

test('failure modes: a tag from the list, and the evidence for it', () => {
  let r = base(); r.failureModes = [{ tag: 'stale-data', evidence: 'audit' }]; assert.deepEqual(codes(r), ['failure-mode-bad']);
  r = base(); r.failureModes = [{ tag: 'stale-data', evidence: 'independent-audit' }, { tag: 'nope', evidence: 'independent-audit' }]; assert.deepEqual(validateRecord(r).problems, [{ code: 'failure-mode-bad', path: 'failureModes[1]' }]);
  r = base(); r.failureModes = 'x'; assert.deepEqual(validateRecord(r).problems, [{ code: 'failure-mode-bad', path: 'failureModes' }]);
  r = base(); r.failureModes = [3]; assert.deepEqual(codes(r), ['failure-mode-bad']);
  r = base(); r.failureModes = []; assert.deepEqual(codes(r), []);
  r = base(); delete r.failureModes; assert.deepEqual(codes(r), []);
  for (const t of FAILURE_MODES) for (const e of EVIDENCE) { r = base(); r.failureModes = [{ tag: t, evidence: e }]; assert.deepEqual(codes(r), [], `${t}/${e}`); }
});

test('savings: the promise whole, the measurement whole, and the gaps when they are not there', () => {
  let r = base(); delete r.savings; assert.deepEqual(codes(r), []); assert.ok(gapsOf(r).includes('no-savings-promise')); assert.equal(validateRecord(r).sections.savings, false);
  r = base(); r.savings = null; assert.ok(gapsOf(r).includes('no-savings-promise'));
  r = base(); r.savings = 'x'; assert.deepEqual(validateRecord(r).problems, [{ code: 'savings-bad', path: 'savings' }]);
  r = base(); r.savings = []; assert.deepEqual(codes(r), ['savings-bad']);
  const p = () => clone(by['SYN-04'].savings.promise);
  for (const bad of [{ amountMinor: 0 }, { amountMinor: -5 }, { amountMinor: 1.5 }, { amountMinor: 2e12 }, { currency: 'JPY' }, { period: 'weekly' }, { basis: 'x' }, { madeOn: '2025-02-30' }, { source: ' ' }]) {
    r = base(); r.savings = { promise: { ...p(), ...bad }, actual: null }; assert.deepEqual(validateRecord(r).problems, [{ code: 'savings-promise-bad', path: 'savings.promise' }], JSON.stringify(bad)); assert.equal(validateRecord(r).sections.savings, false);
  }
  r = base(); r.savings = {}; assert.deepEqual(codes(r), ['savings-promise-bad']);
  r = base(); r.savings = { promise: { ...p(), amountMinor: 1e12 }, actual: null }; assert.deepEqual(codes(r), []); assert.ok(gapsOf(r).includes('savings-unmeasured'));
  r = base(); r.savings = { promise: p() }; assert.ok(gapsOf(r).includes('savings-unmeasured')); assert.deepEqual(codes(r), []);
  r = base(); r.savings = { promise: p(), actual: 'x' }; assert.deepEqual(validateRecord(r).problems, [{ code: 'savings-actual-bad', path: 'savings.actual' }]);
  const a = () => ({ amountMinor: 100, runningCostMinor: 10, measuredBy: 'operator', asOf: '2026-06-30', currency: 'GBP', period: 'annual' });
  r = base(); r.savings = { promise: p(), actual: a() }; assert.deepEqual(codes(r), []); assert.equal(validateRecord(r).sections.savings, true); assert.ok(!gapsOf(r).includes('savings-unmeasured'));
  r = base(); r.savings = { promise: p(), actual: { ...a(), amountMinor: null } }; assert.deepEqual(codes(r), []); assert.ok(gapsOf(r).includes('savings-unmeasured')); assert.equal(validateRecord(r).sections.savings, false);
  r = base(); r.savings = { promise: p(), actual: { amountMinor: null } }; assert.deepEqual(codes(r), [], 'an unmeasured figure needs nothing else');
  r = base(); r.savings = { promise: p(), actual: { ...a(), runningCostMinor: null } }; assert.deepEqual(codes(r), []);
  r = base(); r.savings = { promise: p(), actual: (() => { const x = a(); delete x.runningCostMinor; return x; })() }; assert.deepEqual(codes(r), []);
  for (const bad of [{ amountMinor: -1 }, { amountMinor: 1.5 }, { amountMinor: undefined }, { amountMinor: 2e12 }, { runningCostMinor: -1 }, { runningCostMinor: 'x' }, { asOf: '2026-02-30' }, { measuredBy: 'vendor' }, { currency: 'JPY' }, { period: 'x' }]) {
    r = base(); r.savings = { promise: p(), actual: { ...a(), ...bad } }; assert.deepEqual(validateRecord(r).problems, [{ code: 'savings-actual-bad', path: 'savings.actual' }], JSON.stringify(bad)); assert.equal(validateRecord(r).sections.savings, false);
  }
});

test('the gaps are what a valid record is silent about, in the order they arise', () => {
  assert.deepEqual(validateRecord(by['SYN-14']).gaps.map((g) => g.code), ['no-evaluation', 'no-savings-promise']);
  assert.deepEqual(validateRecord(by['SYN-12']).gaps.map((g) => g.code), ['no-independent-evaluation', 'errors-not-reported'].filter((c) => validateRecord(by['SYN-12']).gaps.some((g) => g.code === c)));
  assert.deepEqual(validateRecord(by['SYN-16']).gaps.map((g) => g.code).filter((c) => c === 'no-human-review'), ['no-human-review']);
  const v = validateRecord({ v: VERSION });
  assert.ok(v.problems.length >= 10); assert.equal(v.filled, 0);
});
