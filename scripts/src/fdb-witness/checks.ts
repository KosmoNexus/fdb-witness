/**
 * checks.ts
 *
 * Checks 1 through 11 of the fdb-witness program.
 * Check 12 (requires codon table) is in check12.ts.
 *
 * Each check function returns a Record<string, unknown> of named quantities.
 * The caller serialises them to the output.  No check returns a boolean
 * verdict; per WITNESS_SPEC §5, verdicts are forbidden.
 *
 * Per WITNESS_SPEC §4: "Print counts, sets, and tables — never a summary
 * judgment. Where a check ranges over a parameter, report every value
 * separately rather than aggregating."
 */

import { BASES, type Base, type BaseSymbol } from './bases.js';
import {
  applyτc,
  applyτt,
  applyτw,
  applyτcComposedτt,
  applyGroupElement,
  composeGroupElements,
  type GroupElement,
  type RelationConfig,
} from './relations.js';
import {
  type PositionSet,
  ALL_POSITIONS,
  Rbit,
  Sbit,
  Mbit,
  codonProfile,
  allProfiles,
  xorVec,
  orVec,
  andNotVec,
  vecEqual,
  vecStr,
  zeroVec,
  allF2Vecs,
  vecToIndex,
  vecWeight,
} from './profiles.js';
import {
  allCodons,
  type Codon,
  codonStr,
  allEditVectors,
  admissibleEditVectors,
  applyEdit,
  editVecStr,
  editableSupport,
  type EditVector,
  type RecodingConfig,
  applyρ,
} from './codons.js';

// ──────────────────────────────────────────────────────────────────────────────
// Configuration bundle
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Configuration for the Fano-plane checks (13–15).
 * Each field targets one independent mutation in the new checks without
 * touching the relation or profile infrastructure of checks 1–12.
 */
export interface FanoConfig {
  /** Mutation C10: replace one member of the selected frame F={100,010,001,111}.
   *  index 0=100, 1=010, 2=001, 3=111. */
  frameMemberOverride?: { index: 0 | 1 | 2 | 3; vector: [0 | 1, 0 | 1, 0 | 1] };
  /** Mutation C11: replace the distinguished frame point (standard: 111). */
  distinguishedPointOverride?: [0 | 1, 0 | 1, 0 | 1];
  /**
   * Mutation C12: replace one coordinate-subspace definition.
   * Subspaces are indexed 0–7 by subset bitmask of {e₁,e₂,e₃}.
   */
  coordSubspaceOverride?: { subspaceIndex: number; vectors: string[] };
  /** Mutation C13: replace one diagonal vector (0=d12=110, 1=d13=101, 2=d23=011). */
  diagonalOverride?: { index: 0 | 1 | 2; vector: [0 | 1, 0 | 1, 0 | 1] };
  /**
   * Mutation C9: flip one chemical property of one base.
   * Affects only checks 13–15 (which re-derive base properties from config).
   * Checks 1–12 use the hardcoded BASES array and are unaffected.
   */
  basePropertyOverride?: {
    symbol: BaseSymbol;
    property: 'ringClass' | 'hBonds' | 'wcFace';
  };
}

export interface CheckConfig {
  relations: RelationConfig;
  recoding: RecodingConfig;
  /** Corruption 4: position to exclude from profile computation. */
  excludePosition?: 0 | 1 | 2;
  /** Corruption 5: override the origin base. */
  forcedOrigin?: BaseSymbol;
  /** Corruptions C9–C13: mutations targeting the new Fano-plane checks (13–15). */
  fano?: FanoConfig;
}

export const DEFAULT_CONFIG: CheckConfig = {
  relations: {},
  recoding: {},
};

function makePositionSet(cfg: CheckConfig): PositionSet {
  if (cfg.excludePosition !== undefined) {
    const included = [0, 1, 2].filter((p) => p !== cfg.excludePosition) as [number, number];
    return included;
  }
  return ALL_POSITIONS;
}

// ──────────────────────────────────────────────────────────────────────────────
// Check 1 — Alphabet
// ──────────────────────────────────────────────────────────────────────────────

export interface Check1Result {
  alphabetCardinality: number;
  relations: {
    name: string;
    isInvolution: boolean;
    fixedPointCount: number;
    graph: Array<[string, string]>;
  }[];
}

export function runCheck1(cfg: CheckConfig = DEFAULT_CONFIG): Check1Result {
  const relationDefs: Array<{
    name: string;
    fn: (b: Base) => Base;
  }> = [
    { name: 'τc', fn: (b) => applyτc(b, cfg.relations) },
    { name: 'τt', fn: (b) => applyτt(b, cfg.relations) },
    { name: 'τw', fn: (b) => applyτw(b, cfg.relations) },
  ];

  const relations = relationDefs.map(({ name, fn }) => {
    const graph: Array<[string, string]> = BASES.map((b) => [b.symbol, fn(b).symbol]);
    const isInvolution = BASES.every((b) => fn(fn(b)).symbol === b.symbol);
    const fixedPointCount = BASES.filter((b) => fn(b).symbol === b.symbol).length;
    return { name, isInvolution, fixedPointCount, graph };
  });

  return {
    alphabetCardinality: BASES.length,
    relations,
  };
}

// ──────────────────────────────────────────────────────────────────────────────
// Check 2 — Klein structure
// ──────────────────────────────────────────────────────────────────────────────

export interface Check2Result {
  compositionTable: Array<{ left: string; right: string; result: string }>;
  groupOrder: number;
  isAbelian: boolean;
  tcComposedTtGraph: Array<[string, string]>;
  twGraph: Array<[string, string]>;
  tcTtEqualsTwo: boolean; // whether tcComposedTt and tw agree on all inputs
}

export function runCheck2(cfg: CheckConfig = DEFAULT_CONFIG): Check2Result {
  const elements: GroupElement[] = ['id', 'τc', 'τt', 'τw'];

  const compositionTable = elements.flatMap((left) =>
    elements.map((right) => ({
      left,
      right,
      result: composeGroupElements(left, right, cfg.relations),
    }))
  );

  // Determine the order of the group generated by the three relations.
  // We count how many of the four candidate elements are actually realised.
  // The group is closed iff every composition result is in {id,τc,τt,τw}.
  const groupOrder = compositionTable.every((row) => row.result !== 'non-group-element')
    ? elements.length
    : NaN;

  const isAbelian =
    groupOrder === elements.length &&
    elements.every((a) =>
      elements.every(
        (b) =>
          composeGroupElements(a, b, cfg.relations) ===
          composeGroupElements(b, a, cfg.relations)
      )
    );

  // Compare τc∘τt with τw independently — this is the content of Theorem 1.
  const tcComposedTtGraph: Array<[string, string]> = BASES.map((b) => [
    b.symbol,
    applyτcComposedτt(b, cfg.relations).symbol,
  ]);
  const twGraph: Array<[string, string]> = BASES.map((b) => [
    b.symbol,
    applyτw(b, cfg.relations).symbol,
  ]);

  const tcTtEqualsTwo = BASES.every(
    (b) =>
      applyτcComposedτt(b, cfg.relations).symbol === applyτw(b, cfg.relations).symbol
  );

  return {
    compositionTable,
    groupOrder: isNaN(groupOrder) ? -1 : groupOrder,
    isAbelian,
    tcComposedTtGraph,
    twGraph,
    tcTtEqualsTwo,
  };
}

// ──────────────────────────────────────────────────────────────────────────────
// Check 3 — Torsor
// ──────────────────────────────────────────────────────────────────────────────

export interface Check3Result {
  /** For each of the 16 ordered pairs (b1,b2), the count of group elements
   *  g such that g(b1) = b2. */
  pairTransitCounts: Array<{
    from: string;
    to: string;
    count: number;
    witnesses: string[];
  }>;
  /** Distribution of transit counts across all 16 pairs. */
  countDistribution: Record<number, number>;
}

export function runCheck3(cfg: CheckConfig = DEFAULT_CONFIG): Check3Result {
  const elements: GroupElement[] = ['id', 'τc', 'τt', 'τw'];
  const pairTransitCounts: Check3Result['pairTransitCounts'] = [];

  for (const b1 of BASES) {
    for (const b2 of BASES) {
      const witnesses = elements.filter(
        (g) => applyGroupElement(g, b1, cfg.relations).symbol === b2.symbol
      );
      pairTransitCounts.push({
        from: b1.symbol,
        to: b2.symbol,
        count: witnesses.length,
        witnesses,
      });
    }
  }

  const countDistribution: Record<number, number> = {};
  for (const row of pairTransitCounts) {
    countDistribution[row.count] = (countDistribution[row.count] ?? 0) + 1;
  }

  return { pairTransitCounts, countDistribution };
}

// ──────────────────────────────────────────────────────────────────────────────
// Check 4 — Codon space and profiles
// ──────────────────────────────────────────────────────────────────────────────

export interface Check4Result {
  codonSpaceCardinality: number;
  byOrigin: Array<{
    origin: string;
    profiles: Array<{
      name: string;
      fiberSizeDistribution: Record<string, number>;
    }>;
  }>;
}

export function runCheck4(cfg: CheckConfig = DEFAULT_CONFIG): Check4Result {
  const codons = allCodons();
  const positions = makePositionSet(cfg);
  const origins = cfg.forcedOrigin
    ? [BASES.find((b) => b.symbol === cfg.forcedOrigin)!]
    : BASES;

  const byOrigin = origins.map((origin) => {
    const profileNames: Array<'R' | 'S' | 'M'> = ['R', 'S', 'M'];
    const profiles = profileNames.map((name) => {
      const fiberSizeDistribution: Record<string, number> = {};
      for (const codon of codons) {
        const prof = vecStr(codonProfile(codon, name, origin, positions));
        fiberSizeDistribution[prof] = (fiberSizeDistribution[prof] ?? 0) + 1;
      }
      return { name, fiberSizeDistribution };
    });
    return { origin: origin.symbol, profiles };
  });

  return { codonSpaceCardinality: codons.length, byOrigin };
}

// ──────────────────────────────────────────────────────────────────────────────
// Check 5 — Transversality
// ──────────────────────────────────────────────────────────────────────────────

export interface Check5Result {
  byOrigin: Array<{
    origin: string;
    pairwiseIntersections: Array<{
      profile1: string;
      profile2: string;
      intersectionSizes: number[];
    }>;
  }>;
}

export function runCheck5(cfg: CheckConfig = DEFAULT_CONFIG): Check5Result {
  const codons = allCodons();
  const positions = makePositionSet(cfg);
  const origins = cfg.forcedOrigin
    ? [BASES.find((b) => b.symbol === cfg.forcedOrigin)!]
    : BASES;
  const profileNames: Array<'R' | 'S' | 'M'> = ['R', 'S', 'M'];

  const byOrigin = origins.map((origin) => {
    const pairs: Check5Result['byOrigin'][0]['pairwiseIntersections'] = [];

    for (let i = 0; i < profileNames.length; i++) {
      for (let j = i + 1; j < profileNames.length; j++) {
        const p1 = profileNames[i]!;
        const p2 = profileNames[j]!;

        // For every pair of profile vectors (u, v), count codons with
        // πp1 = u AND πp2 = v.
        const numVecs = 1 << positions.length;
        const intersectionSizes: number[] = [];

        for (let u = 0; u < numVecs; u++) {
          for (let v = 0; v < numVecs; v++) {
            const uVec = bitsToF2Vec(u, positions.length);
            const vVec = bitsToF2Vec(v, positions.length);
            const count = codons.filter(
              (c) =>
                vecEqual(codonProfile(c, p1, origin, positions), uVec) &&
                vecEqual(codonProfile(c, p2, origin, positions), vVec)
            ).length;
            intersectionSizes.push(count);
          }
        }

        pairs.push({
          profile1: p1,
          profile2: p2,
          intersectionSizes,
        });
      }
    }

    return { origin: origin.symbol, pairwiseIntersections: pairs };
  });

  return { byOrigin };
}

function bitsToF2Vec(n: number, len: number): import('./profiles.js').F2Vec {
  const v: Array<0 | 1> = [];
  for (let i = len - 1; i >= 0; i--) {
    v.push(((n >> i) & 1) as 0 | 1);
  }
  return v;
}

// ──────────────────────────────────────────────────────────────────────────────
// Check 6 — Split
// ──────────────────────────────────────────────────────────────────────────────

export interface Check6Result {
  byOrigin: Array<{
    origin: string;
    zeroProfileCount: number;
    zeroProfileByDistinctBases: Record<number, number>;
    complementCount: number;
  }>;
}

export function runCheck6(cfg: CheckConfig = DEFAULT_CONFIG): Check6Result {
  const codons = allCodons();
  const positions = makePositionSet(cfg);
  const origins = cfg.forcedOrigin
    ? [BASES.find((b) => b.symbol === cfg.forcedOrigin)!]
    : BASES;

  const byOrigin = origins.map((origin) => {
    const zeroVecStr = '0'.repeat(positions.length);

    const zeroProfileCodons = codons.filter((c) => {
      const { R, S, M } = allProfiles(c, origin, positions);
      return (
        vecStr(R) === zeroVecStr ||
        vecStr(S) === zeroVecStr ||
        vecStr(M) === zeroVecStr
      );
    });

    const zeroProfileByDistinctBases: Record<number, number> = {};
    for (const c of zeroProfileCodons) {
      const distinct = new Set([c[0].symbol, c[1].symbol, c[2].symbol]).size;
      zeroProfileByDistinctBases[distinct] =
        (zeroProfileByDistinctBases[distinct] ?? 0) + 1;
    }

    return {
      origin: origin.symbol,
      zeroProfileCount: zeroProfileCodons.length,
      zeroProfileByDistinctBases,
      complementCount: codons.length - zeroProfileCodons.length,
    };
  });

  return { byOrigin };
}

// ──────────────────────────────────────────────────────────────────────────────
// Check 7 — Recoding dynamics
// ──────────────────────────────────────────────────────────────────────────────

export interface Check7Result {
  recodingGraph: Array<[string, string]>;
  fixedCodons: string[];
  /**
   * Violation counts at each origin.  The XOR-form laws should hold at all
   * origins; the meet/join forms of the M-profile law are origin-dependent
   * (meet at keto origins G/U; join at amino origins A/C).
   */
  byOrigin: Array<{
    originSymbol: string;
    /** πR(x') ⊕ πR(x) ≠ 0⃗ — R is invariant so XOR should be zero. */
    rXorViolations: number;
    /** πM(x') ⊕ πM(x) ≠ E — the XOR form of the M law. */
    mXorViolations: number;
    /** πS(x') ⊕ πS(x) ≠ E — the XOR form of the S flip law. */
    sXorViolations: number;
    /** πM(x') ≠ πM(x) ∧ ¬E — meet (descent) form; expected 0 at keto origins. */
    mMeetViolations: number;
    /** πM(x') ≠ πM(x) ∨ E — join (ascent) form; expected 0 at amino origins. */
    mJoinViolations: number;
  }>;
}

export function runCheck7(cfg: CheckConfig = DEFAULT_CONFIG): Check7Result {
  const codons = allCodons();
  const positions = makePositionSet(cfg);
  const evAll = allEditVectors();

  // The recoding graph: ρ applied to each of the 4 bases.
  const recodingGraph: Array<[string, string]> = BASES.map((b) => [
    b.symbol,
    applyρ(b, cfg.recoding).symbol,
  ]);

  // Fixed codons: codons x where ρ at every position fixes x.
  const fixedCodons = codons
    .filter((c) => c.every((b) => applyρ(b, cfg.recoding).symbol === b.symbol))
    .map(codonStr);

  // Run the law checks at each origin (or only at the forced origin).
  const origins = cfg.forcedOrigin
    ? [BASES.find((b) => b.symbol === cfg.forcedOrigin)!]
    : BASES;

  const byOrigin = origins.map((origin) => {
    let rXorViolations = 0;
    let mXorViolations = 0;
    let sXorViolations = 0;
    let mMeetViolations = 0;
    let mJoinViolations = 0;

    for (const codon of codons) {
      for (const ev of evAll) {
        if (!isAdmissibleEV(codon, ev)) continue;

        const edited = applyEdit(codon, ev, cfg.recoding);
        const profBefore = allProfiles(codon, origin, positions);
        const profAfter = allProfiles(edited, origin, positions);

        const evSlice = positions.map((p) => ev[p] as 0 | 1) as import('./profiles.js').F2Vec;
        const zero = zeroVec(evSlice.length);

        // R XOR form: πR(x') ⊕ πR(x) = 0⃗  (invariance)
        if (!vecEqual(xorVec(profAfter.R, profBefore.R), zero)) rXorViolations++;

        // M XOR form: πM(x') ⊕ πM(x) = E
        if (!vecEqual(xorVec(profAfter.M, profBefore.M), evSlice)) mXorViolations++;

        // S XOR form: πS(x') ⊕ πS(x) = E
        if (!vecEqual(xorVec(profAfter.S, profBefore.S), evSlice)) sXorViolations++;

        // M meet form: πM(x') = πM(x) ∧ ¬E  (descent; holds at keto origins)
        if (!vecEqual(profAfter.M, andNotVec(profBefore.M, evSlice))) mMeetViolations++;

        // M join form: πM(x') = πM(x) ∨ E  (ascent; holds at amino origins)
        if (!vecEqual(profAfter.M, orVec(profBefore.M, evSlice))) mJoinViolations++;
      }
    }

    return {
      originSymbol: origin.symbol,
      rXorViolations,
      mXorViolations,
      sXorViolations,
      mMeetViolations,
      mJoinViolations,
    };
  });

  return { recodingGraph, fixedCodons, byOrigin };
}

function isAdmissibleEV(codon: Codon, ev: EditVector): boolean {
  for (let i = 0; i < 3; i++) {
    if (ev[i] === 1 && codon[i]!.wcFace !== 'amino') return false;
  }
  return true;
}

// ──────────────────────────────────────────────────────────────────────────────
// Check 8 — Edit recovery
// ──────────────────────────────────────────────────────────────────────────────

export interface Check8Result {
  byProfile: {
    /** R-profile: invariant, so E = πR(x') ⊕ πR(x) = 0⃗ always — recovery only succeeds for the zero edit. */
    R: { attempted: number; recovered: number };
    M: { attempted: number; recovered: number };
    S: { attempted: number; recovered: number };
  };
}

export function runCheck8(
  cfg: CheckConfig = DEFAULT_CONFIG,
  origin: Base = BASES[2],
): Check8Result {
  const codons = allCodons();
  const positions = makePositionSet(cfg);
  const evAll = allEditVectors();

  let rAttempted = 0, rRecovered = 0;
  let mAttempted = 0, mRecovered = 0;
  let sAttempted = 0, sRecovered = 0;

  for (const codon of codons) {
    for (const ev of evAll) {
      if (!isAdmissibleEV(codon, ev)) continue;

      const edited = applyEdit(codon, ev, cfg.recoding);
      const profBefore = allProfiles(codon, origin, positions);
      const profAfter = allProfiles(edited, origin, positions);

      const evSlice = positions.map((p) => ev[p] as 0 | 1) as import('./profiles.js').F2Vec;

      // E = πR(x') ⊕ πR(x)  (via R profile — invariant, so always 0⃗)
      const recoveredFromR = xorVec(profAfter.R, profBefore.R);
      rAttempted++;
      if (vecEqual(recoveredFromR, evSlice)) rRecovered++;

      // E = πM(x') ⊕ πM(x)  (via M profile)
      const recoveredFromM = xorVec(profAfter.M, profBefore.M);
      mAttempted++;
      if (vecEqual(recoveredFromM, evSlice)) mRecovered++;

      // E = πS(x') ⊕ πS(x)  (via S profile)
      const recoveredFromS = xorVec(profAfter.S, profBefore.S);
      sAttempted++;
      if (vecEqual(recoveredFromS, evSlice)) sRecovered++;
    }
  }

  return {
    byProfile: {
      R: { attempted: rAttempted, recovered: rRecovered },
      M: { attempted: mAttempted, recovered: mRecovered },
      S: { attempted: sAttempted, recovered: sRecovered },
    },
  };
}

// ──────────────────────────────────────────────────────────────────────────────
// Check 9 — Intertwining
// ──────────────────────────────────────────────────────────────────────────────

export interface Check9Result {
  baseLevel: {
    attempted: number;
    agreeing: number;
  };
  codonLevel: {
    attempted: number;
    agreeing: number;
  };
  baseLevelAdenosineOnly: {
    attempted: number;
    agreeing: number;
  };
}

export function runCheck9(cfg: CheckConfig = DEFAULT_CONFIG): Check9Result {
  // Base-level: ρτc(b) vs τwρ(b) for all 4 bases.
  // Test: ρ after τc equals τw after ρ.
  let baseAttempted = 0;
  let baseAgreeing = 0;
  for (const b of BASES) {
    baseAttempted++;
    const lhs = applyρ(applyτc(b, cfg.relations), cfg.recoding).symbol;
    const rhs = applyτw(applyρ(b, cfg.recoding), cfg.relations).symbol;
    if (lhs === rhs) baseAgreeing++;
  }

  // Codon-level: coordinatewise.
  const codons = allCodons();
  let codonAttempted = 0;
  let codonAgreeing = 0;
  for (const codon of codons) {
    codonAttempted++;
    const lhsCodon: [string, string, string] = [
      applyρ(applyτc(codon[0], cfg.relations), cfg.recoding).symbol,
      applyρ(applyτc(codon[1], cfg.relations), cfg.recoding).symbol,
      applyρ(applyτc(codon[2], cfg.relations), cfg.recoding).symbol,
    ];
    const rhsCodon: [string, string, string] = [
      applyτw(applyρ(codon[0], cfg.recoding), cfg.relations).symbol,
      applyτw(applyρ(codon[1], cfg.recoding), cfg.relations).symbol,
      applyτw(applyρ(codon[2], cfg.recoding), cfg.relations).symbol,
    ];
    if (lhsCodon.every((v, i) => v === rhsCodon[i])) codonAgreeing++;
  }

  // Adenosine-only base-level: cfg.recoding but with cytidine channel disabled.
  const adenoOnlyCfg: RecodingConfig = { adenosineOnly: true };
  let adenoAttempted = 0;
  let adenoAgreeing = 0;
  for (const b of BASES) {
    adenoAttempted++;
    const lhs = applyρ(applyτc(b, cfg.relations), adenoOnlyCfg).symbol;
    const rhs = applyτw(applyρ(b, adenoOnlyCfg), cfg.relations).symbol;
    if (lhs === rhs) adenoAgreeing++;
  }

  return {
    baseLevel: { attempted: baseAttempted, agreeing: baseAgreeing },
    codonLevel: { attempted: codonAttempted, agreeing: codonAgreeing },
    baseLevelAdenosineOnly: { attempted: adenoAttempted, agreeing: adenoAgreeing },
  };
}

// ──────────────────────────────────────────────────────────────────────────────
// Check 10 — Reachability lattice
// ──────────────────────────────────────────────────────────────────────────────

export interface Check10Result {
  closedUnderAdditionCount: number;
  distinctReachableSetCount: number;
  distributionByCardinality: Record<number, number>;
  linearSubspacesOfAmbientByDimension: Record<number, number>;
  /** For each dimension, how many of the 64 codons have a reachable set of that dimension. */
  reachableSetsByDimension: Record<number, number>;
  /** For each dimension, how many *distinct* reachable subspaces have that dimension.
   *  Manuscript Proposition 11 makes a specific claim about this distribution. */
  distinctReachableSubspacesByDimension: Record<number, number>;
  nonzeroVectorsOccurringAsEditVector: number;
  nonzeroVectorsTotal: number;
}

export function runCheck10(cfg: CheckConfig = DEFAULT_CONFIG): Check10Result {
  const codons = allCodons();

  // For each codon, compute its reachable set (set of admissible edit vectors).
  const reachableSets = codons.map((c) => {
    const admissible = allEditVectors().filter((ev) => isAdmissibleEV(c, ev));
    return admissible;
  });

  // Check closure under addition (F₂ addition = XOR componentwise).
  function addEVs(a: EditVector, b: EditVector): EditVector {
    return [(a[0] ^ b[0]) as 0 | 1, (a[1] ^ b[1]) as 0 | 1, (a[2] ^ b[2]) as 0 | 1];
  }
  function evKey(ev: EditVector): string {
    return ev.join('');
  }
  function isClosedUnderAddition(evs: EditVector[]): boolean {
    const keySet = new Set(evs.map(evKey));
    for (const a of evs) {
      for (const b of evs) {
        const sum = addEVs(a, b);
        if (!keySet.has(evKey(sum))) return false;
      }
    }
    return true;
  }

  const closedUnderAdditionCount = reachableSets.filter(isClosedUnderAddition).length;

  // Distinct reachable sets.
  const setKeys = new Set(reachableSets.map((evs) => evs.map(evKey).sort().join('|')));
  const distinctReachableSetCount = setKeys.size;

  // Distribution by cardinality.
  const distributionByCardinality: Record<number, number> = {};
  for (const evs of reachableSets) {
    distributionByCardinality[evs.length] =
      (distributionByCardinality[evs.length] ?? 0) + 1;
  }

  // All linear subspaces of F₂³, counted by dimension.
  // A linear subspace of F₂³:
  //   dim 0: {0}                    — 1 subspace
  //   dim 1: span of each nonzero   — 7 subspaces (each has 2 elements)
  //   dim 2: orthogonal complement of each nonzero — 7 subspaces (each has 4 elements)
  //   dim 3: entire F₂³             — 1 subspace
  //   Total: 16 subspaces
  //
  // We enumerate them explicitly.
  const allVecs = allF2Vecs(3);
  const allLinearSubspaces: Array<string[]> = [];

  function isClosed(vecs: Array<import('./profiles.js').F2Vec>): boolean {
    const keySet = new Set(vecs.map(vecStr));
    for (const a of vecs) {
      for (const b of vecs) {
        const sum = xorVec(a, b);
        if (!keySet.has(vecStr(sum))) return false;
      }
    }
    return true;
  }

  // Enumerate all subsets of F₂³ that are linear subspaces (closed under addition,
  // contain zero).  Each entry is the sorted list of vector-key strings in the subspace.
  for (let mask = 1; mask < (1 << 8); mask++) {
    const subset = allVecs.filter((_, i) => (mask >> i) & 1);
    if (!subset.some((v) => vecStr(v) === '000')) continue; // must contain zero
    if (isClosed(subset)) {
      const vectors = subset.map(vecStr).sort();
      const key = vectors.join('|');
      if (!allLinearSubspaces.some((s) => s.join('|') === key)) {
        allLinearSubspaces.push(vectors);
      }
    }
  }

  // Count by dimension: derived from the enumerated allLinearSubspaces above.
  // Dimension of a subspace = log2(number of vectors in the subspace).
  const linearSubspacesOfAmbientByDimension: Record<number, number> = {};
  for (const subspaceVectors of allLinearSubspaces) {
    const dim = Math.log2(subspaceVectors.length);
    if (Number.isInteger(dim)) {
      linearSubspacesOfAmbientByDimension[dim] =
        (linearSubspacesOfAmbientByDimension[dim] ?? 0) + 1;
    }
  }

  // Reachable sets by dimension (codon counts: 1→0, 2→1, 4→2, 8→3).
  const reachableSetsByDimension: Record<number, number> = {};
  for (const evs of reachableSets) {
    const dim = Math.log2(evs.length);
    if (Number.isInteger(dim)) {
      reachableSetsByDimension[dim] = (reachableSetsByDimension[dim] ?? 0) + 1;
    }
  }

  // Distinct reachable subspaces by dimension.
  // For each of the `distinctReachableSetCount` distinct reachable sets,
  // count how many fall in each dimension class.
  const distinctReachableSubspacesByDimension: Record<number, number> = {};
  const seenSetKeys = new Set<string>();
  for (const evs of reachableSets) {
    const key = evs.map(evKey).sort().join('|');
    if (!seenSetKeys.has(key)) {
      seenSetKeys.add(key);
      const dim = Math.log2(evs.length);
      if (Number.isInteger(dim)) {
        distinctReachableSubspacesByDimension[dim] =
          (distinctReachableSubspacesByDimension[dim] ?? 0) + 1;
      }
    }
  }

  // How many of the 7 nonzero edit vectors occur in at least one codon's
  // reachable set?  (Distinct nonzero vectors that appear as edit vectors.)
  const allEditVecsFlat = new Set<string>();
  for (const evs of reachableSets) {
    for (const ev of evs) {
      if (ev.some((b) => b !== 0)) {
        allEditVecsFlat.add(ev.join(''));
      }
    }
  }

  return {
    closedUnderAdditionCount,
    distinctReachableSetCount,
    distributionByCardinality,
    linearSubspacesOfAmbientByDimension,
    reachableSetsByDimension,
    distinctReachableSubspacesByDimension,
    nonzeroVectorsOccurringAsEditVector: allEditVecsFlat.size,
    nonzeroVectorsTotal: allVecs.filter((v) => v.some((b) => b !== 0)).length,
  };
}

// ──────────────────────────────────────────────────────────────────────────────
// Check 11 — Ambient symmetry
// ──────────────────────────────────────────────────────────────────────────────

export interface Check11Result {
  totalInvertibleMaps: number;
  mapsPreservingReachableSets: number;
  preservingMapList: string[][];
}

export function runCheck11(cfg: CheckConfig = DEFAULT_CONFIG): Check11Result {
  const codons = allCodons();

  // Compute the family of reachable sets as sets of edit-vector keys.
  const reachableSetFamily: Set<string>[] = codons.map((c) => {
    const admissible = allEditVectors().filter((ev) => isAdmissibleEV(c, ev));
    return new Set(admissible.map((ev) => ev.join('')));
  });

  function familyKey(fam: Set<string>[]): string {
    return fam.map((s) => [...s].sort().join(',')).sort().join('|');
  }
  const originalFamilyKey = familyKey(reachableSetFamily);

  // Enumerate all 168 invertible 3×3 matrices over F₂.
  const glMaps = enumerateGL3F2();
  const totalInvertibleMaps = glMaps.length;

  // For each linear map M (as a 3×3 matrix over F₂), transform each edit
  // vector in the family by M, and check whether the resulting family equals
  // the original.
  const preservingMaps: number[][][] = [];

  for (const M of glMaps) {
    const transformedFamily: Set<string>[] = reachableSetFamily.map((evSet) => {
      const transformed = new Set<string>();
      for (const evKey of evSet) {
        const ev = evKey.split('').map(Number) as [number, number, number];
        const mev = matVecMul(M, ev);
        transformed.add(mev.join(''));
      }
      return transformed;
    });

    // Check: for every codon, its transformed reachable set must be in the family.
    // More precisely: the map on F₂³ induces a bijection on the family.
    let preserves = true;
    for (const tSet of transformedFamily) {
      if (!reachableSetFamily.some((s) => setsEqual(s, tSet))) {
        preserves = false;
        break;
      }
    }
    if (preserves) preservingMaps.push(M);
  }

  const preservingMapList = preservingMaps.map((M) => M.map((row) => row.join('')));

  return {
    totalInvertibleMaps: totalInvertibleMaps,
    mapsPreservingReachableSets: preservingMaps.length,
    preservingMapList,
  };
}

// Generate all invertible 3×3 matrices over F₂ (GL(3,F₂), order 168).
function enumerateGL3F2(): number[][][] {
  const mats: number[][][] = [];
  // Enumerate all 3×3 matrices over F₂ (512 total), keep the invertible ones.
  for (let bits = 0; bits < 512; bits++) {
    const M: number[][] = [
      [(bits >> 8) & 1, (bits >> 7) & 1, (bits >> 6) & 1],
      [(bits >> 5) & 1, (bits >> 4) & 1, (bits >> 3) & 1],
      [(bits >> 2) & 1, (bits >> 1) & 1, bits & 1],
    ];
    if (det3F2(M) === 1) mats.push(M);
  }
  return mats;
}

// Determinant of a 3×3 matrix over F₂.
function det3F2(M: number[][]): number {
  const r = M[0]!;
  const [[a, b, c], [d, e, f], [g, h, i]] = M as [[number,number,number],[number,number,number],[number,number,number]];
  const det =
    (a * ((e * i ^ f * h))) ^
    (b * ((d * i ^ f * g))) ^
    (c * ((d * h ^ e * g)));
  return det & 1;
}

// Multiply a 3×3 F₂ matrix by a 3-vector over F₂.
function matVecMul(M: number[][], v: [number, number, number]): [number, number, number] {
  return [
    ((M[0]![0]! * v[0]) ^ (M[0]![1]! * v[1]) ^ (M[0]![2]! * v[2])) & 1,
    ((M[1]![0]! * v[0]) ^ (M[1]![1]! * v[1]) ^ (M[1]![2]! * v[2])) & 1,
    ((M[2]![0]! * v[0]) ^ (M[2]![1]! * v[1]) ^ (M[2]![2]! * v[2])) & 1,
  ] as [number, number, number];
}

function setsEqual(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const v of a) if (!b.has(v)) return false;
  return true;
}
