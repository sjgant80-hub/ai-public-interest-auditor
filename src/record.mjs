// record.mjs — the public record of one deployed AI system, and the check that it is a record. A record says what the
// system is used for, who runs it, whom it decides about, what data it reads, what its operator admits it cannot do,
// how it was tested, how often it errs and how often it is appealed, what it was promised to save and what it saved.
//   validateRecord(rec) → { ok, problems:[{code,path}], gaps:[{code}], sections:{...}, filled, total }
//     problems: what makes it NOT a record (a wrong or impossible value). gaps: what a valid record is silent about.
//   A figure that is missing stays missing: nothing here fills a blank with zero.
// Pure and total: any input gives a verdict, never a throw.
export const VERSION = 'aipia-record/1';
export const DOMAINS = ['benefits', 'housing', 'tax', 'immigration', 'health-triage', 'other'];
export const DATA_CATEGORIES = ['identity', 'contact', 'financial', 'employment', 'housing', 'health', 'immigration-status', 'criminal-record', 'biometric', 'family', 'education', 'location', 'protected-characteristics'];
export const SPECIAL = ['health', 'biometric', 'criminal-record', 'immigration-status', 'protected-characteristics'];
export const FAILURE_MODES = ['missing-data-default-deny', 'address-mismatch', 'name-matching-error', 'proxy-variable-bias', 'stale-data', 'language-barrier', 'no-human-review', 'appeal-backlog', 'threshold-cliff', 'automation-bias', 'explanation-missing'];
export const EVIDENCE = ['appeal-sample', 'independent-audit', 'operator-report'];
export const CURRENCIES = ['GBP', 'EUR', 'USD'];
export const SAVING_PERIODS = ['annual', 'one-off', 'cumulative'];
export const MAX_MINOR = 1e12;

const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
export const text = (x) => typeof x === 'string' && x.trim().length > 0;
export const nat = (x) => Number.isSafeInteger(x) && x >= 0;
export const money = (x) => nat(x) && x <= MAX_MINOR;
export const isDate = (s) => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;   // a symbol makes the test throw, so only text gets that far
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};
const list = (x) => (Array.isArray(x) ? x : null);

export function validateRecord(rec) {
  const problems = [], gaps = [];
  const bad = (code, path) => problems.push({ code, path });
  const gap = (code) => gaps.push({ code });
  const r = isObj(rec) ? rec : null;
  if (!r) { bad('not-a-record', ''); return { ok: false, problems, gaps, sections: {}, filled: 0, total: 8 }; }
  const sections = { purpose: false, operator: false, population: false, data: false, limitations: false, evaluation: false, errors: false, savings: false };

  if (get(r, 'v') !== VERSION) bad('bad-version', 'v');
  if (!text(get(r, 'id'))) bad('id-missing', 'id');
  if (!text(get(r, 'name'))) bad('name-missing', 'name');
  const prov = get(r, 'provenance');
  if (!isObj(prov) || typeof get(prov, 'synthetic') !== 'boolean') bad('provenance-missing', 'provenance.synthetic');
  if (!DOMAINS.includes(get(r, 'domain'))) bad('domain-unknown', 'domain');

  // purpose
  if (text(get(r, 'purpose'))) sections.purpose = true; else bad('purpose-missing', 'purpose');

  // operator
  const op = get(r, 'operator');
  if (isObj(op) && text(get(op, 'body')) && text(get(op, 'department'))) sections.operator = true; else bad('operator-missing', 'operator');
  const sup = get(r, 'supplier');
  if (sup !== null && sup !== undefined && !text(sup)) bad('supplier-bad', 'supplier');

  // population
  const pop = get(r, 'population');
  if (isObj(pop) && text(get(pop, 'description'))) {
    const size = get(pop, 'size');
    if (size === null || size === undefined) gap('population-size-unknown');
    else if (!nat(size)) bad('population-size-bad', 'population.size');
    const groups = get(pop, 'groups');
    if (groups !== undefined && !(list(groups) && groups.every(text))) bad('population-groups-bad', 'population.groups');
    sections.population = true;
  } else bad('population-missing', 'population');

  // data
  const data = list(get(r, 'dataCategories'));
  if (data && data.length > 0) {
    if (data.every((c) => DATA_CATEGORIES.includes(c))) {
      sections.data = true;
      if (data.some((c) => SPECIAL.includes(c)) && !text(get(r, 'specialCategoryBasis'))) bad('special-data-no-basis', 'specialCategoryBasis');
    } else bad('data-category-unknown', 'dataCategories');
  } else bad('data-categories-missing', 'dataCategories');

  // limitations
  const lim = list(get(r, 'limitations'));
  if (lim && lim.every(text)) { if (lim.length > 0) sections.limitations = true; else gap('no-limitations-declared'); } else bad('limitations-bad', 'limitations');

  // human review
  const hr = get(r, 'humanReview');
  if (isObj(hr) && typeof get(hr, 'present') === 'boolean') { if (hr.present === false) gap('no-human-review'); } else bad('human-review-missing', 'humanReview');

  // evaluations
  const ev = list(get(r, 'evaluations'));
  if (ev) {
    let fine = true;
    ev.forEach((e, i) => {
      const ok = isObj(e) && text(get(e, 'id')) && text(get(e, 'metric')) && typeof get(e, 'value') === 'number' && Number.isFinite(e.value) && isDate(get(e, 'date')) && ['operator', 'independent'].includes(get(e, 'by'));
      if (!ok) { fine = false; bad('evaluation-bad', `evaluations[${i}]`); }
    });
    if (fine && ev.length > 0) { sections.evaluation = true; if (!ev.some((e) => e.by === 'independent')) gap('no-independent-evaluation'); } else if (fine) { gap('no-evaluation'); }
  } else bad('evaluations-bad', 'evaluations');

  // errors and appeals, by period
  const pr = list(get(r, 'periods'));
  if (pr) {
    let fine = true;
    pr.forEach((p, i) => {
      const e = get(p, 'errors');
      const ok = isObj(p) && text(get(p, 'period')) && nat(get(p, 'decisions')) && (e === null || nat(e)) && nat(get(p, 'appealsLodged')) && nat(get(p, 'appealsUpheld'))
        && p.appealsLodged <= p.decisions && p.appealsUpheld <= p.appealsLodged && (e === null || e <= p.decisions);
      if (!ok) { fine = false; bad('period-bad', `periods[${i}]`); }
    });
    if (fine && pr.length > 0) { sections.errors = true; if (pr.some((p) => p.errors === null)) gap('errors-not-reported'); } else if (fine) gap('no-appeal-statistics');
  } else bad('periods-bad', 'periods');

  // failure modes
  const fm = get(r, 'failureModes');
  if (fm !== undefined) {
    if (list(fm)) fm.forEach((f, i) => { if (!isObj(f) || !FAILURE_MODES.includes(get(f, 'tag')) || !EVIDENCE.includes(get(f, 'evidence'))) bad('failure-mode-bad', `failureModes[${i}]`); });
    else bad('failure-mode-bad', 'failureModes');
  }

  // savings
  const sv = get(r, 'savings');
  if (sv === undefined || sv === null) gap('no-savings-promise');
  else if (!isObj(sv)) bad('savings-bad', 'savings');
  else {
    const p = get(sv, 'promise');
    if (!(isObj(p) && money(get(p, 'amountMinor')) && p.amountMinor > 0 && CURRENCIES.includes(get(p, 'currency')) && SAVING_PERIODS.includes(get(p, 'period')) && ['gross', 'net'].includes(get(p, 'basis')) && isDate(get(p, 'madeOn')) && text(get(p, 'source')))) bad('savings-promise-bad', 'savings.promise');
    else {
      const a = get(sv, 'actual');
      if (a === null || a === undefined) gap('savings-unmeasured');
      else if (!isObj(a)) bad('savings-actual-bad', 'savings.actual');
      else {
        const amt = get(a, 'amountMinor'), cost = get(a, 'runningCostMinor');
        const shape = (amt === null || money(amt)) && (cost === null || cost === undefined || money(cost)) && (amt === null || (isDate(get(a, 'asOf')) && ['operator', 'independent'].includes(get(a, 'measuredBy')) && CURRENCIES.includes(get(a, 'currency')) && SAVING_PERIODS.includes(get(a, 'period'))));
        if (!shape) bad('savings-actual-bad', 'savings.actual');
        else if (amt === null) gap('savings-unmeasured'); else sections.savings = true;
      }
    }
  }

  const filled = Object.values(sections).filter(Boolean).length;
  return { ok: problems.length === 0, problems, gaps, sections, filled, total: 8 };
}

export default { validateRecord, VERSION, DOMAINS, DATA_CATEGORIES, SPECIAL, FAILURE_MODES, EVIDENCE, CURRENCIES, SAVING_PERIODS, MAX_MINOR, isDate, text, nat, money };
