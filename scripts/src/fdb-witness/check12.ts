/**
 * check12.ts
 *
 * Check 12 — Charge law.
 *
 * Per WITNESS_SPEC §2 prohibition 4: "Do not load any codon-to-amino-acid
 * table, charge assignment, or translation table before Check 10."
 *
 * This file is the ONLY file in fdb-witness that loads such a table.  It is
 * imported dynamically and executed after Checks 1–11 have completed.
 *
 * Codon table source:
 *   NCBI Genetic Codes, Translation Table 1 (Standard).
 *   URL: https://www.ncbi.nlm.nih.gov/Taxonomy/Utils/wprintgc.cgi?chapter=tgencodes#SG1
 *   Version: as of NCBI documentation 2024 (the standard genetic code has not
 *   changed since Nirenberg et al. 1966).
 *
 * Charge convention:
 *   Net charge of the free amino acid at physiological pH (~7.4).
 *   Source: Lehninger Principles of Biochemistry, 6th ed. (Nelson & Cox 2013),
 *   Table 2-1.
 *
 *   Histidine sensitivity: we run the analysis at three His assignments:
 *     His = 0   (treated as neutral at physiological pH)
 *     His = +½  (intermediate / partial protonation)
 *     His = +1  (Lehninger convention; pKa ~6.0; typically positive in peptide
 *               contexts at physiological pH)
 *   The table is run for each value so the reader can see which conclusions
 *   depend on the His assignment.
 *
 *   Cationic (+1): Arg (R), Lys (K); +His when hisCharge = 1
 *   Anionic  (-1): Asp (D), Glu (E)
 *   Neutral   (0): all others including Stop codons (Ter)
 */

import { BASES, type Base } from './bases.js';
import { applyρ, type Codon, codonStr, allCodons } from './codons.js';
import { type RecodingConfig } from './codons.js';

// ──────────────────────────────────────────────────────────────────────────────
// NCBI Standard Genetic Code (Translation Table 1)
// Source: https://www.ncbi.nlm.nih.gov/Taxonomy/Utils/wprintgc.cgi
// The table is keyed by codon string in RNA notation (A/C/G/U).
// ──────────────────────────────────────────────────────────────────────────────

// Note: This table is declared here and only used after Checks 1–11 have run.
// No check above imports from this file.

const STANDARD_GENETIC_CODE: Record<string, string> = {
  // Phe
  UUU: 'Phe', UUC: 'Phe',
  // Leu
  UUA: 'Leu', UUG: 'Leu', CUU: 'Leu', CUC: 'Leu', CUA: 'Leu', CUG: 'Leu',
  // Ile
  AUU: 'Ile', AUC: 'Ile', AUA: 'Ile',
  // Met (start)
  AUG: 'Met',
  // Val
  GUU: 'Val', GUC: 'Val', GUA: 'Val', GUG: 'Val',
  // Ser
  UCU: 'Ser', UCC: 'Ser', UCA: 'Ser', UCG: 'Ser', AGU: 'Ser', AGC: 'Ser',
  // Pro
  CCU: 'Pro', CCC: 'Pro', CCA: 'Pro', CCG: 'Pro',
  // Thr
  ACU: 'Thr', ACC: 'Thr', ACA: 'Thr', ACG: 'Thr',
  // Ala
  GCU: 'Ala', GCC: 'Ala', GCA: 'Ala', GCG: 'Ala',
  // Tyr
  UAU: 'Tyr', UAC: 'Tyr',
  // Stop
  UAA: 'Ter', UAG: 'Ter', UGA: 'Ter',
  // His
  CAU: 'His', CAC: 'His',
  // Gln
  CAA: 'Gln', CAG: 'Gln',
  // Asn
  AAU: 'Asn', AAC: 'Asn',
  // Lys
  AAA: 'Lys', AAG: 'Lys',
  // Asp
  GAU: 'Asp', GAC: 'Asp',
  // Glu
  GAA: 'Glu', GAG: 'Glu',
  // Cys
  UGU: 'Cys', UGC: 'Cys',
  // Trp
  UGG: 'Trp',
  // Arg
  CGU: 'Arg', CGC: 'Arg', CGA: 'Arg', CGG: 'Arg', AGA: 'Arg', AGG: 'Arg',
  // Gly
  GGU: 'Gly', GGC: 'Gly', GGA: 'Gly', GGG: 'Gly',
};

// ──────────────────────────────────────────────────────────────────────────────
// Charge assignments (His-independent portion)
// ──────────────────────────────────────────────────────────────────────────────

/** Base amino acid charges, excluding histidine (parameterised separately). */
const BASE_CHARGE: Record<string, number> = {
  Ala: 0,  Arg: +1, Asn: 0,  Asp: -1,
  Cys: 0,  Gln: 0,  Glu: -1, Gly: 0,
             Ile: 0,  Leu: 0,  Lys: +1,
  Met: 0,  Phe: 0,  Pro: 0,  Ser: 0,
  Thr: 0,  Trp: 0,  Tyr: 0,  Val: 0,
  Ter: 0,  // Stop codon: charge change undefined; treated as 0
};

/** Build a complete charge map for the given His charge value. */
function chargeMap(hisCharge: number): Record<string, number> {
  return { ...BASE_CHARGE, His: hisCharge };
}

// ──────────────────────────────────────────────────────────────────────────────
// Check 12 result type
// ──────────────────────────────────────────────────────────────────────────────

export interface Check12Result {
  tableSource: string;
  chargeConventionSource: string;
  chargeConventionSummary: string;
  /**
   * Charge-change sign tables, computed once for each His assignment.
   * Each entry covers adenosine deamination (A→G) at every codon position.
   */
  byHisValue: Array<{
    /** The His charge used: 0, 0.5, or 1. */
    hisCharge: number;
    byPosition: Array<{
      position: number; // 1-indexed
      negative: number;
      zero: number;
      positive: number;
      total: number;
    }>;
  }>;
  /**
   * Substitution-graph His edge counts (independent of His charge assignment).
   * Edges are (codon, edited) pairs produced by single-position A→G deamination.
   */
  substitutionGraphHis: {
    /** Edges where the source codon encodes His. */
    edgesHisAsSource: number;
    /** Edges where the edited codon encodes His.
     *  Expected 0: His codons (CAU, CAC) contain no A, so they cannot be reached
     *  by A→G deamination of any other codon. */
    edgesHisAsTarget: number;
  };
}

// ──────────────────────────────────────────────────────────────────────────────
// Check 12 implementation
// ──────────────────────────────────────────────────────────────────────────────

export function runCheck12(): Check12Result {
  const codons = allCodons();
  const positions = [0, 1, 2]; // 0-indexed; output is 1-indexed
  const recodingAdenosineOnly: RecodingConfig = { adenosineOnly: true };

  // ── Substitution-graph His counts ──────────────────────────────────────────
  // Walk every (codon, position) pair where base = A.
  let edgesHisAsSource = 0;
  let edgesHisAsTarget = 0;

  for (const codon of codons) {
    for (const pos of positions) {
      const base = codon[pos]!;
      if (base.symbol !== 'A') continue;

      const editedCodon: [Base, Base, Base] = [codon[0], codon[1], codon[2]];
      editedCodon[pos] = applyρ(base, recodingAdenosineOnly);

      const origAA = STANDARD_GENETIC_CODE[codonStr(codon)];
      const editedAA = STANDARD_GENETIC_CODE[codonStr(editedCodon as Codon)];

      if (origAA === 'His') edgesHisAsSource++;
      if (editedAA === 'His') edgesHisAsTarget++;
    }
  }

  // ── Charge-change tables for each His value ────────────────────────────────
  const HIS_VALUES: readonly number[] = [0, 0.5, 1];

  const byHisValue = HIS_VALUES.map((hisCharge) => {
    const charges = chargeMap(hisCharge);

    const byPosition = positions.map((pos) => {
      let negative = 0;
      let zero = 0;
      let positive = 0;
      let total = 0;

      for (const codon of codons) {
        const base = codon[pos]!;
        if (base.symbol !== 'A') continue;

        const editedCodon: [Base, Base, Base] = [codon[0], codon[1], codon[2]];
        editedCodon[pos] = applyρ(base, recodingAdenosineOnly);

        const origStr = codonStr(codon);
        const editedStr = codonStr(editedCodon as Codon);

        const origAA = STANDARD_GENETIC_CODE[origStr];
        const editedAA = STANDARD_GENETIC_CODE[editedStr];

        if (!origAA || !editedAA) {
          throw new Error(`Missing codon in table: ${origStr} or ${editedStr}`);
        }

        const origCharge = charges[origAA] ?? 0;
        const editedCharge = charges[editedAA] ?? 0;
        const deltaCharge = editedCharge - origCharge;

        total++;
        if (deltaCharge < 0) negative++;
        else if (deltaCharge > 0) positive++;
        else zero++;
      }

      return { position: pos + 1, negative, zero, positive, total };
    });

    return { hisCharge, byPosition };
  });

  return {
    tableSource:
      'NCBI Standard Genetic Code (Translation Table 1), ' +
      'https://www.ncbi.nlm.nih.gov/Taxonomy/Utils/wprintgc.cgi#SG1',
    chargeConventionSource:
      'Lehninger Principles of Biochemistry, 6th ed. (Nelson & Cox 2013), ' +
      'Table 2-1; net charge of free amino acid at physiological pH ~7.4. ' +
      'His analysed at three values: 0, +½, +1.',
    chargeConventionSummary:
      'Cationic (+1): Arg, Lys; Anionic (-1): Asp, Glu; ' +
      'His: parameterised at 0 / +½ / +1 (see byHisValue); Neutral (0): all others.',
    byHisValue,
    substitutionGraphHis: { edgesHisAsSource, edgesHisAsTarget },
  };
}
