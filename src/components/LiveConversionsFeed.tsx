import { ArrowRight, Copy, Check, Eye } from 'lucide-react';
import { useState } from 'react';
import { BOOKMAKER_MAP } from '../data/mockData';
import type { AdSlotId, CustomAdPlacement, LiveConversionEntry } from '../types';
import { AdPlacementSlot } from './AdPlacementSlot';
import { BookmakerMark } from './BookmakerBadge';

interface LiveConversionsFeedProps {
  entries: LiveConversionEntry[];
  onLoadCode: (code: string, sourceBookmakerId: string, mode: 'convert' | 'inspect') => void;
  feedAdPlacement?: CustomAdPlacement;
  onBookAdSlot?: (slotId: AdSlotId) => void;
  onClearAdPlacement?: (slotId: AdSlotId) => void;
}

function formatAge(seconds: number): string {
  if (seconds < 60) return `${seconds}s ago`;
  const mins = Math.floor(seconds / 60);
  return `${mins}m ago`;
}

export function LiveConversionsFeed({
  entries,
  onLoadCode,
  feedAdPlacement,
  onBookAdSlot,
  onClearAdPlacement,
}: LiveConversionsFeedProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const visibleEntries = entries.slice(0, 5);

  const handleCopy = (id: string, code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
  };

  return (
    <section
      className="mt-10 rounded-xl border border-[#1B262B] bg-[#101619] overflow-hidden"
      aria-labelledby="live-feed-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1B262B] px-5 py-4">
        <div>
          <h2 id="live-feed-heading" className="text-[15px] font-semibold text-[#EFF4F6]">
            Live Conversions Feed
          </h2>
          <p className="mt-0.5 text-[12px] text-[#667982]">
            Recent anonymised cross-bookmaker slip conversions. Click any code to load or inspect.
          </p>
        </div>
        <span className="text-[12px] font-mono text-[#94A6AE] tabular-nums">
          {visibleEntries.length} recent routes
        </span>
      </div>

      <div className="divide-y divide-[#1B262B]">
        {visibleEntries.map((entry, idx) => {
          const src = BOOKMAKER_MAP[entry.sourceBookmakerId];
          const dst = BOOKMAKER_MAP[entry.targetBookmakerId];
          if (!src || !dst) return null;
          const isCopied = copiedId === entry.id;

          return (
            <div key={entry.id}>
              <div
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#151D21] transition-colors"
              >
              <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => onLoadCode(entry.sourceCode, entry.sourceBookmakerId, 'convert')}
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#EFF4F6] hover:text-[#22D3EE] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] rounded"
                  title={`Convert ${entry.sourceCode}`}
                >
                  <BookmakerMark bookmaker={src} size="sm" />
                  <span>{src.name}</span>
                  <span className="font-mono text-[#94A6AE]">{entry.sourceCode}</span>
                </button>

                <ArrowRight className="h-3.5 w-3.5 text-[#06B6D4] shrink-0" aria-hidden="true" />

                <button
                  type="button"
                  onClick={() => onLoadCode(entry.targetCode, entry.targetBookmakerId, 'inspect')}
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#EFF4F6] hover:text-[#22D3EE] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] rounded"
                  title={`Inspect ${entry.targetCode}`}
                >
                  <BookmakerMark bookmaker={dst} size="sm" />
                  <span>{dst.name}</span>
                  <span className="font-mono text-[#06B6D4]">{entry.targetCode}</span>
                </button>

                <span className="text-[12px] text-[#667982] font-mono tabular-nums">
                  · {entry.selectionsCount} sel · {formatAge(entry.secondsAgo)}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onLoadCode(entry.targetCode, entry.targetBookmakerId, 'inspect')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#1B262B] text-[12px] font-medium text-[#94A6AE] hover:text-[#EFF4F6] hover:border-[#26373E] transition-colors"
                  aria-label={`Inspect code ${entry.targetCode}`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Inspect</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(entry.id, entry.targetCode)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#1B262B] text-[12px] font-medium text-[#94A6AE] hover:text-[#22D3EE] hover:border-[#06B6D4]/40 transition-colors"
                  aria-label={`Copy code ${entry.targetCode}`}
                >
                  {isCopied ? <Check className="h-3.5 w-3.5 text-[#06B6D4]" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{isCopied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              </div>
              {idx === 2 && onBookAdSlot && (
                <AdPlacementSlot
                  slotId="feed-native"
                  variant="inline"
                  dimensions="Fluid × 56"
                  label="Ad Spot"
                  placement={feedAdPlacement}
                  onBookSlot={onBookAdSlot}
                  onClearPlacement={onClearAdPlacement}
                />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
