/**
 * codons.ts
 *
 * Codon space C = B³ and the recoding operator ρ.
 *
 * Codon space is a torsor under V₄³ (the cube of the Klein four-group).
 * A codon is an ordered triple of bases; its position indices are 0, 1, 2.
 *
 * The recoding operator ρ : B → B is derived from the deamination chemistries:
 *   Adenosine deamination: A is read as inosine (= G); A → G.
 *   Cytidine deamination:  C is read as U.            C → U.
 *   Neither G nor U is a substrate:                   G → G, U → U.
 *
 * Formal derivation: ρ maps each base to the keto base with the same ring
 * class.  No amino base survives; every base is mapped to its keto congener.
 * This is derived from chemistry, not stated as a lookup.
 *
 * Mutation options:
 *   Corruption 3 (adenosineOnly): restrict ρ to the adenosine channel;
 *     C → C instead of C → U.
 */

import { type Base, type BaseSymbol, BASES } from './bases.js';
import { type RelationConfig } from './relations.js';
import { type PositionSet, ALL_POSITIONS } from './profiles.js';

// ──────────────────────────────────────────────────────────────────────────────
// Codon type
// ──────────────────────────────────────────────────────────────────────────────

export type Codon = readonly [Base, Base, Base];

/** Build every codon in B³ (64 codons). */
export function allCodons(): Codon[] {
  const codons: Codon[] = [];
  for (const b1 of BASES) {
    for (const b2 of BASES) {
      for (const b3 of BASES) {
        codons.push([b1, b2, b3]);
      }
    }
  }
  return codons;
}

/** Format a codon as a three-letter string, e.g. "AUG". */
export function codonStr(c: Codon): string {
  return c[0].symbol + c[1].symbol + c[2].symbol;
}

/** Parse a three-letter codon string into a Codon. */
export function parseCodon(s: string): Codon {
  if (s.length !== 3) throw new Error(`parseCodon: expected 3 chars, got "${s}"`);
  const bases = ['A', 'C', 'G', 'U'] as const;
  function lookup(ch: string): Base {
    const b = BASES.find((x) => x.symbol === ch);
    if (!b) throw new Error(`parseCodon: unknown base "${ch}"`);
    return b;
  }
  return [lookup(s[0]!), lookup(s[1]!), lookup(s[2]!)];
}

// ──────────────────────────────────────────────────────────────────────────────
// Recoding operator ρ
// ──────────────────────────────────────────────────────────────────────────────

export interface RecodingConfig {
  /** Corruption 3: restrict to adenosine channel; C maps to C instead of U. */
  adenosineOnly?: true;
}

/**
 * Apply the recoding operator ρ to a single base.
 *
 * Derivation: ρ maps each base to the (unique) keto base with the same
 * ring class.
 *   - A (purine, amino) → G (purine, keto)
 *   - C (pyrimidine, amino) → U (pyrimidine, keto)
 *   - G (purine, keto) → G  (already keto; no change)
 *   - U (pyrimidine, keto) → U  (already keto; no change)
 *
 * This implements both deamination channels simultaneously.  The amino bases
 * A and C are the only substrates; keto bases are fixed points of ρ.
 *
 * Under corruption 3, the cytidine channel is disabled: C → C.
 */
export function applyρ(b: Base, cfg: RecodingConfig = {}): Base {
  if (b.wcFace === 'keto') {
    // Keto bases are fixed: not substrates for deamination.
    return b;
  }
  // b is amino.  Standard behavior: find the unique keto base with the same ring class.
  if (cfg.adenosineOnly && b.symbol === 'C') {
    // Corruption 3: cytidine channel disabled; C is treated as fixed.
    return b;
  }
  const ketoCongener = BASES.find(
    (other) => other.wcFace === 'keto' && other.ringClass === b.ringClass
  );
  if (!ketoCongener) {
    throw new Error(`applyρ: no keto congener found for ${b.symbol}`);
  }
  return ketoCongener;
}

/**
 * Apply ρ coordinatewise to a codon over the given positions.
 * Positions not in the positionSet are left unchanged.
 */
export function applyρCodon(
  codon: Codon,
  editVector: readonly [number, number, number],
  cfg: RecodingConfig = {},
): Codon {
  const result: [Base, Base, Base] = [codon[0], codon[1], codon[2]];
  for (let i = 0; i < 3; i++) {
    if (editVector[i]) {
      result[i] = applyρ(codon[i]!, cfg);
    }
  }
  return result;
}

// ──────────────────────────────────────────────────────────────────────────────
// Edit vector utilities
// ──────────────────────────────────────────────────────────────────────────────

/**
 * An edit vector is a triple [e₀, e₁, e₂] ∈ {0,1}³ indicating which codon
 * positions are subjected to a recoding event.
 * An edit vector E is admissible for codon c iff every position i with e_i=1
 * carries an amino base (A or C), the only substrates for deamination.
 */
export type EditVector = readonly [0 | 1, 0 | 1, 0 | 1];

/** All eight edit vectors in F₂³. */
export function allEditVectors(): EditVector[] {
  const vecs: EditVector[] = [];
  for (let i = 0; i < 8; i++) {
    vecs.push([
      ((i >> 2) & 1) as 0 | 1,
      ((i >> 1) & 1) as 0 | 1,
      (i & 1) as 0 | 1,
    ]);
  }
  return vecs;
}

/** Whether an edit vector is admissible for a codon.
 *  Position i is editable iff the base at position i is amino (A or C). */
export function isAdmissible(codon: Codon, ev: EditVector): boolean {
  for (let i = 0; i < 3; i++) {
    if (ev[i] === 1 && codon[i]!.wcFace !== 'amino') return false;
  }
  return true;
}

/** All admissible edit vectors for a codon. */
export function admissibleEditVectors(codon: Codon): EditVector[] {
  return allEditVectors().filter((ev) => isAdmissible(codon, ev));
}

/** The "editable support" of a codon: the set of positions carrying amino bases. */
export function editableSupport(codon: Codon): number[] {
  return [0, 1, 2].filter((i) => codon[i]!.wcFace === 'amino');
}

/** Apply an edit vector to a codon: recode each position where ev[i]=1.
 *  The caller is responsible for ensuring admissibility. */
export function applyEdit(codon: Codon, ev: EditVector, cfg: RecodingConfig = {}): Codon {
  const result: [Base, Base, Base] = [...codon] as [Base, Base, Base];
  for (let i = 0; i < 3; i++) {
    if (ev[i] === 1) {
      result[i] = applyρ(codon[i]!, cfg);
    }
  }
  return result;
}

/** Format an edit vector as a binary string. */
export function editVecStr(ev: EditVector): string {
  return ev.join('');
}

/** Count the number of 1 bits in an edit vector. */
export function editVecWeight(ev: EditVector): number {
  return ev[0] + ev[1] + ev[2];
}
