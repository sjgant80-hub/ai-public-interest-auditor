import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { KINDS, tamper, relink } from '../src/tamper.mjs';
import { append, verify, anchorsOf, GENESIS } from '../src/history.mjs';
import { canon } from '../src/hash.mjs';

const build = (n) => Array.from({ length: n }, (_, i) => i).reduce((c, i) => append(c, { purpose: `p${i}` }, `2025-0${i + 1}-01`).chain, []);

test('there are nine kinds, naive and relinked', () => {
  assert.deepEqual(KINDS, ['edit', 'edit-relink', 'delete', 'delete-relink', 'insert', 'insert-relink', 'reorder', 'reorder-relink', 'truncate']); assert.equal(K.tamper, tamper); assert.equal(K.relink, relink);
});

test('relink makes every number, pointer and hash after a change again', () => {
  const c = build(3); const x = JSON.parse(JSON.stringify(c)); x[1].record.purpose = 'z'; relink(x, 1);
  assert.equal(verify(x).ok, true); assert.equal(x[0].hash, c[0].hash); assert.notEqual(x[1].hash, c[1].hash); assert.equal(x[2].prev, x[1].hash);
  const y = [JSON.parse(JSON.stringify(c[2]))]; relink(y, 0); assert.equal(y[0].n, 1); assert.equal(y[0].prev, GENESIS);
});

test('every kind, at every place it applies, is caught when the anchors are held', () => {
  for (const n of [2, 3, 4]) { const c = build(n), anchors = anchorsOf(c); let made = 0;
    for (const kind of KINDS) for (let pos = 0; pos < n; pos++) { const t = tamper(c, kind, pos); if (t === null) continue; made += 1; assert.equal(verify(t, anchors).ok, false, `${kind}@${pos} of ${n}`); }
    assert.ok(made >= 8 * n - 6, `${n}: ${made}`); }
});

test('without anchors, the naive kinds break the chain and the relinked ones do not', () => {
  const c = build(3);
  for (const kind of ['edit', 'insert', 'reorder']) for (let pos = 0; pos < 2; pos++) { const t = tamper(c, kind, pos); assert.equal(verify(t).ok, false, `${kind}@${pos}`); }
  assert.equal(verify(tamper(c, 'delete', 0)).ok, false); assert.equal(verify(tamper(c, 'delete', 1)).ok, false);
  for (const kind of ['edit-relink', 'delete-relink', 'insert-relink', 'reorder-relink', 'truncate']) for (let pos = 0; pos < 2; pos++) { const t = tamper(c, kind, pos); if (t) assert.equal(verify(t).ok, true, `${kind}@${pos} verifies alone: that is why the anchor exists`); }
});

test('what each kind does to the chain', () => {
  const c = build(3);
  let t = tamper(c, 'edit', 1); assert.equal(t[1].record.purpose, 'quietly edited'); assert.equal(t[1].hash, c[1].hash); assert.equal(t.length, 3);
  t = tamper(c, 'edit-relink', 1); assert.equal(t[1].record.purpose, 'quietly edited'); assert.notEqual(t[1].hash, c[1].hash); assert.equal(t[2].prev, t[1].hash);
  t = tamper(c, 'delete', 1); assert.equal(t.length, 2); assert.equal(t[1].n, 3);
  t = tamper(c, 'delete-relink', 1); assert.equal(t.length, 2); assert.equal(t[1].n, 2); assert.equal(t[1].record.purpose, 'p2');
  t = tamper(c, 'insert', 0); assert.equal(t.length, 4); assert.equal(t[1].record.purpose, 'inserted later'); assert.equal(t[1].n, 1);
  t = tamper(c, 'insert-relink', 0); assert.equal(t.length, 4); assert.equal(t[1].n, 2); assert.equal(t[3].n, 4); assert.equal(t[1].prev, t[0].hash);
  t = tamper(c, 'reorder', 0); assert.equal(t[0].record.purpose, 'p1'); assert.equal(t[1].record.purpose, 'p0'); assert.equal(t[0].at, c[0].at, 'dates stay, so only the contents move');
  t = tamper(c, 'reorder-relink', 1); assert.equal(t[1].record.purpose, 'p2'); assert.equal(t[2].record.purpose, 'p1'); assert.equal(verify(t).ok, true);
  t = tamper(c, 'truncate', 2); assert.equal(t.length, 2); assert.equal(t[1].hash, c[1].hash);
  assert.equal(c[1].record.purpose, 'p1', 'the original is not touched');
});

test('null when the kind cannot apply or would change nothing', () => {
  const c = build(3);
  assert.equal(tamper(c, 'truncate', 0), null); assert.equal(tamper(c, 'insert', 2), null, 'a new version at the end is not tampering'); assert.equal(tamper(c, 'insert-relink', 2), null);
  assert.equal(tamper(c, 'reorder', 2), null); assert.equal(tamper(c, 'reorder-relink', 2), null);
  for (const pos of [-1, 3, 1.5, '1', null, undefined]) assert.equal(tamper(c, 'edit', pos), null, String(pos));
  assert.equal(tamper(c, 'nonsense', 0), null); assert.equal(tamper(c, 5, 0), null); assert.equal(tamper(c, undefined, 0), null);
  for (const x of [null, 'x', {}, 5]) assert.equal(tamper(x, 'edit', 0), null);
  const twin = build(2).map((e) => ({ ...e, record: { purpose: 'same' } })); assert.equal(tamper(twin, 'reorder', 0), null, 'swapping identical versions changes nothing');
  const quiet = build(1).map((e) => ({ ...e, record: { purpose: 'quietly edited' } })); assert.equal(tamper(quiet, 'edit', 0), null);
  assert.equal(tamper([null], 'edit', 0), null); assert.equal(tamper([{ record: 5 }], 'edit', 0), null);
  const cyc = [{ record: {} }]; cyc[0].record.self = cyc; assert.equal(tamper(cyc, 'edit', 0), null);
  assert.equal(tamper(c, 'truncate', 3), null, 'cutting back at the end changes nothing'); assert.equal(tamper(c, 'truncate', 1).length, 1); assert.equal(tamper(c, 'truncate', 1.5), null); assert.equal(tamper(c, 'truncate', -1), null);
  assert.equal(tamper('abc', 'truncate', 1), null); assert.equal(tamper({ length: 5 }, 'truncate', 1), null); assert.equal(tamper(c, 'reorder', 2), null);
  assert.equal(canon(tamper(c, 'edit', 0)) === canon(c), false);
});
