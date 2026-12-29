import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { type CheckResults, type CheckStatuses } from "@/hooks/use-witness";
import { Loader2 } from "lucide-react";
import { Check1Data, Check2Data, Check3Data, Check4Data, Check5Data, Check6Data, Check7Data, Check8Data, Check9Data, Check10Data, Check11Data, Check12Data, Check13Data, Check14Data, Check15Data } from "./CheckData";

interface Props {
  results: CheckResults;
  statuses: CheckStatuses;
}

const checkTitles: Record<number, string> = {
  1: "Alphabet",
  2: "Klein structure",
  3: "Torsor",
  4: "Codon space",
  5: "Transversality",
  6: "Split",
  7: "Recoding dynamics",
  8: "Edit recovery",
  9: "Intertwining",
  10: "Reachability lattice",
  11: "Ambient symmetry",
  12: "Charge law",
  13: "Fixed-point-free involutions",
  14: "Projective frame",
  15: "Frame diagonal",
};

export function CheckAccordion({ results, statuses }: Props) {
  return (
    <Accordion type="multiple" className="w-full space-y-2 font-mono">
      {Array.from({ length: 15 }).map((_, i) => {
        const num = i + 1;
        const status = statuses[num];
        const res = (results as any)[`check${num}`];

        if (!status) return null;

        return (
          <AccordionItem key={num} value={`check-${num}`} className="border border-border bg-background rounded-md overflow-hidden">
            <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-accent/50 group text-sm data-[state=open]:bg-accent/30 data-[state=open]:border-b data-[state=open]:border-border transition-none">
              <div className="flex items-center gap-4 text-left">
                <span className="text-muted-foreground w-16">CHK_{num.toString().padStart(2, '0')}</span>
                <span className="font-bold">{checkTitles[num]}</span>
                {status === 'running' && <Loader2 className="h-3 w-3 animate-spin text-primary" />}
              </div>
            </AccordionTrigger>
            <AccordionContent className="p-4 bg-background text-xs">
              {status === 'running' ? (
                <div className="text-muted-foreground animate-pulse">Computing values...</div>
              ) : res ? (
                <div className="space-y-6">
                  {num === 1 && <Check1Data data={res} />}
                  {num === 2 && <Check2Data data={res} />}
                  {num === 3 && <Check3Data data={res} />}
                  {num === 4 && <Check4Data data={res} />}
                  {num === 5 && <Check5Data data={res} />}
                  {num === 6 && <Check6Data data={res} />}
                  {num === 7 && <Check7Data data={res} />}
                  {num === 8 && <Check8Data data={res} />}
                  {num === 9 && <Check9Data data={res} />}
                  {num === 10 && <Check10Data data={res} />}
                  {num === 11 && <Check11Data data={res} />}
                  {num === 12 && <Check12Data data={res} />}
                  {num === 13 && <Check13Data data={res} />}
                  {num === 14 && <Check14Data data={res} />}
                  {num === 15 && <Check15Data data={res} />}
                </div>
              ) : (
                <div className="text-destructive">Failed to acquire result.</div>
              )}
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
