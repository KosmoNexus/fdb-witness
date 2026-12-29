# Independent Witness Specification

**Target:** a TypeScript program, `fdb-witness`, that independently checks the
finite combinatorial claims of the manuscript *Toward Formal Deductive Biology:
A Klein Torsor and 3-Net Framework for Biological Information with Emphasis on
Genomics and Drug Discovery*.

**Status of this document:** it specifies required *properties and outputs*. It
does not specify data structures, algorithms, file layout, or control flow.
Those are yours. Where this document appears to constrain implementation, it is
constraining an observable property that happens to have implementation
consequences; satisfy the property however you like.

---

## 1. What this program is for

The manuscript's Methods claims two witnesses to the same finite results, a
machine-checked proof and an independent enumeration, on the grounds that they
fail differently. That claim is worth nothing if the two witnesses share the
thing most likely to be wrong.

The proof assistant cannot catch an error in the *encoding of a premise*. If
the nucleotide relations are entered into Lean incorrectly, Lean will prove
theorems about the wrong object with complete rigor. The only defense is a
second construction that arrives at the premises by a different route. That,
and not the existence of a second program, is the point.

Accordingly the independence that matters here is independence of
specification, not of language. A TypeScript transcription of the Lean
definitions is not a witness. It is the same witness with different syntax.

---

## 2. Prohibitions

These are hard. A build violating any of them is not a witness and must not be
cited in Methods.

1. **Do not read, import, port, or consult the `FDBLean` repository**, in any
   form, at any point, including its documentation and its comments. If you
   have already read it, say so in the output header and the build is
   downgraded to a consistency check rather than a witness.

2. **Do not hard-code any quantity that the program is meant to report.**
   Every number in the output must be computed by enumeration or counting at
   run time. No literal in the source may equal a reported count, and no
   conditional may compare a computed value against an expected one. The
   program reports; it does not grade itself.

3. **Do not encode the three relations as lookup tables.** See §3.

4. **Do not load any codon-to-amino-acid table, charge assignment, or
   translation table before Check 10.** All of Checks 1 through 9 must run to
   completion in a process where no such table has been read. If your language
   or bundler makes that hard to guarantee, run Check 10 as a separate
   invocation and say so.

5. **Do not print PASS, FAIL, OK, or any verdict.** See §5.

---

## 3. Construction obligations

The premises must be *derived and then checked*, not asserted.

**Bases.** Represent each of A, C, G, U by its chemical properties: ring class
(purine or pyrimidine) and the number of hydrogen bonds it forms in a canonical
Watson–Crick pair. Do not represent a base as an integer index or an opaque
symbol.

**The three relations.** Construct each from those properties rather than by
enumerating its four values:

- Watson–Crick complementation is the pairing relation itself.
- Transition substitution preserves ring class.
- Wobble pairing is whatever the manuscript says it is; derive it from the
  properties, and do not derive it as the composite of the other two.

That last clause is the whole exercise. The manuscript's Theorem 1 asserts that
the composite of the first two *equals* the third. If wobble is defined as the
composite, the theorem is true by construction and the program has checked
nothing. Define all three independently from chemistry, then test the identity.

**Everything downstream is then a test, not a definition.** Involutivity,
absence of fixed points, commutativity, closure, simple transitivity: compute
them, do not assume them.

**Exhaustiveness.** Represent the alphabet as a literal union type and make
every case analysis exhaustive under the compiler's `never` check, so that an
incomplete map fails to compile rather than silently defaulting. This is not
stylistic. An earlier formalization of the recoding operator omitted one of the
two deaminase channels, and that omission is precisely the failure this
mechanism catches by a route unavailable to a proof assistant. If it fires
during development, record it; that event is more valuable than a clean run.

---

## 4. Required checks and required outputs

For each check, print the named quantities. Print counts, sets, and tables —
never a summary judgment. Where a check ranges over a parameter (origin base,
codon position), report every value separately rather than aggregating.

**Check 1 — Alphabet.** Cardinality of the base set. For each of the three
relations: whether it is an involution, its number of fixed points, and its
full graph as ordered pairs.

**Check 2 — Klein structure.** The 4×4 composition table of the group generated
by the three relations under composition. Its order. Whether it is abelian.
Whether the composite of complementation and transition equals wobble, reported
as a comparison of two independently constructed maps.

**Check 3 — Torsor.** For every ordered pair of bases, the number of group
elements carrying the first to the second. Report the distribution of that
count over all 16 pairs.

**Check 4 — Codon space and profiles.** Cardinality of codon space. For each of
the four choices of origin base, and for each of the three profile maps, the
size distribution of the fibers.

**Check 5 — Transversality.** For each origin, and for each of the three pairs
of distinct profile maps, the size of every pairwise fiber intersection.
Report the full multiset of intersection sizes, not merely its minimum or
maximum.

**Check 6 — Split.** For each origin: the number of codons whose profile vector
is zero, broken down by how many distinct bases the codon contains; and the
cardinality of the complement.

**Check 7 — Recoding dynamics.** Define the recoding operator from the two
deamination chemistries, as a total map. Report: its graph; the set of codons
fixed by its coordinatewise extension; and, over all codons and all admissible
edit vectors, whether each of the three profile transformation laws holds,
reported as a count of violations per law rather than as a boolean.

**Check 8 — Edit recovery.** Over all codons and all admissible edit vectors,
count the cases in which the edit vector is recovered exactly from the
before-and-after difference of each profile, reported separately for all three
profiles. Report the number of cases attempted alongside the number recovered.

**Check 9 — Intertwining.** Over all four bases and, separately, all 64 codons,
count the cases in which recoding after complementation agrees with wobble
after recoding. Report attempted and agreeing counts. Then repeat the base-level
count with the operator restricted to the adenosine channel only, with the
cytidine channel disabled, and report that count separately.

**Check 10 — Reachability lattice.** For each codon, compute the set of edit
vectors reachable from it. Report: how many of these sets are closed under
addition; the number of distinct such sets; their distribution by cardinality;
the number of distinct linear subspaces of the ambient three-bit space, by
dimension; how many of each dimension occur as a reachable set; and, separately,
how many of the seven nonzero vectors of the ambient space occur as an edit
vector from some codon. The last two are different questions and the output must
not conflate them.

**Check 11 — Ambient symmetry.** The number of invertible linear maps on the
three-bit space. The number of those preserving the family of reachable sets
from Check 10. The explicit list of the preserving maps.

**Check 12 — Charge law.** Only here may a codon table be loaded. Cite its
source and version in the output. Under adenosine deamination alone, for each of
the three codon positions, report the counts of edits with negative, zero, and
positive charge change, together with the charge convention used and its source.

---

## 5. Output format

Plain text or JSON to stdout. Deterministic: two runs on the same commit
produce byte-identical output apart from a timestamp. No colors, no spinners,
no progress bars, no emoji.

Header must carry: program version, git commit hash, run timestamp, the source
and version of any external table used, and an explicit line stating whether
the author read the `FDBLean` repository.

**No verdicts.** The program does not print PASS, FAIL, or a summary count of
checks passed, and it does not exit non-zero on a discrepancy. A witness that
grades itself has an opinion about what the answer should be, which is the
contamination this whole exercise exists to avoid. Print the numbers. The
comparison against the manuscript is done by a human, once, by eye, and
recorded in the ledger.

---

## 6. Mutation harness (required, not optional)

A program that cannot be made to fail has not been shown to be measuring
anything. Provide a mode that injects each of the following corruptions, one at
a time, and prints the same full output under each:

- one value of one relation altered, so that it is no longer an involution;
- the transition relation redefined to swap ring class;
- the recoding operator restricted to the adenosine channel;
- one codon position excluded from the profile computation;
- the origin base set to a value the manuscript excludes.

For each corruption, the output must differ from the uncorrupted run, and the
report must say *which* checks changed and which did not. A corruption that
changes nothing is the most informative possible result and must be reported
prominently rather than suppressed: it means the affected check is not
sensitive to the premise it was supposed to be testing, and that is a defect in
the check, not in the corruption.

This harness is the reason the program is worth writing. Do not skip it, and do
not tune the corruptions until they all produce differences.

---

## 7. What is deliberately not in this document

**The expected values are not here, and are not to be looked up before the
program runs.** They are stated in the manuscript, which is the pre-registration
instrument, and the comparison happens after. A specification containing the
answers produces a program that reproduces the answers, and that program is
evidence of nothing. If an agent or contributor asks what a check should return,
the correct response is that the question is out of scope.

**Failure is a permitted outcome and is not to be engineered away.** If a
reported number disagrees with the manuscript, the disagreement is the finding.
Do not adjust the program until it agrees. Report it, and the manuscript changes
or the program does, decided on the merits after inspection.

---

## 8. Provenance and honest labeling

Commit the source, the full uncorrupted output, and the full mutation-harness
output to the project repository, and reference them in Methods by commit hash.
An ephemeral hosted session is not a citable artifact.

In Methods, describe this as an **independent implementation**. Do not describe
it as an independent derivation. The author of this program has read the
manuscript and works on the project; the failure modes of the two witnesses
differ, which is the claim worth making, and it is worth more stated accurately
than a stronger claim stated loosely.
