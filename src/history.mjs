// history.mjs — what a record said, and when it changed. Each version of a record is chained to the one before it by
// SHA-256, so quietly editing, deleting, inserting or reordering a past version breaks the chain at a named place.
// THE LIMIT, said plainly: a chain alone cannot tell a whole rewrite or a cut-back from the real thing. The auditor
// publishes the hash of each version as it is accepted (an ANCHOR), and anyone holding those holds the operator to them.
//   GENESIS                        the hash a first version points back at
//   append(chain, record, at)      → { ok, chain, why }   (versions are dated, and the dates never go backwards)
//   verify(chain, anchors?)        → { ok, brokenAt, why }   anchors: [{ n, hash }] with n counting from 1
//   anchorsOf(chain)               → the anchors to publish
//   diff(a, b)                     → [{ path, kind: added|removed|changed, from, to }] between two records
//   findings(chain)                → what changed that an outsider should be told: promise-restated, goalpost-moved,
//                                    limitation-removed, evaluation-removed, population-grew-unevaluated, data-category-added
import { sha, canon } from './hash.mjs';
import { isDate, SPECIAL } from './record.mjs';
import { checkSavings } from './savings.mjs';

export const GENESIS = '0'.repeat(64);
export const GROWTH_PCT = 20;
const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
export const entryHash = (n, at, prev, record) => sha(canon({ n, at, prev, record }));

export function append(chain, record, at) {
  const c = Array.isArray(chain) ? chain : [];
  if (!isDate(at)) return { ok: false, chain: c, why: 'the date is not a real date' };
  if (record === null || typeof record !== 'object' || Array.isArray(record)) return { ok: false, chain: c, why: 'a version must be a record' };
  const last = c.length ? c[c.length - 1] : null;
  if (last && at < last.at) return { ok: false, chain: c, why: 'a version cannot be dated before the one it follows' };
  const n = c.length + 1, prev = last ? last.hash : GENESIS;
  return { ok: true, chain: [...c, { n, at, prev, record, hash: entryHash(n, at, prev, record) }], why: '' };
}

export function verify(chain, anchors) {
  if (!Array.isArray(chain)) return { ok: false, brokenAt: 0, why: 'not a chain' };
  let prev = GENESIS, at = '';
  for (let i = 0; i < chain.length; i++) {
    const e = chain[i];
    if (get(e, 'n') !== i + 1) return { ok: false, brokenAt: i + 1, why: 'version numbers are not 1, 2, 3 in order' };
    if (get(e, 'prev') !== prev) return { ok: false, brokenAt: i + 1, why: 'a version does not point at the one before it' };
    if (!isDate(get(e, 'at')) || e.at < at) return { ok: false, brokenAt: i + 1, why: 'a version is dated wrongly or before the one it follows' };
    if (get(e, 'hash') !== entryHash(e.n, e.at, e.prev, e.record)) return { ok: false, brokenAt: i + 1, why: 'a version does not hash to its own hash: it was edited' };
    prev = e.hash; at = e.at;
  }
  for (const a of Array.isArray(anchors) ? anchors : []) {
    const n = get(a, 'n');
    if (!Number.isSafeInteger(n) || n < 1 || n > chain.length) return { ok: false, brokenAt: Number.isSafeInteger(n) ? Math.max(n, 0) : 0, why: 'a published anchor names a version this chain no longer has: it was cut back' };
    if (chain[n - 1].hash !== get(a, 'hash')) return { ok: false, brokenAt: n, why: 'a version differs from the hash published for it: it was rewritten' };
  }
  return { ok: true, brokenAt: 0, why: '' };
}

export const anchorsOf = (chain) => (Array.isArray(chain) ? chain : []).map((e) => ({ n: e.n, hash: e.hash }));

const flat = (x, path, out, depth = 0) => {
  if (depth < 12 && x !== null && typeof x === 'object') {
    const keys = Array.isArray(x) ? x.map((_, i) => i) : Object.keys(x).sort();
    if (keys.length) { for (const k of keys) flat(get(x, k), path ? `${path}${Array.isArray(x) ? `[${k}]` : `.${k}`}` : String(k), out, depth + 1); return out; }
  }
  out.set(path, canon(x));
  return out;
};
export function diff(a, b) {
  const fa = flat(a, '', new Map()), fb = flat(b, '', new Map()), out = [];
  for (const p of [...new Set([...fa.keys(), ...fb.keys()])].sort()) {
    if (!fa.has(p)) out.push({ path: p, kind: 'added', from: null, to: fb.get(p) });
    else if (!fb.has(p)) out.push({ path: p, kind: 'removed', from: fa.get(p), to: null });
    else if (fa.get(p) !== fb.get(p)) out.push({ path: p, kind: 'changed', from: fa.get(p), to: fb.get(p) });
  }
  return out;
}

const arr = (x) => (Array.isArray(x) ? x : []);
export function findings(chain) {
  const out = [];
  const c = arr(chain);
  for (let i = 1; i < c.length; i++) {
    const a = get(c[i - 1], 'record'), b = get(c[i], 'record'), at = get(c[i], 'at'), n = get(c[i], 'n');
    const add = (code, detail) => out.push({ code, n, at, detail });
    const pa = get(get(get(a, 'savings'), 'promise'), 'amountMinor'), pb = get(get(get(b, 'savings'), 'promise'), 'amountMinor');
    const da = get(get(get(a, 'savings'), 'promise'), 'madeOn'), db = get(get(get(b, 'savings'), 'promise'), 'madeOn');
    if (pa !== undefined && (pa !== pb || da !== db)) {
      add('promise-restated', `promised ${pa} on ${da}, now ${pb} on ${db}`);
      if (checkSavings(a).status === 'SHORT' && checkSavings(b).status === 'MET') add('goalpost-moved', 'the promise was short, the promise changed, and the same measurement now meets it');
    }
    const la = arr(get(a, 'limitations')), lb = arr(get(b, 'limitations')), ea = arr(get(a, 'evaluations')), eb = arr(get(b, 'evaluations'));
    const idsA = ea.map((e) => get(e, 'id')), idsB = eb.map((e) => get(e, 'id'));
    const newEval = idsB.some((id) => !idsA.includes(id));
    const gone = la.filter((l) => !lb.includes(l));
    if (gone.length && !newEval) add('limitation-removed', gone.join(' | '));
    const lost = idsA.filter((id) => !idsB.includes(id));
    if (lost.length) add('evaluation-removed', lost.join(' | '));
    const sa = get(get(a, 'population'), 'size'), sb = get(get(b, 'population'), 'size');
    if (Number.isSafeInteger(sa) && Number.isSafeInteger(sb) && sa > 0 && ((sb - sa) * 100) / sa >= GROWTH_PCT && !newEval) add('population-grew-unevaluated', `${sa} to ${sb}`);
    const dA = arr(get(a, 'dataCategories')), added = arr(get(b, 'dataCategories')).filter((d) => !dA.includes(d));
    if (added.length) add('data-category-added', added.map((d) => (SPECIAL.includes(d) ? `${d} (special)` : d)).join(' | '));
  }
  return out;
}

export default { GENESIS, GROWTH_PCT, append, verify, anchorsOf, diff, findings };
