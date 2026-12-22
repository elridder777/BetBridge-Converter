import type { AdFormat, AdSlotId, CustomAdPlacement } from '../types';
import { validateSupportUrl } from './support';

export const ALLOWED_AD_FORMATS: AdFormat[] = ['link', 'html', 'javascript'];
export const MAX_AD_CODE_LENGTH = 20000;

export function normalizeAdFormat(raw: unknown): AdFormat {
  if (raw === 'html' || raw === 'javascript' || raw === 'link') {
    return raw;
  }
  return 'link';
}

export function getAdSandboxAttr(format: AdFormat): string {
  // Never grant allow-same-origin or allow-top-navigation so sponsor creatives stay isolated from the app.
  if (format === 'javascript') {
    return 'allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms';
  }
  return 'allow-popups allow-popups-to-escape-sandbox';
}

export function getAdIframeHeight(variant: 'leaderboard' | 'rectangle' | 'inline'): number {
  if (variant === 'leaderboard') return 90;
  if (variant === 'inline') return 56;
  return 250;
}

/**
 * Wraps raw HTML or JavaScript ad snippets into an isolated HTML document for iframe srcDoc rendering.
 */
export function buildAdSrcDoc(format: AdFormat, rawCode: string): string {
  const code = (rawCode || '').trim();
  const bodyContent =
    format === 'javascript' && !/<script[\s>]/i.test(code)
      ? `<script>${code}</script>`
      : code;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<base target="_blank" rel="noopener noreferrer sponsored" />
<style>
  *,*::before,*::after{box-sizing:border-box}
  html,body{
    margin:0;
    padding:0;
    width:100%;
    height:100%;
    background:transparent;
    color:#EFF4F6;
    font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
    overflow:hidden;
    display:flex;
    align-items:center;
    justify-content:center;
  }
  img,iframe{max-width:100%;max-height:100%;border:0}
  a{color:#22D3EE;text-decoration:none}
</style>
</head>
<body>${bodyContent}</body>
</html>`;
}

export interface AdValidationResult {
  valid: boolean;
  error?: string;
  normalized?: CustomAdPlacement;
}

export function validateAdPlacementInput(input: {
  slotId: AdSlotId;
  adFormat?: AdFormat;
  brandName: string;
  headline?: string;
  ctaText?: string;
  targetUrl?: string;
  customCode?: string;
}): AdValidationResult {
  const adFormat = normalizeAdFormat(input.adFormat);
  const brandName = (input.brandName || '').trim().slice(0, 120);
  if (brandName.length < 2) {
    return { valid: false, error: 'Enter a brand or advertiser name (at least 2 characters).' };
  }

  const rawUrl = (input.targetUrl || '').trim();
  let normalizedUrl = '';
  if (rawUrl) {
    const urlCheck = validateSupportUrl(rawUrl);
    if (!urlCheck.valid) {
      return { valid: false, error: `Destination URL: ${urlCheck.error}` };
    }
    normalizedUrl = urlCheck.normalizedUrl;
  }

  if (adFormat === 'link') {
    const headline = (input.headline || '').trim().slice(0, 200);
    if (headline.length < 6) {
      return { valid: false, error: 'Enter a short ad headline (at least 6 characters).' };
    }
    if (!normalizedUrl) {
      return { valid: false, error: 'Enter a valid https:// or http:// destination URL.' };
    }
    return {
      valid: true,
      normalized: {
        slotId: input.slotId,
        adFormat: 'link',
        brandName,
        headline,
        ctaText: (input.ctaText || '').trim().slice(0, 48) || 'Learn More',
        targetUrl: normalizedUrl,
        customCode: '',
        updatedAt: new Date().toISOString(),
      },
    };
  }

  const customCode = (input.customCode || '').trim();
  if (!customCode) {
    return {
      valid: false,
      error:
        adFormat === 'javascript'
          ? 'Paste your JavaScript code or <script> ad tag.'
          : 'Paste your HTML ad code.',
    };
  }
  if (customCode.length > MAX_AD_CODE_LENGTH) {
    return {
      valid: false,
      error: `Ad code must be ${MAX_AD_CODE_LENGTH.toLocaleString()} characters or fewer.`,
    };
  }

  return {
    valid: true,
    normalized: {
      slotId: input.slotId,
      adFormat,
      brandName,
      headline: (input.headline || '').trim().slice(0, 200),
      ctaText: (input.ctaText || '').trim().slice(0, 48),
      targetUrl: normalizedUrl,
      customCode,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function describeAdSnippet(format: AdFormat, code: string): string {
  const trimmed = (code || '').trim();
  if (!trimmed) return 'Empty snippet';
  if (format === 'javascript') {
    if (/<script[^>]+src=/i.test(trimmed)) return 'External JS tag';
    if (/<script[\s>]/i.test(trimmed)) return 'Inline <script> tag';
    return 'Raw JavaScript snippet';
  }
  if (/<img[\s>]/i.test(trimmed)) return 'HTML image banner';
  if (/<a[\s>]/i.test(trimmed)) return 'HTML link unit';
  return 'Custom HTML markup';
}
