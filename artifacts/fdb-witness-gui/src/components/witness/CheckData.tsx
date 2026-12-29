import React from 'react';
import { type Check1Result, type Check2Result, type Check3Result, type Check4Result, type Check5Result, type Check6Result, type Check7Result, type Check8Result, type Check9Result, type Check10Result, type Check11Result } from "@/lib/witness/checks";
import { type Check12Result } from "@/lib/witness/check12";
import { type Check13Result, type Check14Result, type Check15Result } from "@/lib/witness/fano";

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-3 border-b border-border/50 pb-1">{children}</div>
);

const Block = ({ children }: { children: React.ReactNode }) => (
  <div className="mb-6 last:mb-0">{children}</div>
);

const Table = ({ headers, rows }: { headers: string[], rows: React.ReactNode[][] }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-left border-collapse whitespace-nowrap">
      <thead>
        <tr>
          {headers.map((h, i) => (
            <th key={i} className="font-normal text-muted-foreground border-b border-border p-2 bg-accent/30">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="border-b border-border/50 hover:bg-accent/20">
            {row.map((cell, j) => (
              <td key={j} className="p-2">{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export function Check1Data({ data }: { data: Check1Result }) {
  return (
    <Block>
      <div className="mb-4">Alphabet Cardinality: <span className="text-primary">{data.alphabetCardinality}</span></div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {data.relations.map(rel => (
          <div key={rel.name} className="border border-border rounded p-3 bg-accent/10">
            <div className="font-bold text-primary mb-2 text-sm">{rel.name}</div>
            <div className="mb-1">Involution: {rel.isInvolution ? 'YES' : 'NO'}</div>
            <div className="mb-2">Fixed points: {rel.fixedPointCount}</div>
            <div className="text-muted-foreground">
              {rel.graph.map(edge => `${edge[0]} → ${edge[1]}`).join(', ')}
            </div>
          </div>
        ))}
      </div>
    </Block>
  );
}

export function Check2Data({ data }: { data: Check2Result }) {
  return (
    <Block>
      <div className="mb-4 flex gap-6">
        <div>Group Order: <span className="text-primary">{data.groupOrder}</span></div>
        <div>Abelian: <span className="text-primary">{data.isAbelian ? 'YES' : 'NO'}</span></div>
      </div>
      
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div>
          <SectionTitle>Composition Table</SectionTitle>
          <div className="grid grid-cols-5 gap-1 text-center font-bold">
            <div className="p-2 bg-accent/30 border border-border">∘</div>
            {['id', 'τc', 'τt', 'τw'].map(h => <div key={h} className="p-2 bg-accent/30 border border-border">{h}</div>)}
            
            {['id', 'τc', 'τt', 'τw'].map(left => (
              <React.Fragment key={left}>
                <div className="p-2 bg-accent/30 border border-border">{left}</div>
                {['id', 'τc', 'τt', 'τw'].map(right => {
                  const res = data.compositionTable.find(r => r.left === left && r.right === right)?.result;
                  return <div key={right} className="p-2 border border-border bg-accent/10">{res}</div>
                })}
              </React.Fragment>
            ))}
          </div>
        </div>

        <div>
          <SectionTitle>Identity τc∘τt = τw</SectionTitle>
          <div className="mb-2">Agree on all inputs: <span className={data.tcTtEqualsTwo ? "text-primary" : "text-destructive"}>{data.tcTtEqualsTwo ? 'YES' : 'NO'}</span></div>
          <Table 
            headers={['Base', 'τc∘τt', 'τw']}
            rows={data.tcComposedTtGraph.map((edge, i) => [
              edge[0],
              edge[1],
              data.twGraph[i][1]
            ])}
          />
        </div>
      </div>
    </Block>
  );
}

export function Check3Data({ data }: { data: Check3Result }) {
  return (
    <Block>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div>
          <SectionTitle>Pairwise Transit Map</SectionTitle>
          <Table 
            headers={['From', 'To', 'Count', 'Witnesses']}
            rows={data.pairTransitCounts.map(row => [
              row.from,
              row.to,
              <span className="text-primary">{row.count}</span>,
              <span className="text-muted-foreground">{row.witnesses.join(', ')}</span>
            ])}
          />
        </div>
        <div>
          <SectionTitle>Count Distribution</SectionTitle>
          <Table 
            headers={['Transit Count', 'Occurrence Frequency']}
            rows={Object.entries(data.countDistribution).map(([count, freq]) => [
              count,
              freq
            ])}
          />
        </div>
      </div>
    </Block>
  );
}

export function Check4Data({ data }: { data: Check4Result }) {
  return (
    <Block>
      <div className="mb-4">Codon Space Cardinality: <span className="text-primary">{data.codonSpaceCardinality}</span></div>
      <div className="space-y-6">
        {data.byOrigin.map(originData => (
          <div key={originData.origin} className="border border-border rounded p-4">
            <div className="font-bold mb-4 text-primary">Origin: {originData.origin}</div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {originData.profiles.map(prof => (
                <div key={prof.name}>
                  <SectionTitle>π{prof.name} Fiber Distribution</SectionTitle>
                  <Table 
                    headers={['Vector', 'Codons']}
                    rows={Object.entries(prof.fiberSizeDistribution).map(([vec, count]) => [
                      vec,
                      count
                    ])}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Block>
  );
}

export function Check5Data({ data }: { data: Check5Result }) {
  return (
    <Block>
      <div className="space-y-6">
        {data.byOrigin.map(originData => (
          <div key={originData.origin} className="border border-border rounded p-4">
            <div className="font-bold mb-4 text-primary">Origin: {originData.origin}</div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {originData.pairwiseIntersections.map(pair => (
                <div key={`${pair.profile1}-${pair.profile2}`}>
                  <SectionTitle>π{pair.profile1} ∩ π{pair.profile2}</SectionTitle>
                  <div className="text-muted-foreground bg-accent/20 p-2 rounded max-h-32 overflow-y-auto break-all">
                    [{pair.intersectionSizes.join(', ')}]
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Block>
  );
}

export function Check6Data({ data }: { data: Check6Result }) {
  return (
    <Block>
      <div className="space-y-4">
        {data.byOrigin.map(originData => (
          <div key={originData.origin} className="flex flex-wrap gap-4 border border-border rounded p-4 items-start">
            <div className="font-bold text-primary w-full xl:w-24">Origin: {originData.origin}</div>
            
            <div className="bg-accent/10 border border-border rounded p-3 min-w-[200px]">
              <div className="text-muted-foreground mb-1">Zero-Profile</div>
              <div className="text-xl text-primary">{originData.zeroProfileCount}</div>
            </div>
            
            <div className="bg-accent/10 border border-border rounded p-3 min-w-[200px]">
              <div className="text-muted-foreground mb-1">Complement</div>
              <div className="text-xl text-primary">{originData.complementCount}</div>
            </div>

            <div className="bg-accent/10 border border-border rounded p-3 flex-1 min-w-[300px]">
              <div className="text-muted-foreground mb-2">Zero-Profile by Distinct Bases</div>
              <div className="flex gap-4">
                {Object.entries(originData.zeroProfileByDistinctBases).map(([bases, count]) => (
                  <div key={bases}>
                    <span className="text-foreground">{bases} bases:</span> <span className="text-primary">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Block>
  );
}

export function Check7Data({ data }: { data: Check7Result }) {
  // Guard against stale results from a previous run with the old result shape.
  if (!data.byOrigin) {
    return <div className="text-muted-foreground italic">Re-run baseline to see updated results.</div>;
  }

  // Determine wcFace for each origin symbol to label keto/amino
  const originLabel = (sym: string) => {
    const keto = ['G', 'U'];
    return keto.includes(sym) ? `${sym} (keto)` : `${sym} (amino)`;
  };

  return (
    <Block>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div>
          <SectionTitle>Recoding Graph (ρ)</SectionTitle>
          <div className="bg-accent/10 p-3 rounded border border-border text-lg tracking-widest text-primary">
            {data.recodingGraph.map(edge => `${edge[0]}→${edge[1]}`).join('  ')}
          </div>
          
          <div className="mt-4">
            <SectionTitle>Fixed Codons ({data.fixedCodons.length})</SectionTitle>
            <div className="bg-accent/10 p-3 rounded border border-border text-muted-foreground break-all">
              {data.fixedCodons.join(' ')}
            </div>
          </div>
        </div>

        <div>
          <SectionTitle>
            Profile law violations per origin
          </SectionTitle>
          <p className="text-muted-foreground mb-3 leading-relaxed">
            XOR form should be 0 at every origin.
            Meet form (πM∧¬E) expected 0 at keto origins; join form (πM∨E) expected 0 at amino origins.
          </p>
          <Table
            headers={['Origin', 'R-XOR', 'M-XOR', 'S-XOR', 'M-Meet', 'M-Join']}
            rows={data.byOrigin.map(row => [
              <span className="font-bold">{originLabel(row.originSymbol)}</span>,
              <span className={row.rXorViolations > 0 ? "text-destructive" : "text-primary"}>{row.rXorViolations}</span>,
              <span className={row.mXorViolations > 0 ? "text-destructive" : "text-primary"}>{row.mXorViolations}</span>,
              <span className={row.sXorViolations > 0 ? "text-destructive" : "text-primary"}>{row.sXorViolations}</span>,
              <span className="text-foreground">{row.mMeetViolations}</span>,
              <span className="text-foreground">{row.mJoinViolations}</span>,
            ])}
          />
        </div>
      </div>
    </Block>
  );
}

export function Check8Data({ data }: { data: Check8Result }) {
  if (!data.byProfile?.R) {
    return <div className="text-muted-foreground italic">Re-run baseline to see updated results.</div>;
  }
  return (
    <Block>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        Recovery attempts to reconstruct E from πP(x′) ⊕ πP(x).
        R is invariant so its XOR is always 0⃗ — recovery succeeds only for the trivial edit.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(['R', 'M', 'S'] as const).map(name => {
          const vals = data.byProfile[name];
          return (
            <div key={name} className="border border-border rounded p-4 bg-accent/10">
              <SectionTitle>π{name}-Profile Recovery</SectionTitle>
              <div className="flex gap-8 mt-2">
                <div>Attempted: <span className="text-foreground font-bold">{vals.attempted}</span></div>
                <div>Recovered: <span className="text-primary font-bold">{vals.recovered}</span></div>
              </div>
            </div>
          );
        })}
      </div>
    </Block>
  );
}

export function Check9Data({ data }: { data: Check9Result }) {
  return (
    <Block>
      <Table 
        headers={['Domain / Setup', 'Attempted', 'Agreeing (ρτc = τwρ)']}
        rows={[
          ['Base-level (both channels)', data.baseLevel.attempted, <span className="text-primary">{data.baseLevel.agreeing}</span>],
          ['Codon-level (coordinatewise)', data.codonLevel.attempted, <span className="text-primary">{data.codonLevel.agreeing}</span>],
          ['Base-level (Adenosine-only)', data.baseLevelAdenosineOnly.attempted, <span className="text-primary">{data.baseLevelAdenosineOnly.agreeing}</span>]
        ]}
      />
    </Block>
  );
}

export function Check10Data({ data }: { data: Check10Result }) {
  return (
    <Block>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
        <div className="space-y-4">
          <div className="flex justify-between border-b border-border pb-2">
            <span>Closed under addition</span>
            <span className="text-primary font-bold">{data.closedUnderAdditionCount} / 64</span>
          </div>
          <div className="flex justify-between border-b border-border pb-2">
            <span>Distinct reachable sets</span>
            <span className="text-primary font-bold">{data.distinctReachableSetCount}</span>
          </div>
          <div className="flex justify-between border-b border-border pb-2">
            <span>Nonzero vectors occurring as EV</span>
            <span className="text-primary font-bold">{data.nonzeroVectorsOccurringAsEditVector} / {data.nonzeroVectorsTotal}</span>
          </div>
        </div>

        <div>
          <SectionTitle>Distribution by Cardinality</SectionTitle>
          <Table 
            headers={['|R(x)|', 'Codons']}
            rows={Object.entries(data.distributionByCardinality)
              .sort((a, b) => Number(a[0]) - Number(b[0]))
              .map(([card, freq]) => [card, freq])}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div>
          <SectionTitle>Codons by Dimension of Reachable Set</SectionTitle>
          <Table 
            headers={['Dim', 'Codons']}
            rows={Object.entries(data.reachableSetsByDimension)
              .sort((a, b) => Number(a[0]) - Number(b[0]))
              .map(([dim, count]) => [dim, count])}
          />
        </div>
        <div>
          <SectionTitle>Distinct Reachable Subspaces by Dim (Prop. 11)</SectionTitle>
          <Table 
            headers={['Dim', 'Subspaces']}
            rows={Object.entries(data.distinctReachableSubspacesByDimension)
              .sort((a, b) => Number(a[0]) - Number(b[0]))
              .map(([dim, count]) => [
                dim,
                <span className="text-primary font-bold">{count}</span>
              ])}
          />
        </div>
        <div>
          <SectionTitle>All Linear Subspaces of F₂³</SectionTitle>
          <Table 
            headers={['Dim', 'Subspaces']}
            rows={Object.entries(data.linearSubspacesOfAmbientByDimension)
              .sort((a, b) => Number(a[0]) - Number(b[0]))
              .map(([dim, count]) => [dim, count])}
          />
        </div>
      </div>
    </Block>
  );
}

export function Check11Data({ data }: { data: Check11Result }) {
  return (
    <Block>
      <div className="flex gap-8 mb-6 bg-accent/10 border border-border p-4 rounded">
        <div>Total Invertible Maps (GL₃(F₂)): <span className="text-primary font-bold text-lg">{data.totalInvertibleMaps}</span></div>
        <div>Maps Preserving Family: <span className="text-primary font-bold text-lg">{data.mapsPreservingReachableSets}</span></div>
      </div>
      
      <SectionTitle>Explicit Preserving Maps</SectionTitle>
      <div className="flex flex-wrap gap-4">
        {data.preservingMapList.map((map, i) => (
          <div key={i} className="border border-border bg-background p-2 rounded flex flex-col items-center">
            {map.map((row, j) => (
              <div key={j} className="tracking-[0.5em] text-muted-foreground">{row}</div>
            ))}
          </div>
        ))}
      </div>
    </Block>
  );
}

export function Check13Data({ data }: { data: Check13Result }) {
  if (!data.fixedPointFreeInvolutions) {
    return <div className="text-muted-foreground italic">Re-run baseline to see updated results.</div>;
  }
  return (
    <Block>
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-accent/10 border border-border rounded p-3">
          <div className="text-muted-foreground mb-1">Functions f:B→B</div>
          <div className="text-xl text-primary font-bold">{data.functionCount}</div>
        </div>
        <div className="bg-accent/10 border border-border rounded p-3">
          <div className="text-muted-foreground mb-1">Involutions (f∘f=id)</div>
          <div className="text-xl text-primary font-bold">{data.involutionCount}</div>
        </div>
        <div className="bg-accent/10 border border-border rounded p-3">
          <div className="text-muted-foreground mb-1">Fixed-point-free involutions</div>
          <div className="text-xl text-primary font-bold">{data.fixedPointFreeInvolutionCount}</div>
        </div>
      </div>

      <SectionTitle>Mapping tables of every fixed-point-free involution</SectionTitle>
      <div className="flex flex-wrap gap-3 mb-6">
        {data.fixedPointFreeInvolutions.map((t, i) => (
          <div key={i} className="border border-border bg-background rounded p-3 font-mono text-xs">
            <div>A → {t.A}</div>
            <div>C → {t.C}</div>
            <div>G → {t.G}</div>
            <div>U → {t.U}</div>
          </div>
        ))}
      </div>

      <SectionTitle>Current named-relation tables (possibly mutated)</SectionTitle>
      <div className="flex flex-wrap gap-3 mb-6">
        {data.namedRelationTables.map((rel) => (
          <div key={rel.name} className="border border-border bg-background rounded p-3 font-mono text-xs">
            <div className="text-primary font-bold mb-1">{rel.name}</div>
            <div>A → {rel.graph.A}</div>
            <div>C → {rel.graph.C}</div>
            <div>G → {rel.graph.G}</div>
            <div>U → {rel.graph.U}</div>
          </div>
        ))}
      </div>

      <SectionTitle>Set-equality check</SectionTitle>
      <div className="flex gap-6">
        <div className="bg-accent/10 border border-border rounded p-3">
          <div className="text-muted-foreground mb-1">Full-table match {'{'}fpf{'}'}={'{'}τc,τt,τw{'}'}</div>
          <div className={`text-lg font-bold ${data.matchesNamedRelations ? 'text-primary' : 'text-destructive'}`}>
            {String(data.matchesNamedRelations)}
          </div>
        </div>
        <div className="bg-accent/10 border border-border rounded p-3">
          <div className="text-muted-foreground mb-1">Fourth fpf involution exists</div>
          <div className={`text-lg font-bold ${data.hasFourthFixedPointFreeInvolution ? 'text-destructive' : 'text-primary'}`}>
            {String(data.hasFourthFixedPointFreeInvolution)}
          </div>
        </div>
      </div>
    </Block>
  );
}

export function Check14Data({ data }: { data: Check14Result }) {
  if (!data.frameStabilizerMatrices) {
    return <div className="text-muted-foreground italic">Re-run baseline to see updated results.</div>;
  }
  return (
    <Block>
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-accent/10 border border-border rounded p-3">
          <div className="text-muted-foreground mb-1">Boolean matrices (2⁹)</div>
          <div className="text-xl text-primary font-bold">{data.booleanMatrixCount}</div>
        </div>
        <div className="bg-accent/10 border border-border rounded p-3">
          <div className="text-muted-foreground mb-1">|GL(3,F₂)|</div>
          <div className="text-xl text-primary font-bold">{data.invertibleMatrixCount}</div>
        </div>
      </div>

      <div className="mb-4 font-mono text-xs text-muted-foreground">
        Frame F = {'{'}{ data.frame.join(', ')}{'}'}  |  s = {data.distinguishedPoint}
      </div>

      <SectionTitle>Set-inclusion chain: preservingGL ⊆ frameStabilizer ⊆ GL(3,2)</SectionTitle>
      <div className="flex gap-6 mb-6">
        <div className="bg-accent/10 border border-border rounded p-3 min-w-[140px]">
          <div className="text-muted-foreground mb-1">|preservingGL|</div>
          <div className="text-xl text-primary font-bold">{data.chain.preservingGL}</div>
        </div>
        <div className="bg-accent/10 border border-border rounded p-3 min-w-[140px]">
          <div className="text-muted-foreground mb-1">|frameStabilizer|</div>
          <div className="text-xl text-primary font-bold">{data.chain.frameStabilizer}</div>
        </div>
        <div className="bg-accent/10 border border-border rounded p-3 min-w-[140px]">
          <div className="text-muted-foreground mb-1">|GL(3,2)|</div>
          <div className="text-xl text-primary font-bold">{data.chain.GL}</div>
        </div>
      </div>

      <div className="flex gap-6 mb-6">
        <div className="bg-accent/10 border border-border rounded p-3">
          <div className="text-muted-foreground mb-1">preservingGL ⊆ frameStab</div>
          <div className={`text-lg font-bold ${data.reachabilityPreservingSubsetOfFrameStabilizer ? 'text-primary' : 'text-destructive'}`}>
            {String(data.reachabilityPreservingSubsetOfFrameStabilizer)}
          </div>
        </div>
        <div className="bg-accent/10 border border-border rounded p-3">
          <div className="text-muted-foreground mb-1">pointStab = preservingGL</div>
          <div className={`text-lg font-bold ${data.pointStabilizerEqualsReachabilityPreserving ? 'text-primary' : 'text-destructive'}`}>
            {String(data.pointStabilizerEqualsReachabilityPreserving)}
          </div>
        </div>
      </div>

      <SectionTitle>Point-stabilizer matrices (fixing {data.distinguishedPoint})</SectionTitle>
      <div className="flex flex-wrap gap-3">
        {data.framePointStabilizerMatrices.map((rows, i) => (
          <div key={i} className="border border-border bg-background rounded p-2 flex flex-col items-center font-mono text-xs">
            {rows.map((row, j) => (
              <div key={j} className="tracking-[0.5em] text-muted-foreground">{row}</div>
            ))}
          </div>
        ))}
      </div>
    </Block>
  );
}

export function Check15Data({ data }: { data: Check15Result }) {
  if (!data.diagonalSet) {
    return <div className="text-muted-foreground italic">Re-run baseline to see updated results.</div>;
  }
  const boolCell = (v: boolean) => (
    <span className={v ? 'text-primary font-bold' : 'text-muted-foreground'}>{String(v)}</span>
  );
  return (
    <Block>
      <div className="font-mono text-xs text-muted-foreground mb-4">
        d₁₂={data.diagonalVectors[0]}  d₁₃={data.diagonalVectors[1]}  d₂₃={data.diagonalVectors[2]}
        {'  '}|{'  '}
        D = {'{'}{ data.diagonalSet.join(', ')}{'}'}
      </div>

      <SectionTitle>Algebraic properties</SectionTitle>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-left border-collapse text-xs font-mono">
          <tbody>
            {[
              ['d₁₂ + d₁₃ + d₂₃', data.diagonalSum],
              ['Sum = 000', boolCell(data.diagonalSumIsZero)],
              ['|D|', data.diagonalSetCardinality],
              ['Closed under XOR', boolCell(data.diagonalIsClosedUnderAddition)],
              ['Is linear subspace', boolCell(data.diagonalIsSubspace)],
            ].map(([label, val], i) => (
              <tr key={i} className="border-b border-border/50">
                <td className="p-2 text-muted-foreground w-48">{label}</td>
                <td className="p-2">{val}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <SectionTitle>Projective classification</SectionTitle>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-left border-collapse text-xs font-mono">
          <tbody>
            {[
              ['Is a projective line (2-dim subspace)', boolCell(data.diagonalIsLine)],
              ['Is a coordinate subspace', boolCell(data.diagonalIsCoordinate)],
              ['Occurs in edit-reachable family', boolCell(data.diagonalIsReachable)],
              ['Is a missed line', boolCell(data.diagonalIsMissedLine)],
            ].map(([label, val], i) => (
              <tr key={i} className="border-b border-border/50">
                <td className="p-2 text-muted-foreground w-48">{label}</td>
                <td className="p-2">{val}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <SectionTitle>All 7 projective lines of PG(2,2)</SectionTitle>
      <div className="flex flex-wrap gap-2">
        {data.allProjectiveLines.map((line, i) => {
          const isDiagonal = line.join(',') === data.diagonalSet.join(',');
          return (
            <div key={i} className={`border rounded p-2 font-mono text-xs ${isDiagonal ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground'}`}>
              {'{'}{ line.join(', ')}{'}'}
              {isDiagonal && <span className="ml-1 text-[10px]">← D</span>}
            </div>
          );
        })}
      </div>
    </Block>
  );
}

export function Check12Data({ data }: { data: Check12Result }) {
  return (
    <Block>
      <div className="bg-accent/10 border border-border rounded p-4 mb-6 text-muted-foreground">
        <div className="mb-2"><span className="text-foreground">Table Source:</span> {data.tableSource}</div>
        <div className="mb-2"><span className="text-foreground">Charge Convention:</span> {data.chargeConventionSource}</div>
        <div><span className="text-foreground">Summary:</span> {data.chargeConventionSummary}</div>
      </div>

      <div className="mb-6">
        <SectionTitle>Histidine edges in substitution graph (A→G deamination)</SectionTitle>
        <div className="flex gap-6">
          <div className="bg-accent/10 border border-border rounded p-3 min-w-[200px]">
            <div className="text-muted-foreground mb-1">His as source</div>
            <div className="text-xl text-primary font-bold">{data.substitutionGraphHis.edgesHisAsSource}</div>
          </div>
          <div className="bg-accent/10 border border-border rounded p-3 min-w-[200px]">
            <div className="text-muted-foreground mb-1">His as target</div>
            <div className="text-xl text-primary font-bold">{data.substitutionGraphHis.edgesHisAsTarget}</div>
            <div className="text-muted-foreground text-[10px] mt-1">expected 0</div>
          </div>
        </div>
      </div>

      {data.byHisValue.map(entry => (
        <div key={entry.hisCharge} className="mb-6">
          <SectionTitle>
            Charge change by position — His = {entry.hisCharge === 0.5 ? '+½' : entry.hisCharge > 0 ? `+${entry.hisCharge}` : `${entry.hisCharge}`}
          </SectionTitle>
          <Table
            headers={['Position', 'Negative (−)', 'Zero (0)', 'Positive (+)', 'Total']}
            rows={entry.byPosition.map(pos => [
              pos.position,
              pos.negative,
              pos.zero,
              <span className="text-primary font-bold">{pos.positive}</span>,
              pos.total
            ])}
          />
        </div>
      ))}
    </Block>
  );
}
