import { useState } from 'react';
import { Megaphone, Trash2, X } from 'lucide-react';
import type { AdSlotId, CustomAdPlacement } from '../types';

export const AD_SLOT_META: Record<
  AdSlotId,
  { name: string; dimensions: string; estImpressions: string }
> = {
  'header-leaderboard': {
    name: 'Top Header Leaderboard Banner',
    dimensions: '970 × 90',
    estImpressions: '48,000+ daily views',
  },
  'hero-leaderboard': {
    name: 'Hero Leaderboard Banner',
    dimensions: '728 × 90',
    estImpressions: '42,000+ daily views',
  },
  'left-sidebar': {
    name: 'Left Sidebar Spot',
    dimensions: '300 × 250',
    estImpressions: '28,500+ daily views',
  },
  'right-sidebar': {
    name: 'Right Sidebar Spot',
    dimensions: '300 × 250',
    estImpressions: '31,000+ daily views',
  },
  'feed-native': {
    name: 'Live Feed Native Row',
    dimensions: 'Fluid × 56',
    estImpressions: '36,200+ daily views',
  },
  'safebets-leaderboard': {
    name: 'Safe Bets Leaderboard',
    dimensions: '728 × 90',
    estImpressions: '19,400+ daily views',
  },
  'predictions-leaderboard': {
    name: 'Predictions Leaderboard',
    dimensions: '728 × 90',
    estImpressions: '21,800+ daily views',
  },
};

interface AdBookingModalProps {
  initialSlotId: AdSlotId;
  existingPlacement?: CustomAdPlacement;
  onClose: () => void;
  onSavePlacement: (placement: CustomAdPlacement) => void;
  onRemovePlacement: (slotId: AdSlotId) => void;
}

export function AdBookingModal({
  initialSlotId,
  existingPlacement,
  onClose,
  onSavePlacement,
  onRemovePlacement,
}: AdBookingModalProps) {
  const [slotId, setSlotId] = useState<AdSlotId>(initialSlotId);
  const [brandName, setBrandName] = useState(existingPlacement?.brandName ?? '');
  const [headline, setHeadline] = useState(existingPlacement?.headline ?? '');
  const [ctaText, setCtaText] = useState(existingPlacement?.ctaText ?? 'Claim Bonus');
  const [targetUrl, setTargetUrl] = useState(existingPlacement?.targetUrl ?? 'https://');
  const [duration, setDuration] = useState<'7' | '14' | '30'>('14');
  const [error, setError] = useState<string | null>(null);

  const meta = AD_SLOT_META[slotId];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (brandName.trim().length < 2) {
      setError('Enter your brand or bookmaker name.');
      return;
    }
    if (headline.trim().length < 6) {
      setError('Enter a short ad headline (at least 6 characters).');
      return;
    }
    setError(null);
    onSavePlacement({
      slotId,
      brandName: brandName.trim(),
      headline: headline.trim(),
      ctaText: ctaText.trim() || 'Learn More',
      targetUrl: targetUrl.trim() || 'https://',
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ad-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#1B262B] bg-[#101619] p-6 space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#06B6D4]/15 border border-[#06B6D4]/30 text-[#06B6D4] shrink-0">
              <Megaphone className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 id="ad-modal-title" className="text-[19px] font-bold text-[#EFF4F6]">
                Place an Ad Spot
              </h2>
              <p className="mt-0.5 text-[12px] text-[#94A6AE]">
                Preview your banner live inside BetBridge or configure placement details.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-[#667982] hover:text-[#EFF4F6]"
            aria-label="Close ad placement modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="ad-slot-select" className="block text-[12px] font-medium text-[#94A6AE] mb-1">
              Placement Zone
            </label>
            <select
              id="ad-slot-select"
              value={slotId}
              onChange={(e) => setSlotId(e.target.value as AdSlotId)}
              className="w-full h-11 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
            >
              {(Object.keys(AD_SLOT_META) as AdSlotId[]).map((id) => (
                <option key={id} value={id}>
                  {AD_SLOT_META[id].name} ({AD_SLOT_META[id].dimensions})
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] font-mono text-[#667982]">
              Estimated reach: {meta.estImpressions} · Size: {meta.dimensions}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ad-brand" className="block text-[12px] font-medium text-[#94A6AE] mb-1">
                Brand / Advertiser Name
              </label>
              <input
                id="ad-brand"
                type="text"
                value={brandName}
                onChange={(e) => {
                  setBrandName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g. NaijaOdds"
                className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ad-cta" className="block text-[12px] font-medium text-[#94A6AE] mb-1">
                Button Label
              </label>
              <input
                id="ad-cta"
                type="text"
                value={ctaText}
                onChange={(e) => setCtaText(e.target.value)}
                placeholder="Claim Bonus"
                className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ad-headline" className="block text-[12px] font-medium text-[#94A6AE] mb-1">
              Ad Copy / Headline
            </label>
            <input
              id="ad-headline"
              type="text"
              value={headline}
              onChange={(e) => {
                setHeadline(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. 200% accumulator boost on weekend EPL matches"
              className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px] gap-3">
            <div>
              <label htmlFor="ad-url" className="block text-[12px] font-medium text-[#94A6AE] mb-1">
                Destination URL
              </label>
              <input
                id="ad-url"
                type="text"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="ad-duration" className="block text-[12px] font-medium text-[#94A6AE] mb-1">
                Duration
              </label>
              <select
                id="ad-duration"
                value={duration}
                onChange={(e) => setDuration(e.target.value as '7' | '14' | '30')}
                className="w-full h-10 px-2.5 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
              >
                <option value="7">7 Days</option>
                <option value="14">14 Days</option>
                <option value="30">30 Days</option>
              </select>
            </div>
          </div>

          {/* Live Inline Preview */}
          <div className="rounded-lg border border-[#06B6D4]/30 bg-[#0C1114] p-3.5 space-y-1">
            <p className="text-[10px] font-mono text-[#667982]">
              Preview · {meta.dimensions}
            </p>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] text-[#22D3EE]">
                  Sponsored · {brandName.trim() || 'Your Brand'}
                </p>
                <p className="text-[13px] font-semibold text-[#EFF4F6] truncate">
                  {headline.trim() || 'Your promotional headline appears here'}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded bg-[#06B6D4] text-[#03161A] text-[11px] font-semibold whitespace-nowrap shrink-0">
                {ctaText.trim() || 'Learn More'}
              </span>
            </div>
          </div>

          {error && (
            <p className="text-[12px] text-rose-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2 pt-1">
            {existingPlacement && existingPlacement.slotId === slotId && (
              <button
                type="button"
                onClick={() => onRemovePlacement(slotId)}
                className="h-11 px-3.5 rounded-lg border border-rose-500/35 bg-rose-500/10 text-rose-300 text-[13px] font-medium inline-flex items-center gap-1.5 hover:bg-rose-500/20"
              >
                <Trash2 className="h-4 w-4" />
                <span>Clear</span>
              </button>
            )}
            <button
              type="submit"
              className="flex-1 h-11 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[14px] font-semibold transition-colors"
            >
              Publish Ad Preview ({duration}d)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
