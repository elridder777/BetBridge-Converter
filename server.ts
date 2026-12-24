import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { BOOKMAKER_MAP, BOOKMAKERS, resolveBookingSlip } from './src/data/mockData.ts';
import { buildTargetCatalog } from './src/data/targetCatalog.ts';
import { canConvertRoute } from './src/utils/betting.ts';
import {
  convertSlipWithTranslator,
  translateSelections,
  type RawSourceSelection,
  type TargetCatalogEvent,
} from './src/utils/schemaTranslator.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(__dirname, '.data');
const CONFIG_FILE = path.join(DATA_DIR, 'site-config.json');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');

const ALLOWED_AD_SLOTS: Record<string, { pageGroup: string; dimensions: string }> = {
  'left-sidebar': { pageGroup: 'home', dimensions: '300x250' },
  'right-sidebar': { pageGroup: 'home', dimensions: '300x250' },
  'feed-native': { pageGroup: 'home', dimensions: 'Fluidx56' },
  'page-header-leaderboard': { pageGroup: 'global', dimensions: '728x90' },
  'page-footer-leaderboard': { pageGroup: 'global', dimensions: '728x90' },
};

const MAX_ADS_PER_PAGE = 3;
const VALID_BOOKMAKER_IDS = new Set([
  'sportybet', 'bet9ja', 'msport', 'footballcom', 'bangbet', 'betking',
  '1xbet', '22bet', 'paripesa', 'betwinner', 'helabet', 'nairabet',
  'betwgb', 'livescorebet', 'bcgame', 'betpawa', 'betano', 'gokabet', 'stake',
]);

const DEFAULT_BOOKMAKER_BASE_URLS: Record<string, string> = {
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

const DEFAULT_CONFIG = {
  siteConfig: {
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
  },
  socialConfig: {
    email: 'support@swapmyslip.app',
    whatsappUrl: 'https://wa.me/2348000000000',
    telegramUrl: 'https://t.me/swapmyslipBot',
    xUrl: 'https://x.com/swapmyslip',
    instagramUrl: 'https://instagram.com/swapmyslip',
    facebookUrl: 'https://facebook.com/swapmyslip',
    updatedAt: new Date(0).toISOString(),
  },
  supportConfig: {
    enabled: true,
    url: 'https://buymeacoffee.com/swapmyslip',
    buttonLabel: 'Buy Me a Coffee',
    cardTitle: 'Support SwapMySlip',
    cardDescription:
      'SwapMySlip is totally free for every bettor. Support server costs & new bookmaker routes with a coffee.',
    updatedAt: new Date(0).toISOString(),
  },
  affiliateMap: {} as Record<string, Record<string, unknown>>,
  adPlacements: {} as Record<string, Record<string, unknown>>,
};

type AdminAuthRecord = {
  email: string;
  salt: string;
  passwordHash: string;
  claimedAt: string;
};

type SessionRecord = {
  email: string;
  expiresAt: number;
};

const sessions = new Map<string, SessionRecord>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
}

function safeReadJson<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function atomicWriteJson(filePath: string, data: unknown): void {
  ensureDataDir();
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, filePath);
}

function validateHttpUrl(raw: unknown, allowEmpty = true): { valid: boolean; url: string; error?: string } {
  if (typeof raw !== 'string') {
    return allowEmpty ? { valid: true, url: '' } : { valid: false, url: '', error: 'URL is required.' };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return allowEmpty ? { valid: true, url: '' } : { valid: false, url: '', error: 'URL is required.' };
  }
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return { valid: false, url: '', error: 'Only https:// or http:// links are allowed.' };
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || !parsed.hostname.includes('.')) {
      return { valid: false, url: '', error: 'Enter a valid https:// or http:// URL.' };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, url: '', error: 'Enter a valid URL.' };
  }
}

function validateEmail(raw: unknown, allowEmpty = true): { valid: boolean; email: string; error?: string } {
  if (typeof raw !== 'string') {
    return allowEmpty ? { valid: true, email: '' } : { valid: false, email: '', error: 'Email is required.' };
  }
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) {
    return allowEmpty ? { valid: true, email: '' } : { valid: false, email: '', error: 'Email is required.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return { valid: false, email: '', error: 'Enter a valid email address.' };
  }
  return { valid: true, email: trimmed };
}

function clampText(raw: unknown, fallback: string, maxLen: number): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  return cleaned ? cleaned.slice(0, maxLen) : fallback;
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash };
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function getEnvAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
}

function loadClaimedAdmin(): AdminAuthRecord | null {
  const rec = safeReadJson<AdminAuthRecord | null>(ADMIN_AUTH_FILE, null);
  if (rec && typeof rec.salt === 'string' && typeof rec.passwordHash === 'string' && typeof rec.email === 'string') {
    return rec;
  }
  return null;
}

function getAuthMode(): 'env' | 'claimed' | 'unclaimed' {
  if (getEnvAdminPasscode().length > 0) return 'env';
  if (loadClaimedAdmin()) return 'claimed';
  return 'unclaimed';
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

function getActiveSession(req: Request): SessionRecord | null {
  const token = extractBearer(req);
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return session;
}

function createSession(email: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, {
    email,
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
  });
  return token;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const session = getActiveSession(req);
  if (!session) {
    res.status(401).json({ error: 'Web admin sign-in is required.' });
    return;
  }
  next();
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 12) return false;
  entry.count += 1;
  return true;
}

function loadConfigState() {
  const stored = safeReadJson<Partial<typeof DEFAULT_CONFIG>>(CONFIG_FILE, {});
  return {
    siteConfig: { ...DEFAULT_CONFIG.siteConfig, ...(stored.siteConfig || {}) },
    socialConfig: { ...DEFAULT_CONFIG.socialConfig, ...(stored.socialConfig || {}) },
    supportConfig: { ...DEFAULT_CONFIG.supportConfig, ...(stored.supportConfig || {}) },
    affiliateMap: stored.affiliateMap && typeof stored.affiliateMap === 'object' ? stored.affiliateMap : {},
    adPlacements: stored.adPlacements && typeof stored.adPlacements === 'object' ? stored.adPlacements : {},
  };
}

let configState = loadConfigState();

function persistConfigState(): void {
  atomicWriteJson(CONFIG_FILE, configState);
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '512kb' }));

// Security headers (no X-Frame-Options to stay compatible with preview iframe)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Public website configuration (read-only, zero secrets)
app.get('/api/public-config', (_req, res) => {
  res.json(configState);
});

// Deterministic Sports Betting Schema Translator & Entity Resolution Engine
app.post('/api/translate', (req, res) => {
  const body = req.body;
  if (!body || typeof body !== 'object') {
    res.status(422).json({ error: 'Invalid JSON request body.' });
    return;
  }
  const sourceBookmaker = typeof body.source_bookmaker === 'string' ? body.source_bookmaker.trim().slice(0, 64) : '';
  const targetBookmaker = typeof body.target_bookmaker === 'string' ? body.target_bookmaker.trim().slice(0, 64) : '';
  if (!sourceBookmaker || !targetBookmaker) {
    res.status(422).json({ error: 'Both source_bookmaker and target_bookmaker are required.' });
    return;
  }
  if (!Array.isArray(body.source_selections) || !Array.isArray(body.target_catalog)) {
    res.status(422).json({ error: 'source_selections and target_catalog must be JSON arrays.' });
    return;
  }
  if (body.source_selections.length > 200 || body.target_catalog.length > 500) {
    res.status(422).json({ error: 'Payload exceeds maximum supported batch size.' });
    return;
  }

  const output = translateSelections({
    source_bookmaker: sourceBookmaker,
    target_bookmaker: targetBookmaker,
    source_selections: body.source_selections as RawSourceSelection[],
    target_catalog: body.target_catalog as TargetCatalogEvent[],
  });

  // Return ONLY the exact canonical JSON schema with no extra wrapper
  res.json(output);
});

// Booking Code Converter powered by the deterministic Entity Resolution & Schema Translator
app.post('/api/convert', (req, res) => {
  const startedAt = Date.now();
  const body = req.body || {};
  const code = typeof body.code === 'string' ? body.code.trim().toUpperCase().slice(0, 64) : '';
  const sourceId = typeof body.source_bookmaker === 'string' ? body.source_bookmaker.trim().toLowerCase() : '';
  const targetId = typeof body.target_bookmaker === 'string' ? body.target_bookmaker.trim().toLowerCase() : '';

  if (code.length < 3) {
    res.status(422).json({ error: 'Booking code must be at least 3 characters.' });
    return;
  }
  const routeCheck = canConvertRoute(sourceId, targetId, BOOKMAKERS);
  if (!routeCheck.valid) {
    res.status(422).json({ error: routeCheck.reason || 'Invalid conversion route.' });
    return;
  }

  const sourceBookmaker = BOOKMAKER_MAP[sourceId];
  const targetBookmaker = BOOKMAKER_MAP[targetId];
  const slip = resolveBookingSlip(code, sourceId);
  const catalog = buildTargetCatalog(targetBookmaker);
  const durationMs = Math.max(120, Date.now() - startedAt);
  const result = convertSlipWithTranslator(slip, sourceBookmaker, targetBookmaker, catalog, durationMs);

  res.json(result);
});

// Track bookmaker affiliate click (validates bookmaker ID allowlist)
app.post('/api/bookmakers/:bookmakerId/affiliate-click', (req, res) => {
  const id = String(req.params.bookmakerId || '').toLowerCase();
  if (!VALID_BOOKMAKER_IDS.has(id)) {
    res.status(404).json({ error: 'Bookmaker not found.' });
    return;
  }
  const existing = configState.affiliateMap[id] as Record<string, unknown> | undefined;
  if (!existing || !existing.enabled) {
    res.json({ tracked: false });
    return;
  }
  const clicks = typeof existing.clicks === 'number' && Number.isFinite(existing.clicks) ? Math.floor(existing.clicks) + 1 : 1;
  configState.affiliateMap[id] = { ...existing, clicks };
  persistConfigState();
  res.json({ tracked: true, clicks });
});

// Admin Auth Status (never exposes password hashes or env passcode)
app.get('/api/admin/status', (req, res) => {
  const mode = getAuthMode();
  const session = getActiveSession(req);
  res.json({
    mode,
    authenticated: Boolean(session),
    email: session ? session.email : undefined,
  });
});

// One-time first-run admin setup (only when ADMIN_PASSCODE env is unset and no admin hash exists yet)
app.post('/api/admin/bootstrap', (req, res) => {
  if (getAuthMode() !== 'unclaimed') {
    res.status(409).json({ error: 'Web admin account is already configured.' });
    return;
  }
  const emailCheck = validateEmail(req.body?.email, false);
  if (!emailCheck.valid) {
    res.status(422).json({ error: emailCheck.error });
    return;
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 8) {
    res.status(422).json({ error: 'Admin password must be at least 8 characters.' });
    return;
  }
  const { salt, hash } = hashPassword(password);
  const record: AdminAuthRecord = {
    email: emailCheck.email,
    salt,
    passwordHash: hash,
    claimedAt: new Date().toISOString(),
  };
  atomicWriteJson(ADMIN_AUTH_FILE, record);
  const token = createSession(record.email);
  res.status(201).json({
    token,
    email: record.email,
    mode: 'claimed',
  });
});

// Web Admin Login
app.post('/api/admin/login', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(ip)) {
    res.status(429).json({ error: 'Too many sign-in attempts. Wait a few minutes and try again.' });
    return;
  }
  const mode = getAuthMode();
  if (mode === 'unclaimed') {
    res.status(409).json({ error: 'No web admin account exists yet. Complete first-run setup.' });
    return;
  }

  const emailCheck = validateEmail(req.body?.email, mode === 'env' && !getEnvAdminEmail());
  if (!emailCheck.valid) {
    res.status(422).json({ error: emailCheck.error });
    return;
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!password) {
    res.status(422).json({ error: 'Enter your admin password.' });
    return;
  }

  if (mode === 'env') {
    const envPass = getEnvAdminPasscode();
    const envEmail = getEnvAdminEmail();
    const passOk = timingSafeEqualStr(
      crypto.createHash('sha256').update(password).digest('hex'),
      crypto.createHash('sha256').update(envPass).digest('hex')
    );
    const emailOk = !envEmail || timingSafeEqualStr(emailCheck.email, envEmail);
    if (!passOk || !emailOk) {
      res.status(401).json({ error: 'Invalid admin email or password.' });
      return;
    }
    loginAttempts.delete(ip);
    const resolvedEmail = envEmail || emailCheck.email || 'admin@swapmyslip.app';
    const token = createSession(resolvedEmail);
    res.json({ token, email: resolvedEmail, mode: 'env' });
    return;
  }

  const claimed = loadClaimedAdmin();
  if (!claimed) {
    res.status(409).json({ error: 'Web admin account is not initialized.' });
    return;
  }
  const candidate = hashPassword(password, claimed.salt);
  const passOk = timingSafeEqualStr(candidate.hash, claimed.passwordHash);
  const emailOk = timingSafeEqualStr(emailCheck.email, claimed.email);
  if (!passOk || !emailOk) {
    res.status(401).json({ error: 'Invalid admin email or password.' });
    return;
  }
  loginAttempts.delete(ip);
  const token = createSession(claimed.email);
  res.json({ token, email: claimed.email, mode: 'claimed' });
});

app.post('/api/admin/logout', (req, res) => {
  const token = extractBearer(req);
  if (token) sessions.delete(token);
  res.json({ signedOut: true });
});

// Protected: Update website content & Telegram Bot settings
app.put('/api/admin/settings/site', requireAdmin, (req, res) => {
  const body = req.body || {};
  const tgUrlCheck = validateHttpUrl(body.telegramUrl, true);
  if (!tgUrlCheck.valid) {
    res.status(422).json({ error: `Telegram URL: ${tgUrlCheck.error}` });
    return;
  }
  const rawHandle = clampText(body.telegramHandle, DEFAULT_CONFIG.siteConfig.telegramHandle, 48);
  const telegramHandle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`;

  configState.siteConfig = {
    brandPrefix: clampText(body.brandPrefix, DEFAULT_CONFIG.siteConfig.brandPrefix, 24),
    brandAccent: clampText(body.brandAccent, DEFAULT_CONFIG.siteConfig.brandAccent, 24),
    heroTitle: clampText(body.heroTitle, DEFAULT_CONFIG.siteConfig.heroTitle, 80),
    heroSubtitle: clampText(body.heroSubtitle, DEFAULT_CONFIG.siteConfig.heroSubtitle, 280),
    footerTagline: clampText(body.footerTagline, DEFAULT_CONFIG.siteConfig.footerTagline, 90),
    footerDisclaimer: clampText(body.footerDisclaimer, DEFAULT_CONFIG.siteConfig.footerDisclaimer, 90),
    liveOddsBadgeEnabled: typeof body.liveOddsBadgeEnabled === 'boolean' ? body.liveOddsBadgeEnabled : configState.siteConfig.liveOddsBadgeEnabled,
    telegramEnabled: typeof body.telegramEnabled === 'boolean' ? body.telegramEnabled : configState.siteConfig.telegramEnabled,
    telegramTitle: clampText(body.telegramTitle, DEFAULT_CONFIG.siteConfig.telegramTitle, 40),
    telegramHandle,
    telegramUrl: tgUrlCheck.url,
    telegramDescription: clampText(body.telegramDescription, DEFAULT_CONFIG.siteConfig.telegramDescription, 240),
    telegramButtonLabel: clampText(body.telegramButtonLabel, DEFAULT_CONFIG.siteConfig.telegramButtonLabel, 40),
    updatedAt: new Date().toISOString(),
  };
  persistConfigState();
  res.json({ saved: true, siteConfig: configState.siteConfig });
});

// Protected: Update Contact Us & Follow Us social links
app.put('/api/admin/settings/social', requireAdmin, (req, res) => {
  const body = req.body || {};
  const emailCheck = validateEmail(body.email, true);
  if (!emailCheck.valid) {
    res.status(422).json({ error: emailCheck.error });
    return;
  }
  const fields = ['whatsappUrl', 'telegramUrl', 'xUrl', 'instagramUrl', 'facebookUrl'] as const;
  const urls: Record<string, string> = {};
  for (const field of fields) {
    const check = validateHttpUrl(body[field], true);
    if (!check.valid) {
      res.status(422).json({ error: `${field}: ${check.error}` });
      return;
    }
    urls[field] = check.url;
  }
  configState.socialConfig = {
    email: emailCheck.email,
    whatsappUrl: urls.whatsappUrl,
    telegramUrl: urls.telegramUrl,
    xUrl: urls.xUrl,
    instagramUrl: urls.instagramUrl,
    facebookUrl: urls.facebookUrl,
    updatedAt: new Date().toISOString(),
  };
  persistConfigState();
  res.json({ saved: true, socialConfig: configState.socialConfig });
});

// Protected: Update Buy Me a Coffee / Support settings
app.put('/api/admin/settings/support', requireAdmin, (req, res) => {
  const body = req.body || {};
  const urlCheck = validateHttpUrl(body.url, false);
  if (!urlCheck.valid) {
    res.status(422).json({ error: urlCheck.error });
    return;
  }
  configState.supportConfig = {
    enabled: typeof body.enabled === 'boolean' ? body.enabled : configState.supportConfig.enabled,
    url: urlCheck.url,
    buttonLabel: clampText(body.buttonLabel, DEFAULT_CONFIG.supportConfig.buttonLabel, 32),
    cardTitle: clampText(body.cardTitle, DEFAULT_CONFIG.supportConfig.cardTitle, 60),
    cardDescription: clampText(body.cardDescription, DEFAULT_CONFIG.supportConfig.cardDescription, 220),
    updatedAt: new Date().toISOString(),
  };
  persistConfigState();
  res.json({ saved: true, supportConfig: configState.supportConfig });
});

// Protected: Update or Clear Bookmaker Affiliate config
app.put('/api/admin/affiliates/:bookmakerId', requireAdmin, (req, res) => {
  const id = String(req.params.bookmakerId || '').toLowerCase();
  if (!VALID_BOOKMAKER_IDS.has(id)) {
    res.status(404).json({ error: 'Bookmaker not found.' });
    return;
  }
  const body = req.body || {};
  const urlCheck = validateHttpUrl(body.referralUrl, true);
  if (!urlCheck.valid) {
    res.status(422).json({ error: urlCheck.error });
    return;
  }
  const enabled = Boolean(body.enabled);
  const affiliateCode = typeof body.affiliateCode === 'string' ? body.affiliateCode.trim().slice(0, 64) : '';
  if (enabled && !affiliateCode && !urlCheck.url) {
    res.status(422).json({ error: 'Enter an affiliate code or custom referral URL before enabling.' });
    return;
  }
  const existing = configState.affiliateMap[id] as Record<string, unknown> | undefined;
  const clicks = typeof existing?.clicks === 'number' ? existing.clicks : 0;
  const saved = {
    bookmakerId: id,
    enabled,
    affiliateCode,
    referralUrl: urlCheck.url,
    clicks,
    baseUrl: DEFAULT_BOOKMAKER_BASE_URLS[id],
    updatedAt: new Date().toISOString(),
  };
  configState.affiliateMap[id] = saved;
  persistConfigState();
  res.json({ saved: true, affiliate: saved });
});

app.delete('/api/admin/affiliates/:bookmakerId', requireAdmin, (req, res) => {
  const id = String(req.params.bookmakerId || '').toLowerCase();
  delete configState.affiliateMap[id];
  persistConfigState();
  res.json({ cleared: true, bookmakerId: id });
});

// Protected: Save or Clear Ad Slot placements (3 ads max per page; supports link, html, javascript)
const ALLOWED_AD_FORMATS = new Set(['link', 'html', 'javascript']);
const MAX_AD_CODE_LENGTH = 20000;

app.put('/api/admin/ads/:slotId', requireAdmin, (req, res) => {
  const slotId = String(req.params.slotId || '');
  const meta = ALLOWED_AD_SLOTS[slotId];
  if (!meta) {
    res.status(422).json({ error: 'Unsupported ad slot ID.' });
    return;
  }
  const activeOnPage = Object.keys(configState.adPlacements).filter(
    (key) => key !== slotId && ALLOWED_AD_SLOTS[key]?.pageGroup === meta.pageGroup
  ).length;
  if (activeOnPage >= MAX_ADS_PER_PAGE) {
    res.status(422).json({ error: `Maximum of ${MAX_ADS_PER_PAGE} ads per page reached.` });
    return;
  }
  const body = req.body || {};
  const rawFormat = typeof body.adFormat === 'string' ? body.adFormat.toLowerCase().trim() : 'link';
  if (!ALLOWED_AD_FORMATS.has(rawFormat)) {
    res.status(422).json({ error: 'Ad format must be link, html, or javascript.' });
    return;
  }
  const adFormat = rawFormat as 'link' | 'html' | 'javascript';
  const brandName = clampText(body.brandName, '', 120);
  if (brandName.length < 2) {
    res.status(422).json({ error: 'Brand name (2+ chars) is required.' });
    return;
  }

  const urlCheck = validateHttpUrl(body.targetUrl, adFormat !== 'link');
  if (!urlCheck.valid) {
    res.status(422).json({ error: `Destination URL: ${urlCheck.error}` });
    return;
  }

  if (adFormat === 'link') {
    const headline = clampText(body.headline, '', 200);
    if (headline.length < 6) {
      res.status(422).json({ error: 'Headline (6+ chars) is required for link ads.' });
      return;
    }
    const placement = {
      slotId,
      adFormat: 'link',
      brandName,
      headline,
      ctaText: clampText(body.ctaText, 'Learn More', 48),
      targetUrl: urlCheck.url,
      customCode: '',
      updatedAt: new Date().toISOString(),
    };
    configState.adPlacements[slotId] = placement;
    persistConfigState();
    res.json({ saved: true, placement });
    return;
  }

  const customCode = typeof body.customCode === 'string' ? body.customCode.trim() : '';
  if (!customCode) {
    res.status(422).json({
      error: adFormat === 'javascript' ? 'Paste JavaScript code or a <script> ad tag.' : 'Paste HTML ad code.',
    });
    return;
  }
  if (customCode.length > MAX_AD_CODE_LENGTH) {
    res.status(422).json({ error: `Ad code must be ${MAX_AD_CODE_LENGTH} characters or fewer.` });
    return;
  }

  const placement = {
    slotId,
    adFormat,
    brandName,
    headline: clampText(body.headline, '', 200),
    ctaText: clampText(body.ctaText, '', 48),
    targetUrl: urlCheck.url,
    customCode,
    updatedAt: new Date().toISOString(),
  };
  configState.adPlacements[slotId] = placement;
  persistConfigState();
  res.json({ saved: true, placement });
});

app.delete('/api/admin/ads/:slotId', requireAdmin, (req, res) => {
  const slotId = String(req.params.slotId || '');
  delete configState.adPlacements[slotId];
  persistConfigState();
  res.json({ cleared: true, slotId });
});

async function startServer(): Promise<void> {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SwapMySlip server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
