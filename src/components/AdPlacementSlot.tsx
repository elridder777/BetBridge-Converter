import { ArrowUpRight, Megaphone, X } from 'lucide-react';
import type { AdSlotId, CustomAdPlacement } from '../types';

export type AdSlotVariant = 'leaderboard' | 'rectangle' | 'inline';

interface AdPlacementSlotProps {
  slotId: AdSlotId;
  variant: AdSlotVariant;
  dimensions: string;
  label?: string;
  placement?: CustomAdPlacement;
  onBookSlot: (slotId: AdSlotId) => void;
  onClearPlacement?: (slotId: AdSlotId) => void;
  className?: string;
}

export function AdPlacementSlot({
  slotId,
  variant,
  dimensions,
  label = 'Advertisement',
  placement,
  onBookSlot,
  onClearPlacement,
  className = '',
}: AdPlacementSlotProps) {
  if (placement) {
    // Live rendered sponsor ad placed by the user
    if (variant === 'leaderboard') {
      return (
        <div
          className={`relative rounded-xl border border-[#06B6D4]/35 bg-gradient-to-r from-[#06B6D4]/[0.10] via-[#101619] to-[#101619] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${className}`}
          aria-label={`Sponsored ad by ${placement.brandName}`}
        >
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 text-[11px] text-[#667982]">
              <span>Sponsored · {placement.brandName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{dimensions}</span>
            </div>
            <p className="text-[15px] font-semibold text-[#EFF4F6] truncate">
              {placement.headline}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onBookSlot(slotId)}
              className="h-9 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>{placement.ctaText || 'Learn More'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            {onClearPlacement && (
              <button
                type="button"
                onClick={() => onClearPlacement(slotId)}
                className="h-9 w-9 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[#667982] hover:text-rose-400 inline-flex items-center justify-center transition-colors"
                aria-label={`Remove ad from ${slotId}`}
                title="Clear ad preview"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      );
    }

    if (variant === 'inline') {
      return (
        <div
          className={`px-5 py-3.5 bg-[#06B6D4]/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${className}`}
          aria-label={`Sponsored in-feed ad by ${placement.brandName}`}
        >
          <div className="min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[13px]">
            <span className="text-[11px] font-mono text-[#22D3EE]">Ad</span>
            <span className="font-semibold text-[#EFF4F6]">{placement.brandName}</span>
            <span className="text-[#667982]" aria-hidden="true">·</span>
            <span className="text-[#C7D3D8] truncate">{placement.headline}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onBookSlot(slotId)}
              className="text-[12px] font-semibold text-[#06B6D4] hover:text-[#22D3EE] inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>{placement.ctaText || 'Visit'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            {onClearPlacement && (
              <button
                type="button"
                onClick={() => onClearPlacement(slotId)}
                className="p-1 text-[#667982] hover:text-rose-400 rounded"
                aria-label={`Remove ad from ${slotId}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      );
    }

    // rectangle sidebar placed ad
    return (
      <div
        className={`rounded-xl border border-[#06B6D4]/35 bg-gradient-to-b from-[#06B6D4]/[0.09] to-[#101619] p-4 space-y-3 ${className}`}
        aria-label={`Sponsored ad by ${placement.brandName}`}
      >
        <div className="flex items-center justify-between text-[11px] text-[#667982]">
          <span className="truncate">Sponsored · {placement.brandName}</span>
          {onClearPlacement && (
            <button
              type="button"
              onClick={() => onClearPlacement(slotId)}
              className="text-[#667982] hover:text-rose-400 p-0.5 rounded"
              aria-label={`Remove ad from ${slotId}`}
              title="Clear ad preview"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <p className="text-[14px] font-semibold text-[#EFF4F6] leading-snug">
          {placement.headline}
        </p>
        <button
          type="button"
          onClick={() => onBookSlot(slotId)}
          className="w-full h-9 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[12px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
        >
          <span>{placement.ctaText || 'Learn More'}</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  // Empty open ad placement spot
  if (variant === 'leaderboard') {
    return (
      <div
        data-testid={`ad-slot-${slotId}`}
        className={`rounded-xl border border-dashed border-[#26373E] bg-[#0C1114] hover:border-[#06B6D4]/45 transition-colors px-5 py-4 min-h-[88px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${className}`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#101619] border border-[#1B262B] text-[#06B6D4] shrink-0">
            <Megaphone className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-mono text-[#667982]">
              {label} · {dimensions} · Responsive Leaderboard
            </p>
            <p className="mt-0.5 text-[14px] font-semibold text-[#EFF4F6]">
              Place your bookmaker or brand banner here
            </p>
            <p className="text-[12px] text-[#94A6AE]">
              High-visibility placement seen by 48,000+ daily bettors across NG, GH & KE.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onBookSlot(slotId)}
          className="h-9 px-4 rounded-lg border border-[#06B6D4]/40 bg-[#06B6D4]/10 hover:bg-[#06B6D4] hover:text-[#03161A] text-[12px] font-semibold text-[#22D3EE] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <span>Place Ad Here</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <div
        data-testid={`ad-slot-${slotId}`}
        className={`px-5 py-3.5 bg-[#0C1114]/85 border-y border-dashed border-[#26373E] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${className}`}
      >
        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          <span className="font-mono text-[11px] text-[#667982]">{label} · {dimensions}</span>
          <span className="text-[#26373E]" aria-hidden="true">·</span>
          <span className="text-[#94A6AE]">
            In-feed native sponsor spot inside Live Conversions Feed
          </span>
        </div>
        <button
          type="button"
          onClick={() => onBookSlot(slotId)}
          className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#06B6D4] hover:text-[#22D3EE] whitespace-nowrap shrink-0"
        >
          <span>Book slot</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  // rectangle sidebar spot (300x250 proportion)
  return (
    <div
      data-testid={`ad-slot-${slotId}`}
      className={`rounded-xl border border-dashed border-[#26373E] bg-[#0C1114] hover:border-[#06B6D4]/45 transition-colors p-5 min-h-[210px] flex flex-col items-center justify-center text-center gap-2.5 ${className}`}
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#101619] border border-[#1B262B] text-[#06B6D4]">
        <Megaphone className="h-4 w-4" aria-hidden="true" />
      </span>
      <p className="text-[11px] font-mono text-[#667982]">
        {label} · {dimensions}
      </p>
      <p className="text-[13px] font-semibold text-[#EFF4F6]">
        Your Ad Spot
      </p>
      <p className="text-[12px] text-[#94A6AE] leading-relaxed max-w-[200px]">
        Showcase odds boosts, promo codes, or sportsbook offers to daily converters.
      </p>
      <button
        type="button"
        onClick={() => onBookSlot(slotId)}
        className="mt-1 h-9 px-4 rounded-lg border border-[#06B6D4]/40 bg-[#06B6D4]/10 hover:bg-[#06B6D4] hover:text-[#03161A] text-[12px] font-semibold text-[#22D3EE] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
      >
        <span>Place Ad Here</span>
        <ArrowUpRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
