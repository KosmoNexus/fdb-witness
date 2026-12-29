/**
 * relations.ts
 *
 * The three biochemical relations on B = {A, C, G, U}.
 *
 * Per WITNESS_SPEC §3: each relation is CONSTRUCTED from the chemical
 * properties of the bases, not encoded as a lookup table of four values.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Watson–Crick complementation τc
 *   Physical basis: the two antiparallel backbones are held at a fixed
 *   separation (~10.4 Å in B-form DNA, similar in RNA).  A pair of purines is
 *   too wide; a pair of pyrimidines is too narrow; one of each spans the
 *   distance.  Hence ring class must be OPPOSITE.  Donor/acceptor
 *   complementarity at the WC face requires the two partners to present the
 *   same number of hydrogen bonds (donor count on one = acceptor count on
 *   the other for canonical Hoogsteen-face-excluded pairs).  Hence H-bond
 *   count must be the SAME.
 *   Construction: τc(b) is the unique base with ringClass ≠ b.ringClass
 *   and hBonds = b.hBonds.
 *
 * Transition substitution τt
 *   Physical basis: a transition replaces a purine with another purine or a
 *   pyrimidine with another pyrimidine; no ring system is added or removed.
 *   Construction: τt(b) is the unique base ≠ b with ringClass = b.ringClass.
 *
 * Wobble pairing τw
 *   Physical basis: in the G·U wobble pair, two keto groups face each other
 *   via a laterally displaced hydrogen-bond geometry (Crick 1966).  The
 *   wobble pair is formed by two bases sharing the same WC-face substituent
 *   (both keto: G and U; both amino: A and C).
 *   Construction: τw(b) is the unique base ≠ b with wcFace = b.wcFace.
 *
 *   CRITICAL INDEPENDENCE NOTE:
 *   τw is derived solely from the wcFace property.  It is NOT defined as the
 *   composite τc∘τt.  Checking that τw = τc∘τt is a non-trivial theorem
 *   (manuscript Theorem 1).  If wobble were defined as the composite, that
 *   theorem would be true by construction and this program would have checked
 *   nothing.  See WITNESS_SPEC §3 last clause.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { type Base, type BaseSymbol, BASES, assertNever } from './bases.js';

// ──────────────────────────────────────────────────────────────────────────────
// Mutation configuration types
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Governs how the three relations are derived.  In the default
 * (uncorrupted) run every field is undefined.  The mutation harness sets
 * exactly one field per run.
 */
export interface RelationConfig {
  /** Corruption 1: override one value of one relation so it is no longer
   *  an involution.  Specifies the relation, the input base, and the
   *  wrong output base. */
  relationValueOverride?: {
    relation: 'τc' | 'τt' | 'τw';
    inputSymbol: BaseSymbol;
    outputSymbol: BaseSymbol;
  };
  /** Corruption 2: redefine τt to require OPPOSITE ring class instead of
   *  the same ring class (i.e., τt becomes an interclass map). */
  transitionSwapsRingClass?: true;
}

// ──────────────────────────────────────────────────────────────────────────────
// Relation constructors
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Apply Watson–Crick complementation to base b.
 * Returns the unique base with opposite ring class and same H-bond count.
 */
export function applyτc(b: Base, cfg: RelationConfig = {}): Base {
  // Corruption 1: if this input is overridden for τc, return wrong output.
  if (
    cfg.relationValueOverride?.relation === 'τc' &&
    cfg.relationValueOverride.inputSymbol === b.symbol
  ) {
    return getBaseBySymbol(cfg.relationValueOverride.outputSymbol);
  }

  const partner = BASES.find(
    (other) => other.ringClass !== b.ringClass && other.hBonds === b.hBonds
  );
  if (!partner) {
    throw new Error(`applyτc: no Watson–Crick complement found for ${b.symbol}`);
  }
  return partner;
}

/**
 * Apply transition substitution to base b.
 * Normal: returns the unique base ≠ b with the same ring class.
 * Corruption 2 (transitionSwapsRingClass): returns the unique base ≠ b
 *   with the OPPOSITE ring class and the same WC-face.  This destroys the
 *   ring-class-preserving property of τt.
 */
export function applyτt(b: Base, cfg: RelationConfig = {}): Base {
  // Corruption 1 override for τt.
  if (
    cfg.relationValueOverride?.relation === 'τt' &&
    cfg.relationValueOverride.inputSymbol === b.symbol
  ) {
    return getBaseBySymbol(cfg.relationValueOverride.outputSymbol);
  }

  if (cfg.transitionSwapsRingClass) {
    // Corrupted: pair with the unique base that has OPPOSITE ring class and
    // same WC-face (keto or amino).  This makes τt coincide with τw mapping
    // and breaks the ring-class-preservation property.
    const partner = BASES.find(
      (other) => other.ringClass !== b.ringClass && other.wcFace === b.wcFace
    );
    if (!partner) {
      throw new Error(`applyτt (swap): no partner found for ${b.symbol}`);
    }
    return partner;
  }

  const partner = BASES.find(
    (other) => other.ringClass === b.ringClass && other.symbol !== b.symbol
  );
  if (!partner) {
    throw new Error(`applyτt: no transition partner found for ${b.symbol}`);
  }
  return partner;
}

/**
 * Apply wobble pairing to base b.
 * Returns the unique base ≠ b with the same WC-face group.
 * Derived solely from the wcFace property; not defined as τc∘τt.
 */
export function applyτw(b: Base, cfg: RelationConfig = {}): Base {
  // Corruption 1 override for τw.
  if (
    cfg.relationValueOverride?.relation === 'τw' &&
    cfg.relationValueOverride.inputSymbol === b.symbol
  ) {
    return getBaseBySymbol(cfg.relationValueOverride.outputSymbol);
  }

  const partner = BASES.find(
    (other) => other.wcFace === b.wcFace && other.symbol !== b.symbol
  );
  if (!partner) {
    throw new Error(`applyτw: no wobble partner found for ${b.symbol}`);
  }
  return partner;
}

// ──────────────────────────────────────────────────────────────────────────────
// Derived relation: composite τc∘τt
// Used in Check 2 to test the identity τc∘τt = τw (Theorem 1).
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Compute τc∘τt (apply τt first, then τc).
 * This is reported in Check 2 alongside τw and compared.
 * Whether the two maps agree is a non-trivial fact; this function does
 * not assume they do.
 */
export function applyτcComposedτt(b: Base, cfg: RelationConfig = {}): Base {
  return applyτc(applyτt(b, cfg), cfg);
}

// ──────────────────────────────────────────────────────────────────────────────
// The full group {id, τc, τt, τw} as a composition table
// ──────────────────────────────────────────────────────────────────────────────

export type GroupElement = 'id' | 'τc' | 'τt' | 'τw';

export function applyGroupElement(el: GroupElement, b: Base, cfg: RelationConfig = {}): Base {
  switch (el) {
    case 'id': return b;
    case 'τc': return applyτc(b, cfg);
    case 'τt': return applyτt(b, cfg);
    case 'τw': return applyτw(b, cfg);
    default:   return assertNever(el, 'applyGroupElement');
  }
}

/**
 * Compose two group elements by evaluating on all four bases.
 * Returns the element of {id, τc, τt, τw} that matches the composed map,
 * or the string 'non-group-element' if the result is not one of the four.
 */
export function composeGroupElements(
  left: GroupElement,
  right: GroupElement,
  cfg: RelationConfig = {}
): GroupElement | 'non-group-element' {
  const candidates: GroupElement[] = ['id', 'τc', 'τt', 'τw'];
  for (const candidate of candidates) {
    const matches = BASES.every(
      (b) =>
        applyGroupElement(left, applyGroupElement(right, b, cfg), cfg).symbol ===
        applyGroupElement(candidate, b, cfg).symbol
    );
    if (matches) return candidate;
  }
  return 'non-group-element';
}

// ──────────────────────────────────────────────────────────────────────────────
// Helper
// ──────────────────────────────────────────────────────────────────────────────

function getBaseBySymbol(symbol: BaseSymbol): Base {
  switch (symbol) {
    case 'A': return BASES[0];
    case 'C': return BASES[1];
    case 'G': return BASES[2];
    case 'U': return BASES[3];
    default: return assertNever(symbol, 'getBaseBySymbol');
  }
}
