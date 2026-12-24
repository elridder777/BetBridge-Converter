import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Search, ShieldCheck, X } from 'lucide-react';
import {
  CANONICAL_MARKETS_30,
  DISAMBIGUATION_RULES,
  MARKET_CATEGORIES,
  searchCanonicalMarkets,
  type MarketCategory,
} from '../utils/marketDictionary';

interface MarketLegendModalProps {
  open: boolean;
  onClose: () => void;
}

export function MarketLegendModal({ open, onClose }: MarketLegendModalProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | MarketCategory>('All');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const t = window.setTimeout(() => searchRef.current?.focus(), 60);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(t);
    };
  }, [open, onClose]);

  const filtered = useMemo(() => searchCanonicalMarkets(query, category), [query, category]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#030507]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="market-legend-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl border border-[#1B262B] bg-[#101619] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#1B262B] bg-[#0C1114] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#06B6D4]/15 border border-[#06B6D4]/30 text-[#06B6D4] shrink-0">
              <BookOpen className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id="market-legend-title" className="text-[15px] sm:text-[16px] font-bold text-[#EFF4F6] truncate">
                Supported Football Markets ({CANONICAL_MARKETS_30.length})
              </h2>
              <p className="text-[12px] text-[#94A6AE] truncate">
                Collision-free canonical keys &amp; bookmaker abbreviations across Convert, Merge, Inspect &amp; OCR
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close market support legend"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#1B262B] bg-[#101619] text-[#94A6AE] hover:text-[#EFF4F6] hover:border-[#26373E] transition-colors shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & Category Filter */}
        <div className="px-5 py-3.5 border-b border-[#1B262B] bg-[#0C1114]/60 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none h-4 w-4 text-[#667982] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by market name, canonical key, or short form (e.g. GG, DNB, CS, SHG, BP)…"
              className="w-full h-10 pl-10 pr-4 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] placeholder:text-[#4F5B56] focus:border-[#06B6D4] focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/20"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {MARKET_CATEGORIES.map((cat) => {
              const active = category === cat;
              const count =
                cat === 'All'
                  ? CANONICAL_MARKETS_30.length
                  : CANONICAL_MARKETS_30.filter((m) => m.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#06B6D4]/60 bg-[#06B6D4]/15 text-[#22D3EE]'
                      : 'border-[#1B262B] bg-[#080B0D] text-[#94A6AE] hover:text-[#EFF4F6] hover:border-[#26373E]'
                  }`}
                >
                  {cat} <span className="font-mono text-[10px] opacity-75">({count})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Disambiguation Rules Callout */}
          <div className="rounded-xl border border-[#06B6D4]/25 bg-[#06B6D4]/[0.05] p-4 space-y-3">
            <div className="flex items-center gap-2 text-[12px] font-semibold text-[#22D3EE]">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Automatic Collision Disambiguation Rules (CS &amp; NG)</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {DISAMBIGUATION_RULES.map((rule) => (
                <div
                  key={rule.shortForm}
                  className="rounded-lg border border-[#1B262B] bg-[#080B0D]/80 p-3 space-y-1.5"
                >
                  <p className="text-[12px] font-semibold text-[#EFF4F6]">{rule.title}</p>
                  <p className="text-[11px] text-[#94A6AE] leading-relaxed">{rule.rule}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {rule.examples.map((ex) => (
                      <span
                        key={ex.input}
                        className="inline-flex items-center gap-1 text-[10px] font-mono text-[#94A6AE]"
                      >
                        <span className="px-1.5 py-0.5 rounded bg-[#101619] border border-[#26373E] text-[#EFF4F6]">
                          {ex.input}
                        </span>
                        <span className="text-[#667982]">→</span>
                        <span className="text-[#22D3EE]">{ex.resolved}</span>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Results Count */}
          <div className="flex items-center justify-between text-[12px] text-[#667982]">
            <span>
              Showing <strong className="text-[#EFF4F6] font-mono">{filtered.length}</strong> of{' '}
              <span className="font-mono">{CANONICAL_MARKETS_30.length}</span> standardized markets
            </span>
            {(query || category !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('All');
                }}
                className="text-[#06B6D4] hover:text-[#22D3EE] font-medium"
              >
                Reset filters
              </button>
            )}
          </div>

          {/* Market Dictionary List */}
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-[#1B262B] bg-[#0C1114] p-8 text-center">
              <p className="text-[13px] font-medium text-[#EFF4F6]">
                No canonical market matches “{query}”.
              </p>
              <p className="mt-1 text-[12px] text-[#667982]">
                Markets outside these 30 (such as Corners, Throw-Ins, or Player Shots) are flagged gracefully as{' '}
                <span className="font-mono text-amber-300">MARKET_UNAVAILABLE</span> during conversion.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {filtered.map((mkt) => (
                <div
                  key={mkt.key}
                  className="rounded-xl border border-[#1B262B] bg-[#0C1114] hover:border-[#26373E] p-3.5 flex flex-col gap-2 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-[#667982] tabular-nums">
                          {String(mkt.rank).padStart(2, '0')}
                        </span>
                        <h3 className="text-[13px] font-semibold text-[#EFF4F6] truncate">
                          {mkt.fullName}
                        </h3>
                      </div>
                      <p className="font-mono text-[11px] text-[#22D3EE] mt-0.5">{mkt.key}</p>
                    </div>
                    <span className="text-[10px] font-medium text-[#667982] whitespace-nowrap shrink-0">
                      {mkt.category}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#94A6AE] leading-relaxed">{mkt.description}</p>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {mkt.aliases.map((alias) => (
                      <span
                        key={alias}
                        className="px-1.5 py-0.5 rounded bg-[#06B6D4]/10 border border-[#06B6D4]/25 font-mono text-[10px] font-semibold text-[#22D3EE]"
                      >
                        {alias}
                      </span>
                    ))}
                    {mkt.requiresSpecifier && (
                      <span className="px-1.5 py-0.5 rounded bg-[#101619] border border-[#26373E] font-mono text-[10px] text-[#94A6AE]">
                        + line
                      </span>
                    )}
                  </div>

                  <div className="text-[10px] text-[#667982] font-mono pt-0.5 border-t border-[#1B262B]/70 flex items-center justify-between gap-2">
                    <span className="truncate">ex: {mkt.outcomeExample}</span>
                    {mkt.disambiguationNote && (
                      <span className="text-amber-300/90 shrink-0">disambiguated</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Note */}
        <div className="px-5 py-3 border-t border-[#1B262B] bg-[#0C1114] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#667982]">
          <span>
            Unsupported markets (e.g. Corners, Throw-Ins, Offsides, Player Shots) skip gracefully as{' '}
            <span className="font-mono text-amber-300">MARKET_UNAVAILABLE</span>.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3.5 rounded-lg bg-[#101619] border border-[#26373E] hover:border-[#06B6D4]/50 text-[12px] font-medium text-[#EFF4F6] transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
