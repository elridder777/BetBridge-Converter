import { useState } from 'react';
import { Code2, FileCode, Link2, Megaphone, Play, ShieldCheck, Trash2, X } from 'lucide-react';
import type { AdFormat, AdSlotId, CustomAdPlacement } from '../types';
import {
  buildAdSrcDoc,
  describeAdSnippet,
  getAdSandboxAttr,
  MAX_AD_CODE_LENGTH,
  normalizeAdFormat,
  validateAdPlacementInput,
} from '../utils/ads';

export const AD_SLOT_META: Record<
  AdSlotId,
  { name: string; dimensions: string; estImpressions: string }
> = {
  'left-sidebar': {
    name: 'Left Sidebar Spot',
    dimensions: '300 × 250',
    estImpressions: '28,500+ daily views',
  },
  'right-sidebar': {
    name: 'Right Sidebar Spot (Below Support)',
    dimensions: '300 × 250',
    estImpressions: '31,000+ daily views',
  },
  'feed-native': {
    name: 'Live Feed Native Row (After 3rd)',
    dimensions: 'Fluid × 56',
    estImpressions: '36,200+ daily views',
  },
  'page-header-leaderboard': {
    name: 'After Header (All Pages Except Home)',
    dimensions: '728 × 90',
    estImpressions: '41,500+ daily views',
  },
  'page-footer-leaderboard': {
    name: 'Before Footer (All Pages Except Home)',
    dimensions: '728 × 90',
    estImpressions: '34,800+ daily views',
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

const FORMAT_OPTIONS: Array<{ id: AdFormat; label: string; hint: string; icon: typeof Link2 }> = [
  { id: 'link', label: 'Link / Banner', hint: 'Headline, CTA & URL', icon: Link2 },
  { id: 'html', label: 'HTML Code', hint: 'Banner markup & CSS', icon: FileCode },
  { id: 'javascript', label: 'JavaScript', hint: 'Ad network <script>', icon: Code2 },
];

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
  const [adFormat, setAdFormat] = useState<AdFormat>(normalizeAdFormat(existingPlacement?.adFormat));
  const [brandName, setBrandName] = useState(existingPlacement?.brandName ?? '');
  const [headline, setHeadline] = useState(existingPlacement?.headline ?? '');
  const [ctaText, setCtaText] = useState(existingPlacement?.ctaText ?? 'Claim Bonus');
  const [targetUrl, setTargetUrl] = useState(existingPlacement?.targetUrl ?? 'https://');
  const [customCode, setCustomCode] = useState(existingPlacement?.customCode ?? '');
  const [duration, setDuration] = useState<'7' | '14' | '30'>('14');
  const [previewJsLive, setPreviewJsLive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const meta = AD_SLOT_META[slotId];
  const previewHeight = slotId === 'feed-native' ? 56 : slotId.includes('leaderboard') ? 90 : 180;

  const handleFormatChange = (next: AdFormat) => {
    setAdFormat(next);
    setError(null);
    setPreviewJsLive(false);
    if (next !== 'link' && targetUrl === 'https://') {
      setTargetUrl('');
    } else if (next === 'link' && !targetUrl) {
      setTargetUrl('https://');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateAdPlacementInput({
      slotId,
      adFormat,
      brandName,
      headline,
      ctaText,
      targetUrl,
      customCode,
    });
    if (!validation.valid || !validation.normalized) {
      setError(validation.error || 'Please check your ad placement details.');
      return;
    }
    setError(null);
    onSavePlacement(validation.normalized);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ad-modal-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-[#1B262B] bg-[#101619] p-6 space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto">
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
                Add a sponsored link banner, custom HTML creative, or JavaScript ad tag.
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
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_120px] gap-3">
            <div>
              <label htmlFor="ad-slot-select" className="block text-[12px] font-medium text-[#94A6AE] mb-1">
                Placement Zone
              </label>
              <select
                id="ad-slot-select"
                value={slotId}
                onChange={(e) => setSlotId(e.target.value as AdSlotId)}
                className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
              >
                {(Object.keys(AD_SLOT_META) as AdSlotId[]).map((id) => (
                  <option key={id} value={id}>
                    {AD_SLOT_META[id].name} ({AD_SLOT_META[id].dimensions})
                  </option>
                ))}
              </select>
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

          <p className="-mt-2 text-[11px] font-mono text-[#667982]">
            Estimated reach: {meta.estImpressions} · Size: {meta.dimensions}
          </p>

          {/* Creative Format Selector */}
          <div>
            <span className="block text-[12px] font-medium text-[#94A6AE] mb-1.5">
              Ad Creative Format
            </span>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Ad creative format">
              {FORMAT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = adFormat === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => handleFormatChange(opt.id)}
                    className={`rounded-lg border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] ${
                      active
                        ? 'border-[#06B6D4] bg-[#06B6D4]/12 text-[#EFF4F6]'
                        : 'border-[#1B262B] bg-[#080B0D] text-[#94A6AE] hover:border-[#26373E] hover:text-[#EFF4F6]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[12px] font-semibold">
                      <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#22D3EE]' : 'text-[#667982]'}`} />
                      <span className="truncate">{opt.label}</span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-[#667982] truncate">{opt.hint}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={adFormat === 'link' ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : ''}>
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
                placeholder="e.g. NaijaOdds or AdSense"
                className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
              />
            </div>

            {adFormat === 'link' && (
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
            )}
          </div>

          {adFormat === 'link' ? (
            <>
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

              <div>
                <label htmlFor="ad-url" className="block text-[12px] font-medium text-[#94A6AE] mb-1">
                  Destination URL
                </label>
                <input
                  id="ad-url"
                  type="text"
                  value={targetUrl}
                  onChange={(e) => {
                    setTargetUrl(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="https://example.com"
                  className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="ad-custom-code" className="block text-[12px] font-medium text-[#94A6AE]">
                    {adFormat === 'javascript' ? 'JavaScript Code / Ad Network Tag' : 'HTML Ad Code'}
                  </label>
                  <span className="font-mono text-[10px] text-[#667982] tabular-nums">
                    {customCode.length.toLocaleString()} / {MAX_AD_CODE_LENGTH.toLocaleString()}
                  </span>
                </div>
                <textarea
                  id="ad-custom-code"
                  rows={6}
                  spellCheck={false}
                  value={customCode}
                  onChange={(e) => {
                    setCustomCode(e.target.value);
                    setPreviewJsLive(false);
                    if (error) setError(null);
                  }}
                  placeholder={
                    adFormat === 'javascript'
                      ? '<script async src="https://ads.example.com/tag.js"></script>\n<!-- or paste raw JavaScript code -->'
                      : '<a href="https://example.com" target="_blank">\n  <img src="https://example.com/banner.png" alt="Sponsor Banner" />\n</a>'
                  }
                  className="w-full p-3 rounded-lg border border-[#1B262B] bg-[#080B0D] font-mono text-[12px] leading-relaxed text-[#E2E8F0] placeholder:text-[#4B5D66] focus:border-[#06B6D4] focus:outline-none resize-y"
                />
                <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-[#667982]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#22D3EE] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {adFormat === 'javascript'
                      ? 'Runs inside a sandboxed iframe isolated from the app session. Raw JS without <script> tags is wrapped automatically.'
                      : 'Renders inside a sandboxed iframe with scripts disabled for clean, isolated HTML display.'}
                  </span>
                </p>
              </div>

              <div>
                <label htmlFor="ad-url" className="block text-[12px] font-medium text-[#94A6AE] mb-1">
                  Reference / Click URL <span className="text-[#667982] font-normal">(optional)</span>
                </label>
                <input
                  id="ad-url"
                  type="text"
                  value={targetUrl}
                  onChange={(e) => {
                    setTargetUrl(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="https://example.com"
                  className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
                />
              </div>
            </>
          )}

          {/* Live Inline Preview */}
          <div className="rounded-lg border border-[#06B6D4]/30 bg-[#0C1114] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-mono text-[#667982]">
                Preview · {adFormat.toUpperCase()} · {meta.dimensions}
              </p>
              {adFormat === 'javascript' && customCode.trim() && (
                <button
                  type="button"
                  onClick={() => setPreviewJsLive((prev) => !prev)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#06B6D4]/40 bg-[#06B6D4]/10 text-[10px] font-mono text-[#22D3EE] hover:bg-[#06B6D4]/20"
                >
                  <Play className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>{previewJsLive ? 'Hide Preview' : 'Run Sandboxed Preview'}</span>
                </button>
              )}
            </div>

            {adFormat === 'link' ? (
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
            ) : adFormat === 'html' ? (
              customCode.trim() ? (
                <iframe
                  title="HTML ad preview"
                  srcDoc={buildAdSrcDoc('html', customCode)}
                  sandbox={getAdSandboxAttr('html')}
                  style={{ height: `${previewHeight}px` }}
                  className="w-full border border-[#1B262B] rounded bg-[#080B0D] block"
                />
              ) : (
                <p className="text-[12px] text-[#667982] py-3 text-center">
                  Paste HTML above to preview how it appears inside this slot.
                </p>
              )
            ) : customCode.trim() ? (
              previewJsLive ? (
                <iframe
                  title="JavaScript ad preview"
                  srcDoc={buildAdSrcDoc('javascript', customCode)}
                  sandbox={getAdSandboxAttr('javascript')}
                  style={{ height: `${previewHeight}px` }}
                  className="w-full border border-[#1B262B] rounded bg-[#080B0D] block"
                />
              ) : (
                <div className="flex items-center justify-between gap-2 py-2 px-3 rounded border border-dashed border-[#26373E] bg-[#080B0D] text-[12px]">
                  <span className="text-[#C7D3D8] truncate">
                    {describeAdSnippet('javascript', customCode)} · {brandName.trim() || 'Sponsor'}
                  </span>
                  <span className="font-mono text-[10px] text-[#22D3EE] shrink-0">
                    {customCode.trim().length.toLocaleString()} chars
                  </span>
                </div>
              )
            ) : (
              <p className="text-[12px] text-[#667982] py-3 text-center">
                Paste your JavaScript code or &lt;script&gt; tag above.
              </p>
            )}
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
              Publish Ad ({duration}d)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
