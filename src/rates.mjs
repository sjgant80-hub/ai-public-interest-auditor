// rates.mjs — how often a system errs and how often its decisions are appealed and overturned, from the counts on its
// record. Rates over several periods or several systems are POOLED (sum of counts over sum of decisions): an average of
// rates gives a small system the same say as a large one and is never used here. A rate with nothing to divide is null,
// never zero. A period whose errors are not reported makes the system's error rate unreported, not low.
//   percent(n, d)          → n over d as a percentage to two places, or null when d is 0
//   systemRates(rec)       → { decisions, errors|null, appealsLodged, appealsUpheld, errorPct, appealPct, upheldPct, overturnedPct, series, flags }
//   rollup(recs, keyFn)    → { [key]: { systems, decisions, errors|null, ..., errorPct, appealPct, upheldPct, overturnedPct, naiveErrorPct } }
// flags: errors-below-upheld (the operator reports fewer errors than appeals overturned: the report is below a floor the
// appeals alone set), no-appeals-lodged (decisions were made and nobody appealed once), low-volume (under 100 decisions).
export const LOW_VOLUME = 100;
const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const isNat = (x) => Number.isSafeInteger(x) && x >= 0;

export const percent = (n, d) => (isNat(n) && isNat(d) && d > 0 ? Math.round((n * 10000) / d) / 100 : null);

const tally = (periods) => {
  let decisions = 0, errors = 0, known = true, lodged = 0, upheld = 0, n = 0;
  for (const p of Array.isArray(periods) ? periods : []) {
    const d = get(p, 'decisions'), e = get(p, 'errors'), l = get(p, 'appealsLodged'), u = get(p, 'appealsUpheld');
    if (!isNat(d) || !isNat(l) || !isNat(u)) continue;
    n += 1; decisions += d; lodged += l; upheld += u;
    if (isNat(e)) errors += e; else known = false;
  }
  return { n, decisions, errors: known && n > 0 ? errors : null, appealsLodged: lodged, appealsUpheld: upheld };
};
const shape = (t) => ({
  ...t, errorPct: percent(t.errors, t.decisions), appealPct: percent(t.appealsLodged, t.decisions),
  upheldPct: percent(t.appealsUpheld, t.appealsLodged), overturnedPct: percent(t.appealsUpheld, t.decisions),
});

export function systemRates(rec) {
  const t = tally(get(rec, 'periods'));
  const r = shape(t);
  const flags = [];
  if (t.errors !== null && t.errors < t.appealsUpheld) flags.push('errors-below-upheld');
  if (t.decisions > 0 && t.appealsLodged === 0) flags.push('no-appeals-lodged');
  if (t.n > 0 && t.decisions < LOW_VOLUME) flags.push('low-volume');
  const series = (Array.isArray(get(rec, 'periods')) ? rec.periods : []).filter((p) => isNat(get(p, 'decisions')) && typeof get(p, 'period') === 'string')
    .map((p) => ({ period: p.period, errorPct: percent(isNat(get(p, 'errors')) ? p.errors : null, p.decisions), appealPct: percent(get(p, 'appealsLodged'), p.decisions) }))
    .sort((a, b) => a.period.localeCompare(b.period, 'en'));
  return { ...r, series, flags };
}

export function rollup(recs, keyFn) {
  const groups = new Map();
  for (const rec of Array.isArray(recs) ? recs : []) {
    let k;
    try { k = keyFn(rec); } catch { k = undefined; }
    if (typeof k !== 'string' || k === '') continue;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(rec);
  }
  const out = {};
  for (const k of [...groups.keys()].sort()) {
    const rs = groups.get(k);
    const ts = rs.map((r) => tally(get(r, 'periods')));
    const sum = (f) => ts.reduce((a, t) => a + f(t), 0);
    const known = ts.every((t) => t.errors !== null);
    const total = { n: sum((t) => t.n), decisions: sum((t) => t.decisions), errors: known ? sum((t) => t.errors) : null, appealsLodged: sum((t) => t.appealsLodged), appealsUpheld: sum((t) => t.appealsUpheld) };
    const own = ts.map((t) => percent(t.errors, t.decisions)).filter((x) => x !== null);
    out[k] = { systems: rs.length, ...shape(total), naiveErrorPct: own.length ? Math.round((own.reduce((a, b) => a + b, 0) / own.length) * 100) / 100 : null };
  }
  return out;
}

export default { percent, systemRates, rollup, LOW_VOLUME };
