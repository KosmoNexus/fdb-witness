# Origin-relative editing and boundary regression

This is an additive test/report layer over the existing chemistry-based witness.
It does not read, import, translate, or call FDBLean. It does not modify chemical
assignments, relation constructors, old checks, old frozen outputs, or the manifest.
The expected values here are explicit regression targets requested for this
experiment, not premises used by the witness's scientific computations.

## Run from the repository root

```bash
# Original 30 assertions, unchanged
pnpm --filter @workspace/scripts run fdb-witness:test

# New exhaustive regression assertions (nonzero exit on unexpected failure)
pnpm --filter @workspace/scripts run fdb-witness:test:regression

# Both suites
pnpm --filter @workspace/scripts run fdb-witness:test:all

# Deterministic scientific JSON on stdout, without package-run banner
pnpm --filter @workspace/scripts exec tsx src/fdb-witness/regression/report.ts

# Optional, separate volatile provenance metadata
pnpm --filter @workspace/scripts exec tsx src/fdb-witness/regression/report.ts --with-metadata
```

The default new report contains no time or Git metadata and is suitable for
byte-for-byte comparisons. With `--with-metadata`, compare only `results`;
`metadata` contains the timestamp, full commit hash, and working-tree dirty flag.
This does **not** change the old CLI's timestamped output or frozen baselines.
No report command writes a file. Redirect new reports only to a new filename,
never over the old frozen outputs.

## What is tested

- Independent Cartesian coverage: 64 codons, eight masks, and all 216 admissible
  codon/mask pairs at each of A/C/G/U, including 64 zero masks per origin.
- Chemical profile normalization; explicitly M(base) XOR M(origin), not R XOR S.
- R invariance; S/M XOR-with-mask laws and exact S/M mask recovery.
- G/U meet and A/C join, with explicit rejection of the opposite polarity for
  a single A edit at each of the three positions.
- Full recoding of every codon: correct keto target, idempotence, no remaining
  nonzero admissible edit, terminal M=000 at G/U and M=111 at A/C.
- Independently enumerated single A->G edges: 48 unique edges, 16 per position.
  Boundary membership is calculated directly from uniform chemical properties
  matching the origin, then cross-checked against the witness's profile zeros.
  "Enter" means outside->inside the union R=000 or S=000 or M=000.
  "Stay" includes both inside->inside and outside->outside.
- Persistent expected counts in `boundary.expected.json`: A 0/18/30,
  C 9/9/30, G 18/0/30, U 9/9/30; all partitions are 22 inside / 42 outside.
  The fixture also records the six entering G edges at each position.

## Expected-failure controls

The C->U control uses the existing test-only `adenosineOnly` configuration so C
incorrectly remains C, while admissibility is unchanged. Ordinary zero-violation
assertions must throw for S/M XOR, recovery, and M polarity at every origin.

The other control complements **only the origin's M bit**. XOR and recovery
still hold because the complement cancels between before/after profiles.
Independent chemical-normalization and correct meet/join assertions must throw.
Thus checking XOR alone cannot silently validate wrong origin polarity.

Controls are not allowed to fail arbitrarily: each test first requires the
specific affected quantity to be nonzero and then requires an AssertionError
from the corresponding normal assertion. An undetected control fails the suite.
They never change the source rules or the old mutation harness.
