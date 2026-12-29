# fdb-witness

An independent TypeScript witness program for the finite combinatorial claims of the manuscript
*Toward Formal Deductive Biology* (v1.7).

---

## Independence declaration

> **This program does not read, import, or consult the FDBLean repository in any form**
> (source code, documentation, comments, or derived artifacts).
> It was written exclusively from the manuscript text and WITNESS_SPEC.
> The self-attestation flag `FDB_LEAN_READ = false` in `index.ts` records this.
> If that ever changes, the flag must be set to `true`; the output header will then
> downgrade the run from "independent witness" to "consistency check".

---

## Purpose

This program is a second witness alongside the Lean 4 proof assistant.
Its scientific computations enumerate the canonical A/C/G/U structure, editing
profiles and finite symmetry claims listed below. The added regression layer
checks corrected origin-relative laws and boundary counts against explicit
fixtures; those fixtures are not inputs to the scientific computations.
There is no distinct physical inosine state or physical-edit/readout bridge in
this implementation, and it does not perform kinetic or experimental tests.

---

## One-command baseline execution

```bash
pnpm --filter @workspace/scripts run fdb-witness
```

This runs Checks 1–15 against the uncorrupted default configuration and prints
the full enumeration record to stdout.

### Other useful commands

| Command | Purpose |
|---|---|
| `pnpm --filter @workspace/scripts run fdb-witness` | Uncorrupted baseline (human-readable) |
| `pnpm --filter @workspace/scripts run fdb-witness:json` | JSON results with run timestamp and Git provenance |
| `pnpm --filter @workspace/scripts run fdb-witness:mutate` | Full mutation-harness report (all 13 corruptions) |
| `pnpm --filter @workspace/scripts run fdb-witness -- --mutate <label>` | Single corruption |
| `pnpm --filter @workspace/scripts run fdb-witness:test` | Internal-consistency test suite |

---

## Checks covered

| Check | Title | What it enumerates |
|---|---|---|
| CHK_01 | Alphabet | τc, τt, τw as explicit mappings; involution and fixed-point counts |
| CHK_02 | Klein structure | Group axioms; composition table; group order |
| CHK_03 | Torsor | Codon space as a torsor over the Klein four-group |
| CHK_04 | Codon space | Edit vector set; admissibility |
| CHK_05 | Transversality | Complementary-pair structure |
| CHK_06 | Split | Degeneracy split by ring class |
| CHK_07 | Recoding dynamics | τc-orbit structure on codons |
| CHK_08 | Edit recovery | Round-trip edit vectors |
| CHK_09 | Intertwining | τc–recoding intertwining relation |
| CHK_10 | Reachability lattice | Coordinate subspaces reachable by edit vectors |
| CHK_11 | Ambient symmetry | GL(3,F₂) maps preserving the reachable-set family |
| CHK_12 | Charge law | Charge changes across A→G deamination edges (codon table loaded here only) |
| CHK_13 | Fixed-point-free involutions | All 4⁴=256 functions on B; fpf involutions; comparison to {τc,τt,τw} |
| CHK_14 | Projective frame | Frame stabilizer, point-stabilizer, reachability-preserving set; chain |
| CHK_15 | Frame diagonal | D={000,011,101,110}; closure, subspace, projective line, missed-line |

---

## Mutation harness

The harness applies 13 targeted corruptions one at a time and diffs each
corrupted run against the uncorrupted baseline. The sensitivity matrix records
which checks each corruption reaches. A check with **no diff** under this suite
needs a dependency-specific coverage assessment; this alone does not show that
the check is defective.

Checks 10 and 11 construct admissible edit-vector sets using `wcFace`. They do
not read `ringClass` or `hBonds`, and the current configuration corruptions do
not change their editability inputs. Check 11 reconstructs its own reachable
family; a changed count in Check 10 does not necessarily change that family or
Check 11's symmetry result.

Check 12 is omitted from mutation execution. Its empty list and legacy `inert`
field mean that no mutation comparisons were recorded, not that invariance was
tested. A targeted charge-law control must execute Check 12.

The legacy identifier `corruption-5-excluded-origin` is retained for compatible
reports. This control restricts output to origin A, which is allowed in the
corrected all-origin model with join polarity. Its output differences do not
establish inadmissibility.

| Label | What is corrupted |
|---|---|
| corruption-1-relation-altered | One τc image |
| corruption-2-transition-swaps-ring-class | Transition rule changed to pair opposite ring classes with the same WC-face |
| corruption-3-recoding-adenosine-only | Recoding restricted to A codons |
| corruption-4-position-excluded | One codon position excluded from profiles |
| corruption-5-excluded-origin | Origin A selection control (legacy identifier; A is allowed) |
| corruption-6-tc-image-altered | τc(G) → A (non-involutive) |
| corruption-7-tt-image-altered | τt(A) → C (non-involutive) |
| corruption-8-tw-image-altered | τw(G) → A (non-involutive) |
| corruption-9-chemical-profile-bit | G's wcFace property flipped in the Fano-specific effective-base copy |
| corruption-10-frame-member-altered | Frame member 111 → 110 |
| corruption-11-distinguished-point-altered | Distinguished point s: 111 → 110 |
| corruption-12-coord-subspace-altered | Coordinate subspace {000,100} → {000,110} |
| corruption-13-diagonal-vector-altered | Diagonal vector d₁₂: 110 → 100 |

---

## Archival reference (how to cite)

Public repository: https://github.com/KosmoNexus/fdb-witness

Cite a commit hash from that repository. The older hashes in this file, in
`WITNESS_MANIFEST.json` and in the frozen output headers refer to the private
development history and do not exist in the public repository.

---

## Frozen artifacts (archival)

The following files were generated from a clean run at commit `a18ab9bd0f4f`
(2026-08-06) and committed alongside the source:

| File | Contents |
|---|---|
| `frozen-baseline.txt` | Full human-readable output of Checks 1–15 |
| `frozen-baseline.json` | Deterministic JSON report (all fields; 13-corruption mutation array) |
| `frozen-mutation-report.txt` | Full mutation-harness output for all 13 corruptions |
| `WITNESS_MANIFEST.json` | Versioned numerical regression manifest |

The explanations for Checks 10–12 and the legacy origin-A control were corrected
on 28 December 2026 to match the actual dependencies and corrected origin scope.
The matching description strings in the archived text/JSON were updated too.
These are report-text corrections only: the archived numerical results,
mutation matrix, run timestamps and private-history source hashes are retained.
Those historical headers do not identify a new run of the public source.

`WITNESS_MANIFEST.json` is a separate versioned record. The test suite uses an
inline `MANIFEST` fixture in `test.ts`; it does not load the JSON file.

To reproduce any frozen artifact:

```bash
# Regenerate and diff against the frozen baseline
pnpm --filter @workspace/scripts run fdb-witness > /tmp/new-baseline.txt
diff scripts/src/fdb-witness/frozen-baseline.txt /tmp/new-baseline.txt

# Regenerate the JSON and diff
pnpm --filter @workspace/scripts run fdb-witness:json 2>/dev/null > /tmp/new.json
diff scripts/src/fdb-witness/frozen-baseline.json /tmp/new.json
```

---

## Source tree

```
scripts/src/fdb-witness/
├── index.ts                 Entry point; CLI argument parsing; JSON report builder
├── checks.ts                Checks 1–11 + CheckConfig / FanoConfig types
├── check12.ts               Check 12 (codon table; loaded last)
├── fano.ts                  Checks 13–15 (fpf involutions; projective geometry)
├── bases.ts                 Base alphabet {A, C, G, U} with chemical properties
├── profiles.ts              F₂³ vector arithmetic; chemical profiles
├── relations.ts             τc, τt, τw; Klein group; RelationConfig
├── codons.ts                Codon space; edit vectors; recoding
├── output.ts                Formatters for Checks 1–15 (text output)
├── harness.ts               Corruption definitions (C1–C13); diff utilities
├── test.ts                  Internal-consistency test suite (30 tests)
├── README.md                This file
├── WITNESS_MANIFEST.json    Versioned regression manifest
├── frozen-baseline.txt      Frozen human-readable output
├── frozen-baseline.json     Frozen deterministic JSON output
└── frozen-mutation-report.txt  Frozen mutation-harness report
```

The GUI (`artifacts/fdb-witness-gui/src/lib/witness/`) mirrors every lib file
in this directory.  Import suffixes differ (`.js` → extensionless) but logic
is identical.

---

## Constraints (WITNESS_SPEC summary)

1. No hardcoded expected values anywhere in computation code.
2. No verdict booleans — checks report quantities, not pass/fail.
3. No reads from or imports of FDBLean in any form.
4. Codon table loaded only inside Check 12, after Checks 1–11 complete.
5. All output is deterministic and sorted.
6. Every `switch`/`if` over a union type has an exhaustive `never` guard.
7. Mutation coverage is assessed per dependency; an unchanged output alone is
   not a defect verdict, and Check 12 is currently untested by the harness.
