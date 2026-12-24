import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  GitCompareArrows,
  Loader2,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { BOOKMAKERS, BOOKMAKER_MAP, resolveBookingSlip } from '../../data/mockData';
import type { BookingSlip, ComparisonResult, Selection } from '../../types';
import {
  calculateImpliedProbability,
  classifyRiskLevel,
  compareSlips,
  getAverageConfidence,
} from '../../utils/betting';
import { MarketBadge } from '../MarketBadge';

interface InspectCompareTabProps {
  initialCode?: string;
  initialBookmakerId?: string;
  onSendToOptimiser: (selections: Selection[], bookmakerId: string, label: string) => void;
  onOpenMarketLegend?: () => void;
}

const RISK_STYLE: Record<string, string> = {
  Low: 'text-[#22D3EE]',
  Moderate: 'text-sky-400',
  High: 'text-amber-400',
  Extreme: 'text-rose-400',
};

export function InspectCompareTab({
  initialCode,
  initialBookmakerId,
  onSendToOptimiser,
  onOpenMarketLegend,
}: InspectCompareTabProps) {
  const [mode, setMode] = useState<'inspect' | 'compare'>('inspect');

  // Inspect state
  const [code, setCode] = useState(initialCode || '58CFLYL');
  const [bookmakerId, setBookmakerId] = useState(initialBookmakerId || 'bet9ja');
  const [inspected, setInspected] = useState<BookingSlip>(() =>
    resolveBookingSlip(initialCode || '58CFLYL', initialBookmakerId || 'bet9ja')
  );
  const [inspectError, setInspectError] = useState<string | null>(null);

  // Compare state
  const [codeA, setCodeA] = useState('58CFLYL');
  const [bookieA, setBookieA] = useState('bet9ja');
  const [codeB, setCodeB] = useState('BT9X4');
  const [bookieB, setBookieB] = useState('sportybet');
  const [comparison, setComparison] = useState<ComparisonResult>(() =>
    compareSlips(resolveBookingSlip('58CFLYL', 'bet9ja'), resolveBookingSlip('BT9X4', 'sportybet'))
  );
  const [compareError, setCompareError] = useState<string | null>(null);
  const [isInspecting, setIsInspecting] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [overlapMarkets, setOverlapMarkets] = useState<Record<string, { market: string; pick: string }>>({});

  const handleInspect = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      setInspectError('Enter a booking code to inspect.');
      return;
    }
    setInspectError(null);
    setIsInspecting(true);
    try {
      const response = await fetch('/api/v1/code/load', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookmaker: bookmakerId, code: cleanCode, country: 'ng' }),
      });
      if (response.ok) {
        const json = (await response.json()) as {
          data: {
            bookmaker: string;
            code: string;
            totalOdds: number;
            selections: Array<{
              id: string;
              matchId: string;
              home: string;
              away: string;
              competition: string;
              market: string;
              pick: string;
              odds: string;
              confidence: number;
              start_time: string;
            }>;
          };
        };
        const d = json.data;
        setInspected({
          code: d.code,
          bookmakerId: d.bookmaker,
          totalOdds: d.totalOdds,
          createdAt: new Date().toISOString(),
          selections: d.selections.map((s) => ({
            id: s.id,
            matchId: s.matchId,
            homeTeam: s.home,
            awayTeam: s.away,
            league: s.competition,
            kickoff: s.start_time,
            market: s.market,
            pick: s.pick,
            odds: Number(s.odds),
            confidence: s.confidence,
            status: 'matched',
          })),
        });
        setIsInspecting(false);
        return;
      }
      if (response.status === 422) {
        const err = (await response.json().catch(() => null)) as { error?: string } | null;
        setInspectError(err?.error ?? 'Unable to inspect booking code.');
        setIsInspecting(false);
        return;
      }
    } catch {
      // Offline / static fallback
    }
    setInspected(resolveBookingSlip(cleanCode, bookmakerId));
    setIsInspecting(false);
  };

  const handleCompare = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanA = codeA.trim().toUpperCase();
    const cleanB = codeB.trim().toUpperCase();
    if (!cleanA || !cleanB) {
      setCompareError('Enter both booking codes to compare side-by-side.');
      return;
    }
    setCompareError(null);
    setIsComparing(true);
    try {
      const response = await fetch('/api/v1/code/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          a: { bookmaker: bookieA, code: cleanA, country: 'ng' },
          b: { bookmaker: bookieB, code: cleanB, country: 'ng' },
        }),
      });
      if (response.ok) {
        const json = (await response.json()) as {
          data: {
            a: { bookmaker: string; code: string; count: number; totalOdds: number; riskLevel: ComparisonResult['riskA'] };
            b: { bookmaker: string; code: string; count: number; totalOdds: number; riskLevel: ComparisonResult['riskB'] };
            common: Array<{
              matchId: string;
              home: string;
              away: string;
              competition: string;
              a: { market: string; pick: string; odds: string };
              b: { market: string; pick: string; odds: string };
              same_pick: boolean;
            }>;
            only_a: Selection[];
            only_b: Selection[];
          };
        };
        const d = json.data;
        const slipAFallback = resolveBookingSlip(cleanA, bookieA);
        const slipBFallback = resolveBookingSlip(cleanB, bookieB);
        const nextOverlapMarkets: Record<string, { market: string; pick: string }> = {};
        for (const c of d.common) {
          nextOverlapMarkets[c.matchId] = { market: c.a.market, pick: c.a.pick };
        }
        setOverlapMarkets(nextOverlapMarkets);
        setComparison({
          slipA: { ...slipAFallback, code: d.a.code, bookmakerId: d.a.bookmaker, totalOdds: d.a.totalOdds },
          slipB: { ...slipBFallback, code: d.b.code, bookmakerId: d.b.bookmaker, totalOdds: d.b.totalOdds },
          impliedProbA: calculateImpliedProbability(d.a.totalOdds),
          impliedProbB: calculateImpliedProbability(d.b.totalOdds),
          riskA: d.a.riskLevel,
          riskB: d.b.riskLevel,
          oddsDiff: Number((d.b.totalOdds - d.a.totalOdds).toFixed(2)),
          overlapping: d.common.map((c) => ({
            matchId: c.matchId,
            homeTeam: c.home,
            awayTeam: c.away,
            league: c.competition,
            pickA: c.a.pick,
            pickB: c.b.pick,
            oddsA: Number(c.a.odds),
            oddsB: Number(c.b.odds),
            samePick: c.same_pick,
          })),
          onlyInA: d.only_a,
          onlyInB: d.only_b,
        });
        setIsComparing(false);
        return;
      }
    } catch {
      // Offline / static fallback
    }
    const slipA = resolveBookingSlip(cleanA, bookieA);
    const slipB = resolveBookingSlip(cleanB, bookieB);
    setOverlapMarkets({});
    setComparison(compareSlips(slipA, slipB));
    setIsComparing(false);
  };

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-[#1B262B] bg-[#080B0D] p-1 gap-1">
          <button
            type="button"
            onClick={() => setMode('inspect')}
            className={`px-3.5 py-1.5 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'inspect'
                ? 'bg-[#101619] text-[#EFF4F6] border border-[#26373E]'
                : 'text-[#94A6AE] hover:text-[#EFF4F6] border border-transparent'
            }`}
          >
            Inspect Single Code
          </button>
          <button
            type="button"
            onClick={() => setMode('compare')}
            className={`px-3.5 py-1.5 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'compare'
                ? 'bg-[#101619] text-[#EFF4F6] border border-[#26373E]'
                : 'text-[#94A6AE] hover:text-[#EFF4F6] border border-transparent'
            }`}
          >
            Compare Two Codes
          </button>
        </div>

        {onOpenMarketLegend && (
          <button
            type="button"
            onClick={onOpenMarketLegend}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#22D3EE] hover:text-[#06B6D4] transition-colors"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Market Legend</span>
          </button>
        )}
      </div>

      {mode === 'inspect' ? (
        <div className="space-y-4">
          <form onSubmit={handleInspect} className="grid grid-cols-1 sm:grid-cols-[1fr_180px_auto] gap-3 items-end">
            <div>
              <label htmlFor="inspect-code" className="block text-[13px] font-medium text-[#EFF4F6] mb-1.5">
                Booking Code
              </label>
              <input
                id="inspect-code"
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  setInspectError(null);
                }}
                placeholder="e.g. 58CFLYL"
                className="w-full h-11 px-3.5 rounded-lg border border-[#1B262B] bg-[#080B0D] font-mono text-[14px] font-semibold tracking-wider text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inspect-bookie" className="block text-[13px] font-medium text-[#EFF4F6] mb-1.5">
                Bookmaker
              </label>
              <select
                id="inspect-bookie"
                value={bookmakerId}
                onChange={(e) => setBookmakerId(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[14px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
              >
                {BOOKMAKERS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={isInspecting}
              className="h-11 px-5 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] disabled:opacity-70 text-[#03161A] text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              {isInspecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              <span>{isInspecting ? 'Loading…' : 'Inspect'}</span>
            </button>
          </form>

          {inspectError && (
            <p className="text-[13px] text-rose-400 flex items-center gap-1.5" role="alert">
              <AlertTriangle className="h-4 w-4" />
              {inspectError}
            </p>
          )}

          {/* Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#1B262B] rounded-xl border border-[#1B262B] bg-[#0C1114]">
            <div className="p-3.5">
              <p className="text-[11px] text-[#667982]">Total Odds</p>
              <p className="mt-0.5 font-mono text-[18px] font-bold text-[#06B6D4] tabular-nums">
                {inspected.totalOdds.toFixed(2)}
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-[11px] text-[#667982]">Risk Level</p>
              <p
                className={`mt-0.5 text-[16px] font-semibold ${
                  RISK_STYLE[classifyRiskLevel(inspected.totalOdds, inspected.selections.length)]
                }`}
              >
                {classifyRiskLevel(inspected.totalOdds, inspected.selections.length)}
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-[11px] text-[#667982]">Implied Prob.</p>
              <p className="mt-0.5 font-mono text-[16px] font-semibold text-[#EFF4F6] tabular-nums">
                {calculateImpliedProbability(inspected.totalOdds).toFixed(2)}%
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-[11px] text-[#667982]">Avg Confidence</p>
              <p className="mt-0.5 font-mono text-[16px] font-semibold text-[#EFF4F6] tabular-nums">
                {getAverageConfidence(inspected.selections)}%
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-[13px] font-medium text-[#94A6AE]">
              {BOOKMAKER_MAP[inspected.bookmakerId]?.name} ·{' '}
              <span className="font-mono text-[#EFF4F6]">{inspected.code}</span> ·{' '}
              {inspected.selections.length} selections
            </p>
            <button
              type="button"
              onClick={() =>
                onSendToOptimiser(inspected.selections, inspected.bookmakerId, inspected.code)
              }
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#06B6D4] hover:text-[#22D3EE]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Edit in Optimiser</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#1B262B]">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#0C1114] text-[11px] text-[#667982] border-b border-[#1B262B]">
                <tr>
                  <th className="py-2.5 px-3.5 font-medium">Match</th>
                  <th className="py-2.5 px-3.5 font-medium">Selection</th>
                  <th className="py-2.5 px-3 font-medium text-right">Conf.</th>
                  <th className="py-2.5 px-3.5 font-medium text-right">Odds</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B262B] bg-[#101619]">
                {inspected.selections.map((sel) => (
                  <tr key={sel.id} className="hover:bg-[#151D21]">
                    <td className="py-2.5 px-3.5">
                      <p className="font-medium text-[#EFF4F6]">
                        {sel.homeTeam} vs {sel.awayTeam}
                      </p>
                      <p className="text-[11px] text-[#667982]">
                        {sel.league} · {sel.kickoff}
                      </p>
                    </td>
                    <td className="py-2.5 px-3.5">
                      <p className="text-[#EFF4F6]">{sel.pick}</p>
                      <div className="mt-0.5">
                        <MarketBadge
                          market={sel.market}
                          pick={sel.pick}
                          homeTeam={sel.homeTeam}
                          awayTeam={sel.awayTeam}
                          onClickLegend={onOpenMarketLegend}
                        />
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-[#94A6AE] tabular-nums">
                      {sel.confidence}%
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-[#06B6D4] tabular-nums">
                      {sel.odds.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <form onSubmit={handleCompare} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-lg border border-[#1B262B] bg-[#0C1114] p-3 space-y-2">
                <label htmlFor="cmp-code-a" className="text-[12px] font-medium text-[#94A6AE]">
                  Slip A Code
                </label>
                <div className="flex gap-2">
                  <input
                    id="cmp-code-a"
                    type="text"
                    value={codeA}
                    onChange={(e) => setCodeA(e.target.value.toUpperCase())}
                    className="flex-1 min-w-0 h-10 px-3 rounded-md border border-[#1B262B] bg-[#080B0D] font-mono text-[13px] font-semibold text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
                  />
                  <select
                    aria-label="Slip A bookmaker"
                    value={bookieA}
                    onChange={(e) => setBookieA(e.target.value)}
                    className="w-28 h-10 px-2 rounded-md border border-[#1B262B] bg-[#080B0D] text-[12px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
                  >
                    {BOOKMAKERS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-lg border border-[#1B262B] bg-[#0C1114] p-3 space-y-2">
                <label htmlFor="cmp-code-b" className="text-[12px] font-medium text-[#94A6AE]">
                  Slip B Code
                </label>
                <div className="flex gap-2">
                  <input
                    id="cmp-code-b"
                    type="text"
                    value={codeB}
                    onChange={(e) => setCodeB(e.target.value.toUpperCase())}
                    className="flex-1 min-w-0 h-10 px-3 rounded-md border border-[#1B262B] bg-[#080B0D] font-mono text-[13px] font-semibold text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
                  />
                  <select
                    aria-label="Slip B bookmaker"
                    value={bookieB}
                    onChange={(e) => setBookieB(e.target.value)}
                    className="w-28 h-10 px-2 rounded-md border border-[#1B262B] bg-[#080B0D] text-[12px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
                  >
                    {BOOKMAKERS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {compareError && (
              <p className="text-[13px] text-rose-400" role="alert">
                {compareError}
              </p>
            )}

            <button
              type="submit"
              disabled={isComparing}
              className="w-full h-11 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] disabled:opacity-70 text-[#03161A] font-semibold text-[14px] inline-flex items-center justify-center gap-2 transition-colors"
            >
              {isComparing ? <Loader2 className="h-4 w-4 animate-spin" /> : <GitCompareArrows className="h-4 w-4" />}
              <span>{isComparing ? 'Comparing…' : 'Compare Slips Side-by-Side'}</span>
            </button>
          </form>

          {/* Side-by-Side Comparison Summary */}
          <div className="grid grid-cols-2 divide-x divide-[#1B262B] rounded-xl border border-[#1B262B] bg-[#0C1114]">
            <div className="p-4 space-y-1">
              <p className="text-[12px] text-[#667982]">
                {BOOKMAKER_MAP[comparison.slipA.bookmakerId]?.name} ·{' '}
                <span className="font-mono text-[#EFF4F6]">{comparison.slipA.code}</span>
              </p>
              <p className="font-mono text-[22px] font-bold text-[#EFF4F6] tabular-nums">
                {comparison.slipA.totalOdds.toFixed(2)} odds
              </p>
              <p className="text-[12px] font-mono text-[#94A6AE] tabular-nums">
                {comparison.slipA.selections.length} legs · {comparison.impliedProbA.toFixed(2)}% prob ·{' '}
                <span className={RISK_STYLE[comparison.riskA]}>{comparison.riskA} Risk</span>
              </p>
            </div>
            <div className="p-4 space-y-1">
              <p className="text-[12px] text-[#667982]">
                {BOOKMAKER_MAP[comparison.slipB.bookmakerId]?.name} ·{' '}
                <span className="font-mono text-[#EFF4F6]">{comparison.slipB.code}</span>
              </p>
              <p className="font-mono text-[22px] font-bold text-[#06B6D4] tabular-nums">
                {comparison.slipB.totalOdds.toFixed(2)} odds
              </p>
              <p className="text-[12px] font-mono text-[#94A6AE] tabular-nums">
                {comparison.slipB.selections.length} legs · {comparison.impliedProbB.toFixed(2)}% prob ·{' '}
                <span className={RISK_STYLE[comparison.riskB]}>{comparison.riskB} Risk</span>
              </p>
            </div>
          </div>

          {/* Overlapping Picks */}
          <div>
            <h3 className="text-[13px] font-semibold text-[#EFF4F6] mb-2">
              Overlapping Matches ({comparison.overlapping.length})
            </h3>
            {comparison.overlapping.length === 0 ? (
              <p className="text-[13px] text-[#667982] rounded-xl border border-[#1B262B] bg-[#0C1114] p-4">
                No overlapping fixtures found between these two slips.
              </p>
            ) : (
              <div className="divide-y divide-[#1B262B] rounded-xl border border-[#1B262B] bg-[#101619]">
                {comparison.overlapping.map((ov) => (
                  <div key={ov.matchId} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <p className="text-[13px] font-medium text-[#EFF4F6]">
                        {ov.homeTeam} vs {ov.awayTeam}
                      </p>
                      <p className="text-[11px] text-[#667982]">{ov.league}</p>
                      {(() => {
                        const colonIdx = ov.pickA.indexOf(': ');
                        const apiMeta = overlapMarkets[ov.matchId];
                        const selA = comparison.slipA.selections.find((s) => s.matchId === ov.matchId);
                        const mkt = colonIdx > 0 ? ov.pickA.slice(0, colonIdx) : (apiMeta?.market || selA?.market || ov.pickA);
                        const pk = colonIdx > 0 ? ov.pickA.slice(colonIdx + 2) : (apiMeta?.pick || selA?.pick || ov.pickA);
                        return (
                          <MarketBadge
                            market={mkt}
                            pick={pk}
                            homeTeam={ov.homeTeam}
                            awayTeam={ov.awayTeam}
                            compact
                            onClickLegend={onOpenMarketLegend}
                          />
                        );
                      })()}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[12px] font-mono">
                      <span className="text-[#94A6AE]">{ov.pickA} ({ov.oddsA.toFixed(2)})</span>
                      <ArrowRight className="h-3 w-3 text-[#667982]" />
                      <span
                        className={
                          ov.oddsB > ov.oddsA
                            ? 'text-[#4ADE80]'
                            : ov.oddsB < ov.oddsA
                            ? 'text-[#F87171]'
                            : ov.samePick
                            ? 'text-[#22D3EE]'
                            : 'text-amber-400'
                        }
                      >
                        {ov.pickB} ({ov.oddsB.toFixed(2)})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Unique legs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#1B262B] bg-[#0C1114] p-3.5">
              <p className="text-[12px] font-semibold text-[#EFF4F6] mb-2">
                Only in {comparison.slipA.code} ({comparison.onlyInA.length})
              </p>
              <div className="space-y-2">
                {comparison.onlyInA.map((s) => (
                  <div key={s.id} className="flex justify-between items-start gap-2 text-[12px]">
                    <div className="min-w-0 space-y-0.5">
                      <span className="text-[#EFF4F6] block truncate">
                        {s.homeTeam} v {s.awayTeam} · {s.pick}
                      </span>
                      <MarketBadge
                        market={s.market}
                        pick={s.pick}
                        homeTeam={s.homeTeam}
                        awayTeam={s.awayTeam}
                        compact
                        onClickLegend={onOpenMarketLegend}
                      />
                    </div>
                    <span className="font-mono text-[#EFF4F6] tabular-nums shrink-0">{s.odds.toFixed(2)}</span>
                  </div>
                ))}
                {comparison.onlyInA.length === 0 && (
                  <p className="text-[12px] text-[#667982]">None</p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[#1B262B] bg-[#0C1114] p-3.5">
              <p className="text-[12px] font-semibold text-[#EFF4F6] mb-2">
                Only in {comparison.slipB.code} ({comparison.onlyInB.length})
              </p>
              <div className="space-y-2">
                {comparison.onlyInB.map((s) => (
                  <div key={s.id} className="flex justify-between items-start gap-2 text-[12px]">
                    <div className="min-w-0 space-y-0.5">
                      <span className="text-[#EFF4F6] block truncate">
                        {s.homeTeam} v {s.awayTeam} · {s.pick}
                      </span>
                      <MarketBadge
                        market={s.market}
                        pick={s.pick}
                        homeTeam={s.homeTeam}
                        awayTeam={s.awayTeam}
                        compact
                        onClickLegend={onOpenMarketLegend}
                      />
                    </div>
                    <span className="font-mono text-[#06B6D4] tabular-nums shrink-0">{s.odds.toFixed(2)}</span>
                  </div>
                ))}
                {comparison.onlyInB.length === 0 && (
                  <p className="text-[12px] text-[#667982]">None</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
