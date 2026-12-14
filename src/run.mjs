// run.mjs — the whole sealed run, as ONE pure function of a seed. No model, no network, no clock: the same seed gives the same
// run, byte for byte, in Node and in a browser tab. The invented cohort is made, every kernel is put to it, and every number
// the claims and the page use is written down here, next to the planted answer it must equal.
//   makeRun(seed, fuzz) → the run (see the fields below); fuzz is how many hostile inputs go to each of 13 entry points       fingerprint(run) → SHA-256 of its canonical text
// EVERYTHING IN THE RUN IS INVENTED. The cohort is synthetic (src/synth.mjs); no figure is from a real body or system.
import { sha, canon } from './hash.mjs';
import { validateRecord } from './record.mjs';
import { checkSavings, portfolioSavings } from './savings.mjs';
import { systemRates, rollup, percent } from './rates.mjs';
import { append, verify, anchorsOf, findings, diff } from './history.mjs';
import { tamper, KINDS } from './tamper.mjs';
import { detect } from './patterns.mjs';
import { makeCohort, rng, garbage } from './synth.mjs';

export const SEED = 20261213;
export const FUZZ = 3000;
const same = (a, b) => canon(a) === canon(b);
const count = (xs, f) => xs.filter(f).length;
const MISSING = ['UNMEASURED', 'COST-MISSING', 'NO-PROMISE', 'INCOMPARABLE', 'INVALID'];

// the pattern, reduced to what the planted truth states
const brief = (p) => ({ kind: p.kind, key: p.key, systems: p.systems, operators: p.operators, sharedSupplier: p.sharedSupplier ?? null });
export const shuffle = (xs, r) => xs.map((x) => [r.next(), x]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);

export function makeRun(seed = SEED, fuzz = FUZZ) {
  const { records, truth, chains, defects } = makeCohort(seed);

  // A1 — the record: clean ones pass, every planted defect is named
  const checked = records.map((r) => ({ id: r.id, v: validateRecord(r) }));
  const gapTally = {};
  for (const c of checked) for (const g of c.v.gaps) gapTally[g.code] = (gapTally[g.code] || 0) + 1;
  const defectRows = defects.map((d) => { const v = validateRecord(d.record); return { code: d.code, invalid: v.ok === false, named: v.problems.some((p) => p.code === d.code) }; });
  const a1 = {
    systems: records.length, cleanValid: count(checked, (c) => c.v.ok), problemsOnClean: checked.reduce((a, c) => a + c.v.problems.length, 0),
    defects: defectRows.length, defectsInvalid: count(defectRows, (d) => d.invalid), defectsNamed: count(defectRows, (d) => d.named), missedDefects: defectRows.filter((d) => !d.named).map((d) => d.code),
    gapTally: Object.fromEntries(Object.keys(gapTally).sort().map((k) => [k, gapTally[k]])), sectionsFilled: checked.reduce((a, c) => a + c.v.filled, 0), sectionsTotal: checked.reduce((a, c) => a + c.v.total, 0),
  };

  // A2 — promised against delivered
  const sav = records.map((r) => ({ id: r.id, s: checkSavings(r), t: truth.savings[r.id] }));
  const withheld = sav.filter((x) => MISSING.includes(x.t.status));
  const a2 = {
    systems: sav.length, statusRight: count(sav, (x) => x.s.status === x.t.status), ratioRight: count(sav, (x) => x.s.ratioBp === x.t.ratioBp),
    withheld: withheld.length, invented: count(withheld, (x) => [x.s.netMinor, x.s.gapMinor, x.s.ratioBp].some((v) => v !== null)),
    selfMeasured: count(sav, (x) => x.s.flags.includes('self-measured')), costExceeds: sav.filter((x) => x.s.flags.includes('cost-exceeds-saving')).map((x) => x.id),
    unverifiable: count(sav, (x) => x.s.status === 'UNMEASURED' || x.s.status === 'COST-MISSING'), byStatus: portfolioSavings(records).counts, portfolio: portfolioSavings(records).currencies,
    rows: sav.map((x) => ({ id: x.id, status: x.s.status, ratioBp: x.s.ratioBp, gapMinor: x.s.gapMinor, promisedMinor: x.s.promisedMinor, flags: x.s.flags })),
  };

  // A3 — error and appeal rates, pooled
  const rates = records.map((r) => ({ id: r.id, x: systemRates(r), t: truth.rates[r.id] }));
  const ops = rollup(records, (r) => r.operator.body);
  const opNames = Object.keys(truth.rollups);
  const a3 = {
    systems: rates.length,
    rateRight: count(rates, (r) => same([r.x.errorPct, r.x.appealPct, r.x.upheldPct, r.x.decisions], [r.t.errorPct, r.t.appealPct, r.t.upheldPct, r.t.decisions])),
    belowUpheld: rates.filter((r) => r.x.flags.includes('errors-below-upheld')).map((r) => r.id), belowUpheldTruth: rates.filter((r) => r.t.belowUpheld).map((r) => r.id),
    unreported: rates.filter((r) => r.x.errors === null).map((r) => r.id), unreportedHaveRate: count(rates, (r) => r.x.errors === null && r.x.errorPct !== null),
    operators: opNames.length, operatorsRight: count(opNames, (k) => same([ops[k].errorPct, ops[k].appealPct, ops[k].decisions], [truth.rollups[k].errorPct, truth.rollups[k].appealPct, truth.rollups[k].decisions])),
    naiveDiffers: count(opNames, (k) => ops[k] && ops[k].naiveErrorPct !== null && ops[k].errorPct !== null && ops[k].naiveErrorPct !== ops[k].errorPct),
    rows: rates.map((r) => ({ id: r.id, decisions: r.x.decisions, errorPct: r.x.errorPct, appealPct: r.x.appealPct, upheldPct: r.x.upheldPct, flags: r.x.flags })),
    operatorRows: opNames.map((k) => ({ operator: k, systems: ops[k].systems, decisions: ops[k].decisions, errorPct: ops[k].errorPct, naiveErrorPct: ops[k].naiveErrorPct, appealPct: ops[k].appealPct })),
  };

  // A4 — history: tamper-evidence and what the changes say
  const ids = Object.keys(chains).sort();
  const untouched = count(ids, (id) => verify(chains[id], anchorsOf(chains[id])).ok);
  let tamperings = 0, caughtWithAnchors = 0, caughtAlone = 0, relinkedAlone = 0, relinkedTotal = 0;
  const byKind = {};
  for (const id of ids) for (const kind of KINDS) for (const pos of chains[id].keys()) {
    const t = tamper(chains[id], kind, pos);
    if (t === null) continue;
    const withA = verify(t, anchorsOf(chains[id])).ok === false, alone = verify(t, []).ok === false;
    tamperings += 1; caughtWithAnchors += withA ? 1 : 0; caughtAlone += alone ? 1 : 0;
    if (kind.endsWith('-relink')) { relinkedTotal += 1; relinkedAlone += alone ? 1 : 0; }
    byKind[kind] = byKind[kind] || { made: 0, caught: 0, caughtAlone: 0 };
    byKind[kind].made += 1; byKind[kind].caught += withA ? 1 : 0; byKind[kind].caughtAlone += alone ? 1 : 0;
  }
  const fin = Object.fromEntries(ids.map((id) => [id, findings(chains[id]).map((f) => f.code)]));
  const a4 = {
    chains: ids.length, untouchedVerify: untouched, tamperings, caughtWithAnchors, caughtAlone, relinkedTotal, relinkedAlone, byKind,
    findings: fin, findingsDetail: Object.fromEntries(ids.map((id) => [id, findings(chains[id])])),
    changedFields: Object.fromEntries(ids.map((id) => [id, diff(chains[id][0].record, chains[id][chains[id].length - 1].record).length])),
    heads: Object.fromEntries(ids.map((id) => [id, chains[id][chains[id].length - 1].hash])),
  };

  // A5 — the same thing in several places
  const found = detect(records);
  const key = (p) => `${p.kind}|${p.key}`;
  const truthBriefs = truth.patterns.map(brief), foundBriefs = found.patterns.map(brief);
  const r5 = rng(seed + 5);
  const orders = Array.from({ length: 20 }, () => canon(detect(shuffle(records, r5))));
  const extra = records.slice(0, 10).map((r, i) => ({ ...JSON.parse(JSON.stringify(r)), id: `EXTRA-${i}`, failureModes: [], savings: undefined, periods: [{ period: '2026-Q2', decisions: 1000, errors: 50, appealsLodged: 30, appealsUpheld: 3 }] }));
  const grown = detect([...records, ...extra]);
  // take one planted system's every signal away: the entry for that pattern must now be exactly the systems that remain
  const demoted = truthBriefs.map((p) => {
    const victim = p.systems[0], rest = p.systems.slice(1);
    const d = detect(records.map((r) => (r.id === victim ? { ...r, failureModes: [], savings: undefined, periods: r.periods.map((x) => ({ ...x, errors: x.decisions })) } : r)));
    return [...d.patterns, ...d.near].some((q) => same([key(q), q.systems], [key(p), rest]));
  });
  const twice = (({ patterns, duplicates }) => ({ patterns, duplicates }))(detect([...records, ...records]));
  const a5 = {
    planted: truthBriefs.length, found: foundBriefs.length, exact: count(truthBriefs, (p) => foundBriefs.some((q) => same(p, q))),
    falsePatterns: foundBriefs.map(key).filter((k) => !truthBriefs.map(key).includes(k)).length,
    nearPlanted: truth.near.length, nearExact: count(truth.near, (n) => found.near.some((m) => same([key(m), m.systems], [key(n), n.systems]))), nearFound: found.near.length,
    orderInvariant: count(orders, (o) => o === canon(detect(records))), orders: orders.length,
    duplicatesOnce: same(twice, { patterns: found.patterns, duplicates: records.length }),
    keptWhenUnrelatedAdded: same(grown.patterns, found.patterns), demoted: count(demoted, Boolean), looserFinds: detect(records, { minSystems: 2 }).patterns.length,
    patterns: found.patterns, near: found.near,
  };

  // A6 — never throws, invents nothing, says what it is
  const r6 = rng(seed + 6);
  let calls = 0, threw = 0;
  const probe = (f) => { calls += 1; try { f(); } catch { threw += 1; } };
  for (let i = 0; i < fuzz; i++) {
    const g = garbage(r6), h = garbage(r6);
    probe(() => validateRecord(g)); probe(() => checkSavings(g)); probe(() => portfolioSavings([g, h])); probe(() => systemRates(g)); probe(() => rollup([g, h], (x) => x.id));
    probe(() => detect([g, h], h)); probe(() => append(g, h, g)); probe(() => verify(g, h)); probe(() => findings(g)); probe(() => diff(g, h)); probe(() => canon(g)); probe(() => percent(g, h)); probe(() => tamper(g, "edit", 0));
  }
  const zeroed = count(withheld, (x) => [x.s.netMinor, x.s.gapMinor, x.s.ratioBp].includes(0));
  const a6 = {
    calls, threw, records: records.length, syntheticLabelled: count(records, (r) => same([r.provenance.synthetic, r.name.endsWith('(synthetic)'), r.operator.body.endsWith('(synthetic)')], [true, true, true])),
    missingFigures: withheld.length, missingAsZero: zeroed, fabricated: a2.invented,
  };

  return {
    v: 'ai-public-interest-auditor-run/1', seed, synthetic: true, note: 'every body, system and figure in this run is invented; nothing is real government data',
    cohortHash: sha(canon(records)), a1, a2, a3, a4, a5, a6,
  };
}

export const fingerprint = (run) => sha(canon(run));

export default { makeRun, fingerprint, SEED, FUZZ };
