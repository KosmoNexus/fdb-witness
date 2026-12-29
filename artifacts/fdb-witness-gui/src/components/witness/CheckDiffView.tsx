import { type Corruption, type CheckDiff } from '@/lib/witness/harness';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  corruption: Corruption;
  state: 'idle' | 'running' | 'done';
  diffs: CheckDiff[];
}

export function CheckDiffView({ corruption, state, diffs }: Props) {
  if (state === 'running') {
    return (
      <div className="flex flex-col items-center justify-center py-10 gap-3 text-primary">
        <Loader2 className="h-5 w-5 animate-spin" />
        <div>APPLYING CORRUPTION...</div>
      </div>
    );
  }

  const changed = diffs.filter((d) => d.changed);
  const unchanged = diffs.filter((d) => !d.changed);

  return (
    <div className="space-y-4">
      <div className="bg-accent/50 p-3 rounded border border-border">
        <div className="text-muted-foreground mb-1">DESCRIPTION</div>
        <div className="text-foreground">{corruption.description}</div>
      </div>

      {changed.length === 0 ? (
        <div className="border border-destructive bg-destructive/10 p-4 rounded text-destructive space-y-2">
          <div className="font-bold text-sm tracking-widest">NOTICE: NO CHECKS CHANGED</div>
          <div>
            No check output changed under this corruption. This means none of the checks 1–11 are sensitive to the corrupted premise.
            This is a defect in the checks, not in the corruption.
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <div className="text-muted-foreground mb-2">CHANGED CHECKS ({changed.length})</div>
            <div className="space-y-1">
              {changed.map(d => (
                <div key={d.checkName} className="flex flex-col p-2 bg-primary/10 border border-primary/20 rounded text-primary">
                  <span className="font-bold">{d.checkName}</span>
                  <span className="text-[10px] opacity-80">first differing line: {d.firstDifferingLine ?? '?'}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="text-muted-foreground mb-2">UNCHANGED CHECKS ({unchanged.length})</div>
            <div className="space-y-1">
              {unchanged.map(d => (
                <div key={d.checkName} className="p-2 border border-border rounded text-muted-foreground">
                  {d.checkName}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
