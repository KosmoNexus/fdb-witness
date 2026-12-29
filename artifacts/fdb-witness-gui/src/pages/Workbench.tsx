import { useState } from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { useWitness } from '@/hooks/use-witness';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { CheckAccordion } from '@/components/witness/CheckAccordion';
import { Play, Activity, TerminalSquare, AlertTriangle, Search, Microscope } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CheckDiffView } from '@/components/witness/CheckDiffView';

export default function Workbench() {
  const witness = useWitness();

  return (
    <div className="h-screen w-full bg-background flex flex-col font-sans overflow-hidden">
      <header className="h-14 border-b border-border flex items-center px-4 justify-between bg-card shrink-0">
        <div className="flex items-center gap-2 text-foreground font-mono text-sm tracking-tight">
          <Microscope className="h-4 w-4 text-primary" />
          <span className="font-bold">FDB_WITNESS</span>
          <span className="text-muted-foreground ml-2">v1.0</span>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground">
          <div className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-primary/50" />
            CLIENT_COMPUTE
          </div>
          <div>FDBLean Read: NO</div>
        </div>
      </header>

      <PanelGroup direction="horizontal" className="flex-1">
        {/* PANEL 1: CONTROL & STATUS */}
        <Panel defaultSize={20} minSize={15} maxSize={30} className="bg-background flex flex-col">
          <div className="p-4 border-b border-border shrink-0">
            <h2 className="text-xs uppercase font-mono tracking-widest text-muted-foreground mb-4">Execution Control</h2>
            <Button 
              onClick={witness.runBaseline} 
              disabled={witness.state === 'running'}
              className="w-full font-mono text-xs h-9 justify-start gap-2"
              variant="secondary"
            >
              {witness.state === 'running' ? (
                <Activity className="h-3 w-3 animate-spin" />
              ) : (
                <Play className="h-3 w-3" />
              )}
              {witness.state === 'idle' ? 'INITIATE RUN' : witness.state === 'running' ? 'COMPUTING...' : 'RE-RUN BASELINE'}
            </Button>
          </div>
          
          <ScrollArea className="flex-1 font-mono text-xs">
            <div className="p-4 flex flex-col gap-2">
              <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Progress</h3>
              {Array.from({ length: 15 }).map((_, i) => {
                const num = i + 1;
                const status = witness.statuses[num];
                return (
                  <div key={num} className={cn("flex items-center justify-between p-2 rounded border border-transparent", 
                    status === 'running' && "bg-primary/5 border-primary/20 text-primary",
                    status === 'done' && "text-foreground",
                    !status && "text-muted-foreground"
                  )}>
                    <span>CHK_{num.toString().padStart(2, '0')}</span>
                    <span>
                      {status === 'running' ? '[EXEC]' : status === 'done' ? '[DONE]' : '[WAIT]'}
                    </span>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        </Panel>

        <PanelResizeHandle className="w-1 bg-border/50 hover:bg-primary transition-colors cursor-col-resize" />

        {/* PANEL 2: CHECKS OUTPUT */}
        <Panel defaultSize={55} minSize={30}>
          <div className="h-full flex flex-col bg-card">
            <div className="h-10 border-b border-border flex items-center px-4 shrink-0 bg-card/50 backdrop-blur">
              <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
                <TerminalSquare className="h-3 w-3" />
                PRIMARY_OUTPUT
              </div>
            </div>
            <ScrollArea className="flex-1 p-4">
              {witness.state === 'idle' ? (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground font-mono text-sm gap-4 py-20">
                  <TerminalSquare className="h-8 w-8 opacity-20" />
                  <p>AWAITING INITIATION</p>
                </div>
              ) : (
                <CheckAccordion results={witness.results} statuses={witness.statuses} />
              )}
            </ScrollArea>
          </div>
        </Panel>

        <PanelResizeHandle className="w-1 bg-border/50 hover:bg-primary transition-colors cursor-col-resize" />

        {/* PANEL 3: MUTATION HARNESS */}
        <Panel defaultSize={25} minSize={20} maxSize={40} className="bg-background flex flex-col border-l border-border">
          <div className="h-10 border-b border-border flex items-center px-4 shrink-0 bg-card">
            <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
              <AlertTriangle className="h-3 w-3" />
              MUTATION_HARNESS
            </div>
          </div>
          
          <ScrollArea className="flex-1 font-mono text-xs">
            <div className="p-4 flex flex-col gap-6">
              <div className="space-y-4">
                <p className="text-muted-foreground leading-relaxed">
                  Select a corruption mode to verify check sensitivity. 
                  A failure to change output indicates a defective test.
                </p>
                
                <div className="flex flex-col gap-2">
                  {witness.corruptions.map(c => (
                    <Button 
                      key={c.label}
                      variant="outline" 
                      className={cn("h-auto py-3 px-3 justify-start font-mono text-left whitespace-normal",
                        witness.activeCorruption?.label === c.label && "border-primary text-primary bg-primary/5"
                      )}
                      disabled={witness.state !== 'done' || witness.mutationState === 'running'}
                      onClick={() => witness.runMutation(c.label)}
                    >
                      <div className="flex flex-col gap-1">
                        <span className="font-bold break-all">MODE: {c.label.replace('corruption-', '').toUpperCase()}</span>
                      </div>
                    </Button>
                  ))}
                </div>
              </div>

              {witness.activeCorruption && (
                <div className="pt-4 border-t border-border">
                  <CheckDiffView 
                    corruption={witness.activeCorruption} 
                    state={witness.mutationState} 
                    diffs={witness.mutationDiffs} 
                  />
                </div>
              )}
            </div>
          </ScrollArea>
        </Panel>
      </PanelGroup>
    </div>
  );
}
