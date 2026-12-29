/**
 * Independent regression calculations over the existing chemical witness.
 * No Lean input, codon/charge table, old baseline, or old manifest is used.
 * Expected numerical answers belong in tests, never in these calculations.
 */
import { BASES, type Base } from '../bases.js';
import {
  allCodons, allEditVectors, applyEdit, applyρCodon, codonStr, isAdmissible,
  type Codon, type EditVector, type RecodingConfig,
} from '../codons.js';
import { allProfiles, type Bit } from '../profiles.js';

export interface Controls {
  recoding?: RecodingConfig;
  /** Test-only error: complement the origin's M bit, not the base's bit. */
  flipMOrigin?: boolean;
}

const intrinsicM = (base: Base): Bit => base.wcFace === 'amino' ? 1 : 0;

function observedProfiles(codon: Codon, origin: Base, controls: Controls) {
  const result = allProfiles(codon, origin);
  if (controls.flipMOrigin) {
    result.M = codon.map((base) =>
      (intrinsicM(base) ^ (intrinsicM(origin) ^ 1)) as Bit);
  }
  return result;
}

export function measureLaws(origin: Base, controls: Controls = {}) {
  const result = {
    origin: origin.symbol,
    polarity: origin.wcFace === 'keto' ? 'meet' : 'join',
    pairs: 0,
    zeroMasks: 0,
    violations: {
      rChemicalProfile: 0, sChemicalProfile: 0, mOriginXor: 0,
      rInvariant: 0, sXor: 0, mXor: 0,
      sRecovery: 0, mRecovery: 0, mPolarity: 0,
    },
  };
  for (const codon of allCodons()) {
    for (const mask of allEditVectors()) {
      if (!isAdmissible(codon, mask)) continue;
      result.pairs++;
      if (mask.every((bit) => bit === 0)) result.zeroMasks++;
      const edited = applyEdit(codon, mask, controls.recoding);
      const before = observedProfiles(codon, origin, controls);
      const after = observedProfiles(edited, origin, controls);
      // Independent scalar expressions: deliberately do not use the witness's
      // xorVec, andNotVec, orVec, or profile functions to compute expectations.
      for (const [bases, profiles] of [[codon, before], [edited, after]] as const) {
        if (bases.some((base, i) =>
          profiles.R[i] !== Number(base.ringClass !== origin.ringClass))) {
          result.violations.rChemicalProfile++;
        }
        if (bases.some((base, i) =>
          profiles.S[i] !== Number(base.hBonds !== origin.hBonds))) {
          result.violations.sChemicalProfile++;
        }
        if (bases.some((base, i) =>
          profiles.M[i] !== (intrinsicM(base) ^ intrinsicM(origin)))) {
          result.violations.mOriginXor++;
        }
      }
      if (before.R.some((bit, i) => after.R[i] !== bit)) result.violations.rInvariant++;
      if (before.S.some((bit, i) => after.S[i] !== (bit ^ mask[i]!))) result.violations.sXor++;
      if (before.M.some((bit, i) => after.M[i] !== (bit ^ mask[i]!))) result.violations.mXor++;
      if (before.S.some((bit, i) => (bit ^ after.S[i]!) !== mask[i])) result.violations.sRecovery++;
      if (before.M.some((bit, i) => (bit ^ after.M[i]!) !== mask[i])) result.violations.mRecovery++;
      if (before.M.some((bit, i) => after.M[i] !== (
        origin.wcFace === 'keto' ? (bit & (1 - mask[i]!)) : (bit | mask[i]!)
      ))) result.violations.mPolarity++;
    }
  }
  return result;
}

export function measureTerminus(origin: Base) {
  const result = {
    origin: origin.symbol, codons: 0,
    allKetoViolations: 0, idempotenceViolations: 0,
    noRemainingEditsViolations: 0, terminalMViolations: 0,
    chemicalTargetViolations: 0,
  };
  for (const codon of allCodons()) {
    result.codons++;
    const mask = codon.map((base) => Number(base.wcFace === 'amino')) as
      [Bit, Bit, Bit];
    const terminal = applyEdit(codon, mask);
    const twice = applyρCodon(terminal, [1, 1, 1]);
    if (terminal.some((base) => base.wcFace !== 'keto')) result.allKetoViolations++;
    if (codonStr(twice) !== codonStr(terminal)) result.idempotenceViolations++;
    if (allEditVectors().some((ev) =>
      ev.some(Boolean) && isAdmissible(terminal, ev))) result.noRemainingEditsViolations++;
    if (allProfiles(terminal, origin).M.some((bit) =>
      bit !== Number(origin.wcFace === 'amino'))) result.terminalMViolations++;
    if (codon.some((base, i) => {
      const targets = BASES.filter((other) =>
        other.ringClass === base.ringClass && other.wcFace === 'keto');
      return targets.length !== 1 || terminal[i]!.symbol !== targets[0]!.symbol;
    })) result.chemicalTargetViolations++;
  }
  return result;
}

export interface SingleEdit {
  before: Codon;
  after: Codon;
  position: 1 | 2 | 3;
}

/** Independently enumerate the product alphabet and substitute G directly.
 * Does not call allCodons, applyEdit, applyρ, or the charge-law enumeration.
 */
export function singleAtoGEdits(): SingleEdit[] {
  const guanine = BASES.find((base) => base.symbol === 'G');
  if (!guanine) throw new Error('Chemical alphabet has no G');
  const edges: SingleEdit[] = [];
  for (const first of BASES) for (const second of BASES) for (const third of BASES) {
    const before: Codon = [first, second, third];
    for (const position of [0, 1, 2] as const) {
      if (before[position].symbol !== 'A') continue;
      const after: [Base, Base, Base] = [first, second, third];
      after[position] = guanine;
      edges.push({ before, after, position: (position + 1) as 1 | 2 | 3 });
    }
  }
  return edges;
}

/** The 22-set: at least one chemical property is uniform and matches origin.
 * No profile bits or Check 6 results are used to define this predicate.
 */
export function inChemicalBoundary(codon: Codon, origin: Base): boolean {
  return codon.every((base) => base.ringClass === origin.ringClass) ||
    codon.every((base) => base.hBonds === origin.hBonds) ||
    codon.every((base) => base.wcFace === origin.wcFace);
}

export function measureBoundary(origin: Base) {
  const counts = { enter: 0, leave: 0, stay: 0 };
  const enteringByPosition: [string[], string[], string[]] = [[], [], []];
  // Independent Cartesian product, rather than the witness's codon generator.
  let inside = 0, outside = 0;
  for (const a of BASES) for (const b of BASES) for (const c of BASES) {
    if (inChemicalBoundary([a, b, c], origin)) inside++;
    else outside++;
  }
  const edges = singleAtoGEdits();
  for (const edge of edges) {
    const before = inChemicalBoundary(edge.before, origin);
    const after = inChemicalBoundary(edge.after, origin);
    if (!before && after) {
      counts.enter++;
      enteringByPosition[edge.position - 1]!.push(
        `${codonStr(edge.before)}->${codonStr(edge.after)}`);
    } else if (before && !after) counts.leave++;
    else counts.stay++;
  }
  for (const entries of enteringByPosition) entries.sort();
  return {
    origin: origin.symbol, inside, outside, edges: edges.length, ...counts,
    enteringByPosition,
  };
}

/** Numerical/scientific content only: no clock, commit, or mutable metadata. */
export function scientificResults() {
  return {
    schemaVersion: 1,
    laws: BASES.map((origin) => measureLaws(origin)),
    terminus: BASES.map(measureTerminus),
    boundary: BASES.map(measureBoundary),
    negativeControls: {
      cytidineDisabled: BASES.map((origin) =>
        measureLaws(origin, { recoding: { adenosineOnly: true } })),
      flippedMOrigin: BASES.map((origin) =>
        measureLaws(origin, { flipMOrigin: true })),
    },
  };
}
