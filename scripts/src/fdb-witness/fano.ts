/**
 * fano.ts
 *
 * Checks 13–15 of the fdb-witness program.
 *
 * CHK_13 — Exhaustive classification of fixed-point-free involutions on B
 * CHK_14 — Selected projective frame, frame stabilizer, and reachability chain
 * CHK_15 — Frame diagonal
 *
 * These checks study the Fano-plane / F₂³ structure: fixed-point-free
 * involutions on the four-base alphabet, the projective frame
 * F = {100, 010, 001, 111}, its frame stabilizer and point-stabilizer,
 * and the relationship to the reachability-preserving matrix set from
 * Check 11.  Check 15 examines the "frame diagonal" D = {000,110,101,011}.
 *
 * Per WITNESS_SPEC: no verdicts; raw counts, sets, and equalities only.
 * Do not import or read FDBLean.  Do not hardcode expected answers.
 */

import {
  BASES,
  type Base,
  type BaseSymbol,
  type RingClass,
  type HBondCount,
  type WCFace,
} from './bases.js';
import type { CheckConfig, FanoConfig } from './checks.js';

// ── Re-export FanoConfig so callers only need one import ─────────────────────
export type { FanoConfig } from './checks.js';

// ── Shared 3-bit / 3×3 matrix types ─────────────────────────────────────────

export type Bit3 = [0 | 1, 0 | 1, 0 | 1];

// ── Internal matrix utilities ────────────────────────────────────────────────

function matVecMul(M: number[][], v: Bit3): Bit3 {
  return [
    ((M[0]![0]! * v[0]) ^ (M[0]![1]! * v[1]) ^ (M[0]![2]! * v[2])) & 1,
    ((M[1]![0]! * v[0]) ^ (M[1]![1]! * v[1]) ^ (M[1]![2]! * v[2])) & 1,
    ((M[2]![0]! * v[0]) ^ (M[2]![1]! * v[1]) ^ (M[2]![2]! * v[2])) & 1,
  ] as Bit3;
}

function det3F2(M: number[][]): number {
  const [[a, b, c], [d, e, f], [g, h, i]] = M as [
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ];
  return (
    ((a * ((e * i) ^ (f * h))) ^
      (b * ((d * i) ^ (f * g))) ^
      (c * ((d * h) ^ (e * g)))) &
    1
  );
}

/** Enumerate all 168 invertible 3×3 matrices over F₂ in deterministic order. */
function enumerateGL3F2(): number[][][] {
  const mats: number[][][] = [];
  for (let bits = 0; bits < 512; bits++) {
    const M = [
      [(bits >> 8) & 1, (bits >> 7) & 1, (bits >> 6) & 1],
      [(bits >> 5) & 1, (bits >> 4) & 1, (bits >> 3) & 1],
      [(bits >> 2) & 1, (bits >> 1) & 1, bits & 1],
    ];
    if (det3F2(M) === 1) mats.push(M);
  }
  return mats;
}

function matKey(M: number[][]): string {
  return M.map((r) => r.join('')).join('|');
}

function vec3Key(v: Bit3 | number[]): string {
  return (v as number[]).join('');
}

function vec3Eq(a: Bit3, b: Bit3): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

function vec3Xor(a: Bit3, b: Bit3): Bit3 {
  return [((a[0] ^ b[0]) & 1) as 0 | 1, ((a[1] ^ b[1]) & 1) as 0 | 1, ((a[2] ^ b[2]) & 1) as 0 | 1];
}

// ── Effective-bases helper (applies basePropertyOverride if present) ──────────

function effectiveBases(fano?: FanoConfig): readonly Base[] {
  if (!fano?.basePropertyOverride) return BASES;
  const { symbol, property } = fano.basePropertyOverride;
  return BASES.map((b): Base => {
    if (b.symbol !== symbol) return b;
    switch (property) {
      case 'ringClass':
        return { ...b, ringClass: (b.ringClass === 'purine' ? 'pyrimidine' : 'purine') as RingClass };
      case 'hBonds':
        return { ...b, hBonds: (b.hBonds === 2 ? 3 : 2) as HBondCount };
      case 'wcFace':
        return { ...b, wcFace: (b.wcFace === 'amino' ? 'keto' : 'amino') as WCFace };
    }
  });
}

// ── Coordinate-subspace builder ───────────────────────────────────────────────

/**
 * Build the eight coordinate subspaces of F₂³ (one per non-empty subset of
 * {e₁,e₂,e₃} plus the zero subspace).  Indexed 0–7 by subset bitmask of
 * {e₁,e₂,e₃}: bit 0 = e₁=[1,0,0], bit 1 = e₂=[0,1,0], bit 2 = e₃=[0,0,1].
 *
 * Each entry is a sorted list of vector key strings (e.g. "000", "100", …).
 * The optional coordSubspaceOverride replaces one entry wholesale.
 */
function buildCoordinateSubspaces(fano?: FanoConfig): string[][] {
  const e1: Bit3 = [1, 0, 0];
  const e2: Bit3 = [0, 1, 0];
  const e3: Bit3 = [0, 0, 1];
  const basisVecs = [e1, e2, e3];

  const subspaces: string[][] = [];
  for (let mask = 0; mask < 8; mask++) {
    const generators: Bit3[] = basisVecs.filter((_, i) => (mask >> i) & 1);
    // Span: start from {000}, close under XOR with each generator.
    const span = new Set<string>(['000']);
    let changed = true;
    while (changed) {
      changed = false;
      const current = [...span];
      for (const key of current) {
        const a: Bit3 = key.split('').map(Number) as unknown as Bit3;
        for (const g of generators) {
          const nk = vec3Key(vec3Xor(a, g));
          if (!span.has(nk)) {
            span.add(nk);
            changed = true;
          }
        }
      }
    }

    let vectors = [...span].sort();
    // Apply override if requested for this subspace index.
    if (fano?.coordSubspaceOverride?.subspaceIndex === mask) {
      vectors = fano.coordSubspaceOverride.vectors.slice().sort();
    }
    subspaces.push(vectors);
  }
  return subspaces;
}

// ═══════════════════════════════════════════════════════════════════════════════
// Check 13 — Exhaustive classification of fixed-point-free involutions
// ═══════════════════════════════════════════════════════════════════════════════

export interface Check13Result {
  /** Total functions f:B→B enumerated (4^4 = 256). */
  functionCount: number;
  /** Number of those functions that are involutions (f∘f = id). */
  involutionCount: number;
  /** Number of involutions with no fixed point (f(b) ≠ b for all b). */
  fixedPointFreeInvolutionCount: number;
  /**
   * Explicit mapping table of every fixed-point-free involution.
   * Sorted lexicographically by A-image then C-image then G-image then U-image.
   */
  fixedPointFreeInvolutions: Array<{ A: string; C: string; G: string; U: string }>;
  /**
   * The current (possibly mutated) mapping tables of the three independently-
   * derived named relations τc, τt, τw.
   */
  namedRelationTables: Array<{
    name: string;
    graph: { A: string; C: string; G: string; U: string };
  }>;
  /**
   * Whether the set of fixed-point-free involution tables equals exactly
   * the set of tables for {τc, τt, τw} (full table comparison, not count).
   */
  matchesNamedRelations: boolean;
  /** Whether any fourth fpf involution exists beyond the named three. */
  hasFourthFixedPointFreeInvolution: boolean;
}

export function runCheck13(cfg: CheckConfig = { relations: {}, recoding: {} }): Check13Result {
  const symbols: BaseSymbol[] = ['A', 'C', 'G', 'U'];
  const n = 4; // |B|

  // ── Step 1: enumerate all 4^4 = 256 functions f:B→B ─────────────────────
  let involutionCount = 0;
  const fpfInvolutions: Array<{ A: string; C: string; G: string; U: string }> = [];

  for (let bits = 0; bits < n * n * n * n; bits++) {
    // Decode (A_img, C_img, G_img, U_img) from base-4 encoding.
    const fA = symbols[(bits >> 6) & 3]!;
    const fC = symbols[(bits >> 4) & 3]!;
    const fG = symbols[(bits >> 2) & 3]!;
    const fU = symbols[bits & 3]!;

    const fMap: Record<BaseSymbol, BaseSymbol> = { A: fA, C: fC, G: fG, U: fU };

    // Involution: f(f(b)) = b for every b.
    const isInvolution =
      fMap[fMap.A] === 'A' &&
      fMap[fMap.C] === 'C' &&
      fMap[fMap.G] === 'G' &&
      fMap[fMap.U] === 'U';

    if (isInvolution) involutionCount++;

    // Fixed-point-free: f(b) ≠ b for every b.
    const isFixedPointFree = fMap.A !== 'A' && fMap.C !== 'C' && fMap.G !== 'G' && fMap.U !== 'U';

    if (isInvolution && isFixedPointFree) {
      fpfInvolutions.push({ A: fA, C: fC, G: fG, U: fU });
    }
  }

  // Fpf involutions are enumerated in lexicographic order by bits, which
  // already gives a deterministic canonical ordering.

  // ── Step 2: derive named relations from effective base properties ─────────
  //
  // We re-derive τc, τt, τw from first principles using the effective bases
  // (which may have a chemical-property override applied).  We also respect
  // any explicit relationValueOverride in cfg.relations.
  //
  // This derivation is INDEPENDENT of the one in relations.ts; comparing the
  // two is the content of Check 13.

  const effBases = effectiveBases(cfg.fano);

  function derivedτc(sym: BaseSymbol): BaseSymbol {
    const b = effBases.find((x) => x.symbol === sym)!;
    const partner = effBases.find(
      (x) => x.ringClass !== b.ringClass && x.hBonds === b.hBonds,
    );
    return partner?.symbol ?? sym; // no partner ⇒ identity (reports the breakdown)
  }

  function derivedτt(sym: BaseSymbol): BaseSymbol {
    const b = effBases.find((x) => x.symbol === sym)!;
    if (cfg.relations.transitionSwapsRingClass) {
      // Corrupted: map to base with OPPOSITE ring class and same wcFace.
      const partner = effBases.find(
        (x) => x.ringClass !== b.ringClass && x.wcFace === b.wcFace,
      );
      return partner?.symbol ?? sym;
    }
    const partner = effBases.find(
      (x) => x.ringClass === b.ringClass && x.symbol !== sym,
    );
    return partner?.symbol ?? sym;
  }

  function derivedτw(sym: BaseSymbol): BaseSymbol {
    const b = effBases.find((x) => x.symbol === sym)!;
    const partner = effBases.find(
      (x) => x.wcFace === b.wcFace && x.symbol !== sym,
    );
    return partner?.symbol ?? sym;
  }

  // Apply explicit per-image override on top of derived values.
  function withOverride(
    name: 'τc' | 'τt' | 'τw',
    sym: BaseSymbol,
    derived: (s: BaseSymbol) => BaseSymbol,
  ): BaseSymbol {
    const ov = cfg.relations.relationValueOverride;
    if (ov?.relation === name && ov.inputSymbol === sym) return ov.outputSymbol;
    return derived(sym);
  }

  const namedRelationTables = [
    {
      name: 'τc',
      graph: {
        A: withOverride('τc', 'A', derivedτc),
        C: withOverride('τc', 'C', derivedτc),
        G: withOverride('τc', 'G', derivedτc),
        U: withOverride('τc', 'U', derivedτc),
      },
    },
    {
      name: 'τt',
      graph: {
        A: withOverride('τt', 'A', derivedτt),
        C: withOverride('τt', 'C', derivedτt),
        G: withOverride('τt', 'G', derivedτt),
        U: withOverride('τt', 'U', derivedτt),
      },
    },
    {
      name: 'τw',
      graph: {
        A: withOverride('τw', 'A', derivedτw),
        C: withOverride('τw', 'C', derivedτw),
        G: withOverride('τw', 'G', derivedτw),
        U: withOverride('τw', 'U', derivedτw),
      },
    },
  ];

  // ── Step 3: compare sets (full table comparison, not cardinality) ─────────

  function tableKey(t: { A: string; C: string; G: string; U: string }): string {
    return `A:${t.A},C:${t.C},G:${t.G},U:${t.U}`;
  }

  const fpfKeys = new Set(fpfInvolutions.map(tableKey));
  const namedKeys = new Set(namedRelationTables.map((r) => tableKey(r.graph)));
  const matchesNamedRelations =
    fpfKeys.size === namedKeys.size && [...fpfKeys].every((k) => namedKeys.has(k));

  return {
    functionCount: 256,
    involutionCount,
    fixedPointFreeInvolutionCount: fpfInvolutions.length,
    fixedPointFreeInvolutions: fpfInvolutions,
    namedRelationTables,
    matchesNamedRelations,
    hasFourthFixedPointFreeInvolution: fpfInvolutions.length > 3,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// Check 14 — Selected projective frame + reachability chain
// ═══════════════════════════════════════════════════════════════════════════════

export interface Check14Result {
  /** Total 3×3 Boolean matrices (2^9 = 512). */
  booleanMatrixCount: number;
  /** Invertible ones (|GL(3,F₂)| = 168). */
  invertibleMatrixCount: number;
  /**
   * The selected frame F (possibly with overrides applied).
   * Standard: {100, 010, 001, 111}.
   */
  frame: string[];
  /** The distinguished frame point (standard: 111). */
  distinguishedPoint: string;
  /**
   * Frame stabilizer: invertible matrices preserving F setwise.
   * Matrices given as rows of the 3×3 matrix.
   */
  frameStabilizerCount: number;
  frameStabilizerMatrices: string[][];
  /**
   * Point-stabilizer: frame-stabilizer matrices that also fix the
   * distinguished point.
   */
  framePointStabilizerCount: number;
  framePointStabilizerMatrices: string[][];
  /**
   * Reachability-preserving set: invertible matrices that map every
   * coordinate subspace to another coordinate subspace.
   * Independently constructed (does not read Check 11 output).
   */
  reachabilityPreservingCount: number;
  reachabilityPreservingMatrices: string[][];
  /**
   * Whether reachabilityPreserving ⊆ frameStabilizer
   * (element-by-element comparison, not just cardinality).
   */
  reachabilityPreservingSubsetOfFrameStabilizer: boolean;
  /**
   * Whether reachabilityPreserving = pointStabilizer as a set of matrices
   * (element-by-element comparison, not just cardinality).
   */
  pointStabilizerEqualsReachabilityPreserving: boolean;
  /**
   * The three cardinalities of the chain
   *   preservingGL ⊆ frameStabilizer ⊆ GL(3,2).
   */
  chain: { preservingGL: number; frameStabilizer: number; GL: number };
  /**
   * The eight coordinate subspaces (as sorted lists of vector keys),
   * for reference and for the frame-diagonal check.
   */
  coordinateSubspaces: string[][];
}

export function runCheck14(cfg: CheckConfig = { relations: {}, recoding: {} }): Check14Result {
  const fano = cfg.fano;

  // ── Selected frame ────────────────────────────────────────────────────────
  // Standard frame: F = {e₁, e₂, e₃, s} = {100, 010, 001, 111}.
  const standardFrame: Bit3[] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 1, 1],
  ];

  // Distinguished point (standard: s = 111).
  const distinguishedPoint: Bit3 = fano?.distinguishedPointOverride ?? [1, 1, 1];

  // Apply per-member and distinguished-point overrides.
  const frame: Bit3[] = standardFrame.map((v, i) => {
    if (fano?.frameMemberOverride?.index === i) return fano.frameMemberOverride.vector;
    if (i === 3 && fano?.distinguishedPointOverride && !(fano?.frameMemberOverride?.index === 3)) {
      return distinguishedPoint;
    }
    return v;
  });

  const frameKeySet = new Set(frame.map(vec3Key));

  // ── GL(3,F₂) ─────────────────────────────────────────────────────────────
  const glMaps = enumerateGL3F2();
  const booleanMatrixCount = 512;
  const invertibleMatrixCount = glMaps.length; // 168

  // ── Frame stabilizer: maps preserving F setwise ───────────────────────────
  const frameStabilizerMaps = glMaps.filter((M) =>
    frame.every((v) => frameKeySet.has(vec3Key(matVecMul(M, v)))),
  );

  // ── Point-stabilizer: frame stabilizer maps fixing distinguishedPoint ─────
  const pointStabilizerMaps = frameStabilizerMaps.filter((M) =>
    vec3Eq(matVecMul(M, distinguishedPoint), distinguishedPoint),
  );

  // ── Coordinate subspaces ──────────────────────────────────────────────────
  const coordSubspaces = buildCoordinateSubspaces(fano);

  // ── Reachability-preserving: maps sending every coord subspace to a coord subspace ──
  const reachabilityPreservingMaps = glMaps.filter((M) =>
    coordSubspaces.every((subspace) => {
      // Transform the subspace by M.
      const transformed = new Set(
        subspace.map((vKey) => {
          const v: Bit3 = vKey.split('').map(Number) as unknown as Bit3;
          return vec3Key(matVecMul(M, v));
        }),
      );
      // Check membership in the coordinate-subspace family.
      return coordSubspaces.some((cs) => {
        const csSet = new Set(cs);
        return (
          transformed.size === csSet.size &&
          [...transformed].every((k) => csSet.has(k))
        );
      });
    }),
  );

  // ── Set-equality checks (element-by-element) ──────────────────────────────
  const fsKeySet = new Set(frameStabilizerMaps.map(matKey));
  const rpSubsetOfFS = reachabilityPreservingMaps.every((M) => fsKeySet.has(matKey(M)));

  const psKeySet = new Set(pointStabilizerMaps.map(matKey));
  const rpKeySet = new Set(reachabilityPreservingMaps.map(matKey));
  const pointStabilizerEqualsReachabilityPreserving =
    psKeySet.size === rpKeySet.size && [...psKeySet].every((k) => rpKeySet.has(k));

  return {
    booleanMatrixCount,
    invertibleMatrixCount,
    frame: frame.map(vec3Key),
    distinguishedPoint: vec3Key(distinguishedPoint),
    frameStabilizerCount: frameStabilizerMaps.length,
    frameStabilizerMatrices: frameStabilizerMaps.map((M) => M.map((r) => r.join(''))),
    framePointStabilizerCount: pointStabilizerMaps.length,
    framePointStabilizerMatrices: pointStabilizerMaps.map((M) => M.map((r) => r.join(''))),
    reachabilityPreservingCount: reachabilityPreservingMaps.length,
    reachabilityPreservingMatrices: reachabilityPreservingMaps.map((M) => M.map((r) => r.join(''))),
    reachabilityPreservingSubsetOfFrameStabilizer: rpSubsetOfFS,
    pointStabilizerEqualsReachabilityPreserving,
    chain: {
      preservingGL: reachabilityPreservingMaps.length,
      frameStabilizer: frameStabilizerMaps.length,
      GL: invertibleMatrixCount,
    },
    coordinateSubspaces: coordSubspaces,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// Check 15 — Frame diagonal
// ═══════════════════════════════════════════════════════════════════════════════

export interface Check15Result {
  /** The three diagonal vectors [d12, d13, d23] (possibly with override). */
  diagonalVectors: string[];
  /** D = {000, d12, d13, d23} as a sorted list of vector keys. */
  diagonalSet: string[];
  /** d12 + d13 + d23 in F₂ (component-wise XOR). */
  diagonalSum: string;
  diagonalSumIsZero: boolean;
  diagonalSetCardinality: number;
  /** Whether D is closed under component-wise XOR (F₂ addition). */
  diagonalIsClosedUnderAddition: boolean;
  /** Whether D is a linear subspace (contains 000 and closed under addition). */
  diagonalIsSubspace: boolean;
  /**
   * Whether D is one of the seven 2-dim subspaces (projective lines) of F₂³.
   * Equivalent to: D is a linear subspace of size 4.
   */
  diagonalIsLine: boolean;
  /** Whether D is one of the three 2-dim COORDINATE subspaces. */
  diagonalIsCoordinate: boolean;
  /**
   * Whether D appears in the edit-reachable subspace family.
   * The reachable family consists exactly of the 8 coordinate subspaces
   * (dim 0, 1, 2, 3), so D is reachable iff it is a coordinate subspace.
   */
  diagonalIsReachable: boolean;
  /**
   * Whether D is a "missed line": a 2-dim subspace that is not a coordinate
   * subspace (= not in the reachable family).
   */
  diagonalIsMissedLine: boolean;
  /** All seven 2-dim subspaces (projective lines) of F₂³, for reference. */
  allProjectiveLines: string[][];
}

export function runCheck15(cfg: CheckConfig = { relations: {}, recoding: {} }): Check15Result {
  const fano = cfg.fano;

  // ── Diagonal vectors ──────────────────────────────────────────────────────
  // Standard: d₁₂ = e₁+e₂ = 110, d₁₃ = e₁+e₃ = 101, d₂₃ = e₂+e₃ = 011.
  const standard: Bit3[] = [
    [1, 1, 0], // d12
    [1, 0, 1], // d13
    [0, 1, 1], // d23
  ];

  const diagonalVectors: Bit3[] = standard.map((v, i) =>
    fano?.diagonalOverride?.index === i ? fano.diagonalOverride.vector : v,
  );

  const [d12, d13, d23] = diagonalVectors as [Bit3, Bit3, Bit3];

  // D = {000, d12, d13, d23}
  const zero: Bit3 = [0, 0, 0];
  const D: Bit3[] = [zero, d12, d13, d23];
  const DKeys = D.map(vec3Key);
  const DSet = new Set(DKeys);

  // d12 + d13 + d23 in F₂
  const diagonalSum = vec3Xor(vec3Xor(d12, d13), d23);
  const diagonalSumIsZero = vec3Eq(diagonalSum, [0, 0, 0]);

  // Closure under XOR
  const diagonalIsClosedUnderAddition = D.every((a) =>
    D.every((b) => DSet.has(vec3Key(vec3Xor(a, b)))),
  );

  // Subspace: contains 000 AND closed under addition
  const diagonalIsSubspace = DSet.has('000') && diagonalIsClosedUnderAddition;

  // ── Enumerate all 2-dim subspaces of F₂³ (projective lines) ──────────────
  // A 2-dim subspace has exactly 4 elements including 000.
  const allVecs: Bit3[] = [];
  for (let i = 0; i < 8; i++) {
    allVecs.push([((i >> 2) & 1) as 0 | 1, ((i >> 1) & 1) as 0 | 1, (i & 1) as 0 | 1]);
  }

  function isClosed(vecs: Bit3[]): boolean {
    const ks = new Set(vecs.map(vec3Key));
    return vecs.every((a) => vecs.every((b) => ks.has(vec3Key(vec3Xor(a, b)))));
  }

  const allProjectiveLines: string[][] = [];
  // Enumerate all size-4 subsets of F₂³ that include 000 and are closed.
  for (let mask = 0; mask < 1 << 8; mask++) {
    const subset = allVecs.filter((_, i) => (mask >> i) & 1);
    if (subset.length !== 4) continue;
    if (!subset.some((v) => vec3Eq(v, zero))) continue;
    if (!isClosed(subset)) continue;
    const key = subset.map(vec3Key).sort().join('|');
    if (!allProjectiveLines.some((l) => l.join('|') === key)) {
      allProjectiveLines.push(subset.map(vec3Key).sort());
    }
  }

  // ── Coordinate subspaces (2-dim) ──────────────────────────────────────────
  const coordSubspaces = buildCoordinateSubspaces(undefined); // no diagonal override
  const coordLines = coordSubspaces
    .filter((cs) => cs.length === 4)
    .map((cs) => new Set(cs));

  // ── Classification of D ───────────────────────────────────────────────────
  const dSortedKey = DKeys.slice().sort().join('|');
  const diagonalIsLine = allProjectiveLines.some(
    (l) => l.join('|') === dSortedKey,
  );
  const diagonalIsCoordinate = coordLines.some(
    (cs) => cs.size === DSet.size && [...DSet].every((k) => cs.has(k)),
  );
  const diagonalIsReachable = diagonalIsCoordinate; // reachable ⟺ is a coord subspace
  const diagonalIsMissedLine = diagonalIsLine && !diagonalIsCoordinate;

  return {
    diagonalVectors: diagonalVectors.map(vec3Key),
    diagonalSet: DKeys.slice().sort(),
    diagonalSum: vec3Key(diagonalSum),
    diagonalSumIsZero,
    diagonalSetCardinality: DSet.size,
    diagonalIsClosedUnderAddition,
    diagonalIsSubspace,
    diagonalIsLine,
    diagonalIsCoordinate,
    diagonalIsReachable,
    diagonalIsMissedLine,
    allProjectiveLines,
  };
}
