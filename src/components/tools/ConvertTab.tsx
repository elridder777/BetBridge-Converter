import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Loader2,
  Pause,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import { BOOKMAKERS, BOOKMAKER_MAP, resolveBookingSlip } from '../../data/mockData';
import { buildTargetCatalog } from '../../data/targetCatalog';
import type { ConversionResult, Selection } from '../../types';
import {
  canConvertRoute,
  getTargetBookmakers,
} from '../../utils/betting';
import { convertSlipWithTranslator } from '../../utils/schemaTranslator';
import { BookmakerMark } from '../BookmakerBadge';
import { LiveStatusBadge } from '../LiveStatusBadge';
import { MarketBadge } from '../MarketBadge';
import { SchemaTranslatorPanel } from './SchemaTranslatorPanel';

interface ConvertTabProps {
  sourceBookmakerId: string;
  targetBookmakerId: string;
  bookingCode: string;
  onChangeSource: (id: string) => void;
  onChangeTarget: (id: string) => void;
  onChangeCode: (code: string) => void;
  onConversionComplete: (result: ConversionResult) => void;
  onSendToOptimiser: (selections: Selection[], bookmakerId: string, label: string) => void;
  onNotify: (title: string, message: string, tone?: 'emerald' | 'amber' | 'sky' | 'rose') => void;
  autoTriggerKey?: number;
  liveOddsBadgeEnabled?: boolean;
  onOpenMarketLegend?: () => void;
}

const SAMPLE_CODES = [
  { code: '58CFLYL', bookmakerId: 'bet9ja', label: 'Bet9ja · 8 sel' },
  { code: '8EDK2', bookmakerId: '1xbet', label: '1xBet · 20 sel' },
  { code: 'MS720K', bookmakerId: 'msport', label: 'MSport · 6 sel' },
];

export function ConvertTab({
  sourceBookmakerId,
  targetBookmakerId,
  bookingCode,
  onChangeSource,
  onChangeTarget,
  onChangeCode,
  onConversionComplete,
  onSendToOptimiser,
  onNotify,
  autoTriggerKey,
  liveOddsBadgeEnabled = true,
  onOpenMarketLegend,
}: ConvertTabProps) {
  const [isConverting, setIsConverting] = useState(false);
  const [progressStep, setProgressStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [livePaused, setLivePaused] = useState(false);
  const [liveTicks, setLiveTicks] = useState<
    Record<string, { odds: number; direction: 'live' | 'up' | 'down'; seq: number }>
  >({});
  const [lastTickAt, setLastTickAt] = useState<string>('');
  const [totalDirection, setTotalDirection] = useState<'live' | 'up' | 'down'>('live');

  const targetBookmakers = getTargetBookmakers(BOOKMAKERS);
  const sourceBookmaker = BOOKMAKER_MAP[sourceBookmakerId];
  const targetBookmaker = BOOKMAKER_MAP[targetBookmakerId];

  // Seed live odds map whenever a new conversion completes
  useEffect(() => {
    if (!result) {
      setLiveTicks({});
      setTotalDirection('live');
      setLastTickAt('');
      return;
    }
    const seeded: Record<string, { odds: number; direction: 'live' | 'up' | 'down'; seq: number }> = {};
    for (const m of result.matchedSelections) {
      seeded[m.selection.id] = { odds: m.targetOdds, direction: 'live', seq: 0 };
    }
    setLiveTicks(seeded);
    setTotalDirection('live');
    setLastTickAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  }, [result]);

  // Track real-time SSE connection state
  const [streamStatus, setStreamStatus] = useState<'connecting' | 'live' | 'fallback'>('connecting');

  // Subscribe to real-time Server-Sent Events (/api/v1/odds/stream) for live odds updates
  useEffect(() => {
    if (!result || isConverting || livePaused || result.matchedSelections.length === 0) return;

    const lead = result.matchedSelections[0].selection;
    let fallbackTimer: number | null = null;
    let source: EventSource | null = null;
    let closed = false;

    const startFallback = () => {
      if (closed || fallbackTimer !== null) return;
      setStreamStatus('fallback');
      fallbackTimer = window.setInterval(() => {
        setLiveTicks((prev) => {
          const next = { ...prev };
          const pool = result.matchedSelections;
          const moveCount = Math.min(pool.length, Math.random() > 0.45 ? 2 : 1);
          const pickedIndices = new Set<number>();
          while (pickedIndices.size < moveCount) {
            pickedIndices.add(Math.floor(Math.random() * pool.length));
          }
          let netDelta = 0;
          pickedIndices.forEach((idx) => {
            const item = pool[idx];
            const current = next[item.selection.id] ?? { odds: item.targetOdds, direction: 'live' as const, seq: 0 };
            const step = (Math.floor(Math.random() * 4) + 1) * 0.01;
            const up = Math.random() > 0.48;
            const candidate = Number((current.odds + (up ? step : -step)).toFixed(2));
            const minOdds = Math.max(1.06, Number((item.targetOdds * 0.92).toFixed(2)));
            const maxOdds = Number((item.targetOdds * 1.09).toFixed(2));
            const updatedOdds = Math.min(maxOdds, Math.max(minOdds, candidate));
            if (updatedOdds !== current.odds) {
              netDelta += updatedOdds - current.odds;
              next[item.selection.id] = {
                odds: updatedOdds,
                direction: updatedOdds > current.odds ? 'up' : 'down',
                seq: current.seq + 1,
              };
            }
          });
          if (netDelta !== 0) {
            setTotalDirection(netDelta > 0 ? 'up' : 'down');
            setLastTickAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
          }
          return next;
        });
      }, 2600);
    };

    try {
      const qs = new URLSearchParams({
        home: lead.homeTeam,
        away: lead.awayTeam,
        competition: lead.league,
      });
      setStreamStatus('connecting');
      source = new EventSource(`/api/v1/odds/stream?${qs.toString()}`);

      source.addEventListener('open', () => {
        if (!closed) setStreamStatus('live');
      });

      source.addEventListener('odds', (ev: Event) => {
        if (closed) return;
        setStreamStatus('live');
        try {
          const payload = JSON.parse((ev as MessageEvent<string>).data) as {
            tick?: number;
            markets?: Array<{
              market_id: string;
              name: string;
              outcomes: Array<{
                name: string;
                odds: Record<string, number>;
                changes: Record<string, { delta: number; direction: 'up' | 'down' }>;
              }>;
            }>;
          };
          if (!payload.tick || payload.tick === 0) {
            setLastTickAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
            return;
          }
          const targetBk = result.targetBookmakerId;
          setLiveTicks((prev) => {
            const next = { ...prev };
            let netDelta = 0;
            const markets = payload.markets ?? [];
            result.matchedSelections.forEach((item, idx) => {
              const current = next[item.selection.id] ?? { odds: item.targetOdds, direction: 'live' as const, seq: 0 };
              // Map server-pushed odds delta onto each leg deterministically
              const mkt = markets[idx % Math.max(1, markets.length)];
              const out = mkt?.outcomes[idx % Math.max(1, mkt.outcomes.length)];
              const bkChange =
                out?.changes?.[targetBk] ??
                (out?.changes ? Object.values(out.changes)[0] : undefined);
              if (bkChange && Math.abs(bkChange.delta) >= 0.005) {
                const candidate = Number((current.odds + bkChange.delta).toFixed(2));
                const minOdds = Math.max(1.06, Number((item.targetOdds * 0.92).toFixed(2)));
                const maxOdds = Number((item.targetOdds * 1.09).toFixed(2));
                const updatedOdds = Math.min(maxOdds, Math.max(minOdds, candidate));
                if (updatedOdds !== current.odds) {
                  netDelta += updatedOdds - current.odds;
                  next[item.selection.id] = {
                    odds: updatedOdds,
                    direction: updatedOdds > current.odds ? 'up' : 'down',
                    seq: current.seq + 1,
                  };
                }
              }
            });
            if (netDelta !== 0) {
              setTotalDirection(netDelta > 0 ? 'up' : 'down');
              setLastTickAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
            }
            return next;
          });
        } catch {
          // Ignore malformed chunk
        }
      });

      source.addEventListener('error', () => {
        if (closed) return;
        source?.close();
        source = null;
        startFallback();
      });
    } catch {
      startFallback();
    }

    return () => {
      closed = true;
      source?.close();
      if (fallbackTimer !== null) window.clearInterval(fallbackTimer);
    };
  }, [result, isConverting, livePaused]);

  useEffect(() => {
    if (autoTriggerKey && autoTriggerKey > 0 && bookingCode.trim()) {
      setResult(null);
      setError(null);
    }
  }, [autoTriggerKey, bookingCode]);

  const handleSwap = () => {
    setError(null);
    if (sourceBookmaker?.sourceOnly) {
      setError(`${sourceBookmaker.name} is source-only and cannot be selected as a target bookmaker.`);
      return;
    }
    const prevSource = sourceBookmakerId;
    onChangeSource(targetBookmakerId);
    onChangeTarget(prevSource);
  };

  const handleConvert = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = bookingCode.trim().toUpperCase();
    if (!cleaned) {
      setError('Enter a booking code to convert (for example, 58CFLYL).');
      return;
    }
    if (cleaned.length < 3) {
      setError('Booking code must be at least 3 characters.');
      return;
    }

    const check = canConvertRoute(sourceBookmakerId, targetBookmakerId, BOOKMAKERS);
    if (!check.valid) {
      setError(check.reason ?? 'Invalid conversion route.');
      return;
    }

    setError(null);
    setResult(null);
    setIsConverting(true);
    setProgressStep(1);

    const step2Timer = window.setTimeout(() => setProgressStep(2), 180);
    const step3Timer = window.setTimeout(() => setProgressStep(3), 380);
    const startedAt = performance.now();

    try {
      const response = await fetch('/api/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: cleaned,
          source_bookmaker: sourceBookmakerId,
          target_bookmaker: targetBookmakerId,
        }),
      });

      if (response.ok) {
        const data = (await response.json()) as ConversionResult;
        window.clearTimeout(step2Timer);
        window.clearTimeout(step3Timer);
        setResult(data);
        setIsConverting(false);
        setProgressStep(0);
        onConversionComplete(data);
        return;
      }

      if (response.status === 422) {
        const errPayload = (await response.json().catch(() => null)) as { error?: string } | null;
        window.clearTimeout(step2Timer);
        window.clearTimeout(step3Timer);
        setError(errPayload?.error ?? 'Unable to convert this booking code.');
        setIsConverting(false);
        setProgressStep(0);
        return;
      }
    } catch {
      // Offline / static preview fallback using the identical deterministic engine
    }

    const slip = resolveBookingSlip(cleaned, sourceBookmakerId);
    const targetBookie = BOOKMAKER_MAP[targetBookmakerId];
    const sourceBookie = BOOKMAKER_MAP[sourceBookmakerId];
    const catalog = buildTargetCatalog(targetBookie);
    const conversion = convertSlipWithTranslator(
      slip,
      sourceBookie,
      targetBookie,
      catalog,
      Math.max(120, Math.round(performance.now() - startedAt))
    );

    window.clearTimeout(step2Timer);
    window.clearTimeout(step3Timer);
    setResult(conversion);
    setIsConverting(false);
    setProgressStep(0);
    onConversionComplete(conversion);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    onNotify('Code Copied', `${code} copied to clipboard for ${targetBookmaker?.name ?? 'target'}.`, 'emerald');
    window.setTimeout(() => setCopied(false), 1800);
  };

  const liveMatchedSelections = result
    ? result.matchedSelections.map((m) => {
        const tick = liveTicks[m.selection.id];
        const liveOdds = tick ? tick.odds : m.targetOdds;
        const deltaPercent = m.sourceOdds > 0 ? ((liveOdds - m.sourceOdds) / m.sourceOdds) * 100 : 0;
        return {
          ...m,
          liveOdds,
          deltaPercent,
          direction: tick?.direction ?? 'live',
          seq: tick?.seq ?? 0,
        };
      })
    : [];

  const liveTargetTotalOdds = result
    ? liveMatchedSelections.reduce((acc, item) => acc * item.liveOdds, 1)
    : 0;

  const oddsDelta =
    result && result.sourceTotalOdds > 0
      ? ((liveTargetTotalOdds - result.sourceTotalOdds) / result.sourceTotalOdds) * 100
      : 0;

  return (
    <div className="space-y-5">
      <form onSubmit={handleConvert} className="space-y-4">
        {/* Code Input */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label htmlFor="convert-booking-code" className="text-[13px] font-medium text-[#EFF4F6]">
              Booking Code
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#667982]">Samples:</span>
              {SAMPLE_CODES.map((sample) => (
                <button
                  key={sample.code}
                  type="button"
                  onClick={() => {
                    onChangeCode(sample.code);
                    onChangeSource(sample.bookmakerId);
                    if (targetBookmakerId === sample.bookmakerId) {
                      onChangeTarget(sample.bookmakerId === 'sportybet' ? 'bet9ja' : 'sportybet');
                    }
                    setError(null);
                  }}
                  className="text-[11px] font-mono text-[#94A6AE] hover:text-[#22D3EE] underline underline-offset-2 decoration-[#26373E] hover:decoration-[#06B6D4] transition-colors"
                >
                  {sample.code}
                </button>
              ))}
            </div>
          </div>
          <input
            id="convert-booking-code"
            type="text"
            value={bookingCode}
            onChange={(e) => {
              onChangeCode(e.target.value.toUpperCase());
              if (error) setError(null);
            }}
            placeholder="e.g. 58CFLYL"
            autoComplete="off"
            spellCheck={false}
            className="w-full h-12 px-4 rounded-lg border border-[#1B262B] bg-[#080B0D] font-mono text-[16px] font-semibold tracking-wider text-[#EFF4F6] placeholder:text-[#4F5B56] focus:border-[#06B6D4] focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/25 transition-colors"
          />
        </div>

        {/* Source & Target Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-end gap-3">
          <div>
            <label htmlFor="source-bookmaker" className="block text-[13px] font-medium text-[#EFF4F6] mb-1.5">
              Source Bookmaker
            </label>
            <div className="relative">
              <select
                id="source-bookmaker"
                value={sourceBookmakerId}
                onChange={(e) => {
                  const next = e.target.value;
                  onChangeSource(next);
                  if (next === targetBookmakerId) {
                    const alt = targetBookmakers.find((b) => b.id !== next);
                    if (alt) onChangeTarget(alt.id);
                  }
                  setError(null);
                }}
                className="w-full h-11 pl-3.5 pr-9 appearance-none rounded-lg border border-[#1B262B] bg-[#080B0D] text-[14px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/25 cursor-pointer"
              >
                {BOOKMAKERS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}{b.sourceOnly ? ' (Source only)' : ''}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none h-4 w-4 text-[#667982] absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            </div>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            className="inline-flex items-center justify-center h-11 w-full sm:w-11 rounded-lg border border-[#1B262B] bg-[#0C1114] text-[#94A6AE] hover:text-[#06B6D4] hover:border-[#06B6D4]/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
            aria-label="Swap source and target bookmakers"
            title="Swap source and target"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>

          <div>
            <label htmlFor="target-bookmaker" className="block text-[13px] font-medium text-[#EFF4F6] mb-1.5">
              Target Bookmaker
            </label>
            <div className="relative">
              <select
                id="target-bookmaker"
                value={targetBookmakerId}
                onChange={(e) => {
                  onChangeTarget(e.target.value);
                  setError(null);
                }}
                className="w-full h-11 pl-3.5 pr-9 appearance-none rounded-lg border border-[#1B262B] bg-[#080B0D] text-[14px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/25 cursor-pointer"
              >
                {targetBookmakers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none h-4 w-4 text-[#667982] absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            </div>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-[13px] text-rose-300" role="alert">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isConverting}
          className="w-full h-12 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] disabled:opacity-70 disabled:cursor-wait text-[#03161A] font-semibold text-[15px] flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101619]"
        >
          {isConverting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>
                {progressStep === 1 && 'Reading source booking code…'}
                {progressStep === 2 && `Matching fixtures on ${targetBookmaker?.name ?? 'target'}…`}
                {progressStep === 3 && 'Generating new booking code…'}
              </span>
            </>
          ) : (
            <>
              <span>Convert Code</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      {/* Conversion Progress Bar */}
      {isConverting && (
        <div className="rounded-lg border border-[#1B262B] bg-[#0C1114] p-4 space-y-2.5" aria-live="polite">
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-[#94A6AE]">
              {sourceBookmaker?.name} {bookingCode} → {targetBookmaker?.name}
            </span>
            <span className="font-mono text-[#06B6D4] tabular-nums">
              {progressStep === 1 ? '34%' : progressStep === 2 ? '68%' : '92%'}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#1B262B] overflow-hidden">
            <div
              className="h-full bg-[#06B6D4] transition-all duration-500 ease-out"
              style={{ width: progressStep === 1 ? '34%' : progressStep === 2 ? '68%' : '92%' }}
            />
          </div>
        </div>
      )}

      {/* Conversion Output */}
      {result && !isConverting && (
        <div className="border-t border-[#1B262B] pt-5 space-y-4">
          {/* Result Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#06B6D4]/35 bg-[#06B6D4]/[0.06] p-4">
            <div className="space-y-1">
              <p className="text-[12px] font-medium text-[#22D3EE] flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                Converted to {BOOKMAKER_MAP[result.targetBookmakerId]?.name}
              </p>
              <div className="flex items-center gap-3">
                <span className="font-mono text-[26px] font-bold tracking-widest text-[#EFF4F6] tabular-nums">
                  {result.targetCode}
                </span>
              </div>
              <p className="text-[12px] text-[#94A6AE] font-mono tabular-nums">
                {result.matchedSelections.length} matched · {result.skippedSelections.length} skipped · {(result.durationMs / 1000).toFixed(1)}s
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyCode(result.targetCode)}
                className="h-10 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Copied' : 'Copy Code'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onSendToOptimiser(
                    liveMatchedSelections.map((m) => ({ ...m.selection, odds: m.liveOdds })),
                    result.targetBookmakerId,
                    `${BOOKMAKER_MAP[result.targetBookmakerId]?.name} ${result.targetCode}`
                  )
                }
                className="h-10 px-3.5 rounded-lg border border-[#26373E] bg-[#101619] hover:border-[#06B6D4]/50 text-[#EFF4F6] text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#06B6D4]" />
                <span>Optimise Slip</span>
              </button>
            </div>
          </div>

          {/* Side-by-side Odds Comparison */}
          <div className="grid grid-cols-3 divide-x divide-[#1B262B] rounded-xl border border-[#1B262B] bg-[#0C1114]">
            <div className="p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-[#667982]">
                {BOOKMAKER_MAP[result.sourceBookmakerId] && (
                  <BookmakerMark bookmaker={BOOKMAKER_MAP[result.sourceBookmakerId]} size="sm" />
                )}
                <span className="truncate">{BOOKMAKER_MAP[result.sourceBookmakerId]?.name} Odds</span>
              </div>
              <p className="mt-1 font-mono text-[18px] font-bold text-[#EFF4F6] tabular-nums">
                {result.sourceTotalOdds.toFixed(2)}
              </p>
            </div>
            <div className="p-3.5">
              <div className="flex items-center justify-between gap-1.5 text-[11px] text-[#667982]">
                <div className="flex items-center gap-1.5 min-w-0">
                  {BOOKMAKER_MAP[result.targetBookmakerId] && (
                    <BookmakerMark bookmaker={BOOKMAKER_MAP[result.targetBookmakerId]} size="sm" />
                  )}
                  <span className="truncate">{BOOKMAKER_MAP[result.targetBookmakerId]?.name} Odds</span>
                </div>
                {liveOddsBadgeEnabled && (
                  <LiveStatusBadge direction={totalDirection} isPaused={livePaused} />
                )}
              </div>
              <p
                className={`mt-1 font-mono text-[18px] font-bold tabular-nums transition-colors ${
                  !livePaused && totalDirection === 'up'
                    ? 'text-[#4ADE80]'
                    : !livePaused && totalDirection === 'down'
                    ? 'text-[#F87171]'
                    : 'text-[#22D3EE]'
                }`}
              >
                {liveTargetTotalOdds.toFixed(2)}
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-[11px] text-[#667982]">Odds Variance</p>
              <p
                className={`mt-1 font-mono text-[18px] font-bold tabular-nums ${
                  oddsDelta > 0 ? 'text-[#4ADE80]' : oddsDelta < 0 ? 'text-[#F87171]' : 'text-[#94A6AE]'
                }`}
              >
                {oddsDelta >= 0 ? '+' : ''}
                {oddsDelta.toFixed(1)}%
              </p>
            </div>
          </div>

          {/* Matched Selections */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2.5">
                <h3 className="text-[13px] font-semibold text-[#EFF4F6]">
                  Matched Selections ({liveMatchedSelections.length})
                </h3>
                {liveOddsBadgeEnabled && (
                  <LiveStatusBadge
                    label="LIVE ODDS"
                    direction={totalDirection}
                    isPaused={livePaused}
                  />
                )}
              </div>
              <div className="flex items-center gap-2.5 text-[11px] text-[#667982] font-mono">
                {onOpenMarketLegend && (
                  <button
                    type="button"
                    onClick={onOpenMarketLegend}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#1B262B] bg-[#0C1114] text-[#22D3EE] hover:border-[#06B6D4]/50 font-sans font-medium transition-colors"
                  >
                    <BookOpen className="h-3 w-3" aria-hidden="true" />
                    <span>Legend</span>
                  </button>
                )}
                {lastTickAt && (
                  <span className="tabular-nums">
                    {!livePaused && streamStatus === 'live' ? 'SSE' : 'Tick'} {lastTickAt}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setLivePaused((prev) => !prev)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#1B262B] bg-[#0C1114] text-[#94A6AE] hover:text-[#EFF4F6] hover:border-[#26373E] transition-colors"
                >
                  {livePaused ? <Play className="h-3 w-3 text-[#22D3EE]" /> : <Pause className="h-3 w-3" />}
                  <span>{livePaused ? 'Resume' : 'Pause'}</span>
                </button>
              </div>
            </div>
            <div className="overflow-x-auto rounded-xl border border-[#1B262B]">
              <table className="w-full min-w-[540px] text-left text-[13px]">
                <thead className="bg-[#0C1114] text-[11px] text-[#667982] border-b border-[#1B262B]">
                  <tr>
                    <th className="py-2.5 px-3.5 font-medium whitespace-nowrap">Match / League</th>
                    <th className="py-2.5 px-3.5 font-medium whitespace-nowrap">Market</th>
                    <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Src</th>
                    <th className="py-2.5 px-3.5 font-medium text-right whitespace-nowrap">Target (Live)</th>
                    <th className="py-2.5 px-3.5 font-medium text-right whitespace-nowrap">Diff</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B262B] bg-[#101619]">
                  {liveMatchedSelections.map(({ selection, sourceOdds, liveOdds, deltaPercent, direction, seq, entityMatch }) => (
                    <tr key={selection.id} className="hover:bg-[#151D21]">
                      <td className="py-2.5 px-3.5">
                        <p className="font-medium text-[#EFF4F6]">
                          {selection.homeTeam} vs {selection.awayTeam}
                        </p>
                        <p className="text-[11px] text-[#667982]">
                          {selection.league} · {selection.kickoff}
                          {entityMatch && (
                            <span className="ml-1.5 font-mono text-[#22D3EE]">
                              · {Math.round(entityMatch.confidence_score * 100)}% match
                            </span>
                          )}
                        </p>
                        {entityMatch && (
                          <p className="text-[10px] font-mono text-[#667982] mt-0.5 truncate max-w-[260px]">
                            {entityMatch.target_event_id} → {entityMatch.target_event_name}
                          </p>
                        )}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <p className="text-[#EFF4F6]">{selection.pick}</p>
                        <div className="mt-0.5">
                          <MarketBadge
                            market={selection.market}
                            pick={selection.pick}
                            specifier={entityMatch?.specifier}
                            homeTeam={selection.homeTeam}
                            awayTeam={selection.awayTeam}
                            onClickLegend={onOpenMarketLegend}
                          />
                        </div>
                        {entityMatch && (
                          <p className="text-[10px] font-mono text-[#667982] mt-0.5">
                            {entityMatch.canonical_market_key ?? entityMatch.canonical_market} · m:{entityMatch.target_market_id} o:{entityMatch.target_outcome_id}
                            {entityMatch.specifier ? ` (${entityMatch.specifier})` : ''}
                          </p>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#94A6AE] tabular-nums">
                        {sourceOdds.toFixed(2)}
                      </td>
                      <td
                        key={`${selection.id}-${seq}`}
                        className={`py-2.5 px-3 text-right font-mono font-semibold tabular-nums rounded-sm ${
                          !livePaused && direction === 'up'
                            ? 'animate-odds-up text-[#4ADE80]'
                            : !livePaused && direction === 'down'
                            ? 'animate-odds-down text-[#F87171]'
                            : 'text-[#EFF4F6]'
                        }`}
                      >
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {liveOddsBadgeEnabled && (
                            <LiveStatusBadge compact direction={direction} isPaused={livePaused} />
                          )}
                          <span>{liveOdds.toFixed(2)}</span>
                          {direction !== 'live' && !livePaused && (
                            <span
                              className={`text-[9px] leading-none ${
                                direction === 'up' ? 'text-[#22C55E]' : 'text-[#EF4444]'
                              }`}
                              aria-hidden="true"
                            >
                              {direction === 'up' ? '▲' : '▼'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td
                        className={`py-2.5 px-3.5 text-right font-mono text-[12px] tabular-nums ${
                          deltaPercent > 0 ? 'text-[#4ADE80]' : deltaPercent < 0 ? 'text-[#F87171]' : 'text-[#94A6AE]'
                        }`}
                      >
                        {deltaPercent >= 0 ? '+' : ''}
                        {deltaPercent.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Skipped / Unavailable Markets */}
          {result.skippedSelections.length > 0 && (
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.05] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-amber-300">
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                <span>Skipped Pre-Match / Unavailable Markets ({result.skippedSelections.length})</span>
              </div>
              <div className="divide-y divide-amber-500/15">
                {result.skippedSelections.map(({ selection, reason, reasonCode }) => (
                  <div key={selection.id} className="py-2 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div className="space-y-0.5">
                      <p className="text-[13px] font-medium text-[#EFF4F6]">
                        {selection.homeTeam} vs {selection.awayTeam} — {selection.pick}
                      </p>
                      <MarketBadge
                        market={selection.market}
                        pick={selection.pick}
                        homeTeam={selection.homeTeam}
                        awayTeam={selection.awayTeam}
                        compact
                        onClickLegend={onOpenMarketLegend}
                      />
                      <p className="text-[11px] text-amber-200/80">
                        {reasonCode && (
                          <span className="font-mono text-[10px] font-semibold text-amber-300 mr-1.5">
                            [{reasonCode}]
                          </span>
                        )}
                        {reason}
                      </p>
                    </div>
                    <span className="font-mono text-[12px] text-[#94A6AE] tabular-nums shrink-0">
                      @{selection.odds.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Interactive Schema Translator & Entity Resolution JSON Inspector/Runner */}
      <SchemaTranslatorPanel
        latestTranslation={result?.translation ?? null}
        onNotify={onNotify}
      />
    </div>
  );
}
