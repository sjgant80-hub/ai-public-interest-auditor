// patterns.mjs — the same thing going wrong in more than one place. One department's failure is that department's. The
// same failure, or the same unkept promise, in several systems run by several bodies is a finding about how the work is
// being bought, built or sold, and no single record shows it. This kernel reads every record and reports the pattern.
//   detect(recs, opts?) → { patterns, near, duplicates, skipped, considered }
// A PATTERN needs at least minSystems different systems (3) run by at least minOperators different bodies (2). Anything that
// shows in two or more systems and misses that bar is listed in NEAR, with the reason, so a reader sees what was not claimed.
// Kinds: failure-mode (a controlled failure tag on the record), promise-short (measured below the promise), promise-unmeasured
// (a promise never measured, or never costed), errors-below-upheld (reported errors under appeals overturned).
// The answer does not depend on the order of the records, and a system listed twice is counted once.
import { FAILURE_MODES, SPECIAL } from './record.mjs';
import { checkSavings } from './savings.mjs';
import { systemRates } from './rates.mjs';

export const DEFAULTS = { minSystems: 3, minOperators: 2 };
const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const norm = (s) => (typeof s === 'string' ? s.trim().toLowerCase().split(/[\s_]+/).join('-') : '');
const strs = (x) => (Array.isArray(x) ? x.filter((s) => typeof s === 'string' && s.trim()) : []);
const KIND_ORDER = ['failure-mode', 'promise-short', 'promise-unmeasured', 'errors-below-upheld'];

export function detect(recs, opts) {
  const minSystems = Number.isSafeInteger(get(opts, 'minSystems')) && opts.minSystems >= 2 ? opts.minSystems : DEFAULTS.minSystems;
  const minOperators = Number.isSafeInteger(get(opts, 'minOperators')) && opts.minOperators >= 1 ? opts.minOperators : DEFAULTS.minOperators;
  const seen = new Set(), systems = [];
  let duplicates = 0, skipped = 0;
  for (const r of Array.isArray(recs) ? recs : []) {
    const id = get(r, 'id');
    if (typeof id !== 'string' || !id.trim() || typeof r !== 'object') { skipped += 1; continue; }
    if (seen.has(id)) { duplicates += 1; continue; }
    seen.add(id);
    systems.push(r);
  }
  const buckets = new Map();   // "kind\u0000key" → Map(id → system)
  const put = (kind, key, id, rec) => { const k = `${kind}\u0000${key}`; if (!buckets.has(k)) buckets.set(k, new Map()); buckets.get(k).set(id, rec); };
  for (const r of systems) {
    const id = r.id;
    for (const f of Array.isArray(get(r, 'failureModes')) ? r.failureModes : []) { const t = norm(get(f, 'tag')); if (FAILURE_MODES.includes(t)) put('failure-mode', t, id, r); }
    const s = checkSavings(r).status;
    if (s === 'SHORT') put('promise-short', 'savings-below-promise', id, r);
    if (s === 'UNMEASURED' || s === 'COST-MISSING') put('promise-unmeasured', 'savings-never-measured', id, r);
    if (systemRates(r).flags.includes('errors-below-upheld')) put('errors-below-upheld', 'errors-below-upheld', id, r);
  }
  const patterns = [], near = [];
  for (const [k, m] of buckets) {
    const [kind, key] = k.split('\u0000');
    const ids = [...m.keys()].sort(), recs2 = ids.map((i) => m.get(i));
    const uniq = (f) => [...new Set(recs2.map(f).filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim()))].sort();
    const operators = uniq((r) => get(get(r, 'operator'), 'body'));
    if (ids.length < 2) continue;
    if (ids.length < minSystems) { near.push({ kind, key, systems: ids, operators, why: `only ${ids.length} systems; a pattern needs ${minSystems}` }); continue; }
    if (operators.length < minOperators) { near.push({ kind, key, systems: ids, operators, why: `all in ${operators.length} operator${operators.length === 1 ? '' : 's'}; a pattern needs ${minOperators}` }); continue; }
    const suppliers = uniq((r) => get(r, 'supplier'));
    const withSupplier = recs2.filter((r) => typeof get(r, 'supplier') === 'string' && r.supplier.trim()).length;
    const sets = recs2.map((r) => strs(get(get(r, 'population'), 'groups')).map(norm));
    const groups = sets.length ? sets[0].filter((g) => sets.every((s) => s.includes(g))) : [];
    let known = 0, unknown = 0;
    for (const r of recs2) { const sz = get(get(r, 'population'), 'size'); if (Number.isSafeInteger(sz) && sz >= 0) known += sz; else unknown += 1; }
    patterns.push({
      kind, key, systems: ids, operators, domains: uniq((r) => get(r, 'domain')), suppliers,
      sharedSupplier: suppliers.length === 1 && withSupplier === ids.length ? suppliers[0] : null,
      groupsInCommon: [...new Set(groups)].sort(), populationKnown: known, populationUnknown: unknown,
      special: recs2.some((r) => strs(get(r, 'dataCategories')).some((d) => SPECIAL.includes(d))),
    });
  }
  const order = (a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || b.systems.length - a.systems.length || a.key.localeCompare(b.key, 'en');
  patterns.sort(order); near.sort(order);
  return { patterns, near, duplicates, skipped, considered: systems.length };
}

export default { detect, DEFAULTS };
