// claims.mjs — this build's claims, each a verdict worked out from the recorded run and nothing else. A claim with no run behind
// it is PENDING (pass: null): never passed, never failed, by default. The bars are written here and in CLAIMS.md BEFORE the run
// is made, then frozen by the seal (node scripts/seal.mjs). A claim that fails stays on the page, failed.
//
//   CLAIMS                the claims, each with its bar in words and the test that rules on a run
//   verdicts(run)         → [{ id, name, bar, pass, result }]
//   receipts(run)         → the page's receipts: [{ was, now, label }], or [] while nothing is measured
// Everything in the run is INVENTED: a synthetic cohort with planted answers (src/synth.mjs). Pure and total.
const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const n = (o, k) => { const v = get(o, k); return Number.isSafeInteger(v) ? v : NaN; };
const arr = (o, k) => { const v = get(o, k); return Array.isArray(v) ? v : []; };
const has = (xs, x) => xs.includes(x);
const sameList = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

export const CLAIMS = [
  { id: 'A1', name: 'A record says what it must, and a bad one is named',
    bar: 'all 18 invented systems are valid records with no problem found; each of the 25 planted defects makes a record invalid AND is named by its own code',
    test: (run) => { const a = get(run, 'a1');
      return { pass: n(a, 'systems') >= 18 && n(a, 'cleanValid') === n(a, 'systems') && n(a, 'problemsOnClean') === 0 && n(a, 'defects') >= 25 && n(a, 'defectsInvalid') === n(a, 'defects') && n(a, 'defectsNamed') === n(a, 'defects'),
        result: `${n(a, 'cleanValid')} of ${n(a, 'systems')} clean records valid, ${n(a, 'problemsOnClean')} problems on them; ${n(a, 'defectsNamed')} of ${n(a, 'defects')} planted defects named by their own code` }; } },
  { id: 'A2', name: 'The saving is worked out from the figures given, and nothing is invented',
    bar: 'the status and the percentage of the promise delivered equal the planted answer for all 18 systems; for every promise with a missing, incomparable or invalid figure (at least 5) no net, gap or percentage is produced; at least one saving is flagged as costing more than it saved',
    test: (run) => { const a = get(run, 'a2');
      return { pass: n(a, 'systems') >= 18 && n(a, 'statusRight') === n(a, 'systems') && n(a, 'ratioRight') === n(a, 'systems') && n(a, 'withheld') >= 5 && n(a, 'invented') === 0 && arr(a, 'costExceeds').length >= 1,
        result: `status right ${n(a, 'statusRight')} of ${n(a, 'systems')}, percentage right ${n(a, 'ratioRight')} of ${n(a, 'systems')}; ${n(a, 'invented')} figures invented across ${n(a, 'withheld')} systems with a figure missing or unusable; ${arr(a, 'costExceeds').length} saving costs more than it saved` }; } },
  { id: 'A3', name: 'Error and appeal rates are pooled, and under-reporting is caught',
    bar: 'every system\'s error, appeal and upheld rate equals the planted answer, worked out by exact integer arithmetic (18 of 18); the 3 systems whose reported errors are below the appeals overturned are flagged and no other; the system with errors not reported has no error rate; the 6 operator roll-ups equal the planted answer; and the mean of rates differs from the pooled rate for at least one operator, so the choice mattered',
    test: (run) => { const a = get(run, 'a3'), flagged = arr(a, 'belowUpheld'), truth = arr(a, 'belowUpheldTruth');
      return { pass: n(a, 'systems') >= 18 && n(a, 'rateRight') === n(a, 'systems') && truth.length >= 3 && sameList(flagged, truth) && arr(a, 'unreported').length >= 1 && n(a, 'unreportedHaveRate') === 0 && n(a, 'operators') >= 6 && n(a, 'operatorsRight') === n(a, 'operators') && n(a, 'naiveDiffers') >= 1,
        result: `rates right ${n(a, 'rateRight')} of ${n(a, 'systems')}; under-reporting flagged ${flagged.length} (planted ${truth.length}); operators right ${n(a, 'operatorsRight')} of ${n(a, 'operators')}; a mean of rates would be wrong for ${n(a, 'naiveDiffers')}` }; } },
  { id: 'A4', name: 'A record\'s past cannot be quietly rewritten, and what changed is said',
    bar: 'every untouched history verifies; every tampering made (at least 50: edit, delete, insert and reorder, each naive and relinked, and cut-back) is caught when the auditor\'s published anchors are held; the changes planted in 3 histories are reported (a promise restated and the goalpost moved, a limitation dropped and a population that grew with no new evaluation, a special data category added) and the unchanged history reports nothing',
    test: (run) => { const a = get(run, 'a4'), f = get(a, 'findings') || {};
      const said = (id, ...codes) => codes.every((c) => has(arr(f, id), c));
      return { pass: n(a, 'chains') >= 4 && n(a, 'untouchedVerify') === n(a, 'chains') && n(a, 'tamperings') >= 50 && n(a, 'caughtWithAnchors') === n(a, 'tamperings')
        && said('SYN-07', 'promise-restated', 'goalpost-moved') && said('SYN-03', 'limitation-removed', 'population-grew-unevaluated') && said('SYN-05', 'data-category-added') && arr(f, 'SYN-01').length === 0,
        result: `${n(a, 'untouchedVerify')} of ${n(a, 'chains')} untouched histories verify; ${n(a, 'caughtWithAnchors')} of ${n(a, 'tamperings')} tamperings caught with the anchors (without them ${n(a, 'caughtAlone')}: ${n(a, 'relinkedAlone')} of ${n(a, 'relinkedTotal')} relinked ones pass); planted changes reported: ${[said('SYN-07', 'promise-restated', 'goalpost-moved'), said('SYN-03', 'limitation-removed', 'population-grew-unevaluated'), said('SYN-05', 'data-category-added')].filter(Boolean).length} of 3` }; } },
  { id: 'A5', name: 'The same failure in several places is found, and what is not shown is not claimed',
    bar: 'all 5 planted cross-system patterns are found exactly (kind, key, systems, operators, shared supplier) and no other is; each of the 4 planted near-misses (two systems only, or one operator only) is listed as near and none is claimed; the answer is the same in 20 shuffles of the input, counts a system listed twice once, and survives 10 unrelated systems added; taking away one planted system from each pattern removes it (5 of 5); and a looser bar finds more patterns than the stated one, so the bar mattered',
    test: (run) => { const a = get(run, 'a5');
      return { pass: n(a, 'planted') >= 5 && n(a, 'exact') === n(a, 'planted') && n(a, 'found') === n(a, 'planted') && n(a, 'falsePatterns') === 0 && n(a, 'nearPlanted') >= 4 && n(a, 'nearExact') === n(a, 'nearPlanted') && n(a, 'nearFound') === n(a, 'nearPlanted')
        && n(a, 'orders') >= 20 && n(a, 'orderInvariant') === n(a, 'orders') && get(a, 'duplicatesOnce') === true && get(a, 'keptWhenUnrelatedAdded') === true && n(a, 'demoted') === n(a, 'planted') && n(a, 'looserFinds') > n(a, 'found'),
        result: `${n(a, 'exact')} of ${n(a, 'planted')} planted patterns found exactly, ${n(a, 'falsePatterns')} false; near-misses listed ${n(a, 'nearExact')} of ${n(a, 'nearPlanted')}; order-proof ${n(a, 'orderInvariant')} of ${n(a, 'orders')}; removal test ${n(a, 'demoted')} of ${n(a, 'planted')}; a looser bar finds ${n(a, 'looserFinds')} (stated bar ${n(a, 'found')})` }; } },
  { id: 'A6', name: 'It never throws, says it is invented, and puts no blank down as zero',
    bar: 'at least 30,000 calls across 13 entry points with hostile and malformed input throw nothing (0); all 18 systems carry the synthetic label in the record and in the names; no missing figure becomes zero and none is invented',
    test: (run) => { const a = get(run, 'a6');
      return { pass: n(a, 'calls') >= 30000 && n(a, 'threw') === 0 && n(a, 'records') >= 18 && n(a, 'syntheticLabelled') === n(a, 'records') && n(a, 'missingAsZero') === 0 && n(a, 'fabricated') === 0,
        result: `${n(a, 'threw')} throws in ${n(a, 'calls')} hostile calls; ${n(a, 'syntheticLabelled')} of ${n(a, 'records')} systems labelled synthetic; ${n(a, 'missingAsZero')} blanks put down as zero, ${n(a, 'fabricated')} figures invented` }; } },
];

const whole = (run) => ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].every((k) => get(run, k) !== null && typeof get(run, k) === 'object') && get(run, 'synthetic') === true;

export function verdicts(run) {
  return CLAIMS.map((c) => {
    const r = whole(run) ? c.test(run) : { pass: null, result: 'the run has not been made' };
    return { id: c.id, name: c.name, bar: c.bar, pass: r.pass, result: r.result };
  });
}

// money in pounds, for people: 2787725000 minor units → £27.9m
export const pounds = (minor) => {
  if (!Number.isSafeInteger(minor)) return 'not known';
  const p = minor / 100;
  return Math.abs(p) >= 1e6 ? `£${(p / 1e6).toFixed(1)}m` : Math.abs(p) >= 1e3 ? `£${(p / 1e3).toFixed(0)}k` : `£${p.toFixed(0)}`;
};

export function receipts(run) {
  if (!whole(run)) return [];
  const g = get(get(get(run, 'a2'), 'portfolio'), 'GBP'), a4 = get(run, 'a4'), a5 = get(run, 'a5'), a1 = get(run, 'a1'), a2 = get(run, 'a2');
  const out = [];
  if (g) out.push({ was: pounds(get(g, 'promisedMeasuredMinor')), now: pounds(get(g, 'netDeliveredMinor')), label: `promised, then delivered, across the ${n(g, 'measured')} of ${n(a2, 'systems')} invented systems that measured it` });
  if (g) out.push({ was: String(n(g, 'unmeasured')), now: pounds(get(g, 'promisedUnmeasuredMinor')), label: 'promises nobody measured, then the savings those promises stand for' });
  out.push({ was: String(n(a4, 'caughtAlone')), now: String(n(a4, 'caughtWithAnchors')), label: `of ${n(a4, 'tamperings')} rewrites of a record's past caught: a chain alone, then with the auditor's anchors` });
  out.push({ was: '0', now: String(n(a5, 'exact')), label: `cross-system patterns across ${n(a1, 'systems')} invented systems, ${n(a5, 'falsePatterns')} false` });
  return out;
}

export default { CLAIMS, verdicts, receipts, pounds };
