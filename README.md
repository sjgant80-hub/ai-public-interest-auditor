**Live: https://sjgant80-hub.github.io/ai-public-interest-auditor/**

# AI Public Interest Auditor

An independent public record for every AI system that decides things about people in public services (benefits, housing, tax,
immigration, health triage), a check on whether its promised savings were real, and a reader that finds the same failure or
unkept promise across departments.

**Everything in this repository is invented.** The 18 systems, 6 public bodies, 5 suppliers and every figure come from a seeded
generator (`src/synth.mjs`). None is a real government, body, supplier, system or person, and no real government data was used.
No real deployment has been audited. A run on real records waits for a public body to supply its own.

| | |
| --- | --- |
| **A1 a record says what it must** | PASS: 18 of 18 invented systems valid; each of 25 planted defects makes a record invalid and is named by its own code |
| **A2 the saving, from the figures given** | PASS: status and percentage of the promise delivered right for 18 of 18; no figure invented for the 7 systems with a figure missing or unusable; 1 saving costs more to run than it saved |
| **A3 error and appeal rates, pooled** | PASS: 18 of 18 systems and 6 of 6 bodies right to the planted answer; the 3 systems reporting fewer errors than appeals overturned are flagged, and no other; a mean of rates would be wrong for 5 bodies |
| **A4 a past cannot be quietly rewritten** | PASS: 57 of 57 tamperings caught with the published anchors; the planted changes (a promise restated and the goalpost moved, a limitation dropped, a special data category added) reported. **Limit, shown in red:** a chain alone catches 22 of 57, and none of the 26 that re-hash |
| **A5 the same thing in several places** | PASS: 5 of 5 planted patterns found exactly, 0 false; 4 near-misses listed and not claimed; order-proof; a looser bar finds more, so the bar mattered |
| **A6 never throws, says what it is** | PASS: 0 throws in 39,000 hostile calls; 18 of 18 systems labelled synthetic; no blank put down as zero |

**The first sealed run failed A6:** 102 throws, every one `append` given a symbol as a date, caused by a type check removed as "redundant" while closing the mutation gate. Fixed, tested (`record` gate 101 of 101), sealed again (commit 32bd5fc) and run again. The first run is kept in `data/run-first-seal.json` and described in `CLAIMS.md`.

**Buyer walkthrough:** 3 of 3 simulated readers returned (the regulator call timed out twice on a shared machine and returned on a bounded third try). See [WALKTHROUGH.md](WALKTHROUGH.md).

Every number is made again from the seed with no model (`node scripts/run.mjs --check`, run by CI and by the page).

```
node --test test/*.test.mjs                    # the tests, the page build, the house standard
node scripts/run.mjs --check                   # make every number again from the seed
node scripts/make-page.mjs                     # build index.html from page/ and the kernels
node scripts/seal.mjs --check                  # nothing sealed has changed since the seal
```

<details><summary>How it is built</summary>

Built from [the house standard](https://github.com/sjgant80-hub/house-standard): a crystal hero, receipts, a stack, a glass that
runs on your device, and limits one click away. The claims are registered in [CLAIMS.md](CLAIMS.md) before the run and frozen
with the code by `SEAL.json`. Every kernel in `src/` is mutation-gated: the witness flips each operator and the tests must
notice (`data/gates.json`).

Lineage, said plainly: the claim-and-verdict grammar (recompute from the raw figures, never trust a stored headline, grade each
claim, never throw) is that of [estate-attest](https://github.com/sjgant80-hub/estate-attest), turned from the estate's claims
about itself to a public body's claims about its AI systems. The hash-and-anchor idea is that of proof-of-play. SHA-256 is the
estate's shared codec, vendored byte for byte (`vendor/light`). This is a new repository, not a change to estate-attest.

Kernels: `record` (the public record and its check), `savings` (promised against measured), `rates` (pooled error and appeal
rates), `history` (a version chain, published anchors, a diff and findings), `tamper` (the adversary), `patterns` (the
cross-system reader), `synth` (the invented sector with the answers planted), `run` (the whole run as a function of a seed),
`claims`, `hash`.

What it does not do: it does not know that an operator's figures are true, it does not say why a pattern recurs, and it does not
make the body that runs it independent. Independence is a matter of who appoints it, funds it and holds the published anchors.

Built by Kar. MIT licence (holder Simon Gant). Powered by the Konomi architecture, created by Thomas Frumkin.

</details>
