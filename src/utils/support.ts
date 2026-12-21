import type { SupportConfig } from '../types';

export const DEFAULT_SUPPORT_CONFIG: SupportConfig = {
  enabled: true,
  url: 'https://buymeacoffee.com/swapmyslip',
  buttonLabel: 'Buy Me a Coffee',
  cardTitle: 'Support SwapMySlip',
  cardDescription:
    'SwapMySlip is totally free for every bettor. Support server costs & new bookmaker routes with a coffee.',
  updatedAt: new Date(0).toISOString(),
};

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl: string;
  error?: string;
}

/**
 * Validates that a user-configured support URL uses http:// or https://
 * and is safe to place into an anchor href attribute.
 */
export function validateSupportUrl(raw: string): UrlValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Enter your personal Buy Me a Coffee or tip link URL.',
    };
  }

  // Reject dangerous schemes explicitly
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Only https:// or http:// links are allowed.',
    };
  }

  // Allow users to omit https:// (e.g. "buymeacoffee.com/myname")
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        valid: false,
        normalizedUrl: '',
        error: 'Only https:// or http:// links are allowed.',
      };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return {
        valid: false,
        normalizedUrl: '',
        error: 'Enter a valid domain (for example, https://buymeacoffee.com/yourname).',
      };
    }
    return {
      valid: true,
      normalizedUrl: parsed.toString(),
    };
  } catch {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Enter a valid URL (for example, https://buymeacoffee.com/yourname).',
    };
  }
}

/**
 * Normalizes a persisted support config loaded from storage or backend,
 * falling back cleanly to safe defaults if any field is missing or unsafe.
 */
export function normalizeSupportConfig(input: Partial<SupportConfig> | null | undefined): SupportConfig {
  if (!input || typeof input !== 'object') {
    return { ...DEFAULT_SUPPORT_CONFIG };
  }
  const urlCheck = typeof input.url === 'string' ? validateSupportUrl(input.url) : { valid: false, normalizedUrl: '' };
  const rawTitle = typeof input.cardTitle === 'string' ? input.cardTitle.trim() : '';
  const migratedTitle =
    rawTitle === 'Support BetBridge' || rawTitle === 'Support swapmyslip'
      ? 'Support SwapMySlip'
      : rawTitle;
  return {
    enabled: typeof input.enabled === 'boolean' ? input.enabled : DEFAULT_SUPPORT_CONFIG.enabled,
    url: urlCheck.valid ? urlCheck.normalizedUrl : DEFAULT_SUPPORT_CONFIG.url,
    buttonLabel:
      typeof input.buttonLabel === 'string' && input.buttonLabel.trim().length > 0
        ? input.buttonLabel.trim().slice(0, 32)
        : DEFAULT_SUPPORT_CONFIG.buttonLabel,
    cardTitle:
      migratedTitle.length > 0
        ? migratedTitle.slice(0, 60)
        : DEFAULT_SUPPORT_CONFIG.cardTitle,
    cardDescription:
      typeof input.cardDescription === 'string' && input.cardDescription.trim().length > 0
        ? input.cardDescription.trim().slice(0, 220)
        : DEFAULT_SUPPORT_CONFIG.cardDescription,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : DEFAULT_SUPPORT_CONFIG.updatedAt,
  };
}
