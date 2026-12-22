import { ArrowUpRight, Megaphone } from 'lucide-react';
import type { AdSlotId, CustomAdPlacement } from '../types';
import {
  buildAdSrcDoc,
  getAdIframeHeight,
  getAdSandboxAttr,
  normalizeAdFormat,
} from '../utils/ads';
import { validateSupportUrl } from '../utils/support';

export type AdSlotVariant = 'leaderboard' | 'rectangle' | 'inline';

interface AdPlacementSlotProps {
  slotId: AdSlotId;
  variant: AdSlotVariant;
  dimensions: string;
  label?: string;
  placement?: CustomAdPlacement;
  className?: string;
}

/**
 * Public read-only sponsor ad slot.
 * HTML and JavaScript creatives execute strictly inside an isolated sandboxed iframe
 * (never granting allow-same-origin or allow-top-navigation).
 */
export function AdPlacementSlot({
  slotId,
  variant,
  dimensions,
  label = 'Advertisement',
  placement,
  className = '',
}: AdPlacementSlotProps) {
  if (placement) {
    const adFormat = normalizeAdFormat(placement.adFormat);
    const customCode = (placement.customCode || '').trim();

    if ((adFormat === 'html' || adFormat === 'javascript') && customCode) {
      const iframeHeight = getAdIframeHeight(variant);
      const srcDoc = buildAdSrcDoc(adFormat, customCode);
      const sandbox = getAdSandboxAttr(adFormat);

      if (variant === 'inline') {
        return (
          <div
            data-testid={`ad-slot-${slotId}`}
            data-ad-format={adFormat}
            className={`px-4 py-2 bg-[#06B6D4]/[0.05] border-y border-[#1B262B] space-y-1 ${className}`}
            aria-label={`Sponsored in-feed ad by ${placement.brandName}`}
          >
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[#667982]">
              <span className="truncate min-w-0">
                Ad · {placement.brandName}
              </span>
              <span className="uppercase shrink-0">{adFormat === 'javascript' ? 'JS' : 'HTML'} · {dimensions}</span>
            </div>
            <iframe
              title={`Sponsor ad: ${placement.brandName}`}
              srcDoc={srcDoc}
              sandbox={sandbox}
              referrerPolicy="no-referrer-when-downgrade"
              loading="lazy"
              style={{ height: `${iframeHeight}px` }}
              className="w-full border-0 rounded bg-transparent block"
            />
          </div>
        );
      }

      if (variant === 'leaderboard') {
        return (
          <div
            data-testid={`ad-slot-${slotId}`}
            data-ad-format={adFormat}
            className={`rounded-xl border border-[#06B6D4]/30 bg-[#101619] px-4 py-2.5 space-y-1.5 ${className}`}
            aria-label={`Sponsored ad by ${placement.brandName}`}
          >
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[#667982]">
              <span className="truncate min-w-0">Sponsored · {placement.brandName}</span>
              <span className="uppercase shrink-0">{adFormat === 'javascript' ? 'JS' : 'HTML'} · {dimensions}</span>
            </div>
            <div className="w-full flex justify-center overflow-hidden">
              <iframe
                title={`Sponsor ad: ${placement.brandName}`}
                srcDoc={srcDoc}
                sandbox={sandbox}
                referrerPolicy="no-referrer-when-downgrade"
                loading="lazy"
                style={{ height: `${iframeHeight}px` }}
                className="w-full max-w-[728px] border-0 rounded bg-transparent block"
              />
            </div>
          </div>
        );
      }

      return (
        <div
          data-testid={`ad-slot-${slotId}`}
          data-ad-format={adFormat}
          className={`rounded-xl border border-[#06B6D4]/30 bg-[#101619] p-3 space-y-2 ${className}`}
          aria-label={`Sponsored ad by ${placement.brandName}`}
        >
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[#667982]">
            <span className="truncate min-w-0">Sponsored · {placement.brandName}</span>
            <span className="uppercase shrink-0">{adFormat === 'javascript' ? 'JS' : 'HTML'} · {dimensions}</span>
          </div>
          <iframe
            title={`Sponsor ad: ${placement.brandName}`}
            srcDoc={srcDoc}
            sandbox={sandbox}
            referrerPolicy="no-referrer-when-downgrade"
            loading="lazy"
            style={{ height: `${iframeHeight}px` }}
            className="w-full border-0 rounded bg-transparent block"
          />
        </div>
      );
    }

    const safeUrlCheck = validateSupportUrl(placement.targetUrl || '');
    const safeHref = safeUrlCheck.valid ? safeUrlCheck.normalizedUrl : undefined;

    const ctaClassLeaderboard =
      'h-9 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0';
    const ctaClassInline =
      'text-[12px] font-semibold text-[#06B6D4] hover:text-[#22D3EE] inline-flex items-center gap-1 whitespace-nowrap shrink-0';
    const ctaClassRect =
      'w-full h-9 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[12px] font-semibold inline-flex items-center justify-center gap-1 transition-colors';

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
          {safeHref && (
            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className={ctaClassLeaderboard}
            >
              <span>{placement.ctaText || 'Learn More'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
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
          {safeHref && (
            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className={ctaClassInline}
            >
              <span>{placement.ctaText || 'Visit'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      );
    }

    return (
      <div
        className={`rounded-xl border border-[#06B6D4]/35 bg-gradient-to-b from-[#06B6D4]/[0.09] to-[#101619] p-4 space-y-3 ${className}`}
        aria-label={`Sponsored ad by ${placement.brandName}`}
      >
        <div className="flex items-center justify-between text-[11px] text-[#667982]">
          <span className="truncate">Sponsored · {placement.brandName}</span>
          <span className="font-mono text-[10px]">{dimensions}</span>
        </div>
        <p className="text-[14px] font-semibold text-[#EFF4F6] leading-snug">
          {placement.headline}
        </p>
        {safeHref && (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className={ctaClassRect}
          >
            <span>{placement.ctaText || 'Learn More'}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
    );
  }

  // Passive public placeholder (no editing or booking modal exposed on public pages)
  if (variant === 'leaderboard') {
    return (
      <div
        data-testid={`ad-slot-${slotId}`}
        className={`rounded-xl border border-dashed border-[#26373E] bg-[#0C1114] px-5 py-4 min-h-[80px] flex items-center justify-between gap-3 ${className}`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#101619] border border-[#1B262B] text-[#667982] shrink-0">
            <Megaphone className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-mono text-[#667982]">
              {label} · {dimensions} · Sponsor Banner
            </p>
            <p className="mt-0.5 text-[13px] font-medium text-[#94A6AE]">
              Available sponsor placement
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <div
        data-testid={`ad-slot-${slotId}`}
        className={`px-5 py-3 bg-[#0C1114]/85 border-y border-dashed border-[#26373E] flex items-center justify-between gap-2.5 ${className}`}
      >
        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          <span className="font-mono text-[11px] text-[#667982]">{label} · {dimensions}</span>
          <span className="text-[#26373E]" aria-hidden="true">·</span>
          <span className="text-[#667982]">Sponsored placement</span>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid={`ad-slot-${slotId}`}
      className={`rounded-xl border border-dashed border-[#26373E] bg-[#0C1114] p-5 min-h-[190px] flex flex-col items-center justify-center text-center gap-2 ${className}`}
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#101619] border border-[#1B262B] text-[#667982]">
        <Megaphone className="h-4 w-4" aria-hidden="true" />
      </span>
      <p className="text-[11px] font-mono text-[#667982]">
        {label} · {dimensions}
      </p>
      <p className="text-[13px] font-medium text-[#94A6AE]">
        Sponsor Slot
      </p>
    </div>
  );
}
