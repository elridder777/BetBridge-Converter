import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Layers,
  Loader2,
  Plus,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { BOOKMAKERS, BOOKMAKER_MAP, resolveBookingSlip } from '../../data/mockData';
import type { MergeResult, Selection } from '../../types';
import { getTargetBookmakers, mergeBookingCodes } from '../../utils/betting';
import { buildShareUrl } from '../../utils/relayApi';
import { MarketBadge } from '../MarketBadge';

interface MergeTabProps {
  onSendToOptimiser: (selections: Selection[], bookmakerId: string, label: string) => void;
  onNotify: (title: string, message: string, tone?: 'emerald' | 'amber' | 'sky' | 'rose') => void;
  onOpenMarketLegend?: () => void;
}

export function MergeTab({ onSendToOptimiser, onNotify, onOpenMarketLegend }: MergeTabProps) {
  const convertible = getTargetBookmakers(BOOKMAKERS);
  const [bookmakerId, setBookmakerId] = useState('sportybet');
  const [codes, setCodes] = useState<string[]>(['58CFLYL', 'MS720K']);
  const [error, setError] = useState<string | null>(null);
  const [isMerging, setIsMerging] = useState(false);
  const [result, setResult] = useState<(MergeResult & { shareUrl?: string }) | null>(null);
  const [copied, setCopied] = useState(false);

  const handleAddCode = () => {
    if (codes.length >= 10) {
      setError('You can merge up to 10 booking codes at once here (API supports up to 100).');
      return;
    }
    setCodes((prev) => [...prev, '']);
    setError(null);
  };

  const handleRemoveCode = (index: number) => {
    if (codes.length <= 2) return;
    setCodes((prev) => prev.filter((_, idx) => idx !== index));
    setError(null);
  };

  const handleCodeChange = (index: number, value: string) => {
    setCodes((prev) => prev.map((c, idx) => (idx === index ? value.toUpperCase() : c)));
    if (error) setError(null);
  };

  const handleMerge = async (e: React.FormEvent) => {
    e.preventDefault();
    const filled = codes.map((c) => c.trim().toUpperCase()).filter(Boolean);
    if (filled.length < 2) {
      setError('Enter at least 2 valid booking codes to merge.');
      return;
    }
    setError(null);
    setIsMerging(true);

    try {
      const response = await fetch('/api/v1/merge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookmaker: bookmakerId,
          codes: filled,
          country: 'ng',
        }),
      });
      if (response.ok) {
        const json = (await response.json()) as {
          data: {
            shareCode: string;
            shareURL: string;
            bookmaker: string;
            inputCodes: string[];
            totalOdds: number;
            selections: Array<{
              id: string;
              matchId: string;
              home: string;
              away: string;
              competition: string;
              kickoff: string;
              market: string;
              pick: string;
              odds: number;
              confidence: number;
            }>;
            removedDuplicates: Array<{
              id: string;
              home: string;
              away: string;
              market: string;
              pick: string;
              reason: string;
            }>;
          };
        };
        const d = json.data;
        const apiMerged: MergeResult & { shareUrl?: string } = {
          mergedCode: d.shareCode,
          bookmakerId: d.bookmaker,
          inputCodes: d.inputCodes,
          totalOdds: d.totalOdds,
          shareUrl: d.shareURL,
          uniqueSelections: d.selections.map((s) => ({
            id: s.id,
            matchId: s.matchId,
            homeTeam: s.home,
            awayTeam: s.away,
            league: s.competition,
            kickoff: s.kickoff,
            market: s.market,
            pick: s.pick,
            odds: s.odds,
            confidence: s.confidence,
            status: 'matched',
          })),
          removedDuplicates: d.removedDuplicates.map((dup) => ({
            id: dup.id,
            matchId: dup.id,
            homeTeam: dup.home,
            awayTeam: dup.away,
            league: '',
            kickoff: '',
            market: dup.market,
            pick: dup.pick,
            odds: 1,
            confidence: 0,
            status: 'duplicate',
            reason: dup.reason,
          })),
        };
        setResult(apiMerged);
        setIsMerging(false);
        onNotify(
          'Codes Merged',
          `${apiMerged.uniqueSelections.length} unique selections combined (${apiMerged.removedDuplicates.length} duplicates removed).`,
          'emerald'
        );
        return;
      }
      if (response.status === 422) {
        const err = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(err?.error ?? 'Unable to merge these booking codes.');
        setIsMerging(false);
        return;
      }
    } catch {
      // Offline / static preview fallback
    }

    const slips = filled.map((code) => resolveBookingSlip(code, bookmakerId));
    const merged = mergeBookingCodes(slips, BOOKMAKER_MAP[bookmakerId]);
    setResult({ ...merged, shareUrl: buildShareUrl(bookmakerId, merged.mergedCode, 'ng') });
    setIsMerging(false);
    onNotify(
      'Codes Merged',
      `${merged.uniqueSelections.length} unique selections combined (${merged.removedDuplicates.length} duplicates removed).`,
      'emerald'
    );
  };

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    onNotify('Merged Code Copied', `${code} copied to clipboard.`, 'emerald');
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleMerge} className="space-y-4">
        <div>
          <label htmlFor="merge-bookmaker" className="block text-[13px] font-medium text-[#EFF4F6] mb-1.5">
            Bookmaker (same platform)
          </label>
          <select
            id="merge-bookmaker"
            value={bookmakerId}
            onChange={(e) => {
              setBookmakerId(e.target.value);
              setResult(null);
            }}
            className="w-full h-11 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[14px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/25"
          >
            {convertible.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#EFF4F6]">
              Booking Codes ({codes.length})
            </span>
            <button
              type="button"
              onClick={() => {
                setCodes(['58CFLYL', 'MS720K', 'BT9X4']);
                setError(null);
              }}
              className="text-[12px] text-[#06B6D4] hover:text-[#22D3EE] font-medium"
            >
              Load 3 sample codes
            </button>
          </div>

          {codes.map((code, index) => (
            <div key={index} className="flex items-center gap-2">
              <label htmlFor={`merge-code-${index}`} className="sr-only">
                Booking Code {index + 1}
              </label>
              <input
                id={`merge-code-${index}`}
                type="text"
                value={code}
                onChange={(e) => handleCodeChange(index, e.target.value)}
                placeholder={`Code #${index + 1} (e.g. ${index === 0 ? '58CFLYL' : 'BT9X4'})`}
                className="flex-1 h-11 px-3.5 rounded-lg border border-[#1B262B] bg-[#080B0D] font-mono text-[14px] font-semibold tracking-wider text-[#EFF4F6] placeholder:text-[#4F5B56] focus:border-[#06B6D4] focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/25"
              />
              {codes.length > 2 && (
                <button
                  type="button"
                  onClick={() => handleRemoveCode(index)}
                  className="h-11 w-11 inline-flex items-center justify-center rounded-lg border border-[#1B262B] bg-[#0C1114] text-[#94A6AE] hover:text-rose-400 hover:border-rose-500/40 transition-colors"
                  aria-label={`Remove code ${index + 1}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}

          <button
            type="button"
            onClick={handleAddCode}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-dashed border-[#26373E] text-[13px] font-medium text-[#94A6AE] hover:text-[#22D3EE] hover:border-[#06B6D4]/50 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add Code</span>
          </button>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-[13px] text-rose-300" role="alert">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isMerging}
          className="w-full h-12 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] disabled:opacity-70 text-[#03161A] font-semibold text-[15px] flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
        >
          {isMerging ? <Loader2 className="h-4 w-4 animate-spin" /> : <Layers className="h-4 w-4" />}
          <span>{isMerging ? 'Merging Codes…' : 'Merge & Deduplicate Codes'}</span>
        </button>
      </form>

      {result && (
        <div className="border-t border-[#1B262B] pt-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#06B6D4]/35 bg-[#06B6D4]/[0.06] p-4">
            <div>
              <p className="text-[12px] font-medium text-[#22D3EE] flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                Merged {BOOKMAKER_MAP[result.bookmakerId]?.name} Slip
              </p>
              <p className="mt-0.5 font-mono text-[26px] font-bold tracking-widest text-[#EFF4F6] tabular-nums">
                {result.mergedCode}
              </p>
              <p className="text-[12px] font-mono text-[#94A6AE] tabular-nums">
                {result.uniqueSelections.length} unique · {result.removedDuplicates.length} duplicates removed · {result.totalOdds.toFixed(2)} total odds
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleCopy(result.mergedCode)}
                className="h-10 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[13px] font-semibold inline-flex items-center gap-1.5"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Copied' : 'Copy Code'}</span>
              </button>
              {result.shareUrl && (
                <a
                  href={result.shareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-3.5 rounded-lg border border-[#26373E] bg-[#101619] hover:border-[#06B6D4]/50 text-[#EFF4F6] text-[13px] font-medium inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-[#06B6D4]" />
                  <span>Open</span>
                </a>
              )}
              <button
                type="button"
                onClick={() =>
                  onSendToOptimiser(
                    result.uniqueSelections,
                    result.bookmakerId,
                    `Merged ${result.mergedCode}`
                  )
                }
                className="h-10 px-3.5 rounded-lg border border-[#26373E] bg-[#101619] hover:border-[#06B6D4]/50 text-[#EFF4F6] text-[13px] font-medium inline-flex items-center gap-1.5"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#06B6D4]" />
                <span>Optimise</span>
              </button>
            </div>
          </div>

          {result.removedDuplicates.length > 0 && (
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.05] p-4 space-y-2">
              <p className="text-[13px] font-semibold text-amber-300 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                Duplicates Automatically Removed ({result.removedDuplicates.length})
              </p>
              <div className="divide-y divide-amber-500/15">
                {result.removedDuplicates.map((dup, idx) => (
                  <div key={`${dup.id}-${idx}`} className="py-1.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                    <div className="min-w-0 space-y-0.5">
                      <span className="text-[#EFF4F6] block truncate">
                        {dup.homeTeam} vs {dup.awayTeam} — {dup.pick}
                      </span>
                      <MarketBadge
                        market={dup.market}
                        pick={dup.pick}
                        homeTeam={dup.homeTeam}
                        awayTeam={dup.awayTeam}
                        compact
                        onClickLegend={onOpenMarketLegend}
                      />
                    </div>
                    <span className="text-amber-200/80 shrink-0">{dup.reason}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="text-[13px] font-semibold text-[#EFF4F6]">
                Unique Combined Selections ({result.uniqueSelections.length})
              </h3>
              {onOpenMarketLegend && (
                <button
                  type="button"
                  onClick={onOpenMarketLegend}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#22D3EE] hover:text-[#06B6D4] transition-colors"
                >
                  <BookOpen className="h-3 w-3" aria-hidden="true" />
                  <span>Market Legend</span>
                </button>
              )}
            </div>
            <div className="divide-y divide-[#1B262B] rounded-xl border border-[#1B262B] bg-[#0C1114]">
              {result.uniqueSelections.map((sel) => (
                <div key={sel.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-[13px] font-medium text-[#EFF4F6] truncate">
                      {sel.homeTeam} vs {sel.awayTeam}
                    </p>
                    <p className="text-[11px] text-[#667982]">
                      {sel.league} · <span className="text-[#EFF4F6]">{sel.pick}</span>
                    </p>
                    <MarketBadge
                      market={sel.market}
                      pick={sel.pick}
                      homeTeam={sel.homeTeam}
                      awayTeam={sel.awayTeam}
                      compact
                      onClickLegend={onOpenMarketLegend}
                    />
                  </div>
                  <span className="font-mono text-[13px] font-semibold text-[#06B6D4] tabular-nums shrink-0">
                    {sel.odds.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
