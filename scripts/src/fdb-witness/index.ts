/**
 * index.ts — fdb-witness entry point
 *
 * Usage:
 *   pnpm --filter @workspace/scripts run fdb-witness
 *   pnpm --filter @workspace/scripts run fdb-witness:mutate
 *   pnpm --filter @workspace/scripts run fdb-witness -- --mutate <label>
 *
 * WITNESS_SPEC §2 self-attestation:
 *   The author of this program has NOT read the FDBLean repository (in any
 *   form, including documentation and comments).  The program was written
 *   from the manuscript and WITNESS_SPEC alone.  The fdbLeanRead flag below
 *   is therefore false.  If this changes, set it to true; the output header
 *   will downgrade the run to a consistency check.
 */

import { execSync } from 'child_process';
import {
  runCheck1,
  runCheck2,
  runCheck3,
  runCheck4,
  runCheck5,
  runCheck6,
  runCheck7,
  runCheck8,
  runCheck9,
  runCheck10,
  runCheck11,
  type CheckConfig,
  DEFAULT_CONFIG,
} from './checks.js';
import {
  formatHeader,
  formatCheck1,
  formatCheck2,
  formatCheck3,
  formatCheck4,
  formatCheck5,
  formatCheck6,
  formatCheck7,
  formatCheck8,
  formatCheck9,
  formatCheck10,
  formatCheck11,
  formatCheck12,
  formatCheck13,
  formatCheck14,
  formatCheck15,
  section,
} from './output.js';
import {
  runCheck13,
  runCheck14,
  runCheck15,
} from './fano.js';
import {
  ALL_CORRUPTIONS,
  type Corruption,
  diffCheckBlocks,
  formatDiffSummary,
  buildCheckSensitivity,
  formatCheckSensitivityReport,
  type CheckDiff,
} from './harness.js';
import { BASES } from './bases.js';

// ──────────────────────────────────────────────────────────────────────────────
// Check titles — used in the sensitivity transpose report
// ──────────────────────────────────────────────────────────────────────────────
const CHECK_TITLES: Record<string, string> = {
  'check-1':  'Alphabet',
  'check-2':  'Klein structure',
  'check-3':  'Torsor',
  'check-4':  'Codon space',
  'check-5':  'Transversality',
  'check-6':  'Split',
  'check-7':  'Recoding dynamics',
  'check-8':  'Edit recovery',
  'check-9':  'Intertwining',
  'check-10': 'Reachability lattice',
  'check-11': 'Ambient symmetry',
  'check-12': 'Charge law',
  'check-13': 'Fixed-point-free involutions',
  'check-14': 'Projective frame',
  'check-15': 'Frame diagonal',
};

// ──────────────────────────────────────────────────────────────────────────────
// Self-attestation flag
// Set to true if the author has read the FDBLean repository in any form.
// ──────────────────────────────────────────────────────────────────────────────
const FDB_LEAN_READ = false;

// ──────────────────────────────────────────────────────────────────────────────
// Program version
// ──────────────────────────────────────────────────────────────────────────────
const PROGRAM_VERSION = '1.0.0';

// ──────────────────────────────────────────────────────────────────────────────
// Git commit hash
// ──────────────────────────────────────────────────────────────────────────────
function getGitHash(): string {
  try {
    return execSync('git rev-parse HEAD', { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] })
      .trim()
      .slice(0, 12);
  } catch {
    return 'unavailable';
  }
}

// ──────────────────────────────────────────────────────────────────────────────
// Run all checks (Checks 1–11, no codon table)
// ──────────────────────────────────────────────────────────────────────────────

interface CheckBlock {
  name: string;
  text: string;
}

async function runAllChecks(
  cfg: CheckConfig,
  includeCheck12: boolean,
  includeChecks13to15 = true,
): Promise<CheckBlock[]> {
  const origin = BASES[2]!; // G as default origin for checks 7 and 8
  const blocks: CheckBlock[] = [];

  blocks.push({ name: 'check-1', text: formatCheck1(runCheck1(cfg)) });
  blocks.push({ name: 'check-2', text: formatCheck2(runCheck2(cfg)) });
  blocks.push({ name: 'check-3', text: formatCheck3(runCheck3(cfg)) });
  blocks.push({ name: 'check-4', text: formatCheck4(runCheck4(cfg)) });
  blocks.push({ name: 'check-5', text: formatCheck5(runCheck5(cfg)) });
  blocks.push({ name: 'check-6', text: formatCheck6(runCheck6(cfg)) });
  blocks.push({ name: 'check-7', text: formatCheck7(runCheck7(cfg)) });
  blocks.push({ name: 'check-8', text: formatCheck8(runCheck8(cfg, origin)) });
  blocks.push({ name: 'check-9', text: formatCheck9(runCheck9(cfg)) });
  blocks.push({ name: 'check-10', text: formatCheck10(runCheck10(cfg)) });
  blocks.push({ name: 'check-11', text: formatCheck11(runCheck11(cfg)) });

  if (includeCheck12) {
    // Dynamically import check12 to ensure the codon table is only loaded here,
    // after Checks 1–11 have completed.  Per WITNESS_SPEC §2 prohibition 4.
    const { runCheck12 } = await import('./check12.js');
    blocks.push({ name: 'check-12', text: formatCheck12(runCheck12()) });
  }

  if (includeChecks13to15) {
    blocks.push({ name: 'check-13', text: formatCheck13(runCheck13(cfg)) });
    blocks.push({ name: 'check-14', text: formatCheck14(runCheck14(cfg)) });
    blocks.push({ name: 'check-15', text: formatCheck15(runCheck15(cfg)) });
  }

  return blocks;
}

// ──────────────────────────────────────────────────────────────────────────────
// Normal (uncorrupted) run
// ──────────────────────────────────────────────────────────────────────────────

async function runNormal(): Promise<void> {
  const header = formatHeader({
    programVersion: PROGRAM_VERSION,
    gitCommitHash: getGitHash(),
    runTimestamp: new Date().toISOString(),
    fdbLeanRead: FDB_LEAN_READ,
    externalTables: [],
  });

  process.stdout.write(header + '\n');

  const blocks = await runAllChecks(DEFAULT_CONFIG, true);
  for (const block of blocks) {
    process.stdout.write(block.text + '\n');
  }

  process.stdout.write(
    section('End of fdb-witness uncorrupted run') +
    'All checks completed.  Output above is the enumeration record.\n' +
    'Comparison against the manuscript is done by a human, by eye.\n'
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// Mutation harness run
// ──────────────────────────────────────────────────────────────────────────────

async function runMutationHarness(targetLabel?: string): Promise<void> {
  const gitHash = getGitHash();
  const timestamp = new Date().toISOString();

  const corruptions = targetLabel
    ? ALL_CORRUPTIONS.filter((c) => c.label === targetLabel)
    : ALL_CORRUPTIONS;

  if (corruptions.length === 0) {
    process.stderr.write(
      `fdb-witness: unknown corruption label "${targetLabel}"\n` +
      `Available labels:\n` +
      ALL_CORRUPTIONS.map((c) => `  ${c.label}`).join('\n') + '\n'
    );
    process.exit(1);
  }

  // Run uncorrupted baseline (Checks 1–11 + 13–15). Check 12 is omitted
  // from mutation execution; this harness does not test its invariance.
  process.stdout.write(
    section('fdb-witness — mutation harness') +
    `git-commit   : ${gitHash}\n` +
    `run-timestamp: ${timestamp}\n` +
    `FDBLean-read : ${FDB_LEAN_READ}\n`
  );

  process.stdout.write('\nRunning uncorrupted baseline (Checks 1–11, 13–15)...\n');
  const baselineBlocks = await runAllChecks(DEFAULT_CONFIG, false, true);

  // Accumulate per-mutation changedChecks for the transpose table.
  const mutationSummaries: Array<{ label: string; changedChecks: string[] }> = [];

  for (const corruption of corruptions) {
    process.stdout.write(section(`Corruption: ${corruption.label}`));
    process.stdout.write(`Description: ${corruption.description}\n\n`);

    process.stdout.write(
      formatHeader({
        programVersion: PROGRAM_VERSION,
        gitCommitHash: gitHash,
        runTimestamp: timestamp,
        fdbLeanRead: FDB_LEAN_READ,
        corruptionLabel: corruption.label,
        externalTables: [],
      }) + '\n'
    );

    // Run all checks under this corruption.
    const corruptedBlocks = await runAllChecks(corruption.config, false, true);

    // Print the full output of the corrupted run.
    for (const block of corruptedBlocks) {
      process.stdout.write(block.text + '\n');
    }

    // Compute and print the diff summary.
    const diffs: CheckDiff[] = baselineBlocks.map((baseline, i) => {
      const corrupted = corruptedBlocks[i]!;
      const { changed, firstDifferingLine } = diffCheckBlocks(baseline.text, corrupted.text);
      return { checkName: baseline.name, changed, firstDifferingLine };
    });

    process.stdout.write(formatDiffSummary(corruption, diffs) + '\n');

    mutationSummaries.push({
      label: corruption.label,
      changedChecks: diffs.filter((d) => d.changed).map((d) => d.checkName),
    });
  }

  // Print the sensitivity transpose only when a full (all-corruption) run was
  // requested.  A single-corruption run cannot produce meaningful inert-check
  // findings.
  if (!targetLabel) {
    // Pass all 15 check names.  check-12 is deliberately excluded from the
    // harness, so its legacy inert field records no mutation comparisons.
    // It does not establish tested invariance of the charge-law calculation.
    const allCheckNames = Object.keys(CHECK_TITLES);
    const sensitivity = buildCheckSensitivity(allCheckNames, mutationSummaries);
    process.stdout.write(formatCheckSensitivityReport(sensitivity, CHECK_TITLES) + '\n');
  }

  process.stdout.write(
    section('End of mutation harness') +
    'All corrupted runs completed.  Diff summaries above.\n' +
    (targetLabel ? '' : 'Sensitivity matrix above lists inert checks.\n')
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// JSON report mode
// ──────────────────────────────────────────────────────────────────────────────

async function runJsonReport(): Promise<void> {
  const { runCheck12 } = await import('./check12.js');

  const gitHash = getGitHash();
  const runTimestamp = new Date().toISOString();

  // Compute all check results under the default (uncorrupted) config.
  const cfg = DEFAULT_CONFIG;
  const origin = BASES[2]!;
  const r13 = runCheck13(cfg);
  const r14 = runCheck14(cfg);
  const r15 = runCheck15(cfg);

  // Compute mutation diffs for all corruptions (checks 1–11 + 13–15).
  const baselineBlocks = await runAllChecks(cfg, false, true);
  const mutations: unknown[] = [];
  const mutationSummariesForSensitivity: Array<{ label: string; changedChecks: string[] }> = [];

  for (const corruption of ALL_CORRUPTIONS) {
    const corruptedBlocks = await runAllChecks(corruption.config, false, true);
    const diffs = baselineBlocks.map((baseline, i) => {
      const corrupted = corruptedBlocks[i]!;
      const { changed, firstDifferingLine } = diffCheckBlocks(baseline.text, corrupted.text);
      return { check: baseline.name, changed, firstDifferingLine: changed ? firstDifferingLine : null };
    });
    const changedChecks = diffs.filter((d) => d.changed).map((d) => d.check);
    mutationSummariesForSensitivity.push({ label: corruption.label, changedChecks });
    mutations.push({ label: corruption.label, description: corruption.description, changedChecks, checkDiffs: diffs });
  }

  const checkSensitivity = buildCheckSensitivity(
    Object.keys(CHECK_TITLES),   // all 15; check-12's inert field means untested
    mutationSummariesForSensitivity,
  );

  const report = {
    programVersion: PROGRAM_VERSION,
    gitCommitHash: gitHash,
    runTimestamp,
    fdbLeanRead: FDB_LEAN_READ,
    alphabet: {
      functionCount: r13.functionCount,
      involutionCount: r13.involutionCount,
      fixedPointFreeInvolutionCount: r13.fixedPointFreeInvolutionCount,
      fixedPointFreeInvolutions: r13.fixedPointFreeInvolutions,
      matchesNamedRelations: r13.matchesNamedRelations,
      hasFourthFixedPointFreeInvolution: r13.hasFourthFixedPointFreeInvolution,
    },
    fano: {
      booleanMatrixCount: r14.booleanMatrixCount,
      invertibleMatrixCount: r14.invertibleMatrixCount,
      frameStabilizerCount: r14.frameStabilizerCount,
      frameStabilizerMatrices: r14.frameStabilizerMatrices,
      framePointStabilizerCount: r14.framePointStabilizerCount,
      framePointStabilizerMatrices: r14.framePointStabilizerMatrices,
      reachabilityPreservingCount: r14.reachabilityPreservingCount,
      reachabilityPreservingMatrices: r14.reachabilityPreservingMatrices,
      pointStabilizerEqualsReachabilityPreserving: r14.pointStabilizerEqualsReachabilityPreserving,
      frameDiagonalSum: r15.diagonalSum,
      frameDiagonalCardinality: r15.diagonalSetCardinality,
      frameDiagonalIsSubspace: r15.diagonalIsSubspace,
      frameDiagonalIsLine: r15.diagonalIsLine,
      frameDiagonalIsCoordinate: r15.diagonalIsCoordinate,
      frameDiagonalIsReachable: r15.diagonalIsReachable,
      frameDiagonalIsMissedLine: r15.diagonalIsMissedLine,
    },
    mutations,
    checkSensitivity,
  };

  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
}

// ──────────────────────────────────────────────────────────────────────────────
// CLI argument parsing
// ──────────────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.includes('--json')) {
    await runJsonReport();
  } else if (args.includes('--mutate')) {
    const labelIdx = args.indexOf('--mutate') + 1;
    const targetLabel = labelIdx < args.length && !args[labelIdx]!.startsWith('--')
      ? args[labelIdx]
      : undefined;
    await runMutationHarness(targetLabel);
  } else {
    await runNormal();
  }
}

main().catch((err: unknown) => {
  process.stderr.write(`fdb-witness: fatal error: ${err}\n`);
  process.exit(1);
});
