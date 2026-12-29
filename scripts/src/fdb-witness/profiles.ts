/**
 * profiles.ts
 *
 * Profile maps πR, πS, πM : B → F₂ and their extensions to codon space C = B³.
 *
 * Background (manuscript §Results "Codon space is a 3-net"):
 *
 *   Once an origin base b₀ is fixed, each of the three subgroups of order 2
 *   in the Klein group defines a bit:
 *     R-bit: ring class relative to b₀  (0 = same, 1 = different)
 *     S-bit: H-bond count relative to b₀
 *     M-bit: WC-face relative to b₀
 *
 *   The profile of a base b is the triple (R(b), S(b), M(b)) ∈ F₂³.
 *   The profile of a codon [b₁,b₂,b₃] under map d is the F₂³-vector
 *   (d(b₁), d(b₂), d(b₃)).
 *
 *   Algebraic note: R⊕S⊕M = 0 in F₂ for every base (the three bits are
 *   linearly dependent over F₂).  This is a non-trivial fact about the
 *   biochemistry, not an identity built into the code.
 *
 *   CRITICAL INDEPENDENCE NOTE:
 *   Mbit is derived from the wcFace chemical property of the base — an
 *   independently observable substituent (exocyclic amino vs. keto group at
 *   the Watson–Crick face; Saenger 1984 §6).  It is NOT computed as Rbit⊕Sbit
 *   even though those two expressions happen to agree on the four RNA bases.
 *   Defining M = R⊕S would make "R⊕S⊕M = 0" true by construction and would
 *   deprive Checks 10, 13, and 15 of sensitivity to corruptions of the wcFace
 *   property (e.g. Corruption 9 would produce no diff — a defective test).
 *   See the parallel note for τw in relations.ts.
 *
 * The profile maps are origin-dependent: the same codon has different profiles
 * for different choices of b₀.  This file parameterises everything by origin.
 *
 * Corruption 4 (excludePosition): one codon position is excluded from the
 * profile computation.  This shortens each profile to two bits, breaking
 * properties such as simple transitivity and transversality.
 */

import { type Base, type BaseSymbol, BASES, getBase } from './bases.js';

/** A single F₂ bit. */
export type Bit = 0 | 1;

/** A vector in F₂³ (or F₂² under mutation). Represented as a Bit array. */
export type F2Vec = Bit[];

/** Which codon positions (0-indexed) to include in profiles.
 *  Default: all three.  Corruption 4 removes one. */
export type PositionSet = [number, ...number[]];

export const ALL_POSITIONS: PositionSet = [0, 1, 2];

export function makePositionSet(excludePosition?: 0 | 1 | 2): PositionSet {
  if (excludePosition === undefined) return ALL_POSITIONS;
  const positions = [0, 1, 2].filter((p) => p !== excludePosition) as [number, number];
  return positions;
}

// ──────────────────────────────────────────────────────────────────────────────
// Base-level bit functions (origin-relative)
// ──────────────────────────────────────────────────────────────────────────────

export function Rbit(b: Base, origin: Base): Bit {
  return b.ringClass === origin.ringClass ? 0 : 1;
}

export function Sbit(b: Base, origin: Base): Bit {
  return b.hBonds === origin.hBonds ? 0 : 1;
}

// M is read from the independently assigned wcFace property.
// It is NOT computed as Rbit(b,origin) ^ Sbit(b,origin).
// See the CRITICAL INDEPENDENCE NOTE in the file header.
export function Mbit(b: Base, origin: Base): Bit {
  return b.wcFace === origin.wcFace ? 0 : 1;
}

/** The full profile of a base: [R, S, M] relative to origin.
 *  (All three bits, regardless of position exclusion.) */
export function baseProfile(b: Base, origin: Base): [Bit, Bit, Bit] {
  return [Rbit(b, origin), Sbit(b, origin), Mbit(b, origin)];
}

// ──────────────────────────────────────────────────────────────────────────────
// Codon-level profile maps
// ──────────────────────────────────────────────────────────────────────────────

export type ProfileName = 'R' | 'S' | 'M';

/** Compute the d-profile of a codon over the given positions.
 *  Returns an F₂-vector of length positions.length. */
export function codonProfile(
  codon: readonly [Base, Base, Base],
  profileName: ProfileName,
  origin: Base,
  positions: PositionSet = ALL_POSITIONS,
): F2Vec {
  const bitFn = profileName === 'R' ? Rbit : profileName === 'S' ? Sbit : Mbit;
  return positions.map((pos) => bitFn(codon[pos]!, origin));
}

/** All three profile vectors for a codon. */
export function allProfiles(
  codon: readonly [Base, Base, Base],
  origin: Base,
  positions: PositionSet = ALL_POSITIONS,
): { R: F2Vec; S: F2Vec; M: F2Vec } {
  return {
    R: codonProfile(codon, 'R', origin, positions),
    S: codonProfile(codon, 'S', origin, positions),
    M: codonProfile(codon, 'M', origin, positions),
  };
}

// ──────────────────────────────────────────────────────────────────────────────
// F₂-vector utilities
// ──────────────────────────────────────────────────────────────────────────────

/** Component-wise XOR of two same-length F₂ vectors. */
export function xorVec(a: F2Vec, b: F2Vec): F2Vec {
  if (a.length !== b.length) throw new Error('xorVec: length mismatch');
  return a.map((bit, i) => (bit ^ b[i]!) as Bit);
}

/** Component-wise OR (join) of two same-length F₂ vectors. */
export function orVec(a: F2Vec, b: F2Vec): F2Vec {
  if (a.length !== b.length) throw new Error('orVec: length mismatch');
  return a.map((bit, i) => ((bit | b[i]!) as Bit));
}

/** Component-wise AND NOT (meet w/ complement): a_i & (1 ⊕ b_i).
 *  Used for the M-profile meet form πM(x) ∧ ¬E. */
export function andNotVec(a: F2Vec, b: F2Vec): F2Vec {
  if (a.length !== b.length) throw new Error('andNotVec: length mismatch');
  return a.map((bit, i) => ((bit & (1 ^ b[i]!)) as Bit));
}

/** Whether two F₂ vectors are equal. */
export function vecEqual(a: F2Vec, b: F2Vec): boolean {
  if (a.length !== b.length) return false;
  return a.every((bit, i) => bit === b[i]);
}

/** Format an F₂ vector as a binary string, e.g. "010". */
export function vecStr(v: F2Vec): string {
  return v.map(String).join('');
}

/** The zero vector of length n. */
export function zeroVec(n: number): F2Vec {
  return Array<Bit>(n).fill(0);
}

/** All 2^n vectors in F₂ⁿ, in lexicographic order. */
export function allF2Vecs(n: number): F2Vec[] {
  const count = 1 << n;
  const result: F2Vec[] = [];
  for (let i = 0; i < count; i++) {
    const v: Bit[] = [];
    for (let bit = n - 1; bit >= 0; bit--) {
      v.push(((i >> bit) & 1) as Bit);
    }
    result.push(v);
  }
  return result;
}

/** Hamming weight (number of 1 bits) of an F₂ vector. */
export function vecWeight(v: F2Vec): number {
  return v.reduce((s, b) => s + b, 0);
}

// ──────────────────────────────────────────────────────────────────────────────
// Encode / decode an F₂ vector as an integer index
// ──────────────────────────────────────────────────────────────────────────────

export function vecToIndex(v: F2Vec): number {
  return v.reduce((acc, bit) => (acc << 1) | bit, 0);
}

export function indexToVec(idx: number, n: number): F2Vec {
  const v: Bit[] = [];
  for (let bit = n - 1; bit >= 0; bit--) {
    v.push(((idx >> bit) & 1) as Bit);
  }
  return v;
}
