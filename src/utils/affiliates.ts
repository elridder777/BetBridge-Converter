import type { BookmakerAffiliateConfig, SocialContactConfig } from '../types';
import { validateSupportUrl } from './support';

export const BOOKMAKER_BASE_URLS: Record<string, string> = {
  sportybet: 'https://www.sportybet.com/ng/',
  bet9ja: 'https://www.bet9ja.com/',
  msport: 'https://www.msport.com/ng/',
  footballcom: 'https://www.football.com/ng/',
  bangbet: 'https://www.bangbet.com/ng/',
  betking: 'https://www.betking.com/',
  '1xbet': 'https://1xbet.ng/',
  '22bet': 'https://22bet.ng/',
  paripesa: 'https://paripesa.ng/',
  betwinner: 'https://betwinner.ng/',
  helabet: 'https://helabet.ng/',
  nairabet: 'https://www.nairabet.com/',
  betwgb: 'https://www.betwgb.com/',
  livescorebet: 'https://www.livescorebet.com/ng/',
  bcgame: 'https://bc.game/',
  betpawa: 'https://www.betpawa.com/',
  betano: 'https://www.betano.ng/',
  gokabet: 'https://www.gokabet.com/',
  stake: 'https://stake.com/',
};

export const DEFAULT_SOCIAL_CONFIG: SocialContactConfig = {
  email: 'support@swapmyslip.app',
  whatsappUrl: 'https://wa.me/2348000000000',
  telegramUrl: 'https://t.me/swapmyslipBot',
  xUrl: 'https://x.com/swapmyslip',
  instagramUrl: 'https://instagram.com/swapmyslip',
  facebookUrl: 'https://facebook.com/swapmyslip',
  updatedAt: new Date(0).toISOString(),
};

/**
 * Validates a simple contact email address.
 */
export function validateContactEmail(raw: string): { valid: boolean; normalized: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, normalized: '' };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) {
    return {
      valid: false,
      normalized: '',
      error: 'Enter a valid email address (for example, support@swapmyslip.app).',
    };
  }
  return { valid: true, normalized: trimmed };
}

/**
 * Builds a safe referral URL for a bookmaker using either a custom referral URL
 * or the bookmaker's base domain with `?ref=<affiliateCode>`.
 * Returns null if disabled or unsafe.
 */
export function resolveAffiliateUrl(
  config: BookmakerAffiliateConfig | undefined,
  bookmakerId: string
): string | null {
  if (!config || !config.enabled) return null;

  const customRaw = config.referralUrl.trim();
  if (customRaw) {
    const check = validateSupportUrl(customRaw);
    if (!check.valid) return null;
    return check.normalizedUrl;
  }

  const code = config.affiliateCode.trim();
  if (!code) return null;

  const base = BOOKMAKER_BASE_URLS[bookmakerId];
  if (!base) return null;

  try {
    const parsed = new URL(base);
    parsed.searchParams.set('ref', code);
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Normalizes a persisted affiliate config map loaded from storage.
 */
export function normalizeAffiliateMap(
  input: Record<string, Partial<BookmakerAffiliateConfig>> | null | undefined
): Record<string, BookmakerAffiliateConfig> {
  if (!input || typeof input !== 'object') return {};
  const result: Record<string, BookmakerAffiliateConfig> = {};
  for (const [id, raw] of Object.entries(input)) {
    if (!raw || typeof raw !== 'object') continue;
    const rawUrl = typeof raw.referralUrl === 'string' ? raw.referralUrl.trim() : '';
    const urlCheck = rawUrl ? validateSupportUrl(rawUrl) : { valid: true, normalizedUrl: '' };
    const code = typeof raw.affiliateCode === 'string' ? raw.affiliateCode.trim().slice(0, 64) : '';
    const clicks =
      typeof raw.clicks === 'number' && Number.isFinite(raw.clicks) && raw.clicks >= 0
        ? Math.floor(raw.clicks)
        : 0;
    result[id] = {
      bookmakerId: id,
      enabled: typeof raw.enabled === 'boolean' ? raw.enabled : Boolean(code || (urlCheck.valid && urlCheck.normalizedUrl)),
      affiliateCode: code,
      referralUrl: urlCheck.valid ? urlCheck.normalizedUrl : '',
      clicks,
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date(0).toISOString(),
    };
  }
  return result;
}

/**
 * Normalizes contact and social links, rejecting unsafe URL schemes.
 */
export function normalizeSocialConfig(
  input: Partial<SocialContactConfig> | null | undefined
): SocialContactConfig {
  if (!input || typeof input !== 'object') {
    return { ...DEFAULT_SOCIAL_CONFIG };
  }

  const pickUrl = (raw: unknown, fallback: string): string => {
    if (typeof raw !== 'string') return fallback;
    const trimmed = raw.trim();
    if (!trimmed) return '';
    const check = validateSupportUrl(trimmed);
    return check.valid ? check.normalizedUrl : fallback;
  };

  const emailCheck =
    typeof input.email === 'string'
      ? validateContactEmail(input.email)
      : { valid: false, normalized: DEFAULT_SOCIAL_CONFIG.email };

  return {
    email: emailCheck.valid ? emailCheck.normalized : DEFAULT_SOCIAL_CONFIG.email,
    whatsappUrl: pickUrl(input.whatsappUrl, DEFAULT_SOCIAL_CONFIG.whatsappUrl),
    telegramUrl: pickUrl(input.telegramUrl, DEFAULT_SOCIAL_CONFIG.telegramUrl),
    xUrl: pickUrl(input.xUrl, DEFAULT_SOCIAL_CONFIG.xUrl),
    instagramUrl: pickUrl(input.instagramUrl, DEFAULT_SOCIAL_CONFIG.instagramUrl),
    facebookUrl: pickUrl(input.facebookUrl, DEFAULT_SOCIAL_CONFIG.facebookUrl),
    updatedAt:
      typeof input.updatedAt === 'string' ? input.updatedAt : DEFAULT_SOCIAL_CONFIG.updatedAt,
  };
}
