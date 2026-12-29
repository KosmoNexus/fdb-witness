/**
 * output.ts
 *
 * Plain-text serialisation of check results.
 *
 * Per WITNESS_SPEC §5:
 *   - Plain text to stdout.
 *   - Deterministic (no randomness).
 *   - No colours, no spinners, no progress bars, no emoji.
 *   - No verdicts: the words PASS, FAIL, and OK must not appear.
 */

import type { Check1Result } from './checks.js';
import type { Check2Result } from './checks.js';
import type { Check3Result } from './checks.js';
import type { Check4Result } from './checks.js';
import type { Check5Result } from './checks.js';
import type { Check6Result } from './checks.js';
import type { Check7Result } from './checks.js';
import type { Check8Result } from './checks.js';
import type { Check9Result } from './checks.js';
import type { Check10Result } from './checks.js';
import type { Check11Result } from './checks.js';
import type { Check12Result } from './check12.js';
import type { Check13Result, Check14Result, Check15Result } from './fano.js';

// ──────────────────────────────────────────────────────────────────────────────
// Section separator
// ──────────────────────────────────────────────────────────────────────────────

export function section(title: string): string {
  const bar = '─'.repeat(72);
  return `\n${bar}\n${title}\n${bar}\n`;
}

export function subsection(title: string): string {
  return `\n  ── ${title}\n`;
}

// ──────────────────────────────────────────────────────────────────────────────
// Header
// ──────────────────────────────────────────────────────────────────────────────

export interface HeaderInfo {
  programVersion: string;
  gitCommitHash: string;
  runTimestamp: string;
  fdbLeanRead: boolean;
  corruptionLabel?: string;
  externalTables: string[];
}

export function formatHeader(info: HeaderInfo): string {
  const lines: string[] = [];
  lines.push(section('fdb-witness — independent enumeration of FDB finite claims'));
  lines.push(`program-version   : ${info.programVersion}`);
  lines.push(`git-commit        : ${info.gitCommitHash}`);
  lines.push(`run-timestamp     : ${info.runTimestamp}`);
  lines.push(
    `FDBLean-read      : ${info.fdbLeanRead ? 'YES — this run is a consistency check, not a witness' : 'NO — this run qualifies as a witness under WITNESS_SPEC §2'}`
  );
  if (info.corruptionLabel) {
    lines.push(`corruption-mode   : ${info.corruptionLabel}`);
  }
  if (info.externalTables.length > 0) {
    for (const t of info.externalTables) {
      lines.push(`external-table    : ${t}`);
    }
  } else {
    lines.push(`external-tables   : none loaded in this run`);
  }
  return lines.join('\n');
}

// ──────────────────────────────────────────────────────────────────────────────
// Per-check formatters
// ──────────────────────────────────────────────────────────────────────────────

export function formatCheck1(r: Check1Result): string {
  const lines: string[] = [];
  lines.push(section('Check 1 — Alphabet'));
  lines.push(`alphabet-cardinality : ${r.alphabetCardinality}`);
  for (const rel of r.relations) {
    lines.push(subsection(`Relation ${rel.name}`));
    lines.push(`    is-involution   : ${rel.isInvolution}`);
    lines.push(`    fixed-points    : ${rel.fixedPointCount}`);
    lines.push(`    graph           : ${rel.graph.map(([a, b]) => `${a}→${b}`).join('  ')}`);
  }
  return lines.join('\n');
}

export function formatCheck2(r: Check2Result): string {
  const lines: string[] = [];
  lines.push(section('Check 2 — Klein structure'));

  // Composition table
  const elements = ['id', 'τc', 'τt', 'τw'];
  lines.push(subsection('4×4 composition table (row ∘ column)'));
  const colW = 16;
  lines.push('    ' + elements.map((e) => e.padEnd(colW)).join(''));
  for (const left of elements) {
    const row = elements.map((right) => {
      const entry = r.compositionTable.find((x) => x.left === left && x.right === right);
      return (entry?.result ?? '?').padEnd(colW);
    });
    lines.push(`${left.padEnd(4)}${row.join('')}`);
  }

  lines.push(subsection('Group properties'));
  lines.push(`    order      : ${r.groupOrder}`);
  lines.push(`    abelian    : ${r.isAbelian}`);
  lines.push(subsection('Theorem 1 check: τc∘τt vs τw (independently derived)'));
  lines.push(
    `    τc∘τt graph : ${r.tcComposedTtGraph.map(([a, b]) => `${a}→${b}`).join('  ')}`
  );
  lines.push(
    `    τw graph    : ${r.twGraph.map(([a, b]) => `${a}→${b}`).join('  ')}`
  );
  lines.push(`    maps-agree  : ${r.tcTtEqualsTwo}`);
  return lines.join('\n');
}

export function formatCheck3(r: Check3Result): string {
  const lines: string[] = [];
  lines.push(section('Check 3 — Torsor'));
  lines.push(subsection('Transit counts for all 16 ordered pairs'));
  for (const row of r.pairTransitCounts) {
    lines.push(
      `    (${row.from},${row.to}) : count=${row.count}  witnesses=[${row.witnesses.join(', ')}]`
    );
  }
  lines.push(subsection('Distribution of transit count over 16 pairs'));
  for (const [count, freq] of Object.entries(r.countDistribution).sort(
    (a, b) => Number(a[0]) - Number(b[0])
  )) {
    lines.push(`    count=${count} : ${freq} pairs`);
  }
  return lines.join('\n');
}

export function formatCheck4(r: Check4Result): string {
  const lines: string[] = [];
  lines.push(section('Check 4 — Codon space and profiles'));
  lines.push(`codon-space-cardinality : ${r.codonSpaceCardinality}`);
  for (const orig of r.byOrigin) {
    lines.push(subsection(`Origin base: ${orig.origin}`));
    for (const prof of orig.profiles) {
      lines.push(`    π${prof.name} fiber sizes:`);
      const entries = Object.entries(prof.fiberSizeDistribution).sort(([a], [b]) =>
        a.localeCompare(b)
      );
      for (const [vec, count] of entries) {
        lines.push(`      profile=${vec} : ${count} codons`);
      }
    }
  }
  return lines.join('\n');
}

export function formatCheck5(r: Check5Result): string {
  const lines: string[] = [];
  lines.push(section('Check 5 — Transversality'));
  for (const orig of r.byOrigin) {
    lines.push(subsection(`Origin base: ${orig.origin}`));
    for (const pair of orig.pairwiseIntersections) {
      const sizes = pair.intersectionSizes;
      const nonzero = sizes.filter((s) => s > 0);
      lines.push(
        `    π${pair.profile1} ∩ π${pair.profile2} — intersection sizes (all pairs of fibers):`
      );
      lines.push(
        `      full list : [${sizes.join(', ')}]`
      );
      lines.push(
        `      distinct values : [${[...new Set(sizes)].sort((a, b) => a - b).join(', ')}]`
      );
    }
  }
  return lines.join('\n');
}

export function formatCheck6(r: Check6Result): string {
  const lines: string[] = [];
  lines.push(section('Check 6 — Split'));
  for (const orig of r.byOrigin) {
    lines.push(subsection(`Origin base: ${orig.origin}`));
    lines.push(`    zero-profile codon count   : ${orig.zeroProfileCount}`);
    lines.push(`    complement count           : ${orig.complementCount}`);
    lines.push(`    zero-profile by distinct bases in codon:`);
    for (const [k, v] of Object.entries(orig.zeroProfileByDistinctBases).sort()) {
      lines.push(`      distinct-bases=${k} : ${v} codons`);
    }
  }
  return lines.join('\n');
}

export function formatCheck7(r: Check7Result): string {
  const lines: string[] = [];
  lines.push(section('Check 7 — Recoding dynamics'));
  lines.push(subsection('Recoding operator ρ graph (base-level)'));
  lines.push(`    ${r.recodingGraph.map(([a, b]) => `${a}→${b}`).join('  ')}`);
  lines.push(subsection('Fixed codons under coordinatewise ρ'));
  lines.push(`    count : ${r.fixedCodons.length}`);
  lines.push(`    codons: ${r.fixedCodons.join(' ')}`);
  lines.push(subsection(
    'Profile transformation law violations per origin\n' +
    '  Notation: XOR = exclusive-or form; Meet = πM(x)∧¬E; Join = πM(x)∨E\n' +
    '  Keto origins (G, U): meet form expected; amino origins (A, C): join form expected'
  ));
  const colW = 12;
  const header = [
    'origin'.padEnd(8),
    'R-XOR'.padEnd(colW),
    'M-XOR'.padEnd(colW),
    'S-XOR'.padEnd(colW),
    'M-Meet'.padEnd(colW),
    'M-Join'.padEnd(colW),
  ].join('');
  lines.push(`    ${header}`);
  for (const row of r.byOrigin) {
    const cols = [
      row.originSymbol.padEnd(8),
      String(row.rXorViolations).padEnd(colW),
      String(row.mXorViolations).padEnd(colW),
      String(row.sXorViolations).padEnd(colW),
      String(row.mMeetViolations).padEnd(colW),
      String(row.mJoinViolations).padEnd(colW),
    ].join('');
    lines.push(`    ${cols}`);
  }
  return lines.join('\n');
}

export function formatCheck8(r: Check8Result): string {
  const lines: string[] = [];
  lines.push(section('Check 8 — Edit recovery'));
  lines.push(
    subsection(
      'Recovery of E from profile XOR (πP(x\') ⊕ πP(x))\n' +
      '  R is invariant so its XOR is always 0⃗ — recovery fails for all non-trivial edits'
    )
  );
  for (const [name, vals] of [
    ['R', r.byProfile.R],
    ['M', r.byProfile.M],
    ['S', r.byProfile.S],
  ] as const) {
    lines.push(`    π${name}: attempted=${vals.attempted}  recovered=${vals.recovered}`);
  }
  return lines.join('\n');
}

export function formatCheck9(r: Check9Result): string {
  const lines: string[] = [];
  lines.push(section('Check 9 — Intertwining'));
  lines.push(subsection('Base-level: ρτc vs τwρ (both channels active)'));
  lines.push(`    attempted : ${r.baseLevel.attempted}`);
  lines.push(`    agreeing  : ${r.baseLevel.agreeing}`);
  lines.push(subsection('Codon-level: coordinatewise ρτc vs τwρ'));
  lines.push(`    attempted : ${r.codonLevel.attempted}`);
  lines.push(`    agreeing  : ${r.codonLevel.agreeing}`);
  lines.push(subsection('Base-level: adenosine channel only'));
  lines.push(`    attempted : ${r.baseLevelAdenosineOnly.attempted}`);
  lines.push(`    agreeing  : ${r.baseLevelAdenosineOnly.agreeing}`);
  return lines.join('\n');
}

export function formatCheck10(r: Check10Result): string {
  const lines: string[] = [];
  lines.push(section('Check 10 — Reachability lattice'));
  lines.push(
    `reachable-sets closed under addition : ${r.closedUnderAdditionCount} (of 64 codons)`
  );
  lines.push(`distinct reachable sets              : ${r.distinctReachableSetCount}`);
  lines.push(subsection('Distribution of reachable-set cardinality over 64 codons'));
  for (const [card, cnt] of Object.entries(r.distributionByCardinality).sort(
    (a, b) => Number(a[0]) - Number(b[0])
  )) {
    lines.push(`    |R(x)|=${card} : ${cnt} codons`);
  }
  lines.push(subsection('Linear subspaces of F₂³ by dimension (ambient space)'));
  for (const [dim, cnt] of Object.entries(r.linearSubspacesOfAmbientByDimension).sort(
    (a, b) => Number(a[0]) - Number(b[0])
  )) {
    lines.push(`    dim=${dim} : ${cnt} subspaces`);
  }
  lines.push(subsection('Codon count by dimension of reachable set'));
  for (const [dim, cnt] of Object.entries(r.reachableSetsByDimension).sort(
    (a, b) => Number(a[0]) - Number(b[0])
  )) {
    lines.push(`    dim=${dim} : ${cnt} codons`);
  }
  lines.push(subsection('Distinct reachable subspaces by dimension (Proposition 11)'));
  for (const [dim, cnt] of Object.entries(r.distinctReachableSubspacesByDimension).sort(
    (a, b) => Number(a[0]) - Number(b[0])
  )) {
    lines.push(`    dim=${dim} : ${cnt} distinct subspaces`);
  }
  lines.push(subsection('Edit-vector coverage of nonzero ambient vectors'));
  lines.push(
    `    nonzero vectors occurring as an edit vector : ${r.nonzeroVectorsOccurringAsEditVector}`
  );
  lines.push(`    total nonzero vectors in F₂³             : ${r.nonzeroVectorsTotal}`);
  return lines.join('\n');
}

export function formatCheck11(r: Check11Result): string {
  const lines: string[] = [];
  lines.push(section('Check 11 — Ambient symmetry'));
  lines.push(`total invertible linear maps on F₂³      : ${r.totalInvertibleMaps}`);
  lines.push(
    `maps preserving family of reachable sets : ${r.mapsPreservingReachableSets}`
  );
  lines.push(subsection('Explicit list of preserving maps (rows of 3×3 matrix)'));
  for (const rows of r.preservingMapList) {
    lines.push(`    [ ${rows.join(' | ')} ]`);
  }
  return lines.join('\n');
}

export function formatCheck13(r: Check13Result): string {
  const lines: string[] = [];
  lines.push(section('Check 13 — Fixed-point-free involutions on B={A,C,G,U}'));
  lines.push(`total functions enumerated        : ${r.functionCount}`);
  lines.push(`involutions (f∘f = id)           : ${r.involutionCount}`);
  lines.push(`fixed-point-free involutions     : ${r.fixedPointFreeInvolutionCount}`);
  lines.push(subsection('Explicit mapping tables of every fixed-point-free involution'));
  for (const t of r.fixedPointFreeInvolutions) {
    lines.push(`    A→${t.A}  C→${t.C}  G→${t.G}  U→${t.U}`);
  }
  lines.push(subsection('Current mapping tables of named relations (possibly mutated)'));
  for (const rel of r.namedRelationTables) {
    const g = rel.graph;
    lines.push(`    ${rel.name}: A→${g.A}  C→${g.C}  G→${g.G}  U→${g.U}`);
  }
  lines.push(subsection('Set-equality check: {fpf involutions} = {τc, τt, τw}'));
  lines.push(`    full-table match              : ${r.matchesNamedRelations}`);
  lines.push(`    fourth fpf involution exists  : ${r.hasFourthFixedPointFreeInvolution}`);
  return lines.join('\n');
}

export function formatCheck14(r: Check14Result): string {
  const lines: string[] = [];
  lines.push(section('Check 14 — Selected projective frame and reachability chain'));
  lines.push(`total 3×3 Boolean matrices       : ${r.booleanMatrixCount}`);
  lines.push(`invertible (|GL(3,F₂)|)          : ${r.invertibleMatrixCount}`);
  lines.push(`selected frame F                 : {${r.frame.join(', ')}}`);
  lines.push(`distinguished point s            : ${r.distinguishedPoint}`);
  lines.push(subsection('Frame stabilizer (setwise)'));
  lines.push(`    cardinality                  : ${r.frameStabilizerCount}`);
  lines.push(`    matrices (rows of 3×3):`);
  for (const rows of r.frameStabilizerMatrices) {
    lines.push(`      [ ${rows.join(' | ')} ]`);
  }
  lines.push(subsection('Point-stabilizer (fixing s)'));
  lines.push(`    cardinality                  : ${r.framePointStabilizerCount}`);
  lines.push(`    matrices (rows of 3×3):`);
  for (const rows of r.framePointStabilizerMatrices) {
    lines.push(`      [ ${rows.join(' | ')} ]`);
  }
  lines.push(subsection('Reachability-preserving set (independent construction)'));
  lines.push(`    cardinality                  : ${r.reachabilityPreservingCount}`);
  lines.push(`    matrices (rows of 3×3):`);
  for (const rows of r.reachabilityPreservingMatrices) {
    lines.push(`      [ ${rows.join(' | ')} ]`);
  }
  lines.push(subsection('Set-inclusion chain: preservingGL ⊆ frameStabilizer ⊆ GL(3,2)'));
  lines.push(`    |preservingGL|               : ${r.chain.preservingGL}`);
  lines.push(`    |frameStabilizer|            : ${r.chain.frameStabilizer}`);
  lines.push(`    |GL(3,2)|                    : ${r.chain.GL}`);
  lines.push(`    preservingGL ⊆ frameStab     : ${r.reachabilityPreservingSubsetOfFrameStabilizer}`);
  lines.push(`    pointStab = preservingGL     : ${r.pointStabilizerEqualsReachabilityPreserving}`);
  return lines.join('\n');
}

export function formatCheck15(r: Check15Result): string {
  const lines: string[] = [];
  lines.push(section('Check 15 — Frame diagonal'));
  lines.push(`diagonal vectors  : d₁₂=${r.diagonalVectors[0]}  d₁₃=${r.diagonalVectors[1]}  d₂₃=${r.diagonalVectors[2]}`);
  lines.push(`D = {${r.diagonalSet.join(', ')}}`);
  lines.push(subsection('Algebraic properties of D'));
  lines.push(`    d₁₂ + d₁₃ + d₂₃             : ${r.diagonalSum}`);
  lines.push(`    sum = 000                    : ${r.diagonalSumIsZero}`);
  lines.push(`    |D|                          : ${r.diagonalSetCardinality}`);
  lines.push(`    closed under XOR             : ${r.diagonalIsClosedUnderAddition}`);
  lines.push(`    is linear subspace           : ${r.diagonalIsSubspace}`);
  lines.push(subsection('Projective classification'));
  lines.push(`    is a projective line (2-dim subspace) : ${r.diagonalIsLine}`);
  lines.push(`    is a coordinate subspace             : ${r.diagonalIsCoordinate}`);
  lines.push(`    occurs in edit-reachable family      : ${r.diagonalIsReachable}`);
  lines.push(`    is a missed line                     : ${r.diagonalIsMissedLine}`);
  lines.push(subsection(`All 7 projective lines of PG(2,2) (= 2-dim subspaces of F₂³)`));
  for (const line of r.allProjectiveLines) {
    lines.push(`    {${line.join(', ')}}`);
  }
  return lines.join('\n');
}

export function formatCheck12(r: Check12Result): string {
  const lines: string[] = [];
  lines.push(section('Check 12 — Charge law (codon table loaded here)'));
  lines.push(`table-source              : ${r.tableSource}`);
  lines.push(`charge-convention-source  : ${r.chargeConventionSource}`);
  lines.push(`charge-convention-summary : ${r.chargeConventionSummary}`);
  lines.push(subsection('Histidine edge counts in substitution graph (adenosine deamination A→G)'));
  lines.push(`    edges with His as source : ${r.substitutionGraphHis.edgesHisAsSource}`);
  lines.push(`    edges with His as target : ${r.substitutionGraphHis.edgesHisAsTarget}`);
  for (const hisEntry of r.byHisValue) {
    lines.push(
      subsection(`Charge changes by codon position — His charge = ${hisEntry.hisCharge}`)
    );
    for (const pos of hisEntry.byPosition) {
      lines.push(`    position ${pos.position} (1-indexed):`);
      lines.push(`      total editable codons : ${pos.total}`);
      lines.push(`      negative charge change: ${pos.negative}`);
      lines.push(`      zero charge change    : ${pos.zero}`);
      lines.push(`      positive charge change: ${pos.positive}`);
    }
  }
  return lines.join('\n');
}
