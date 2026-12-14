// run.mjs — make the sealed run, or check it.
//   node scripts/run.mjs            make the run from the seed in src/run.mjs, write data/run.json and data/published.json
//   node scripts/run.mjs --check    CI: the run made again, here, is exactly the committed data/run.json (no model, no network)
// The run is a pure function of the seed (src/run.mjs): every body, system and figure in it is invented (src/synth.mjs).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { makeRun, SEED, FUZZ } from '../src/run.mjs';
import { canon } from '../src/hash.mjs';
import { verdicts } from '../src/claims.mjs';

const sha = (b) => createHash('sha256').update(b).digest('hex');
const made = makeRun(SEED, FUZZ);
const seal = existsSync('SEAL.json') ? sha(readFileSync('SEAL.json')) : null;
const run = { ...made, seal };
if (process.argv[2] === '--check') {
  const was = JSON.parse(readFileSync('data/run.json', 'utf8'));
  const same = canon(was) === canon(run);
  console.log(same ? `the sealed run, made again from seed ${SEED}, is the committed run` : 'the committed run is NOT the run this code makes');
  process.exit(same ? 0 : 1);
}
writeFileSync('data/run.json', JSON.stringify(run, null, 1) + '\n');
writeFileSync('data/published.json', JSON.stringify({ v: 'ai-public-interest-auditor-published/1', run: true, seal }, null, 1) + '\n');
for (const v of verdicts(run)) console.log(`${v.id} ${v.pass === true ? 'PASS' : v.pass === false ? 'FAIL' : 'pending'}  ${v.result}`);
