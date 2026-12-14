# AI Public Interest Auditor: the claims, registered before the sealed run

This file is committed, with the seal (`SEAL.json`), before the run is made. The verdicts are worked out by
`src/claims.mjs` from the recorded run, and the bars in that file are the bars below. A claim that fails stays on the
page, failed, in red. No bar is moved after the run.

**Everything here is invented.** The public sector is made by a seeded generator (`src/synth.mjs`, seed 20261213): 18
systems at 6 bodies from 5 suppliers, every name ending "(synthetic)". Nothing in it is, or is drawn from, a real government,
public body, supplier, system or person. A run on real records waits for a public body to supply its own and has not been made.

**How the run is made.** The generator plants the right answers first: which systems share a failure, which promises fell
short, which were never measured, which report errors below the appeals overturned, which histories were changed and how. It
works out those answers with plain integer arithmetic, never by calling the code under test. Then every kernel is put to the
cohort and the result is compared with what was planted. The run is a pure function of the seed: no model, no network, no
clock (`node scripts/run.mjs --check` makes it again).

## The claims

**A1 · A record says what it must, and a bad one is named.** All 18 invented systems are valid records with no problem found; each of the 25 planted defects makes a record invalid AND is named by its own code.

**A2 · The saving is worked out from the figures given, and nothing is invented.** The status and the percentage of the promise delivered equal the planted answer for all 18 systems; for every promise with a missing, incomparable or invalid figure (at least 5) no net, gap or percentage is produced; at least one saving is flagged as costing more than it saved.

**A3 · Error and appeal rates are pooled, and under-reporting is caught.** Every system's error, appeal and upheld rate equals the planted answer, worked out by exact integer arithmetic (18 of 18); the 3 systems whose reported errors are below the appeals overturned are flagged and no other; the system with errors not reported has no error rate; the 6 operator roll-ups equal the planted answer; and the mean of rates differs from the pooled rate for at least one operator, so the choice mattered.

**A4 · A record's past cannot be quietly rewritten, and what changed is said.** Every untouched history verifies; every tampering made (at least 50: edit, delete, insert and reorder, each naive and relinked, and cut-back) is caught when the auditor's published anchors are held; the changes planted in 3 histories are reported (a promise restated and the goalpost moved, a limitation dropped and a population that grew with no new evaluation, a special data category added) and the unchanged history reports nothing.

**A5 · The same failure in several places is found, and what is not shown is not claimed.** All 5 planted cross-system patterns are found exactly (kind, key, systems, operators, shared supplier) and no other is; each of the 4 planted near-misses (two systems only, or one operator only) is listed as near and none is claimed; the answer is the same in 20 shuffles of the input, counts a system listed twice once, and survives 10 unrelated systems added; taking away one planted system from each pattern removes it (5 of 5); and a looser bar finds more patterns than the stated one, so the bar mattered.

**A6 · It never throws, says it is invented, and puts no blank down as zero.** At least 30,000 calls across 13 entry points with hostile and malformed input throw nothing (0); all 18 systems carry the synthetic label in the record and in the names; no missing figure becomes zero and none is invented.

## The first seal, and what its run found

The code and these bars were first sealed at commit `f4bbaae` and the first full run was made from that seal. **A6 failed in that run:** 102 throws in 39,000 hostile calls, every one in `append` given a symbol for a date. The cause was a change made while closing the mutation gate: a check on the date's type was removed as redundant, and a symbol makes the pattern test throw. The small fuzz in the tests (25 inputs) had not reached it; the full 3,000 did. The check was restored, a test for symbols and big integers was added and the gate for that file was run again (101 of 101). The code was then sealed a second time, before a second run. The bars did not move. This note is part of the sealed claims file so the first result is not lost.

## What is not claimed

- That any real system is fair, lawful or well run. Nothing real was read.
- That an operator's figures are true. The Auditor shows contradiction, restatement and recurrence, not honesty.
- That a pattern has a cause. It is a recurrence in several systems run by several bodies, nothing more.
- That the tamper-evidence holds without the published anchors. It does not: a history rewritten and re-hashed passes on its own
  (reported in A4, not a pass condition). It holds when someone other than the operator holds the anchors.
- That the code finds failures described in free words. Failures are read from a fixed list of 11 tags.
- That the code has been reviewed by anyone outside the supplier. No one has.
- Anything about price, service level or data-processing terms. Those are for the supplier to agree with a buyer.
