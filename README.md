# fdb-witness

Repository: https://github.com/KosmoNexus/fdb-witness

A TypeScript witness for the finite combinatorial claims of the manuscript
*Toward Formal Deductive Biology*. See
[the witness documentation](scripts/src/fdb-witness/README.md) for the checks,
and the [regression tests](scripts/src/fdb-witness/regression/README.md).

## Run

Requires Node.js 24 and pnpm.

```bash
pnpm install
pnpm --filter @workspace/scripts run fdb-witness           # baseline
pnpm --filter @workspace/scripts run fdb-witness:test:all  # all tests
```

## About this public copy

This repository was published with fresh history. Commit hashes recorded in the
READMEs, the manifest and the frozen output headers refer to the private
development history and **do not exist here**. To cite this code, use a commit
hash from this repository.

The manuscript and working notes are not included.

No license file is included yet.
