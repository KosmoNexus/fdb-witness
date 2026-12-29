/**
 * New report only; intentionally does not alter index.ts or old frozen files.
 * By default stdout contains deterministic scientific results.
 * --with-metadata wraps them with a separate, explicitly volatile metadata key.
 */
import { execFileSync } from 'node:child_process';
import { scientificResults } from './compute.js';

const results = scientificResults();
const args = process.argv.slice(2);
if (args.some((arg) => arg !== '--with-metadata')) {
  throw new Error('Usage: report.ts [--with-metadata]');
}
let output: unknown = results;
if (args.includes('--with-metadata')) {
  // Fail explicitly if Git provenance cannot be obtained.
  output = {
    metadata: {
      generatedAt: new Date().toISOString(),
      gitCommitHash: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
      workingTreeDirty: execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim() !== '',
    },
    results,
  };
}
process.stdout.write(JSON.stringify(output, null, 2) + '\n');
