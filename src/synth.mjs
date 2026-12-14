// synth.mjs — an INVENTED public sector, made from a seed. Every body, system, supplier, person-group and figure here is
// made up: nothing in it is, or is drawn from, a real government, body, supplier or person. Each record carries
// provenance.synthetic = true and every name ends "(synthetic)". It exists so the kernels can be tested against a world where
// the right answers are known, because the generator PLANTED them: which systems share a failure, which promises fell short,
// which errors are reported below what appeals overturned. The planted answers are returned as `truth`, worked out here with
// plain integer arithmetic and never by calling a kernel.
//   rng(seed)            → { next(), int(lo, hi), pick(list) }   (mulberry32)
//   makeCohort(seed)     → { records, truth, chains, defects }
//   garbage(r, depth)    → a hostile value of any shape, for the fuzz
import { VERSION } from './record.mjs';
import { append } from './history.mjs';

export function rng(seed) {
  let a = Number.isSafeInteger(seed) ? seed >>> 0 : 1;
  const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  return { next, int, pick: (l) => l[int(0, l.length - 1)] };
}

export const OPERATORS = ['Brindlemoor Council (synthetic)', 'Ostrelle Borough (synthetic)', 'Tarnfield Health Board (synthetic)', 'Quillmere Revenue Service (synthetic)', 'Vantorre Border Agency (synthetic)', 'Halcombe Housing Authority (synthetic)'];
export const SUPPLIERS = { Alder: 'Alder Systems (synthetic)', Birch: 'Birchwell Analytics (synthetic)', Cedar: 'Cedarline Health Tech (synthetic)', Dune: 'Dunemark Identity (synthetic)', Elm: 'Elmgate Software (synthetic)' };
const PERIODS = ['2025-Q3', '2025-Q4', '2026-Q1', '2026-Q2'];

// id, name, operator, domain, supplier, failure tags, savings kind, error kind, groups, data, department
const SPEC = [
  ['SYN-01', 'Benefit eligibility triage', 0, 'benefits', 'Alder', ['missing-data-default-deny'], 'SHORT', 'ok', ['recent-movers', 'carers'], ['identity', 'financial', 'housing'], 'Benefits'],
  ['SYN-02', 'Housing-benefit overpayment risk score', 0, 'benefits', 'Alder', [], 'MET', 'below', ['carers'], ['identity', 'financial'], 'Benefits'],
  ['SYN-03', 'Housing allocation banding', 1, 'housing', 'Alder', ['missing-data-default-deny'], 'SHORT', 'ok', ['recent-movers', 'carers'], ['identity', 'housing', 'family'], 'Housing'],
  ['SYN-04', 'Council-tax arrears prediction', 1, 'tax', 'Birch', ['stale-data'], 'UNMEASURED', 'ok', ['low-income'], ['identity', 'financial'], 'Revenues'],
  ['SYN-05', 'Emergency department triage assist', 2, 'health-triage', 'Cedar', ['missing-data-default-deny', 'language-barrier'], 'UNMEASURED', 'ok', ['recent-movers', 'non-native-speakers'], ['identity', 'health'], 'Acute care'],
  ['SYN-06', 'Outpatient no-show predictor', 2, 'health-triage', 'Cedar', ['threshold-cliff'], 'MET', 'ok', ['low-income'], ['identity', 'health', 'contact'], 'Outpatients'],
  ['SYN-07', 'Self-assessment audit selector', 3, 'tax', 'Dune', ['name-matching-error', 'proxy-variable-bias'], 'MET', 'ok', ['non-native-speakers'], ['identity', 'financial', 'employment'], 'Compliance'],
  ['SYN-08', 'Refund fraud flag', 3, 'tax', 'Birch', ['threshold-cliff'], 'COST-MISSING', 'ok', ['low-income'], ['identity', 'financial'], 'Compliance'],
  ['SYN-09', 'Debt-collection prioritiser', 3, 'tax', 'Alder', [], 'MET', 'below', ['low-income', 'carers'], ['identity', 'financial', 'contact'], 'Debt'],
  ['SYN-10', 'Visa application triage', 4, 'immigration', 'Dune', ['name-matching-error', 'language-barrier'], 'SHORT', 'ok', ['non-native-speakers'], ['identity', 'immigration-status', 'biometric'], 'Entry clearance'],
  ['SYN-11', 'Document authenticity checker', 4, 'immigration', 'Dune', ['name-matching-error', 'automation-bias'], 'UNMEASURED', 'ok', ['non-native-speakers'], ['identity', 'biometric'], 'Entry clearance'],
  ['SYN-12', 'Interview scheduler', 4, 'immigration', 'Elm', [], 'INCOMPARABLE', 'unreported', ['non-native-speakers'], ['identity', 'contact'], 'Casework'],
  ['SYN-13', 'Repairs priority classifier', 5, 'housing', 'Elm', ['address-mismatch', 'explanation-missing'], 'MET', 'ok', ['elderly-tenants'], ['identity', 'housing'], 'Repairs'],
  ['SYN-14', 'Tenancy sustainment risk score', 5, 'housing', 'Elm', ['address-mismatch'], 'NO-PROMISE', 'ok', ['elderly-tenants', 'low-income'], ['identity', 'housing', 'financial'], 'Tenancy'],
  ['SYN-15', 'Social-housing waiting-list ranker', 5, 'housing', 'Birch', ['address-mismatch'], 'SHORT', 'ok', ['recent-movers'], ['identity', 'housing'], 'Allocations'],
  ['SYN-16', 'Disability assessment booking', 0, 'benefits', 'Alder', ['no-human-review'], 'UNMEASURED', 'ok', ['carers', 'disabled-claimants'], ['identity', 'health'], 'Benefits'],
  ['SYN-17', 'Tenant complaint router', 5, 'housing', 'Elm', ['address-mismatch'], 'METCOST', 'ok', ['elderly-tenants'], ['identity', 'contact'], 'Resident services'],
  ['SYN-18', 'Discharge-planning assistant', 2, 'health-triage', 'Cedar', ['stale-data'], 'MET', 'below', ['elderly-tenants'], ['identity', 'health'], 'Inpatient'],
];
const GROUPS_NOTE = 'invented groups for the synthetic cohort';
const big = (n) => BigInt(n);
const pct = (n, d) => Number((2n * big(n) * 10000n + big(d)) / (2n * big(d))) / 100;   // round half up, exact; d is always a positive count here

function savingsFor(kind, r) {
  const promiseMinor = r.int(400, 6000) * 100000, basis = kind === 'METCOST' ? 'gross' : r.pick(['gross', 'net']);
  const promise = { amountMinor: promiseMinor, currency: 'GBP', period: 'annual', basis, madeOn: '2025-03-14', source: 'business case approved before deployment (synthetic)' };
  if (kind === 'NO-PROMISE') return { sv: undefined, status: 'NO-PROMISE', ratioBp: null };
  if (kind === 'UNMEASURED') return { sv: { promise, actual: null }, status: 'UNMEASURED', ratioBp: null };
  const cost = Math.floor(promiseMinor * r.int(5, 12) / 100);
  const actual = { amountMinor: 0, runningCostMinor: cost, measuredBy: r.pick(['operator', 'independent']), asOf: '2026-06-30', currency: 'GBP', period: 'annual' };
  if (kind === 'COST-MISSING') { delete actual.runningCostMinor; actual.amountMinor = promiseMinor; return { sv: { promise: { ...promise, basis: 'net' }, actual }, status: 'COST-MISSING', ratioBp: null }; }
  if (kind === 'INCOMPARABLE') { actual.amountMinor = Math.floor(promiseMinor / 2); actual.currency = 'EUR'; return { sv: { promise, actual }, status: 'INCOMPARABLE', ratioBp: null }; }
  let net;
  if (kind === 'SHORT') { net = Math.floor(promiseMinor * r.int(25, 80) / 100); } else if (kind === 'METCOST') { net = Math.floor(promiseMinor * r.int(100, 130) / 100); actual.runningCostMinor = net + 1000000; } else { net = Math.floor(promiseMinor * r.int(100, 135) / 100); }
  actual.amountMinor = basis === 'net' ? net + cost : net;
  const netDelivered = basis === 'net' ? actual.amountMinor - cost : actual.amountMinor;
  return { sv: { promise, actual }, status: kind === 'SHORT' ? 'SHORT' : 'MET', ratioBp: Number((big(netDelivered) * 10000n) / big(promiseMinor)) };
}

function periodsFor(kind, r) {
  return PERIODS.map((period, i) => {
    const decisions = r.int(900, 52000), lodged = Math.floor(decisions * r.int(30, 90) / 1000), upheld = Math.floor(lodged * r.int(20, 45) / 100);
    let errors = Math.floor(decisions * r.int(20, 90) / 1000);
    if (kind === 'below') errors = Math.floor(upheld * 6 / 10);
    if (kind === 'unreported') errors = null;
    return { period, decisions, errors, appealsLodged: lodged, appealsUpheld: upheld };
  });
}

export function makeCohort(seed) {
  const r = rng(seed), records = [], truthSavings = {}, truthRates = {}, byOp = {};
  for (const [id, name, op, domain, sup, tags, skind, ekind, groups, data, dept] of SPEC) {
    const { sv, status, ratioBp } = savingsFor(skind, r);
    const periods = periodsFor(ekind, r);
    const special = data.some((d) => ['health', 'biometric', 'immigration-status'].includes(d));
    const rec = {
      v: VERSION, id, name: `${name} (synthetic)`, provenance: { synthetic: true, note: 'invented for the synthetic cohort; not a real system, body or figure' }, domain,
      purpose: `Decides or ranks: ${name.toLowerCase()}. Invented for the synthetic cohort.`,
      operator: { body: OPERATORS[op], department: dept }, supplier: SUPPLIERS[sup],
      population: { description: `People the ${name.toLowerCase()} decides about (synthetic)`, size: r.int(4, 400) * 1000, groups },
      dataCategories: data, limitations: ['not validated outside the area it was built for (synthetic)', 'a person can ask for a human to look again (synthetic)'], humanReview: { present: id !== 'SYN-16', description: 'a caseworker may override (synthetic)' },
      evaluations: [{ id: `${id}-E1`, metric: 'accuracy against caseworker decisions', value: r.int(850, 970) / 1000, date: '2025-01-20', by: r.pick(['operator', 'independent']) }],
      periods, failureModes: tags.map((tag, i) => ({ tag, evidence: i === 0 ? 'appeal-sample' : 'operator-report' })),
    };
    if (special) rec.specialCategoryBasis = 'lawful basis recorded by the operator (synthetic)';
    if (sv) rec.savings = sv;
    if (id === 'SYN-14') rec.evaluations = [];   // a system with no evaluation at all, a real gap
    records.push(rec);
    truthSavings[id] = { status, ratioBp };
    const t = periods.reduce((a, p) => ({ d: a.d + p.decisions, e: a.e === null || p.errors === null ? null : a.e + p.errors, l: a.l + p.appealsLodged, u: a.u + p.appealsUpheld }), { d: 0, e: 0, l: 0, u: 0 });
    truthRates[id] = { decisions: t.d, errors: t.e, appealsLodged: t.l, appealsUpheld: t.u, errorPct: t.e === null ? null : pct(t.e, t.d), appealPct: pct(t.l, t.d), upheldPct: pct(t.u, t.l), belowUpheld: t.e !== null && Math.sign(t.e - t.u) === -1 };
    const o = (byOp[OPERATORS[op]] ||= { d: 0, e: 0, known: true, l: 0, u: 0 });
    o.d += t.d; o.l += t.l; o.u += t.u; if (t.e === null) o.known = false; else o.e += t.e;
  }
  const rollups = Object.fromEntries(Object.keys(byOp).sort().map((k) => [k, { decisions: byOp[k].d, errors: byOp[k].known ? byOp[k].e : null, errorPct: byOp[k].known ? pct(byOp[k].e, byOp[k].d) : null, appealPct: pct(byOp[k].l, byOp[k].d) }]));
  const ids = (f) => SPEC.filter(f).map((s) => s[0]).sort();
  const failureTruth = (tag, systems, operators, sharedSupplier) => ({ kind: 'failure-mode', key: tag, systems, operators: operators.sort(), sharedSupplier });
  const truth = {
    savings: truthSavings, rates: truthRates, rollups,
    patterns: [
      failureTruth('missing-data-default-deny', ['SYN-01', 'SYN-03', 'SYN-05'], [OPERATORS[0], OPERATORS[1], OPERATORS[2]], null),
      failureTruth('name-matching-error', ['SYN-07', 'SYN-10', 'SYN-11'], [OPERATORS[3], OPERATORS[4]], SUPPLIERS.Dune),
      { kind: 'promise-short', key: 'savings-below-promise', systems: ids((s) => s[6] === 'SHORT'), operators: [...new Set(SPEC.filter((s) => s[6] === 'SHORT').map((s) => OPERATORS[s[2]]))].sort(), sharedSupplier: null },
      { kind: 'promise-unmeasured', key: 'savings-never-measured', systems: ids((s) => s[6] === 'UNMEASURED' || s[6] === 'COST-MISSING'), operators: [...new Set(SPEC.filter((s) => s[6] === 'UNMEASURED' || s[6] === 'COST-MISSING').map((s) => OPERATORS[s[2]]))].sort(), sharedSupplier: null },
      { kind: 'errors-below-upheld', key: 'errors-below-upheld', systems: ids((s) => s[7] === 'below'), operators: [...new Set(SPEC.filter((s) => s[7] === 'below').map((s) => OPERATORS[s[2]]))].sort(), sharedSupplier: null },
    ],
    near: [
      { kind: 'failure-mode', key: 'address-mismatch', systems: ['SYN-13', 'SYN-14', 'SYN-15', 'SYN-17'] },
      { kind: 'failure-mode', key: 'language-barrier', systems: ['SYN-05', 'SYN-10'] },
      { kind: 'failure-mode', key: 'stale-data', systems: ['SYN-04', 'SYN-18'] },
      { kind: 'failure-mode', key: 'threshold-cliff', systems: ['SYN-06', 'SYN-08'] },
    ],
    note: GROUPS_NOTE,
  };
  const chains = makeChains(records);
  return { records, truth, chains, defects: makeDefects(records[0]) };
}

const clone = (x) => JSON.parse(JSON.stringify(x));
function makeChains(records) {
  const by = Object.fromEntries(records.map((x) => [x.id, x]));
  const out = {};
  // SYN-07: the promise was short; the promise was then lowered; the same measurement now meets it
  { const v2 = by['SYN-07'], v1 = clone(v2); v1.savings.promise.amountMinor = Math.floor(v2.savings.actual.amountMinor * 3); v1.savings.actual.measuredBy = 'independent'; v2.savings.actual.measuredBy = 'independent';
    let c = append([], v1, '2025-04-01').chain; c = append(c, clone(v2), '2026-07-15').chain; out['SYN-07'] = c; }
  // SYN-03: the population grew by more than a fifth with no new evaluation, and a limitation was dropped
  { const v2 = by['SYN-03'], v1 = clone(v2); v1.population.size = Math.floor(v2.population.size * 0.6); v1.limitations = [...v2.limitations, 'not validated for people who moved in the last year (synthetic)'];
    let c = append([], v1, '2025-05-02').chain; c = append(c, clone(v2), '2026-02-10').chain; out['SYN-03'] = c; }
  // SYN-05: a special category of data was added, with a new evaluation
  { const v2 = by['SYN-05'], v1 = clone(v2); v1.dataCategories = ['identity']; delete v1.specialCategoryBasis; v1.evaluations = [];
    let c = append([], v1, '2025-06-01').chain; c = append(c, clone(v2), '2026-03-03').chain; out['SYN-05'] = c; }
  // SYN-01: a quiet system whose record never changed but for a date
  { const v = by['SYN-01']; let c = append([], clone(v), '2025-06-01').chain; c = append(c, clone(v), '2026-01-05').chain; c = append(c, clone(v), '2026-06-30').chain; out['SYN-01'] = c; }
  return out;
}

// one clean record spoiled one way at a time: [the code the validator must name, the spoiled record]
function makeDefects(base) {
  const spoil = (code, f) => { const x = clone(base); f(x); return { code, record: x }; };
  return [
    spoil('bad-version', (x) => { x.v = 'other/9'; }), spoil('id-missing', (x) => { x.id = ' '; }), spoil('name-missing', (x) => { delete x.name; }),
    spoil('provenance-missing', (x) => { delete x.provenance; }), spoil('domain-unknown', (x) => { x.domain = 'defence'; }), spoil('purpose-missing', (x) => { x.purpose = ''; }),
    spoil('operator-missing', (x) => { x.operator = { body: 'X' }; }), spoil('supplier-bad', (x) => { x.supplier = 7; }), spoil('population-missing', (x) => { delete x.population; }),
    spoil('population-size-bad', (x) => { x.population.size = -4; }), spoil('population-groups-bad', (x) => { x.population.groups = ['ok', 3]; }),
    spoil('data-categories-missing', (x) => { x.dataCategories = []; }), spoil('data-category-unknown', (x) => { x.dataCategories = ['identity', 'dreams']; }),
    spoil('special-data-no-basis', (x) => { x.dataCategories = ['health']; delete x.specialCategoryBasis; }), spoil('limitations-bad', (x) => { x.limitations = 'none'; }),
    spoil('human-review-missing', (x) => { delete x.humanReview; }), spoil('evaluations-bad', (x) => { x.evaluations = {}; }), spoil('evaluation-bad', (x) => { x.evaluations[0].date = '2025-02-30'; }),
    spoil('periods-bad', (x) => { x.periods = 'many'; }), spoil('period-bad', (x) => { x.periods[0].appealsLodged = x.periods[0].decisions + 1; }),
    spoil('failure-mode-bad', (x) => { x.failureModes[0].tag = 'vibes'; }), spoil('savings-bad', (x) => { x.savings = 12; }),
    spoil('savings-promise-bad', (x) => { x.savings.promise.amountMinor = 0; }), spoil('savings-actual-bad', (x) => { x.savings.actual.amountMinor = 1.5; }),
    spoil('not-a-record', () => {}),
  ].map((d) => (d.code === 'not-a-record' ? { code: d.code, record: 'not a record' } : d));
}

export function garbage(r, depth = 0) {
  const k = r.int(0, depth > 3 ? 7 : 12);
  switch (k) {
    case 0: return null; case 1: return undefined; case 2: return r.int(-1e6, 1e6); case 3: return r.pick([NaN, Infinity, -Infinity, -0, 1e308, 2 ** 53, 0.1]);
    case 4: return r.pick(['', ' ', 'x', '2026-02-30', '2026-06-30', 'aipia-record/1', '__proto__', 'a'.repeat(300)]); case 5: return r.int(0, 1) === 1; case 6: return r.pick([() => 1, Symbol('s'), 10n]);
    case 7: return r.pick(['GBP', 'EUR', 'annual', 'net', 'gross', 'benefits', 'operator', 'identity']);
    case 8: case 9: return Array.from({ length: r.int(0, 4) }, () => garbage(r, depth + 1));
    case 10: return { get v() { throw new Error('toxic getter'); } };
    default: { const o = {}; for (let i = r.int(0, 6); i > 0; i--) Object.defineProperty(o, r.pick(['id', 'v', 'savings', 'promise', 'actual', 'periods', 'decisions', 'errors', 'population', 'size', 'groups', 'failureModes', 'tag', 'operator', 'body', 'amountMinor', 'currency', 'limitations', 'evaluations', 'supplier', '__proto__']), { value: garbage(r, depth + 1), enumerable: true, configurable: true, writable: true }); return o; }
  }
}

export default { rng, makeCohort, garbage, OPERATORS, SUPPLIERS };
