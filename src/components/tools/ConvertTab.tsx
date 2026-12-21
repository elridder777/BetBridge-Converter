import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react';
import { BOOKMAKERS, BOOKMAKER_MAP, resolveBookingSlip } from '../../data/mockData';
import type { ConversionResult, Selection } from '../../types';
import {
  canConvertRoute,
  convertBookingCode,
  getTargetBookmakers,
} from '../../utils/betting';
import { BookmakerMark } from '../BookmakerBadge';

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
}: ConvertTabProps) {
  const [isConverting, setIsConverting] = useState(false);
  const [progressStep, setProgressStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [copied, setCopied] = useState(false);

  const targetBookmakers = getTargetBookmakers(BOOKMAKERS);
  const sourceBookmaker = BOOKMAKER_MAP[sourceBookmakerId];
  const targetBookmaker = BOOKMAKER_MAP[targetBookmakerId];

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

  const handleConvert = (e?: React.FormEvent) => {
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

    window.setTimeout(() => setProgressStep(2), 500);
    window.setTimeout(() => setProgressStep(3), 1050);

    window.setTimeout(() => {
      const slip = resolveBookingSlip(cleaned, sourceBookmakerId);
      const conversion = convertBookingCode(
        slip,
        BOOKMAKER_MAP[targetBookmakerId],
        BOOKMAKER_MAP[sourceBookmakerId]
      );
      setResult(conversion);
      setIsConverting(false);
      setProgressStep(0);
      onConversionComplete(conversion);
    }, 1500);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    onNotify('Code Copied', `${code} copied to clipboard for ${targetBookmaker?.name ?? 'target'}.`, 'emerald');
    window.setTimeout(() => setCopied(false), 1800);
  };

  const oddsDelta =
    result && result.sourceTotalOdds > 0
      ? ((result.targetTotalOdds - result.sourceTotalOdds) / result.sourceTotalOdds) * 100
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
                    result.matchedSelections.map((m) => ({ ...m.selection, odds: m.targetOdds })),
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
              <div className="flex items-center gap-1.5 text-[11px] text-[#667982]">
                {BOOKMAKER_MAP[result.targetBookmakerId] && (
                  <BookmakerMark bookmaker={BOOKMAKER_MAP[result.targetBookmakerId]} size="sm" />
                )}
                <span className="truncate">{BOOKMAKER_MAP[result.targetBookmakerId]?.name} Odds</span>
              </div>
              <p className="mt-1 font-mono text-[18px] font-bold text-[#06B6D4] tabular-nums">
                {result.targetTotalOdds.toFixed(2)}
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-[11px] text-[#667982]">Odds Variance</p>
              <p
                className={`mt-1 font-mono text-[18px] font-bold tabular-nums ${
                  oddsDelta >= 0 ? 'text-[#22D3EE]' : 'text-amber-400'
                }`}
              >
                {oddsDelta >= 0 ? '+' : ''}
                {oddsDelta.toFixed(1)}%
              </p>
            </div>
          </div>

          {/* Matched Selections */}
          <div>
            <h3 className="text-[13px] font-semibold text-[#EFF4F6] mb-2">
              Matched Selections ({result.matchedSelections.length})
            </h3>
            <div className="overflow-x-auto rounded-xl border border-[#1B262B]">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-[#0C1114] text-[11px] text-[#667982] border-b border-[#1B262B]">
                  <tr>
                    <th className="py-2.5 px-3.5 font-medium">Match / League</th>
                    <th className="py-2.5 px-3.5 font-medium">Market</th>
                    <th className="py-2.5 px-3 font-medium text-right">Src</th>
                    <th className="py-2.5 px-3 font-medium text-right">Target</th>
                    <th className="py-2.5 px-3.5 font-medium text-right">Diff</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B262B] bg-[#101619]">
                  {result.matchedSelections.map(({ selection, sourceOdds, targetOdds, deltaPercent }) => (
                    <tr key={selection.id} className="hover:bg-[#151D21]">
                      <td className="py-2.5 px-3.5">
                        <p className="font-medium text-[#EFF4F6]">
                          {selection.homeTeam} vs {selection.awayTeam}
                        </p>
                        <p className="text-[11px] text-[#667982]">
                          {selection.league} · {selection.kickoff}
                        </p>
                      </td>
                      <td className="py-2.5 px-3.5">
                        <p className="text-[#EFF4F6]">{selection.pick}</p>
                        <p className="text-[11px] text-[#667982]">{selection.market}</p>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#94A6AE] tabular-nums">
                        {sourceOdds.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#EFF4F6] tabular-nums">
                        {targetOdds.toFixed(2)}
                      </td>
                      <td
                        className={`py-2.5 px-3.5 text-right font-mono text-[12px] tabular-nums ${
                          deltaPercent >= 0 ? 'text-[#22D3EE]' : 'text-amber-400'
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
                {result.skippedSelections.map(({ selection, reason }) => (
                  <div key={selection.id} className="py-2 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div>
                      <p className="text-[13px] font-medium text-[#EFF4F6]">
                        {selection.homeTeam} vs {selection.awayTeam} — {selection.market}: {selection.pick}
                      </p>
                      <p className="text-[12px] text-amber-200/80">{reason}</p>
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
    </div>
  );
}
