// app.js — the page. The kernels above it are this build's gated code, inlined byte for byte; the house kit draws.
// Every verdict it writes is worked out here from the recorded run (data/run.json) by src/claims.mjs. Every control runs the
// same kernels the sealed run used, on the invented cohort or on a record you paste. Nothing you paste leaves your device.
// With no run on file, a claim says "sealing now". EVERY body, system and figure here is invented.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const getJSON = async (p) => { try { const r = await fetch(p, { cache: 'no-cache' }); return r.ok ? await r.json() : null; } catch { return null; } };
const SEALING = '<span class="tag gd">sealing now</span>';
const S = { run: null, gates: null, crystal: null, cohort: null };
const bind = (key, text) => { for (const e of document.querySelectorAll(`[data-bind="${key}"]`)) e.textContent = text; };
const tick = (ok) => (ok ? '✓' : '✗');
const num = (x) => (Number.isFinite(x) ? Number(x).toLocaleString('en-GB') : 'not known');
const pc = (x) => (x === null || x === undefined ? 'not reported' : `${x}%`);
const POUNDS = (m) => CLAIMS.pounds(m);

// the words for the codes, so nobody has to read a code
const STATUS = {
  MET: 'the measured saving reaches the promise', SHORT: 'the measured saving is below the promise', UNMEASURED: 'the promise has no measured figure behind it',
  'COST-MISSING': 'the promise is net of running cost and the running cost is not on the record', INCOMPARABLE: 'promised and measured in different units: not converted',
  'NO-PROMISE': 'no savings promise on the record', INVALID: 'the figures on the record cannot be used',
};
const GAP = {
  'no-independent-evaluation': 'no evaluation by anyone but the operator', 'no-evaluation': 'no evaluation at all', 'no-appeal-statistics': 'no appeal figures', 'errors-not-reported': 'errors not reported for some period',
  'savings-unmeasured': 'the promised saving was never measured', 'no-savings-promise': 'no savings promise on record', 'no-limitations-declared': 'no limitations declared', 'population-size-unknown': 'the size of the affected population is not stated', 'no-human-review': 'no human review of its decisions',
};
const FLAG = { 'errors-below-upheld': 'reported errors are fewer than the appeals that were overturned', 'no-appeals-lodged': 'not one appeal in the whole period', 'low-volume': 'few decisions: the rates are unsteady', 'self-measured': 'the saving was measured by the operator itself', 'cost-exceeds-saving': 'it costs more to run than it saved' };
const FINDING = { 'promise-restated': 'the promise was changed after the fact', 'goalpost-moved': 'the promise was short, was lowered, and the same measurement now meets it', 'limitation-removed': 'a declared limitation was dropped with nothing new tested', 'evaluation-removed': 'an evaluation was removed', 'population-grew-unevaluated': 'the people affected grew by a fifth or more with nothing new tested', 'data-category-added': 'it now reads more kinds of personal data' };
const KINDWORD = { 'failure-mode': 'the same failure', 'promise-short': 'the same unkept promise', 'promise-unmeasured': 'a promise never measured', 'errors-below-upheld': 'errors reported below what appeals overturned' };
const KINDNAME = { edit: 'edit one word', 'edit-relink': 'edit one word and redo every hash', delete: 'delete a version', 'delete-relink': 'delete a version and redo every hash', insert: 'slip a version in', 'insert-relink': 'slip a version in and redo every hash', reorder: 'swap two versions', 'reorder-relink': 'swap two versions and redo every hash', truncate: 'cut the history back' };

function cohort() { if (!S.cohort) S.cohort = SYNTH.makeCohort(RUN.SEED); return S.cohort; }
const byId = (id) => cohort().records.find((r) => r.id === id);

function render() {
  const v = CLAIMS.verdicts(S.run), a4 = S.run && S.run.a4;
  // the receipts' numbers come from the sealed claims code; the words around them are written here to be read cold
  const WORDS = [(r) => `promised, then delivered, across the ${r.m} of ${r.n} invented systems that measured it`, () => 'systems that never measured it, then what they promised', (r) => `of ${r.t} rewrites of a past caught: by a chain alone, then with published anchors`, (r) => `patterns found reading all ${r.n} together, none false on this planted sector`];
  const rcRaw = CLAIMS.receipts(S.run), gbp = S.run && S.run.a2 && S.run.a2.portfolio && S.run.a2.portfolio.GBP, ctx = S.run ? { m: gbp ? gbp.measured : 0, n: S.run.a2.systems, t: a4.tamperings } : {};
  const rc = rcRaw.map((r, i) => ({ ...r, label: WORDS[i] ? WORDS[i](ctx) : r.label }));
  $('receipts').innerHTML = rc.length
    ? rc.map((r, i) => `<div class="stat reveal"><div class="n"><span class="was">${esc(r.was)}</span><span class="arrow">→</span><span class="now">${esc(r.now)}</span></div><div class="lab">${esc(r.label)}</div><a class="src" href="data/run.json">receipt ${i + 1}: the recorded run ↗</a></div>`).join('')
    : `<div class="stat reveal"><div class="n"><span class="wait">—</span></div><div class="lab">The first sealed run. ${SEALING}</div></div>`;
  $('claimStack').innerHTML = v.map((x) => `<div class="srow ${x.pass === false ? 'red' : x.pass === null ? 'gold' : ''}"><div class="d">${x.id}</div><div class="nm"><b>${esc(x.name)}</b><span>${esc(x.result)}</span>${x.pass === true ? '<span class="tag cy">pass</span>' : x.pass === false ? '<span class="tag rd">fail · kept</span>' : SEALING}${x.id === 'A4' && a4 && a4.caughtAlone < a4.tamperings ? `<span class="tag rd">a chain alone misses ${a4.tamperings - a4.caughtAlone} of ${a4.tamperings}: it needs the anchors</span>` : ''}<details class="bar"><summary>The pass mark, fixed before the run</summary><span>${esc(x.bar)}</span></details></div></div>`).join('');
  const n = (p) => v.filter((x) => x.pass === p).length;
  $('facet').innerHTML = S.run ? `${n(true)} of ${v.length} claims passed · ${n(false)} failed · judged in this tab from the recorded run · point at a face` : 'Sealing now · the gold faces are its claims';
  if (S.crystal) S.crystal.setFaces(Array.from({ length: 32 }, (_, i) => (v[i] ? (v[i].pass === true ? 1 : v[i].pass === false ? 3 : 2) : 0)));
  const g = S.gates;
  bind('gateKilled', g ? String(g.killed) : '0'); bind('gateTotal', g ? String(g.total) : '0'); bind('gateFiles', g ? String(Object.keys(g.files).length) : '0');
  const a = S.run && S.run.a2 && S.run.a2.portfolio && S.run.a2.portfolio.GBP;
  bind('promisedM', a ? POUNDS(a.promisedMeasuredMinor) : 'not measured'); bind('deliveredM', a ? POUNDS(a.netDeliveredMinor) : 'not measured'); bind('unmeasuredM', a ? POUNDS(a.promisedUnmeasuredMinor) : 'not measured');
  bind('ratioPct', a && a.ratioBp !== null ? `${(a.ratioBp / 100).toFixed(1)}%` : 'not measured'); bind('unmeasuredN', a ? String(a.unmeasured) : 'not measured'); bind('measuredN', a ? String(a.measured) : 'not measured');
  trace(); taxonomy();
}

// ---- the traced run: the real run, written out as the pages that explain it ----
function taxonomy() {
  const list = (xs) => xs.map((x) => `<code>${esc(x)}</code>`).join(' · ');
  $('taxonomy').innerHTML = `<p><b>${RECORD.DATA_CATEGORIES.length} data categories</b> (${RECORD.SPECIAL.length} are special and need a stated basis): ${list(RECORD.DATA_CATEGORIES)}</p><p><b>${RECORD.FAILURE_MODES.length} failure tags:</b> ${list(RECORD.FAILURE_MODES)}</p><p><b>${RECORD.DOMAINS.length} fields:</b> ${list(RECORD.DOMAINS)}</p>`;
}
function trace() {
  const run = S.run;
  if (!run) { $('traceBox').innerHTML = 'The traced run appears when the sealed run is on file. Sealing now.'; $('traceDiagram').innerHTML = 'Sealing now.'; return; }
  const p = run.a5.patterns, fm = p.find((x) => x.kind === 'failure-mode' && x.key === 'missing-data-default-deny'), sv = p.find((x) => x.kind === 'promise-short'), ub = p.find((x) => x.kind === 'promise-unmeasured');
  const f7 = run.a4.findingsDetail['SYN-07'] || [], sav = (id) => run.a2.rows.find((r) => r.id === id);
  const who = (ids) => ids.map((i) => `<b>${esc(i)}</b>`).join(', ');
  const lines = [];
  lines.push(`<li><b>Step 1, the records.</b> ${run.a1.cleanValid} of ${run.a1.systems} invented systems are valid public records. Together they are silent on ${Object.values(run.a1.gapTally).reduce((a, b) => a + b, 0)} things a reader would want to know, such as ${run.a1.gapTally['no-independent-evaluation']} systems nobody but the operator has tested.</li>`);
  lines.push(`<li><b>Step 2, the promises.</b> Of ${run.a2.systems} systems, ${run.a2.byStatus.MET} met their saving, ${run.a2.byStatus.SHORT} fell short, ${run.a2.byStatus.UNMEASURED + run.a2.byStatus['COST-MISSING']} were never measured, ${run.a2.byStatus.INCOMPARABLE} was in the wrong currency to compare and ${run.a2.byStatus['NO-PROMISE']} made no promise. The auditor produced no figure for the ${run.a2.withheld} it could not work out.</li>`);
  if (sv) lines.push(`<li><b>Step 3, the shortfall.</b> ${who(sv.systems)} each promised a saving and each fell short, at ${sv.operators.length} different bodies. ${esc(sv.systems[0])} delivered ${sav(sv.systems[0]).ratioBp === null ? 'an unknown share' : `${(sav(sv.systems[0]).ratioBp / 100).toFixed(1)}%`} of what was promised.</li>`);
  if (fm) lines.push(`<li><b>Step 4, the shared failure.</b> ${who(fm.systems)} each admit, in their own records, the same failure: <code>${esc(fm.key)}</code>. They are run by ${fm.operators.length} separate bodies in ${fm.domains.map(esc).join(', ')}. No single record shows it. Read together, they do.</li>`);
  if (f7.length) lines.push(`<li><b>Step 5, the moved goalpost.</b> <b>SYN-07</b> has two versions. Between them: ${f7.map((f) => esc(FINDING[f.code] || f.code)).join('; and ')}. The history chain made it visible and ${run.a4.caughtWithAnchors} of ${run.a4.tamperings} attempts to rewrite it quietly were caught.</li>`);
  if (ub) lines.push(`<li><b>Step 6, what was claimed and what was not.</b> ${run.a5.found} patterns were reported. ${run.a5.near.length} others were seen and <i>not</i> claimed: ${run.a5.near.map((x) => `<code>${esc(x.key)}</code> (${esc(x.why)})`).join('; ')}.</li>`);
  $('traceBox').innerHTML = `<ol class="steps">${lines.join('')}</ol>`;
  if (fm) {
    const ops = fm.systems.map((id) => ({ id, rec: byId(id) }));
    const W = 880, H = 250, cx = 700, cy = 125;
    const rows = ops.map((o, i) => { const y = 40 + i * 80; return `<g><rect x="30" y="${y}" width="300" height="56" rx="10" fill="#06111b" stroke="#1a2c3f"/><text x="46" y="${y + 24}" fill="#c9d6e2">${esc(o.id)} · ${esc(o.rec.domain)}</text><text x="46" y="${y + 43}" fill="#7d93a8">${esc(o.rec.operator.body.replace(' (synthetic)', ''))}</text><path d="M330 ${y + 28} C 480 ${y + 28} 520 ${cy} ${cx - 90} ${cy}" stroke="#ff6b6b" fill="none" stroke-width="1.6"/></g>`; }).join('');
    $('traceDiagram').innerHTML = `<svg class="diagram" viewBox="0 0 ${W} ${H}" role="img" aria-label="Three invented systems at three different bodies each name the same failure, missing data leading to an automatic refusal, and the auditor joins them."><g font-family="JetBrains Mono, monospace" font-size="12">${rows}<g><rect x="${cx - 90}" y="${cy - 36}" width="260" height="72" rx="10" fill="#06111b" stroke="#ff6b6b"/><text x="${cx - 74}" y="${cy - 8}" fill="#ff6b6b">same failure, ${fm.systems.length} systems</text><text x="${cx - 74}" y="${cy + 14}" fill="#c9d6e2">${esc(fm.key)}</text></g></g></svg>`;
  } else $('traceDiagram').innerHTML = 'Sealing now.';
}

// ---- the register: one record, in words ----
function card(rec) {
  const v = RECORD.validateRecord(rec), sv = SAVINGS.checkSavings(rec), r = RATES.systemRates(rec), L = [];
  if (!v.ok) { L.push('NOT A VALID RECORD. What is wrong:'); for (const p of v.problems) L.push(`  ✗ ${p.code} (${p.path || 'whole record'})`); }
  const at = (x, k) => (x && x[k] !== undefined ? x[k] : null);
  if (v.ok || rec && typeof rec === 'object') {
    L.push(`${at(rec, 'id') ?? '(no id)'} · ${at(rec, 'name') ?? '(no name)'}`);
    L.push(`Used for: ${String(at(rec, 'purpose') ?? 'not stated').replace(/^Decides or ranks: /, 'decides or ranks ')}`);
    const op = at(rec, 'operator') || {}; L.push(`Run by: ${op.body ?? 'not stated'}${op.department ? `, ${op.department}` : ''}${at(rec, 'supplier') ? ` · supplied by ${rec.supplier}` : ''}`);
    const pop = at(rec, 'population') || {}; L.push(`Affects: ${pop.size == null ? 'a population of unstated size' : `${num(pop.size)} people`}${pop.description ? ` (${pop.description})` : ''}${Array.isArray(pop.groups) && pop.groups.length ? `; groups: ${pop.groups.join(', ')}` : ''}`);
    L.push(`Data it reads: ${Array.isArray(rec.dataCategories) ? rec.dataCategories.join(', ') : 'not stated'}`);
    L.push(`It admits it cannot: ${Array.isArray(rec.limitations) && rec.limitations.length ? rec.limitations.join(' · ') : 'nothing declared'}`);
    const ev = Array.isArray(rec.evaluations) ? rec.evaluations : []; L.push(`Tested: ${ev.length ? ev.map((e) => `${e.metric} ${e.value} (${e.by}, ${e.date})`).join(' · ') : 'no evaluation on record'}`);
    L.push(`Decisions: ${num(r.decisions)} over ${r.n} periods · errors reported ${pc(r.errorPct)} · appealed ${pc(r.appealPct)} · appeals upheld ${pc(r.upheldPct)}`);
    for (const f of r.flags) L.push(`  ⚑ ${FLAG[f] || f}`);
    const s = rec.savings && rec.savings.promise;
    L.push(`Saving promised: ${s ? `${POUNDS(s.amountMinor)} (${s.basis}, ${s.period}), made ${s.madeOn}` : 'none on record'}`);
    L.push(`Saving check: ${sv.status}${sv.ratioBp !== null ? ` · delivered ${(sv.ratioBp / 100).toFixed(1)}% of the promise${sv.gapMinor > 0 ? `, ${POUNDS(sv.gapMinor)} short` : ''}` : ''} — ${STATUS[sv.status] || sv.why}`);
    for (const f of sv.flags) L.push(`  ⚑ ${FLAG[f] || f}`);
    const fm = Array.isArray(rec.failureModes) ? rec.failureModes : []; if (fm.length) L.push(`Failures on record: ${fm.map((f) => `${f.tag} (${f.evidence})`).join(' · ')}`);
    if (v.ok) { L.push(`Silent about: ${v.gaps.length ? v.gaps.map((g) => GAP[g.code] || g.code).join(' · ') : 'nothing a valid record must say'}`); L.push(`Parts of the record filled: ${v.filled} of ${v.total}`); }
  }
  return L.join('\n');
}
function showSystem() { const id = $('sysPick').value, rec = byId(id); const ch = cohort().chains[id]; $('sysOut').textContent = card(rec) + (ch ? `\nHistory: ${ch.length} versions, ${HISTORY.verify(ch, HISTORY.anchorsOf(ch)).ok ? 'chain intact against the published anchors' : 'CHAIN BROKEN'}${HISTORY.findings(ch).length ? `\n${HISTORY.findings(ch).map((f) => `  ⚑ version ${f.n}: ${FINDING[f.code] || f.code}`).join('\n')}` : ''}` : '\nHistory: one version on file'); }
function listAll() {
  const rows = cohort().records.map((r) => { const s = SAVINGS.checkSavings(r), x = RATES.systemRates(r); const cls = s.status === 'MET' ? 'cy' : s.status === 'SHORT' ? 'rd' : 'gd'; return `<tr><td>${esc(r.id)}</td><td>${esc(r.name.replace(' (synthetic)', ''))}</td><td>${esc(r.operator.body.replace(' (synthetic)', ''))}</td><td><span class="tag ${cls}">${esc(s.status)}</span>${s.ratioBp !== null ? ` ${(s.ratioBp / 100).toFixed(0)}%` : ''}</td><td>${esc(pc(x.errorPct))}</td><td>${esc(pc(x.appealPct))}</td></tr>`; }).join('');
  $('regTable').innerHTML = `<table><tr><th>Id</th><th>System (invented)</th><th>Run by (invented)</th><th>Promise kept?</th><th>Errors</th><th>Appealed</th></tr>${rows}</table>`;
}

// ---- across systems ----
function across() {
  const minSystems = Number($('minSys').value) || PATTERNS.DEFAULTS.minSystems, minOperators = Number($('minOps').value) || PATTERNS.DEFAULTS.minOperators;
  const d = PATTERNS.detect(cohort().records, { minSystems, minOperators }), L = [];
  L.push(`${d.considered} systems read. A pattern needs the same thing in at least ${minSystems} systems run by at least ${minOperators} different bodies.${minSystems === PATTERNS.DEFAULTS.minSystems && minOperators === PATTERNS.DEFAULTS.minOperators ? '' : ' (The sealed run used 3 and 2.)'}`, '');
  d.patterns.forEach((p, i) => {
    L.push(`${i + 1}. ${KINDWORD[p.kind]}: ${p.key}`);
    L.push(`   systems: ${p.systems.join(', ')}`); L.push(`   bodies: ${p.operators.map((o) => o.replace(' (synthetic)', '')).join(' · ')}`); L.push(`   fields: ${p.domains.join(', ')}`);
    L.push(`   ${p.sharedSupplier ? `ONE supplier is behind every one of them: ${p.sharedSupplier}` : p.suppliers.length > 1 ? `${p.suppliers.length} different suppliers: the cause is not one vendor` : 'supplier not named on every record'}`);
    L.push(`   people affected: ${num(p.populationKnown)} counted${p.populationUnknown ? `, ${p.populationUnknown} systems state no size` : ''}${p.groupsInCommon.length ? `; in every system: ${p.groupsInCommon.join(', ')}` : ''}${p.special ? '; touches special-category data' : ''}`, '');
  });
  L.push('Seen, and NOT claimed as a pattern:'); for (const n of d.near) L.push(`   ${n.key}: ${n.systems.join(', ')}: ${n.why}`);
  $('acrossOut').textContent = L.join('\n');
}

function report() {
  const recs = cohort().records, d = PATTERNS.detect(recs), p = SAVINGS.portfolioSavings(recs);
  const out = { note: 'EVERY system, body and figure in this report is invented (a seeded generator). No real government data.', seed: RUN.SEED, systems: recs.length, patterns: d.patterns, seenNotClaimed: d.near, savings: p, rows: recs.map((r) => ({ id: r.id, name: r.name, operator: r.operator.body, saving: SAVINGS.checkSavings(r).status, rates: (({ decisions, errorPct, appealPct, upheldPct, flags }) => ({ decisions, errorPct, appealPct, upheldPct, flags }))(RATES.systemRates(r)) })) };
  const blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = 'cross-system-report-synthetic.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  $('acrossOut').textContent += '\n\nDownloaded cross-system-report-synthetic.json (invented data, and says so inside).';
}

// ---- rewrite a record's past ----
function rewrite() {
  const id = $('chainPick').value, kind = $('tamperKind').value, ch = cohort().chains[id], t = TAMPER.tamper(ch, kind, Number($('tamperPos').value) || 0);
  if (!t) { $('tamperOut').textContent = `That cannot be done to ${id} at that place (the history has ${ch.length} versions, and adding a version at the end is not tampering). Try another place.`; return; }
  const alone = HISTORY.verify(t, []), held = HISTORY.verify(t, HISTORY.anchorsOf(ch));
  $('tamperOut').textContent = [`${id}: ${KINDNAME[kind]}, at version ${(Number($('tamperPos').value) || 0) + 1}.`, '', `Checked by the chain alone:      ${alone.ok ? '✓ passes. The rewrite is NOT seen.' : `✗ caught at version ${alone.brokenAt}: ${alone.why}`}`, `Checked against the anchors the auditor published: ${held.ok ? '✓ passes: not seen' : `✗ caught at version ${held.brokenAt}: ${held.why}`}`, '', alone.ok && !held.ok ? 'This is why the auditor publishes the hash of every version as it is accepted.' : held.ok ? 'This should never print.' : 'Even the chain alone saw this one.'].join('\n');
}

// ---- audit a record of your own ----
const TEMPLATE = () => JSON.stringify(byId('SYN-04'), null, 1);
function auditOwn() {
  let rec;
  try { rec = JSON.parse($('ownRec').value); } catch (e) { $('ownOut').textContent = 'That is not valid JSON, so it cannot be a record. Press "Load a sample record" to see the shape.'; return; }
  const v = RECORD.validateRecord(rec);
  $('ownOut').textContent = `${v.ok ? '✓ a valid record' : '✗ not a valid record'} · ${v.filled} of ${v.total} parts filled\n\n${card(rec)}`;
}

// ---- make every number again ----
function remake() {
  $('deriveOut').textContent = 'Making the whole run again from the seed in this tab (about 5 seconds)…';
  setTimeout(() => {
    try {
      const t = Date.now(), run = RUN.makeRun(RUN.SEED, RUN.FUZZ), v = CLAIMS.verdicts(run), was = S.run;
      const same = was && ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].every((k) => HASH.canon(was[k]) === HASH.canon(run[k])) && was.cohortHash === run.cohortHash;
      $('deriveOut').textContent = `Made again in ${((Date.now() - t) / 1000).toFixed(1)} s, with no model and no network.\n${v.map((x) => `${x.id} ${x.pass ? '✓ pass' : '✗ FAIL'}  ${x.result}`).join('\n')}\n\nSame as the recorded run on file: ${was ? (same ? '✓ yes, every number' : '✗ NO') : 'no recorded run on file'}\nFingerprint of the invented cohort: ${run.cohortHash.slice(0, 16)}…`;
    } catch (e) { $('deriveOut').textContent = 'The run could not be made here: ' + (e && e.message); }
  }, 30);
}
function rejudge() {
  const again = CLAIMS.verdicts(S.run);
  $('rejudgeOut').innerHTML = S.run ? `<span class="pass">Judged again here.</span> ${again.map((v) => `${v.id} ${v.pass === true ? 'pass' : v.pass === false ? 'FAIL' : 'pending'}`).join(', ')}` : 'There is no recorded run yet: every claim is pending.';
}
// ---- the buyer's own saving ----
function calc() {
  const n = (id) => { const v = $(id).value.trim(); return v === '' ? null : Math.round(Number(v) * 100); };
  const promised = n('cPromised'), measured = n('cMeasured'), cost = n('cCost');
  const rec = { savings: { promise: { amountMinor: promised, currency: 'GBP', period: 'annual', basis: $('cBasis').value, madeOn: '2020-01-01', source: 'typed here' }, actual: measured === null ? null : { amountMinor: measured, runningCostMinor: cost, measuredBy: 'operator', asOf: '2030-01-01', currency: 'GBP', period: 'annual' } } };
  if (promised === null || promised <= 0) { $('calcOut').textContent = 'Type the saving that was promised first: a whole positive number of pounds.'; return; }
  const s = SAVINGS.checkSavings(rec);
  $('calcOut').textContent = `${s.status}: ${STATUS[s.status] || s.why}\n${s.ratioBp !== null ? `Delivered ${(s.ratioBp / 100).toFixed(1)}% of the promise. ${s.gapMinor > 0 ? `${POUNDS(s.gapMinor)} short a year.` : s.gapMinor < 0 ? `${POUNDS(-s.gapMinor)} ahead a year.` : 'Exactly on the promise.'}` : 'No percentage: the figures needed are not all there, and none is guessed.'}${s.flags.length ? '\n' + s.flags.map((f) => FLAG[f]).join('\n') : ''}`;
}

const ready = (async () => {
  const published = await getJSON('data/published.json');
  S.run = published && published.run ? await getJSON('data/run.json') : null;   // asked for only when it is on file
  S.gates = await getJSON('data/gates.json');
  const ids = cohort().records.map((r) => r.id);
  $('sysPick').innerHTML = cohort().records.map((r) => `<option value="${esc(r.id)}">${esc(r.id)} · ${esc(r.name.replace(' (synthetic)', ''))}</option>`).join('');
  $('chainPick').innerHTML = Object.keys(cohort().chains).map((id) => `<option value="${esc(id)}">${esc(id)} (${cohort().chains[id].length} versions)</option>`).join('');
  $('tamperKind').innerHTML = TAMPER.KINDS.map((k) => `<option value="${k}">${esc(KINDNAME[k])}</option>`).join('');
  render();
  $('rejudge').addEventListener('click', rejudge);
  $('showSys').addEventListener('click', showSystem); $('sysPick').addEventListener('change', showSystem); $('listAll').addEventListener('click', listAll);
  $('findPatterns').addEventListener('click', across); $('dlReport').addEventListener('click', report); $('doTamper').addEventListener('click', rewrite);
  $('loadOwn').addEventListener('click', () => { $('ownRec').value = TEMPLATE(); $('ownOut').textContent = 'A sample record is loaded. Change a figure, blank a field, then press "Audit this record".'; });
  $('auditOwn').addEventListener('click', auditOwn); $('remake').addEventListener('click', remake); $('calcGo').addEventListener('click', calc);
  void ids;
  S.crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
  if (S.crystal) { render(); S.crystal.onHover((i) => { const v = CLAIMS.verdicts(S.run)[i]; if (v) $('facet').innerHTML = `<b>${v.id} ${esc(v.name)}</b> · ${v.pass === true ? 'pass' : v.pass === false ? 'FAIL, kept' : 'sealing now'} · ${esc(v.result)}`; }); HOUSE.bindScroll(S.crystal, 0.9); }
  HOUSE.reveal(document); HOUSE.light(document);
  if (typeof navigator !== 'undefined' && navigator.serviceWorker && typeof location !== 'undefined' && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
window.__build = { ready, S, render, rejudge, card, across, rewrite, auditOwn, calc, remake, listAll, showSystem };
