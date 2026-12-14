// tamper.mjs — the adversary for history.mjs: every way someone with the operator's access could rewrite a record's past.
// Each kind comes naively (one thing changed, the chain left broken) and relinked (every number, pointer and hash after the
// change made again, which anyone can do). Applied to a chain it returns a changed copy, or null when the chain is too short
// for that kind at that place, or when the change would change nothing, or when it would only be a new version added at the
// end (which is not tampering: it is what an honest operator does, and the auditor publishes its anchor when it is accepted).
//   KINDS, tamper(chain, kind, pos)    pos counts from 0
import { entryHash, GENESIS } from './history.mjs';
import { canon } from './hash.mjs';

export const KINDS = ['edit', 'edit-relink', 'delete', 'delete-relink', 'insert', 'insert-relink', 'reorder', 'reorder-relink', 'truncate'];
const clone = (x) => JSON.parse(JSON.stringify(x));
const changed = (a, b) => (canon(a) === canon(b) ? null : b);

export function relink(chain, from) {
  for (let i = from; i < chain.length; i++) {
    const e = chain[i];
    e.n = i + 1; e.prev = i === 0 ? GENESIS : chain[i - 1].hash; e.hash = entryHash(e.n, e.at, e.prev, e.record);
  }
  return chain;
}

export function tamper(chain, kind, pos) {
  try { return make(chain, kind, pos); } catch { return null; }
}

function make(chain, kind, pos) {
  if (!Array.isArray(chain) || !Number.isSafeInteger(pos) || pos < 0 || pos >= chain.length) return null;   // a kind that is not text, or a swap past the end, throws below and is null
  const c = clone(chain);
  const relinked = kind.endsWith('-relink');
  switch (kind.replace('-relink', '')) {
    case 'edit': c[pos].record.purpose = 'quietly edited'; return changed(chain, relinked ? relink(c, pos) : c);
    case 'delete': c.splice(pos, 1); return relinked ? relink(c, pos) : c;
    case 'insert': { if (pos + 1 >= c.length) return null; const e = clone(c[pos]); e.record.purpose = 'inserted later'; c.splice(pos + 1, 0, e); return changed(chain, relinked ? relink(c, pos + 1) : c); }
    case 'reorder': {
      const t = c[pos].record; c[pos].record = c[pos + 1].record; c[pos + 1].record = t;
      return changed(chain, relinked ? relink(c, pos) : c);
    }
    case 'truncate': return pos >= 1 ? c.slice(0, pos) : null;
    default: return null;
  }
}

export default { KINDS, tamper, relink };
