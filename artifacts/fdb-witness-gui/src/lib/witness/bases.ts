/**
 * bases.ts
 *
 * Representation of the nucleotide alphabet B = {A, C, G, U}.
 *
 * Each base is characterised by three independently observable chemical
 * properties.  These are NOT chosen for algebraic convenience; they reflect
 * measurable physical observables described in standard biochemistry texts
 * (e.g. Stryer, Biochemistry, 9th ed.; Saenger, Principles of Nucleic Acid
 * Structure, 1984).
 *
 * No relation between bases is encoded here.  The three relations are
 * constructed in relations.ts from these properties.
 */

/** Ring system: purines carry a fused bicyclic ring (pyrimidine fused to
 *  imidazole); pyrimidines carry a single six-membered ring. */
export type RingClass = 'purine' | 'pyrimidine';

/** Number of hydrogen bonds formed in a canonical Watson–Crick base pair.
 *  A–U pairs are held by 2 H-bonds; G–C pairs by 3. */
export type HBondCount = 2 | 3;

/** The exocyclic substituent at the Watson–Crick face of the base.
 *  The amino group (–NH2) is a hydrogen-bond donor; the keto group (=O)
 *  is a hydrogen-bond acceptor at that position. */
export type WCFace = 'amino' | 'keto';

/** The four RNA nucleotide bases as literal symbols for use in union types. */
export type BaseSymbol = 'A' | 'C' | 'G' | 'U';

/** A nucleotide base represented by its chemical properties. */
export interface Base {
  readonly symbol: BaseSymbol;
  readonly ringClass: RingClass;   // fused-ring observable (τt subgroup partition)
  readonly hBonds: HBondCount;     // H-bond-count observable (τc subgroup partition)
  readonly wcFace: WCFace;         // WC-face observable (τw subgroup partition)
}

// ──────────────────────────────────────────────────────────────────────────────
// Chemical property assignments
// Source: standard biochemistry. Ring class from Saenger 1984 §2; H-bond
// counts from the original Watson-Crick model (Watson & Crick 1953 Nature);
// WC-face (keto/amino) from Saenger 1984 §6.
// ──────────────────────────────────────────────────────────────────────────────

const ADENINE: Base = {
  symbol:    'A',
  ringClass: 'purine',
  hBonds:    2,
  wcFace:    'amino',
};

const CYTOSINE: Base = {
  symbol:    'C',
  ringClass: 'pyrimidine',
  hBonds:    3,
  wcFace:    'amino',
};

const GUANINE: Base = {
  symbol:    'G',
  ringClass: 'purine',
  hBonds:    3,
  wcFace:    'keto',
};

const URACIL: Base = {
  symbol:    'U',
  ringClass: 'pyrimidine',
  hBonds:    2,
  wcFace:    'keto',
};

/** The ordered alphabet B = [A, C, G, U].
 *  The order is fixed for reproducible output; it carries no algebraic meaning. */
export const BASES: readonly [Base, Base, Base, Base] = [
  ADENINE,
  CYTOSINE,
  GUANINE,
  URACIL,
];

/** Look up a base by its symbol.  Exhaustiveness is enforced by TypeScript's
 *  never check: if a new BaseSymbol variant were added without adding a case
 *  here, the compiler would reject the build. */
export function getBase(symbol: BaseSymbol): Base {
  switch (symbol) {
    case 'A': return ADENINE;
    case 'C': return CYTOSINE;
    case 'G': return GUANINE;
    case 'U': return URACIL;
    default: {
      const _never: never = symbol;
      throw new Error(`assertNever: unexpected BaseSymbol ${JSON.stringify(_never)}`);
    }
  }
}

/** TypeScript exhaustiveness helper.  Passing a value typed as `never` here
 *  causes a compile error if any case has been missed.  Per WITNESS_SPEC §3:
 *  "make every case analysis exhaustive under the compiler's `never` check". */
export function assertNever(x: never, context?: string): never {
  throw new Error(
    `assertNever: reached supposedly unreachable branch${context ? ` (${context})` : ''}: ${JSON.stringify(x)}`
  );
}
