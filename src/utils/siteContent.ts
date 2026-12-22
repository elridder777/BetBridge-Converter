import type { SiteContentConfig } from '../types';
import { validateSupportUrl } from './support';

export const DEFAULT_SITE_CONTENT: SiteContentConfig = {
  brandPrefix: 'SwapMy',
  brandAccent: 'Slip',
  heroTitle: 'Free Bet Code Converter',
  heroSubtitle:
    'Instantly convert, merge, inspect, and extract booking codes across 19 bookmakers in Nigeria, Ghana, Kenya, and international markets. Totally free for everyone.',
  footerTagline: 'Nigeria, Ghana, Kenya & International',
  footerDisclaimer: '18+ Please bet responsibly',
  liveOddsBadgeEnabled: true,
  telegramEnabled: true,
  telegramTitle: 'Telegram Bot',
  telegramHandle: '@swapmyslipBot',
  telegramUrl: 'https://t.me/swapmyslipBot',
  telegramDescription:
    'Forward any booking code or bet slip screenshot in Telegram to convert instantly and receive live match score & prediction alerts.',
  telegramButtonLabel: 'Copy @swapmyslipBot',
  updatedAt: new Date(0).toISOString(),
};

function sanitizeText(raw: unknown, fallback: string, maxLength: number): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLength);
}

/**
 * Normalizes a persisted or API-returned site content configuration,
 * enforcing safe URLs and sensible character limits.
 */
export function normalizeSiteContent(
  input: Partial<SiteContentConfig> | null | undefined
): SiteContentConfig {
  if (!input || typeof input !== 'object') {
    return { ...DEFAULT_SITE_CONTENT };
  }

  let safeTelegramUrl = DEFAULT_SITE_CONTENT.telegramUrl;
  if (typeof input.telegramUrl === 'string') {
    const trimmed = input.telegramUrl.trim();
    if (!trimmed) {
      safeTelegramUrl = '';
    } else {
      const check = validateSupportUrl(trimmed);
      if (check.valid) {
        safeTelegramUrl = check.normalizedUrl;
      }
    }
  }

  const rawHandle = sanitizeText(input.telegramHandle, DEFAULT_SITE_CONTENT.telegramHandle, 48);
  const telegramHandle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`;

  return {
    brandPrefix: sanitizeText(input.brandPrefix, DEFAULT_SITE_CONTENT.brandPrefix, 24),
    brandAccent: sanitizeText(input.brandAccent, DEFAULT_SITE_CONTENT.brandAccent, 24),
    heroTitle: sanitizeText(input.heroTitle, DEFAULT_SITE_CONTENT.heroTitle, 80),
    heroSubtitle: sanitizeText(input.heroSubtitle, DEFAULT_SITE_CONTENT.heroSubtitle, 280),
    footerTagline: sanitizeText(input.footerTagline, DEFAULT_SITE_CONTENT.footerTagline, 90),
    footerDisclaimer: sanitizeText(input.footerDisclaimer, DEFAULT_SITE_CONTENT.footerDisclaimer, 90),
    liveOddsBadgeEnabled:
      typeof input.liveOddsBadgeEnabled === 'boolean'
        ? input.liveOddsBadgeEnabled
        : DEFAULT_SITE_CONTENT.liveOddsBadgeEnabled,
    telegramEnabled:
      typeof input.telegramEnabled === 'boolean'
        ? input.telegramEnabled
        : DEFAULT_SITE_CONTENT.telegramEnabled,
    telegramTitle: sanitizeText(input.telegramTitle, DEFAULT_SITE_CONTENT.telegramTitle, 40),
    telegramHandle,
    telegramUrl: safeTelegramUrl,
    telegramDescription: sanitizeText(
      input.telegramDescription,
      DEFAULT_SITE_CONTENT.telegramDescription,
      240
    ),
    telegramButtonLabel: sanitizeText(
      input.telegramButtonLabel,
      DEFAULT_SITE_CONTENT.telegramButtonLabel,
      40
    ),
    updatedAt:
      typeof input.updatedAt === 'string' && input.updatedAt.trim()
        ? input.updatedAt
        : DEFAULT_SITE_CONTENT.updatedAt,
  };
}
