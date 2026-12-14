// savings.mjs — did the promised saving happen? Worked out from the two figures the operator put on the record, in whole
// minor units (pence, cents), and nothing else. A figure that is not there is never replaced by a guess: the answer is
// UNMEASURED or COST-MISSING and it says what is missing. Two currencies or two periods are never converted or stretched:
// the answer is INCOMPARABLE.
//   checkSavings(rec) → { status, promisedMinor, measuredMinor, runningCostMinor, netMinor, gapMinor, ratioBp, currency, flags, why }
//   portfolioSavings(recs) → per currency: promised and delivered over the MEASURED systems only, and the promise nobody measured.
// status: NO-PROMISE, INVALID, UNMEASURED, COST-MISSING, INCOMPARABLE, MET, SHORT.
//   gapMinor = promised − net delivered (positive: a shortfall). ratioBp = net delivered as basis points of the promise.
import { money, isDate, CURRENCIES, SAVING_PERIODS } from './record.mjs';

const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const none = (status, why, extra = {}) => ({ status, promisedMinor: null, measuredMinor: null, runningCostMinor: null, netMinor: null, gapMinor: null, ratioBp: null, currency: null, flags: [], why, ...extra });

export function checkSavings(rec) {
  const sv = get(rec, 'savings');
  if (sv === undefined || sv === null) return none('NO-PROMISE', 'the record makes no savings promise');
  const p = get(sv, 'promise');
  const okPromise = obj(p) && money(get(p, 'amountMinor')) && p.amountMinor > 0 && CURRENCIES.includes(get(p, 'currency')) && SAVING_PERIODS.includes(get(p, 'period')) && ['gross', 'net'].includes(get(p, 'basis')) && isDate(get(p, 'madeOn'));
  if (!okPromise) return none('INVALID', 'the promise is not a whole positive amount in a known currency, period and basis, with a date');
  const base = { promisedMinor: p.amountMinor, currency: p.currency, flags: [] };
  const a = get(sv, 'actual');
  const m = get(a, 'amountMinor');
  if (m === null || m === undefined) return { ...none('UNMEASURED', 'the promise has no measured figure behind it'), ...base };
  if (!obj(a) || !money(get(a, 'amountMinor')) || !isDate(get(a, 'asOf'))) return { ...none('INVALID', 'the measured figure is not a whole amount with a date'), ...base };
  if (a.currency !== p.currency || a.period !== p.period) return { ...none('INCOMPARABLE', `promised in ${p.currency} per ${p.period}, measured in ${a.currency} per ${a.period}: not converted, not stretched`), ...base, measuredMinor: a.amountMinor };
  if (a.asOf < p.madeOn) return { ...none('INVALID', 'the measurement is dated before the promise'), ...base, measuredMinor: a.amountMinor };
  const cost = get(a, 'runningCostMinor');
  const hasCost = money(cost);
  if (p.basis === 'net' && !hasCost) return { ...none('COST-MISSING', 'the promise is net of running cost, and the running cost is not on the record'), ...base, measuredMinor: a.amountMinor };
  const flags = [];
  if (a.measuredBy === 'operator') flags.push('self-measured');
  const net = p.basis === 'net' ? a.amountMinor - cost : a.amountMinor;
  if (hasCost && cost > a.amountMinor) flags.push('cost-exceeds-saving');
  const gap = p.amountMinor - net;
  return {
    status: net >= p.amountMinor ? 'MET' : 'SHORT', promisedMinor: p.amountMinor, measuredMinor: a.amountMinor, runningCostMinor: hasCost ? cost : null, netMinor: net,
    gapMinor: gap, ratioBp: Math.floor((net * 10000) / p.amountMinor), currency: p.currency, flags, why: net >= p.amountMinor ? 'the measured saving reaches the promise' : 'the measured saving is below the promise',
  };
}

export function portfolioSavings(recs) {
  const by = {};
  const counts = { 'NO-PROMISE': 0, INVALID: 0, UNMEASURED: 0, 'COST-MISSING': 0, INCOMPARABLE: 0, MET: 0, SHORT: 0 };
  for (const rec of Array.isArray(recs) ? recs : []) {
    const s = checkSavings(rec);
    counts[s.status] += 1;
    if (s.currency === null) continue;
    const c = (by[s.currency] ||= { promisedMeasuredMinor: 0, netDeliveredMinor: 0, measured: 0, promisedUnmeasuredMinor: 0, unmeasured: 0 });
    if (s.status === 'MET' || s.status === 'SHORT') { c.promisedMeasuredMinor += s.promisedMinor; c.netDeliveredMinor += s.netMinor; c.measured += 1; }
    else if (s.status === 'UNMEASURED' || s.status === 'COST-MISSING') { c.promisedUnmeasuredMinor += s.promisedMinor; c.unmeasured += 1; }
  }
  const currencies = Object.fromEntries(Object.keys(by).sort().map((k) => [k, { ...by[k], ratioBp: by[k].promisedMeasuredMinor > 0 ? Math.floor((by[k].netDeliveredMinor * 10000) / by[k].promisedMeasuredMinor) : null }]));
  return { counts, currencies };
}

export default { checkSavings, portfolioSavings };
