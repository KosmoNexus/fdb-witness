import { useState, useCallback } from 'react';
import { BASES } from '../lib/witness/bases';
import { runCheck1, type Check1Result } from '../lib/witness/checks';
import { runCheck2, type Check2Result } from '../lib/witness/checks';
import { runCheck3, type Check3Result } from '../lib/witness/checks';
import { runCheck4, type Check4Result } from '../lib/witness/checks';
import { runCheck5, type Check5Result } from '../lib/witness/checks';
import { runCheck6, type Check6Result } from '../lib/witness/checks';
import { runCheck7, type Check7Result } from '../lib/witness/checks';
import { runCheck8, type Check8Result } from '../lib/witness/checks';
import { runCheck9, type Check9Result } from '../lib/witness/checks';
import { runCheck10, type Check10Result } from '../lib/witness/checks';
import { runCheck11, type Check11Result } from '../lib/witness/checks';
import { runCheck12, type Check12Result } from '../lib/witness/check12';
import { runCheck13, runCheck14, runCheck15, type Check13Result, type Check14Result, type Check15Result } from '../lib/witness/fano';
import { ALL_CORRUPTIONS, diffCheckBlocks, type CheckDiff, type Corruption } from '../lib/witness/harness';

export type CheckResults = {
  check1?: Check1Result;
  check2?: Check2Result;
  check3?: Check3Result;
  check4?: Check4Result;
  check5?: Check5Result;
  check6?: Check6Result;
  check7?: Check7Result;
  check8?: Check8Result;
  check9?: Check9Result;
  check10?: Check10Result;
  check11?: Check11Result;
  check12?: Check12Result;
  check13?: Check13Result;
  check14?: Check14Result;
  check15?: Check15Result;
};

export type CheckStatus = 'pending' | 'running' | 'done';
export type CheckStatuses = Record<number, CheckStatus>;

// We need a simple serializer for diffing because diffCheckBlocks compares string output.
// We'll write a simple JSON stringify with formatting.
const serializeCheck = (res: unknown) => JSON.stringify(res, null, 2);

export function useWitness() {
  const [state, setState] = useState<'idle' | 'running' | 'done'>('idle');
  const [statuses, setStatuses] = useState<CheckStatuses>({});
  const [results, setResults] = useState<CheckResults>({});
  
  const [mutationState, setMutationState] = useState<'idle' | 'running' | 'done'>('idle');
  const [activeCorruption, setActiveCorruption] = useState<Corruption | null>(null);
  const [mutationDiffs, setMutationDiffs] = useState<CheckDiff[]>([]);

  const runBaseline = useCallback(async () => {
    setState('running');
    setStatuses({});
    setResults({});
    setMutationState('idle');
    setMutationDiffs([]);
    setActiveCorruption(null);
    
    const setStatus = (num: number, status: CheckStatus) => setStatuses(s => ({ ...s, [num]: status }));
    const setResult = (num: number, result: any) => setResults(r => ({ ...r, [`check${num}`]: result }));

    const checks = [
      { num: 1, fn: () => runCheck1() },
      { num: 2, fn: () => runCheck2() },
      { num: 3, fn: () => runCheck3() },
      { num: 4, fn: () => runCheck4() },
      { num: 5, fn: () => runCheck5() },
      { num: 6, fn: () => runCheck6() },
      { num: 7, fn: () => runCheck7() },
      { num: 8, fn: () => runCheck8() },
      { num: 9, fn: () => runCheck9() },
      { num: 10, fn: () => runCheck10() },
      { num: 11, fn: () => runCheck11() },
      { num: 12, fn: () => runCheck12() },
      { num: 13, fn: () => runCheck13() },
      { num: 14, fn: () => runCheck14() },
      { num: 15, fn: () => runCheck15() },
    ];

    for (const check of checks) {
      setStatus(check.num, 'running');
      // allow UI to paint
      await new Promise(r => setTimeout(r, 50));
      const res = check.fn();
      setResult(check.num, res);
      setStatus(check.num, 'done');
    }

    setState('done');
  }, []);

  const runMutation = useCallback(async (corruptionId: string) => {
    const corruption = ALL_CORRUPTIONS.find(c => c.label === corruptionId);
    if (!corruption) return;
    
    setMutationState('running');
    setActiveCorruption(corruption);
    setMutationDiffs([]);

    // We run all 12 checks with corruption config, compare to current results
    await new Promise(r => setTimeout(r, 50));

    const diffs: CheckDiff[] = [];

    const getOrigin = () => corruption.config.forcedOrigin ? BASES.find(b => b.symbol === corruption.config.forcedOrigin) : undefined;

    const checks = [
      { num: 1, name: 'Check 1 (Alphabet)', fn: () => runCheck1(corruption.config), baseline: results.check1 },
      { num: 2, name: 'Check 2 (Klein structure)', fn: () => runCheck2(corruption.config), baseline: results.check2 },
      { num: 3, name: 'Check 3 (Torsor)', fn: () => runCheck3(corruption.config), baseline: results.check3 },
      { num: 4, name: 'Check 4 (Codon space)', fn: () => runCheck4(corruption.config), baseline: results.check4 },
      { num: 5, name: 'Check 5 (Transversality)', fn: () => runCheck5(corruption.config), baseline: results.check5 },
      { num: 6, name: 'Check 6 (Split)', fn: () => runCheck6(corruption.config), baseline: results.check6 },
      { num: 7, name: 'Check 7 (Recoding dynamics)', fn: () => runCheck7(corruption.config), baseline: results.check7 },
      { num: 8, name: 'Check 8 (Edit recovery)', fn: () => runCheck8(corruption.config, getOrigin()), baseline: results.check8 },
      { num: 9, name: 'Check 9 (Intertwining)', fn: () => runCheck9(corruption.config), baseline: results.check9 },
      { num: 10, name: 'Check 10 (Reachability)', fn: () => runCheck10(corruption.config), baseline: results.check10 },
      { num: 11, name: 'Check 11 (Ambient symmetry)', fn: () => runCheck11(corruption.config), baseline: results.check11 },
      { num: 12, name: 'Check 12 (Charge law)', fn: () => runCheck12(), baseline: results.check12 },
      { num: 13, name: 'Check 13 (Involutions)', fn: () => runCheck13(corruption.config), baseline: results.check13 },
      { num: 14, name: 'Check 14 (Projective frame)', fn: () => runCheck14(corruption.config), baseline: results.check14 },
      { num: 15, name: 'Check 15 (Frame diagonal)', fn: () => runCheck15(corruption.config), baseline: results.check15 },
    ];

    for (const check of checks) {
      if (!check.baseline) continue;
      const res = check.fn();
      const diff = diffCheckBlocks(serializeCheck(check.baseline), serializeCheck(res));
      diffs.push({
        checkName: check.name,
        changed: diff.changed,
        firstDifferingLine: diff.firstDifferingLine
      });
      // yield to render
      await new Promise(r => setTimeout(r, 10));
    }

    setMutationDiffs(diffs);
    setMutationState('done');
  }, [results]);

  return {
    state,
    statuses,
    results,
    runBaseline,
    mutationState,
    activeCorruption,
    mutationDiffs,
    runMutation,
    corruptions: ALL_CORRUPTIONS
  };
}
