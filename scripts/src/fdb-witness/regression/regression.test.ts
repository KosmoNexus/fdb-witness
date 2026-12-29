import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { BASES, type BaseSymbol } from '../bases.js';
import {
  allCodons, allEditVectors, applyEdit, codonStr, isAdmissible, parseCodon,
  type EditVector,
} from '../codons.js';
import { allProfiles, Mbit } from '../profiles.js';
import {
  inChemicalBoundary, measureBoundary, measureLaws, measureTerminus,
  scientificResults, singleAtoGEdits,
} from './compute.js';

type BoundaryCounts = {
  inside: number; outside: number; edges: number;
  enter: number; leave: number; stay: number;
};
const expected = JSON.parse(readFileSync(
  new URL('./boundary.expected.json', import.meta.url), 'utf8',
)) as {
  byOrigin: Record<BaseSymbol, BoundaryCounts>;
  gEnteringByPosition: string[][];
};
const key = (mask: readonly number[]) => mask.join('');
const assertZero = (value: number, law: string) => assert.equal(value, 0, law);

// This Cartesian product and these masks are generated independently of the
// witness generators. Membership uses chemical input data, not Lean or a
// copied base-to-bit lookup table.
const independentCodons = BASES.flatMap((a) =>
  BASES.flatMap((b) => BASES.map((c) => [a, b, c] as const)));
const independentMasks: EditVector[] = [];
for (const a of [0, 1] as const) for (const b of [0, 1] as const) {
  for (const c of [0, 1] as const) independentMasks.push([a, b, c]);
}

test('enumeration has all 64 unique codons and all eight unique masks', () => {
  assert.equal(independentCodons.length, 64);
  assert.equal(new Set(independentCodons.map(codonStr)).size, 64);
  assert.deepEqual(new Set(allCodons().map(codonStr)),
    new Set(independentCodons.map(codonStr)));
  assert.equal(new Set(allEditVectors().map(key)).size, 8);
  assert.deepEqual(new Set(allEditVectors().map(key)),
    new Set(independentMasks.map(key)));
});

test('M is intrinsic chemical M(base) XOR M(origin) for all 16 base/origin pairs', () => {
  let pairs = 0;
  for (const base of BASES) for (const origin of BASES) {
    pairs++;
    assert.equal(Mbit(base, origin),
      Number(base.wcFace === 'amino') ^ Number(origin.wcFace === 'amino'),
      `M(${base.symbol};${origin.symbol})`);
  }
  assert.equal(pairs, 16);
});

for (const origin of BASES) {
  const prefix = `origin ${origin.symbol}`;
  const laws = measureLaws(origin);

  test(`${prefix}: all 216 admissible pairs, including 64 zero masks`, () => {
    const actual = new Set<string>(), independent = new Set<string>();
    for (const codon of allCodons()) for (const mask of allEditVectors()) {
      if (isAdmissible(codon, mask)) actual.add(`${codonStr(codon)}:${key(mask)}`);
    }
    for (const codon of independentCodons) for (const mask of independentMasks) {
      if (mask.every((bit, i) => bit === 0 || codon[i]!.wcFace === 'amino')) {
        independent.add(`${codonStr(codon)}:${key(mask)}`);
      }
    }
    assert.deepEqual(actual, independent);
    assert.equal(actual.size, 216);
    assert.equal(laws.pairs, 216);
    assert.equal(laws.zeroMasks, 64);
    assert.equal(laws.pairs - laws.zeroMasks, 152);
  });

  test(`${prefix}: before/after profiles agree with independent chemical predicates`, () => {
    assertZero(laws.violations.rChemicalProfile, `${prefix}: R chemical profile`);
    assertZero(laws.violations.sChemicalProfile, `${prefix}: S chemical profile`);
    assertZero(laws.violations.mOriginXor, `${prefix}: M origin normalization`);
  });

  for (const [field, label] of [
    ['rInvariant', 'R invariance'],
    ['sXor', 'S_after = S_before XOR mask'],
    ['mXor', 'M_after = M_before XOR mask'],
    ['sRecovery', 'exact S-mask recovery'],
    ['mRecovery', 'exact M-mask recovery'],
  ] as const) {
    test(`${prefix}: ${label} for every admissible pair`, () => {
      assertZero(laws.violations[field], `${prefix}: ${label}`);
    });
  }

  test(`${prefix}: correct ${laws.polarity} polarity for every admissible pair`, () => {
    assertZero(laws.violations.mPolarity, `${prefix}: M ${laws.polarity}`);
  });

  test(`${prefix}: opposite polarity explicitly fails for a single A edit at each position`, () => {
    const codon = parseCodon('AAA');
    for (const position of [0, 1, 2] as const) {
      const mask: [0 | 1, 0 | 1, 0 | 1] = [0, 0, 0];
      mask[position] = 1;
      assert.equal(isAdmissible(codon, mask), true);
      const edited = applyEdit(codon, mask);
      assert.equal(edited[position].symbol, 'G');
      const before = allProfiles(codon, origin).M;
      const after = allProfiles(edited, origin).M;
      const meet = before.map((bit, i) => bit & (1 - mask[i]!));
      const join = before.map((bit, i) => bit | mask[i]!);
      const correct = origin.wcFace === 'keto' ? meet : join;
      const opposite = origin.wcFace === 'keto' ? join : meet;
      assert.deepEqual(after, correct);
      assert.throws(() => assert.deepEqual(after, opposite),
        { name: 'AssertionError', code: 'ERR_ASSERTION' });
    }
  });

  test(`${prefix}: full recoding is terminal and idempotent for all 64 codons`, () => {
    const result = measureTerminus(origin);
    assert.equal(result.codons, 64);
    for (const field of [
      'allKetoViolations', 'idempotenceViolations', 'noRemainingEditsViolations',
      'terminalMViolations', 'chemicalTargetViolations',
    ] as const) assertZero(result[field], `${prefix}: ${field}`);
  });

  test(`${prefix}: independent 48-edge boundary enumeration matches persistent expectations`, () => {
    const { origin: _origin, enteringByPosition, ...counts } = measureBoundary(origin);
    assert.deepEqual(counts, expected.byOrigin[origin.symbol]);
    assert.equal(counts.enter + counts.leave + counts.stay, 48);
    assert.equal(enteringByPosition.flat().length, counts.enter);
    // Cross-check the independent chemical predicate against the witness's
    // zero-profile-union definition on every codon, not just aggregate counts.
    for (const codon of independentCodons) {
      const viaProfiles = Object.values(allProfiles(codon, origin))
        .some((profile) => profile.every((bit) => bit === 0));
      assert.equal(inChemicalBoundary(codon, origin), viaProfiles,
        `${prefix}: ${codonStr(codon)}`);
    }
  });

  test(`${prefix}: expected-failure C->C control is caught by XOR and recovery assertions`, () => {
    const bad = measureLaws(origin, { recoding: { adenosineOnly: true } });
    assert.equal(bad.pairs, 216);
    assertZero(bad.violations.rInvariant, 'control must retain R invariance');
    for (const field of ['sXor', 'mXor', 'sRecovery', 'mRecovery', 'mPolarity'] as const) {
      assert.ok(bad.violations[field] > 0, `${prefix}: control must break ${field}`);
      assert.throws(() => assertZero(bad.violations[field], `${prefix}: ${field}`),
        { name: 'AssertionError', code: 'ERR_ASSERTION' });
    }
  });

  test(`${prefix}: flipped M-origin bit is detected even though M-XOR still holds`, () => {
    const bad = measureLaws(origin, { flipMOrigin: true });
    assert.equal(bad.pairs, 216);
    // Complementing both before/after M cancels in XOR. These alone cannot
    // detect wrong normalization; chemical normalization and polarity must.
    assertZero(bad.violations.mXor, 'flipped-origin XOR cancellation');
    assertZero(bad.violations.mRecovery, 'flipped-origin recovery cancellation');
    for (const field of ['mOriginXor', 'mPolarity'] as const) {
      assert.ok(bad.violations[field] > 0, `${prefix}: control must break ${field}`);
      assert.throws(() => assertZero(bad.violations[field], `${prefix}: ${field}`),
        { name: 'AssertionError', code: 'ERR_ASSERTION' });
    }
  });
}

test('independent 48-edge enumeration is complete, unique, and matches actual witness edits', () => {
  const edges = singleAtoGEdits();
  const actual = new Set<string>(), independent = new Set<string>();
  for (const edge of edges) {
    const mask: [0 | 1, 0 | 1, 0 | 1] = [0, 0, 0];
    mask[edge.position - 1] = 1;
    assert.equal(isAdmissible(edge.before, mask), true);
    assert.equal(edge.before[edge.position - 1]!.symbol, 'A');
    assert.equal(edge.after[edge.position - 1]!.symbol, 'G');
    assert.equal(codonStr(applyEdit(edge.before, mask)), codonStr(edge.after));
    independent.add(`${codonStr(edge.before)}:${edge.position}:${codonStr(edge.after)}`);
  }
  for (const codon of allCodons()) for (const position of [0, 1, 2] as const) {
    if (codon[position].symbol !== 'A') continue;
    const mask: [0 | 1, 0 | 1, 0 | 1] = [0, 0, 0];
    mask[position] = 1;
    actual.add(`${codonStr(codon)}:${position + 1}:${codonStr(applyEdit(codon, mask))}`);
  }
  assert.equal(edges.length, 48);
  assert.equal(independent.size, 48);
  assert.deepEqual(independent, actual);
  for (const position of [1, 2, 3]) {
    assert.equal(edges.filter((edge) => edge.position === position).length, 16);
  }
});

test('G has exactly six entering edits at each position, matching the persistent edge lists', () => {
  const origin = BASES.find((base) => base.symbol === 'G')!;
  const result = measureBoundary(origin);
  assert.deepEqual(result.enteringByPosition.map((edges) => edges.length), [6, 6, 6]);
  assert.deepEqual(result.enteringByPosition, expected.gEnteringByPosition);
});

test('scientific results are deterministic and contain no timestamps or provenance metadata', () => {
  const first = JSON.stringify(scientificResults());
  const second = JSON.stringify(scientificResults());
  assert.equal(first, second);
  assert.doesNotMatch(first, /generatedAt|runTimestamp|gitCommitHash|metadata/);
});

test('report CLI repeats byte-for-byte; optional timestamp metadata is separate from results', () => {
  const report = fileURLToPath(new URL('./report.ts', import.meta.url));
  const run = (...args: string[]) => execFileSync(
    process.execPath, ['--import', 'tsx', report, ...args], { encoding: 'utf8' });
  const first = run(), second = run();
  assert.equal(first, second);
  assert.deepEqual(JSON.parse(first), scientificResults());
  const wrapped = JSON.parse(run('--with-metadata'));
  assert.deepEqual(wrapped.results, JSON.parse(first));
  assert.deepEqual(Object.keys(wrapped).sort(), ['metadata', 'results']);
  assert.equal(Number.isNaN(Date.parse(wrapped.metadata.generatedAt)), false);
  assert.match(wrapped.metadata.gitCommitHash, /^[a-f0-9]{40}$/);
  assert.equal(typeof wrapped.metadata.workingTreeDirty, 'boolean');
});
