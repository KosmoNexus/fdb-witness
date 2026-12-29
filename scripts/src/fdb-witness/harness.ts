/**
 * harness.ts
 *
 * Mutation harness — WITNESS_SPEC §6.
 *
 * "A program that cannot be made to fail has not been shown to be measuring
 * anything."
 *
 * This module defines the thirteen corruption modes, runs the full check suite
 * under each, and reports which checks produced output differing from the
 * uncorrupted run.  A corruption that changes NOTHING is reported prominently,
 * per §6: "it means the affected check is not sensitive to the premise it was
 * supposed to be testing, and that is a defect in the check, not in the
 * corruption."
 *
 * The harness does NOT print PASS/FAIL; it prints the full output of every
 * corrupted run plus a diff summary.
 */

import { BASES, type Base, type BaseSymbol } from './bases.js';
import type { CheckConfig } from './checks.js';

// ──────────────────────────────────────────────────────────────────────────────
// Corruption definitions
// ──────────────────────────────────────────────────────────────────────────────

export interface Corruption {
  label: string;
  description: string;
  config: CheckConfig;
}

/**
 * Corruption 1 — one value of one relation altered, so it is no longer
 * an involution.
 * We alter τc(A): normally τc(A)=U; we set τc(A)=C instead.
 * This makes τc non-involutive (τc(τc(A)) = τc(C) = G ≠ A).
 */
export const CORRUPTION_1: Corruption = {
  label: 'corruption-1-relation-altered',
  description:
    'τc(A) overridden from U to C, breaking the involution property ' +
    '(τc(τc(A)) = τc(C) = G ≠ A).',
  config: {
    relations: {
      relationValueOverride: {
        relation: 'τc',
        inputSymbol: 'A',
        outputSymbol: 'C',
      },
    },
    recoding: {},
  },
};

/**
 * Corruption 2 — transition relation redefined to swap ring class.
 * Normally τt maps purines to purines and pyrimidines to pyrimidines.
 * Under this corruption τt maps a base to the unique base with the OPPOSITE
 * ring class and the same WC-face, collapsing τt onto τw.
 */
export const CORRUPTION_2: Corruption = {
  label: 'corruption-2-transition-swaps-ring-class',
  description:
    'τt redefined to require opposite ring class (instead of same), ' +
    'keeping WC-face constant.  This makes τt coincide with τw.',
  config: {
    relations: { transitionSwapsRingClass: true },
    recoding: {},
  },
};

/**
 * Corruption 3 — recoding operator restricted to the adenosine channel.
 * ρ(C) = C instead of U; cytidine deamination is disabled.
 */
export const CORRUPTION_3: Corruption = {
  label: 'corruption-3-recoding-adenosine-only',
  description:
    'Recoding operator ρ restricted to the adenosine channel: ρ(C) = C ' +
    'instead of U.  The cytidine deamination channel is disabled.',
  config: {
    relations: {},
    recoding: { adenosineOnly: true },
  },
};

/**
 * Corruption 4 — one codon position excluded from the profile computation.
 * Position 2 (0-indexed, the third codon position) is dropped.
 * Profiles become F₂² vectors instead of F₂³.
 */
export const CORRUPTION_4: Corruption = {
  label: 'corruption-4-position-excluded',
  description:
    'Codon position 2 (0-indexed, the third wobble position) excluded ' +
    'from profile computation.  Profiles are 2-bit instead of 3-bit.',
  config: {
    relations: {},
    recoding: {},
    excludePosition: 2,
  },
};

/**
 * Control 5 — restrict the reported origins to A.
 * A is allowed in the corrected all-origin model, with join polarity.
 * The legacy identifier is retained for compatibility; output differences
 * under this selection do not establish that A is inadmissible.
 */
export const CORRUPTION_5: Corruption = {
  label: 'corruption-5-excluded-origin',
  description:
    'Origin restricted to A as an origin-selection control.  A is allowed ' +
    'in the corrected model, with join polarity; changes in selected ' +
    'output do not establish inadmissibility.',
  config: {
    relations: {},
    recoding: {},
    forcedOrigin: 'A',
  },
};

// ──────────────────────────────────────────────────────────────────────────────
// Corruptions 6–8 — one image in each named relation altered
// (Distinct from Corruption 1 in both the targeted relation and the input base.)
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Corruption 6 — one image of τc altered.
 * τc(G) overridden from C to A, breaking the involution property.
 */
export const CORRUPTION_6: Corruption = {
  label: 'corruption-6-tc-image-altered',
  description:
    'τc(G) overridden from C to A, making τc non-involutive ' +
    '(τc(τc(G)) = τc(A) = U ≠ G).',
  config: {
    relations: { relationValueOverride: { relation: 'τc', inputSymbol: 'G', outputSymbol: 'A' } },
    recoding: {},
  },
};

/**
 * Corruption 7 — one image of τt altered.
 * τt(A) overridden from G to C, breaking ring-class preservation.
 */
export const CORRUPTION_7: Corruption = {
  label: 'corruption-7-tt-image-altered',
  description:
    'τt(A) overridden from G to C; τt(τt(A)) = τt(C) = U ≠ A ' +
    '(non-involutive, ring-class preservation broken).',
  config: {
    relations: { relationValueOverride: { relation: 'τt', inputSymbol: 'A', outputSymbol: 'C' } },
    recoding: {},
  },
};

/**
 * Corruption 8 — one image of τw altered.
 * τw(G) overridden from U to A, breaking the wcFace criterion.
 */
export const CORRUPTION_8: Corruption = {
  label: 'corruption-8-tw-image-altered',
  description:
    'τw(G) overridden from U to A; τw(τw(G)) = τw(A) = C ≠ G ' +
    '(non-involutive, wcFace pairing broken).',
  config: {
    relations: { relationValueOverride: { relation: 'τw', inputSymbol: 'G', outputSymbol: 'A' } },
    recoding: {},
  },
};

// ──────────────────────────────────────────────────────────────────────────────
// Corruptions 9–13 — Fano-plane / projective geometry mutations
// These target the new checks 13–15 exclusively.  Checks 1–12 are unaffected
// (they use the hardcoded BASES / GL(3,F₂) infrastructure).
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Corruption 9 — one chemical property bit altered.
 * G's WC-face flipped from keto to amino.  This changes the derivation of τw
 * in Check 13's comparison step and alters the Mbit profile in checks 13–15.
 * Checks 1–12 are unaffected (they read the hardcoded BASES directly).
 */
export const CORRUPTION_9: Corruption = {
  label: 'corruption-9-chemical-profile-bit',
  description:
    "G's WC-face property flipped from keto to amino.  Affects Check 13's " +
    'named-relation comparison (τw re-derived from effective bases); ' +
    'checks 1–12 are unaffected (use hardcoded base properties).',
  config: {
    relations: {},
    recoding: {},
    fano: { basePropertyOverride: { symbol: 'G', property: 'wcFace' } },
  },
};

/**
 * Corruption 10 — one member of the selected frame altered.
 * Frame member index 3 (the distinguished point 111) replaced with 110.
 * This changes which matrices stabilise the frame in Check 14.
 */
export const CORRUPTION_10: Corruption = {
  label: 'corruption-10-frame-member-altered',
  description:
    'Frame member index 3 (111) replaced with 110.  The distinguished point ' +
    'remains 111 unless also overridden; the frame becomes {100,010,001,110}.',
  config: {
    relations: {},
    recoding: {},
    fano: { frameMemberOverride: { index: 3, vector: [1, 1, 0] } },
  },
};

/**
 * Corruption 11 — distinguished point altered.
 * s overridden from 111 to 110.  This changes the point-stabiliser in
 * Check 14 (different subset of the frame stabiliser fixes 110 instead of 111).
 */
export const CORRUPTION_11: Corruption = {
  label: 'corruption-11-distinguished-point-altered',
  description:
    'Distinguished frame point s overridden from 111 to 110.  The point-' +
    'stabiliser in Check 14 now fixes 110 instead of 111.',
  config: {
    relations: {},
    recoding: {},
    fano: { distinguishedPointOverride: [1, 1, 0] },
  },
};

/**
 * Corruption 12 — one coordinate-subspace definition altered.
 * Coordinate subspace at mask=1 (standard: {000,100}) replaced with {000,110}.
 * This changes the reachability-preserving set in Check 14.
 */
export const CORRUPTION_12: Corruption = {
  label: 'corruption-12-coord-subspace-altered',
  description:
    'Coordinate subspace at index 1 (normally {000,100}) replaced with ' +
    '{000,110}.  Alters the reachability-preserving matrix set in Check 14.',
  config: {
    relations: {},
    recoding: {},
    fano: { coordSubspaceOverride: { subspaceIndex: 1, vectors: ['000', '110'] } },
  },
};

/**
 * Corruption 13 — one diagonal vector altered.
 * d₁₂ = [1,1,0] replaced with [1,0,0] = e₁.
 * This changes closure, subspace, and line properties of D in Check 15.
 */
export const CORRUPTION_13: Corruption = {
  label: 'corruption-13-diagonal-vector-altered',
  description:
    'd₁₂ = 110 replaced with 100 (= e₁).  D becomes {000,100,101,011} — ' +
    'no longer closed under XOR, no longer a subspace or projective line.',
  config: {
    relations: {},
    recoding: {},
    fano: { diagonalOverride: { index: 0, vector: [1, 0, 0] } },
  },
};

export const ALL_CORRUPTIONS: Corruption[] = [
  CORRUPTION_1,
  CORRUPTION_2,
  CORRUPTION_3,
  CORRUPTION_4,
  CORRUPTION_5,
  CORRUPTION_6,
  CORRUPTION_7,
  CORRUPTION_8,
  CORRUPTION_9,
  CORRUPTION_10,
  CORRUPTION_11,
  CORRUPTION_12,
  CORRUPTION_13,
];

// ──────────────────────────────────────────────────────────────────────────────
// Diff reporting
// ──────────────────────────────────────────────────────────────────────────────

export interface CheckDiff {
  checkName: string;
  changed: boolean;
  /** First differing line number (1-indexed in the check's block), if changed. */
  firstDifferingLine?: number;
}

// ──────────────────────────────────────────────────────────────────────────────
// Check sensitivity matrix (transpose of the per-mutation diff table)
//
// For each check: the list of corruption labels that moved it, and whether
// the check is inert (moved by zero corruptions).
//
// An inert check is the primary actionable finding of the mutation harness:
// it means the check passes under the default config but no current corruption
// is capable of detecting an error in it.  That is not a defect in the check;
// it is a signal that additional, targeted corruptions are needed.
// ──────────────────────────────────────────────────────────────────────────────

export interface CheckSensitivityEntry {
  corruptions: string[];
  inert: boolean;
}

export type CheckSensitivity = Record<string, CheckSensitivityEntry>;

/** Build the transpose: for each check name, which corruption labels moved it. */
export function buildCheckSensitivity(
  checkNames: string[],
  mutationResults: Array<{ label: string; changedChecks: string[] }>,
): CheckSensitivity {
  const out: CheckSensitivity = {};
  for (const name of checkNames) {
    out[name] = { corruptions: [], inert: true };
  }
  for (const m of mutationResults) {
    for (const chk of m.changedChecks) {
      if (out[chk]) {
        out[chk]!.corruptions.push(m.label);
        out[chk]!.inert = false;
      }
    }
  }
  return out;
}

/**
 * The canonical explanations for why specific checks are expected to be inert
 * under the current 13-corruption suite.  This is not an excuse for the
 * inertness — it is a map from finding to actionable next corruption.
 */
const INERT_EXPLANATIONS: Record<string, string> = {
  'check-10':
    'This check builds admissible edit-vector sets from allCodons() and ' +
    'isAdmissibleEV().  Editability reads wcFace, not ringClass or hBonds.  ' +
    'None of the 13 configuration corruptions changes the BASES values or ' +
    'the admissibility predicate used here.  Additional mutation coverage ' +
    'must exercise that editability path or its codon/edit-vector inputs; ' +
    'changing ring class or H-bond counts alone has no effect.',
  'check-11':
    'This check independently constructs the reachable-set family and ' +
    'enumerates the GL(3,F₂) maps preserving it; it does not read check-10\'s ' +
    'output.  It shares the unmutated editability path described above.  ' +
    'Targeted coverage must exercise reachable-set construction or the ' +
    'symmetry calculation.  A change in check-10\'s counts need not change ' +
    'the family or check-11\'s output.',
  'check-12':
    'Check 12 is omitted from mutation runs.  Its empty corruption list and ' +
    'legacy inert field mean that no mutation comparisons were recorded, ' +
    'not that invariance was tested.  Targeted coverage must execute ' +
    'Check 12 with altered codon-to-amino-acid mappings or charge ' +
    'assignments and compare the resulting charge-law output.',
};

const NOTE_C9 =
  'NOTE on corruption-9-chemical-profile-bit:\n' +
  '  C9 corrupts effectiveBases() in fano.ts only — it does not alter the\n' +
  '  hardcoded BASES constant read by checks 1–12.  C9 → [check-13] is\n' +
  '  architecturally expected, not a coverage gap.  If checks 1–12 were\n' +
  '  affected by C9, that would indicate a violation of the isolation\n' +
  '  architecture (check-10/11 use BASES directly; check-12 uses the codon\n' +
  '  table).  The narrowness is the correct behaviour.';

/** Format the full transpose table with inert-check explanations. */
export function formatCheckSensitivityReport(
  sensitivity: CheckSensitivity,
  checkTitles: Record<string, string>,
): string {
  const border = '═'.repeat(72);
  const lines: string[] = [];
  lines.push('\n' + border);
  lines.push('CHECK SENSITIVITY MATRIX  (transpose of the per-corruption diff table)');
  lines.push(
    'For each check: which of the 13 corruptions moved its output.\n' +
    'Empty list = no recorded output changes; see coverage notes below.\n'
  );

  const inertChecks: string[] = [];
  for (const [chk, entry] of Object.entries(sensitivity)) {
    const title = checkTitles[chk] ?? chk;
    const shortLabels = entry.corruptions.map((l) =>
      l.replace('corruption-', 'C').replace(/-[a-z].*/, '')
    );
    if (entry.inert) {
      inertChecks.push(chk);
      lines.push(`  ${chk.padEnd(10)}  *** INERT ***  ${title}`);
    } else {
      lines.push(
        `  ${chk.padEnd(10)}  [${shortLabels.join(', ')}]`
      );
    }
  }

  if (inertChecks.length > 0) {
    lines.push(`\nINERT CHECKS (${inertChecks.length}) — no current corruption moves these:`);
    for (const chk of inertChecks) {
      const title = checkTitles[chk] ?? chk;
      const explanation = INERT_EXPLANATIONS[chk] ??
        'No pre-written explanation.  Investigate why no corruption reaches this check.';
      lines.push(`\n  ${chk} — ${title}`);
      // Word-wrap the explanation at 68 chars with 4-space indent
      const words = explanation.split(' ');
      let line = '    ';
      for (const word of words) {
        if (line.length + word.length + 1 > 72) {
          lines.push(line.trimEnd());
          line = '    ' + word + ' ';
        } else {
          line += word + ' ';
        }
      }
      if (line.trim()) lines.push(line.trimEnd());
    }
  } else {
    lines.push('\n  All checks are sensitive to at least one corruption.');
  }

  lines.push('\n' + NOTE_C9);
  lines.push(border);
  return lines.join('\n');
}

/**
 * Given the uncorrupted output lines and the corrupted output lines for a
 * single check block, report whether they differ.
 */
export function diffCheckBlocks(
  original: string,
  corrupted: string,
): { changed: boolean; firstDifferingLine?: number } {
  const origLines = original.split('\n');
  const corrLines = corrupted.split('\n');
  const maxLen = Math.max(origLines.length, corrLines.length);
  for (let i = 0; i < maxLen; i++) {
    if (origLines[i] !== corrLines[i]) {
      return { changed: true, firstDifferingLine: i + 1 };
    }
  }
  return { changed: false };
}

/**
 * Format a corruption diff summary.
 * Prominent NOTICE for corruptions that changed nothing.
 */
export function formatDiffSummary(
  corruption: Corruption,
  diffs: CheckDiff[],
): string {
  const changed = diffs.filter((d) => d.changed);
  const unchanged = diffs.filter((d) => !d.changed);

  const lines: string[] = [];
  lines.push(`\nDIFF SUMMARY for ${corruption.label}`);
  lines.push(`  Corruption: ${corruption.description}`);

  if (changed.length === 0) {
    lines.push(
      `\n  NOTICE: No check output changed under this corruption.  This means\n` +
      `  none of the checks 1–11 are sensitive to the corrupted premise.\n` +
      `  This is a defect in the checks, not in the corruption.  Investigate.`
    );
  } else {
    lines.push(`\n  Changed checks  (${changed.length}):`);
    for (const d of changed) {
      lines.push(`    ${d.checkName} — first differing line: ${d.firstDifferingLine ?? '?'}`);
    }
  }

  lines.push(`\n  Unchanged checks (${unchanged.length}):`);
  for (const d of unchanged) {
    lines.push(`    ${d.checkName}`);
  }

  return lines.join('\n');
}
