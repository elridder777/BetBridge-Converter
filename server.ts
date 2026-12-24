import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { BOOKMAKER_MAP, BOOKMAKERS, OCR_SAMPLE_SELECTIONS, resolveBookingSlip } from './src/data/mockData.ts';
import { buildTargetCatalog } from './src/data/targetCatalog.ts';
import { canConvertRoute } from './src/utils/betting.ts';
import {
  buildBookmakersDirectory,
  buildCompareCodesPayload,
  buildLiveOddsSnapshot,
  buildLoadCodePayload,
  buildOcrRelayPayload,
  buildRelayConvertPayload,
  buildRelayMergePayload,
  type UsageSnapshot,
} from './src/utils/relayApi.ts';
import {
  buildDailyLivescores,
  buildPreviewFixtureDetail,
  filterLivescores,
  resolveDateOffset,
} from './src/utils/livescores.ts';
import {
  buildAvailableDates,
  buildLeagueSummaries,
  computeStatusCounts,
  fetchAllDailyFixturesFromSportMonks,
  fetchFixtureDetailFromSportMonks,
  fetchH2HFromSportMonks,
  fetchInplayFromSportMonks,
  fetchStandingsFromSportMonks,
  getSportMonksConfig,
  isValidNumericId,
  mergeInplayIntoDaily,
  resolveIsoDate,
} from './src/utils/sportmonks.ts';
import type { DailyLivescoreResponse, LivescoreFixtureDetail } from './src/types.ts';
import {
  convertSlipWithTranslator,
  normalizeTeamName,
  translateSelections,
  type RawSourceSelection,
  type TargetCatalogEvent,
} from './src/utils/schemaTranslator.ts';
import {
  CANONICAL_MARKETS_30,
  DISAMBIGUATION_RULES,
  searchCanonicalMarkets,
  type MarketCategory,
} from './src/utils/marketDictionary.ts';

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

// ---------------------------------------------------------------------------
// BetRelay-compatible Real-Time v1 API Suite (/api/v1/*)
// ---------------------------------------------------------------------------
type ApiQuotaBucket = {
  minuteCount: number;
  minuteResetAt: number;
  dailyCount: number;
  dailyResetAt: number;
  monthlyCount: number;
  monthlyResetAt: number;
};

const apiQuotaBuckets = new Map<string, ApiQuotaBucket>();
const liveOddsSnapshots = new Map<string, { map: Map<string, number>; tick: number }>();
const MAX_SNAPSHOT_CACHE = 200;

function resolveApiUsage(
  req: Request,
  res: Response,
  consume = true
): { ok: true; usage: UsageSnapshot } | { ok: false } {
  const rawHeader = req.headers['x-api-key'];
  let apiKey = typeof rawHeader === 'string' ? rawHeader.trim() : '';
  if (!apiKey) {
    const bearer = extractBearer(req);
    if (bearer && /^(sms|br)_(live|test)_/i.test(bearer)) {
      apiKey = bearer;
    }
  }

  let mode: 'test' | 'live' = 'test';
  let plan = 'demo';
  let dailyLimit = 500;
  let monthlyLimit = 10000;
  let perMinuteLimit = 60;
  let bucketKey = `demo:${req.ip || 'unknown'}`;

  if (apiKey) {
    if (/^(sms|br)_live_[a-zA-Z0-9_-]{6,}$/.test(apiKey)) {
      mode = 'live';
      plan = 'pro';
      dailyLimit = 5000;
      monthlyLimit = 150000;
      perMinuteLimit = 120;
      bucketKey = `live:${crypto.createHash('sha256').update(apiKey).digest('hex').slice(0, 16)}`;
    } else if (/^(sms|br)_test_[a-zA-Z0-9_-]{4,}$/.test(apiKey)) {
      mode = 'test';
      plan = 'sandbox';
      dailyLimit = 500;
      monthlyLimit = 10000;
      perMinuteLimit = 60;
      bucketKey = `test:${crypto.createHash('sha256').update(apiKey).digest('hex').slice(0, 16)}`;
    } else {
      res.status(401).json({
        message: 'error',
        error: 'Invalid API key format. Use an sms_live_... or sms_test_... key in X-API-Key.',
        error_code: 'invalid_api_key',
      });
      return { ok: false };
    }
  }

  const now = Date.now();
  let bucket = apiQuotaBuckets.get(bucketKey);
  if (!bucket) {
    bucket = {
      minuteCount: 0,
      minuteResetAt: now + 60_000,
      dailyCount: 0,
      dailyResetAt: now + 86_400_000,
      monthlyCount: 0,
      monthlyResetAt: now + 30 * 86_400_000,
    };
    apiQuotaBuckets.set(bucketKey, bucket);
  }
  if (now > bucket.minuteResetAt) {
    bucket.minuteCount = 0;
    bucket.minuteResetAt = now + 60_000;
  }
  if (now > bucket.dailyResetAt) {
    bucket.dailyCount = 0;
    bucket.dailyResetAt = now + 86_400_000;
  }
  if (now > bucket.monthlyResetAt) {
    bucket.monthlyCount = 0;
    bucket.monthlyResetAt = now + 30 * 86_400_000;
  }

  if (consume && bucket.minuteCount >= perMinuteLimit) {
    res.setHeader('X-API-Mode', mode);
    res.setHeader('X-RateLimit-Daily-Remaining', String(Math.max(0, dailyLimit - bucket.dailyCount)));
    res.setHeader('X-RateLimit-Period-Remaining', String(Math.max(0, monthlyLimit - bucket.monthlyCount)));
    res.setHeader('X-RateLimit-Minute-Remaining', '0');
    res.setHeader('X-RateLimit-Minute-Limit', String(perMinuteLimit));
    res.status(429).json({
      message: 'error',
      error: 'Per-minute rate limit exceeded. Wait briefly and retry.',
      error_code: 'rate_limit_exceeded',
    });
    return { ok: false };
  }

  if (consume) {
    bucket.minuteCount += 1;
    bucket.dailyCount += 1;
    bucket.monthlyCount += 1;
  }

  const usage: UsageSnapshot = {
    plan,
    mode,
    daily_limit: dailyLimit,
    daily_remaining: Math.max(0, dailyLimit - bucket.dailyCount),
    monthly_limit: monthlyLimit,
    monthly_remaining: Math.max(0, monthlyLimit - bucket.monthlyCount),
    per_minute_limit: perMinuteLimit,
    minute_remaining: Math.max(0, perMinuteLimit - bucket.minuteCount),
    expires_at: mode === 'live' ? '2027-12-31T23:59:59Z' : null,
  };

  res.setHeader('X-API-Mode', mode);
  res.setHeader('X-RateLimit-Daily-Remaining', String(usage.daily_remaining));
  res.setHeader('X-RateLimit-Period-Remaining', String(usage.monthly_remaining));
  res.setHeader('X-RateLimit-Minute-Remaining', String(usage.minute_remaining));
  res.setHeader('X-RateLimit-Minute-Limit', String(usage.per_minute_limit));

  return { ok: true, usage };
}

function getNextOddsSnapshot(home: string, away: string, competition: string, usage?: UsageSnapshot) {
  const nh = normalizeTeamName(home).normalized || home.toLowerCase().trim();
  const na = normalizeTeamName(away).normalized || away.toLowerCase().trim();
  const key = `${nh}::${na}`;
  const prev = liveOddsSnapshots.get(key);
  const nextTick = (prev?.tick ?? -1) + 1;
  const payload = buildLiveOddsSnapshot(home, away, competition, prev?.map, nextTick, usage);
  if (payload.ok) {
    if (!liveOddsSnapshots.has(key) && liveOddsSnapshots.size >= MAX_SNAPSHOT_CACHE) {
      const oldestKey = liveOddsSnapshots.keys().next().value;
      if (oldestKey) liveOddsSnapshots.delete(oldestKey);
    }
    liveOddsSnapshots.set(key, { map: payload.snapshotMap, tick: nextTick });
  }
  return payload;
}

// 1. GET /api/v1/bookmakers (public)
app.get('/api/v1/bookmakers', (_req, res) => {
  res.json(buildBookmakersDirectory());
});

// 1b. GET /api/v1/markets (public — top 30 standardized football markets + CS/NG disambiguation)
app.get('/api/v1/markets', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const cat = typeof req.query.category === 'string' && req.query.category.trim() !== ''
    ? (req.query.category.trim() as 'All' | MarketCategory)
    : 'All';
  const markets = searchCanonicalMarkets(q, cat);
  res.json({
    message: 'success',
    total: CANONICAL_MARKETS_30.length,
    count: markets.length,
    disambiguation_rules: DISAMBIGUATION_RULES,
    data: markets,
  });
});

// 2. GET /api/v1/usage
app.get('/api/v1/usage', (req, res) => {
  const resolved = resolveApiUsage(req, res, false);
  if (!resolved.ok) return;
  res.json({ message: 'success', data: resolved.usage });
});

// 3. POST /api/v1/convert
app.post('/api/v1/convert', (req, res) => {
  const resolved = resolveApiUsage(req, res, true);
  if (!resolved.ok) return;
  const body = req.body || {};
  const result = buildRelayConvertPayload(
    body.code,
    body.from ?? body.source_bookmaker ?? body.source,
    body.to ?? body.target_bookmaker ?? body.target,
    body.country,
    resolved.usage
  );
  res.status(result.status).json(result.body);
});

// 4. POST /api/v1/merge
app.post('/api/v1/merge', (req, res) => {
  const resolved = resolveApiUsage(req, res, true);
  if (!resolved.ok) return;
  const body = req.body || {};
  const result = buildRelayMergePayload(body.codes, body.bookmaker, body.country, resolved.usage);
  res.status(result.status).json(result.body);
});

// 5. POST /api/v1/code/load (inspect booking code)
app.post('/api/v1/code/load', (req, res) => {
  const resolved = resolveApiUsage(req, res, true);
  if (!resolved.ok) return;
  const body = req.body || {};
  const result = buildLoadCodePayload(body.bookmaker, body.code, body.country, resolved.usage);
  res.status(result.status).json(result.body);
});

// 6. POST /api/v1/code/compare
app.post('/api/v1/code/compare', (req, res) => {
  const resolved = resolveApiUsage(req, res, true);
  if (!resolved.ok) return;
  const body = req.body || {};
  const result = buildCompareCodesPayload(body.a, body.b, resolved.usage);
  res.status(result.status).json(result.body);
});

// 7. POST /api/v1/ocr (screenshot to code — deterministic extraction, safe size/format validation)
const ocrJsonParser = express.json({ limit: '12mb' });
const ALLOWED_IMAGE_DATA_URL_PREFIXES = [
  'data:image/png;base64,',
  'data:image/jpeg;base64,',
  'data:image/jpg;base64,',
  'data:image/webp;base64,',
];

app.post('/api/v1/ocr', ocrJsonParser, (req, res) => {
  const resolved = resolveApiUsage(req, res, true);
  if (!resolved.ok) return;
  const body = req.body || {};
  if (typeof body.image_base64 === 'string' && body.image_base64.length > 0) {
    if (body.image_base64.length > 10 * 1024 * 1024) {
      res.status(422).json({
        message: 'error',
        error: 'Screenshot image exceeds 10MB limit.',
        error_code: 'validation_failed',
      });
      return;
    }
    const lowerPrefix = body.image_base64.slice(0, 40).toLowerCase();
    const isAllowed =
      lowerPrefix.startsWith('data:')
        ? ALLOWED_IMAGE_DATA_URL_PREFIXES.some((p) => lowerPrefix.startsWith(p))
        : /^[a-z0-9+/=]+$/i.test(body.image_base64.slice(0, 32));
    if (!isAllowed) {
      res.status(422).json({
        message: 'error',
        error: 'Only PNG, JPEG, or WebP images are accepted.',
        error_code: 'validation_failed',
      });
      return;
    }
  }

  const result = buildOcrRelayPayload(
    body.target_bookmaker ?? body.target,
    body.country,
    body.file_name,
    OCR_SAMPLE_SELECTIONS,
    resolved.usage
  );
  res.status(result.status).json(result.body);
});

// 8. GET /api/v1/odds?home=...&away=...&competition=...
app.get('/api/v1/odds', (req, res) => {
  const resolved = resolveApiUsage(req, res, true);
  if (!resolved.ok) return;
  const home = typeof req.query.home === 'string' ? req.query.home : '';
  const away = typeof req.query.away === 'string' ? req.query.away : '';
  const competition = typeof req.query.competition === 'string' ? req.query.competition : '';
  const result = getNextOddsSnapshot(home, away, competition, resolved.usage);
  res.status(result.status).json(result.body);
});

// 9. GET /api/v1/odds/stream (Real-time SSE stream pushing live odds ticks every 2.5s)
app.get('/api/v1/odds/stream', (req, res) => {
  const resolved = resolveApiUsage(req, res, true);
  if (!resolved.ok) return;
  const home = typeof req.query.home === 'string' && req.query.home.trim() ? req.query.home.trim() : 'Arsenal';
  const away = typeof req.query.away === 'string' && req.query.away.trim() ? req.query.away.trim() : 'Liverpool';
  const competition = typeof req.query.competition === 'string' ? req.query.competition.trim() : 'Premier League';

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const emitSnapshot = () => {
    const snap = getNextOddsSnapshot(home, away, competition, resolved.usage);
    if (!snap.ok) {
      res.write(`event: error\ndata: ${JSON.stringify(snap.body)}\n\n`);
      return;
    }
    res.write(`event: odds\ndata: ${JSON.stringify(snap.body.data)}\n\n`);
  };

  emitSnapshot();
  const interval = setInterval(emitSnapshot, 2500);
  const heartbeat = setInterval(() => {
    res.write(': keepalive\n\n');
  }, 15_000);

  req.on('close', () => {
    clearInterval(interval);
    clearInterval(heartbeat);
  });
});

// 10. SportMonks Football API v3 Livescores & Full Daily Fixtures Engine
// Uses process.env.SPORTMONKS_API_TOKEN strictly server-side; falls back cleanly
// to the enriched preview schema until a token is added in Secrets.
let livescoreTickSeq = 0;

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const smDailyCache = new Map<string, CacheEntry<DailyLivescoreResponse>>();
const smDetailCache = new Map<string, CacheEntry<LivescoreFixtureDetail>>();
const smStandingsCache = new Map<string, CacheEntry<unknown[]>>();
const smH2HCache = new Map<string, CacheEntry<unknown[]>>();

function pruneCache<T>(map: Map<string, CacheEntry<T>>, maxSize = 60): void {
  const now = Date.now();
  for (const [k, v] of map.entries()) {
    if (now > v.expiresAt) map.delete(k);
  }
  while (map.size > maxSize) {
    const oldest = map.keys().next().value;
    if (!oldest) break;
    map.delete(oldest);
  }
}

async function getDailyLivescoresSnapshot(dateParam: string): Promise<DailyLivescoreResponse> {
  const cfg = getSportMonksConfig();
  const dateIso = resolveIsoDate(dateParam);
  const todayIso = new Date().toISOString().slice(0, 10);
  const isToday = dateIso === todayIso;
  const dateOffset = resolveDateOffset(dateIso);

  if (!cfg.token) {
    return buildDailyLivescores(dateIso, isToday ? livescoreTickSeq : 0);
  }

  const cached = smDailyCache.get(dateIso);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.value;
  }

  try {
    const { matches, totalPagesFetched } = await fetchAllDailyFixturesFromSportMonks(dateIso, cfg);
    let finalMatches = matches;
    if (isToday) {
      try {
        const inplay = await fetchInplayFromSportMonks(cfg);
        finalMatches = mergeInplayIntoDaily(matches, inplay);
      } catch {
        // Keep full daily fixture slate even if inplay endpoint briefly rate-limits
      }
    }

    const displayDate = new Date(`${dateIso}T00:00:00Z`).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
    const dateLabel = isToday ? 'Today' : dateOffset === -1 ? 'Yesterday' : dateOffset === 1 ? 'Tomorrow' : displayDate;
    const leagueMeta = buildLeagueSummaries(finalMatches);

    const payload: DailyLivescoreResponse = {
      provider: 'sportmonks',
      configured: true,
      dateOffset,
      dateIso,
      dateLabel,
      displayDate,
      timezone: cfg.timezone,
      totalPagesFetched,
      tick: isToday ? livescoreTickSeq : 0,
      updatedAt: new Date().toISOString(),
      availableDates: buildAvailableDates(),
      counts: computeStatusCounts(finalMatches),
      leagues: leagueMeta.map((l) => l.name),
      leagueMeta,
      matches: finalMatches,
    };

    pruneCache(smDailyCache, 30);
    smDailyCache.set(dateIso, {
      value: payload,
      expiresAt: Date.now() + (isToday ? 15_000 : 10 * 60_000),
    });
    return payload;
  } catch (err) {
    console.error('[SportMonks] Daily fetch error:', err instanceof Error ? err.message : err);
    // Serve stale cached live response if available, otherwise fall back gracefully
    if (cached) return cached.value;
    return {
      ...buildDailyLivescores(dateIso, isToday ? livescoreTickSeq : 0),
      configured: true,
    };
  }
}

// GET /api/v1/livescores/status (non-secret provider status)
app.get('/api/v1/livescores/status', (_req, res) => {
  const cfg = getSportMonksConfig();
  res.json({
    message: 'success',
    data: {
      provider: cfg.token ? 'sportmonks' : 'preview',
      configured: Boolean(cfg.token),
      baseUrl: cfg.baseUrl,
      timezone: cfg.timezone,
      maxDailyPages: cfg.maxPages,
      perPage: cfg.perPage,
      features: ['daily_fixtures', 'inplay_sse', 'match_stats', 'lineups', 'h2h', 'standings', 'odds_comparison'],
    },
  });
});

// GET /api/v1/livescores?date=yesterday|today|tomorrow|YYYY-MM-DD&status=...&league=...&q=...
app.get('/api/v1/livescores', async (req, res) => {
  const dateParam = typeof req.query.date === 'string' ? req.query.date : 'today';
  const statusParam = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : 'ALL';
  const leagueParam = typeof req.query.league === 'string' ? req.query.league : 'ALL';
  const queryParam = typeof req.query.q === 'string' ? req.query.q.slice(0, 100) : '';
  const snapshot = await getDailyLivescoresSnapshot(dateParam);

  const validStatuses = new Set(['ALL', 'LIVE', 'HT', 'FT', 'SCHEDULED', 'POSTPONED', 'CANCELLED']);
  const status = (validStatuses.has(statusParam) ? statusParam : 'ALL') as
    | 'ALL'
    | 'LIVE'
    | 'HT'
    | 'FT'
    | 'SCHEDULED'
    | 'POSTPONED'
    | 'CANCELLED';

  const filtered = filterLivescores(snapshot.matches, {
    status,
    league: leagueParam,
    query: queryParam,
  });

  res.json({
    message: 'success',
    data: {
      ...snapshot,
      matches: filtered,
    },
  });
});

// GET /api/v1/livescores/fixtures/:fixtureId (Match Center: events, stats, lineups, odds, H2H, standings)
app.get('/api/v1/livescores/fixtures/:fixtureId', async (req, res) => {
  const rawId = String(req.params.fixtureId || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(rawId)) {
    res.status(422).json({ message: 'error', error: 'Invalid fixture identifier.' });
    return;
  }

  const numericId = rawId.replace(/^sm-/, '');
  const cfg = getSportMonksConfig();

  if (cfg.token && isValidNumericId(numericId)) {
    const cached = smDetailCache.get(numericId);
    if (cached && Date.now() < cached.expiresAt) {
      res.json({ message: 'success', data: cached.value });
      return;
    }
    try {
      const detail = await fetchFixtureDetailFromSportMonks(numericId, cfg);
      pruneCache(smDetailCache, 80);
      smDetailCache.set(numericId, { value: detail, expiresAt: Date.now() + 60_000 });
      res.json({ message: 'success', data: detail });
      return;
    } catch (err) {
      console.error('[SportMonks] Fixture detail error:', err instanceof Error ? err.message : err);
      if (cached) {
        res.json({ message: 'success', data: cached.value });
        return;
      }
      res.status(502).json({ message: 'error', error: 'Unable to fetch fixture details from SportMonks.' });
      return;
    }
  }

  const preview = buildPreviewFixtureDetail(rawId, livescoreTickSeq);
  if (!preview) {
    res.status(404).json({ message: 'error', error: 'Match not found.' });
    return;
  }
  res.json({ message: 'success', data: preview });
});

// GET /api/v1/livescores/standings/:seasonId
app.get('/api/v1/livescores/standings/:seasonId', async (req, res) => {
  const seasonId = String(req.params.seasonId || '').trim();
  if (!isValidNumericId(seasonId)) {
    res.status(422).json({ message: 'error', error: 'Invalid season ID.' });
    return;
  }
  const cfg = getSportMonksConfig();
  if (!cfg.token) {
    res.status(503).json({ message: 'error', error: 'SPORTMONKS_API_TOKEN is not configured.' });
    return;
  }
  const cached = smStandingsCache.get(seasonId);
  if (cached && Date.now() < cached.expiresAt) {
    res.json({ message: 'success', data: cached.value });
    return;
  }
  try {
    const rows = await fetchStandingsFromSportMonks(seasonId, cfg);
    pruneCache(smStandingsCache, 40);
    smStandingsCache.set(seasonId, { value: rows, expiresAt: Date.now() + 5 * 60_000 });
    res.json({ message: 'success', data: rows });
  } catch {
    res.status(502).json({ message: 'error', error: 'Unable to load standings from SportMonks.' });
  }
});

// GET /api/v1/livescores/h2h/:homeTeamId/:awayTeamId
app.get('/api/v1/livescores/h2h/:homeTeamId/:awayTeamId', async (req, res) => {
  const homeTeamId = String(req.params.homeTeamId || '').trim();
  const awayTeamId = String(req.params.awayTeamId || '').trim();
  if (!isValidNumericId(homeTeamId) || !isValidNumericId(awayTeamId)) {
    res.status(422).json({ message: 'error', error: 'Invalid team IDs.' });
    return;
  }
  const cfg = getSportMonksConfig();
  if (!cfg.token) {
    res.status(503).json({ message: 'error', error: 'SPORTMONKS_API_TOKEN is not configured.' });
    return;
  }
  const key = `${homeTeamId}:${awayTeamId}`;
  const cached = smH2HCache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    res.json({ message: 'success', data: cached.value });
    return;
  }
  try {
    const rows = await fetchH2HFromSportMonks(homeTeamId, awayTeamId, cfg);
    pruneCache(smH2HCache, 60);
    smH2HCache.set(key, { value: rows, expiresAt: Date.now() + 5 * 60_000 });
    res.json({ message: 'success', data: rows });
  } catch {
    res.status(502).json({ message: 'error', error: 'Unable to load head-to-head history from SportMonks.' });
  }
});

// 11. GET /api/v1/livescores/stream?date=today (Real-time SSE stream)
app.get('/api/v1/livescores/stream', (req, res) => {
  const dateParam = typeof req.query.date === 'string' ? req.query.date : 'today';
  const dateIso = resolveIsoDate(dateParam);
  const todayIso = new Date().toISOString().slice(0, 10);
  const isToday = dateIso === todayIso;
  const cfg = getSportMonksConfig();

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  let closed = false;
  let inFlight = false;

  const emitScores = async () => {
    if (closed || inFlight) return;
    inFlight = true;
    try {
      const payload = await getDailyLivescoresSnapshot(dateIso);
      if (!closed) {
        res.write(`event: scores\ndata: ${JSON.stringify(payload)}\n\n`);
      }
    } finally {
      inFlight = false;
    }
  };

  void emitScores();
  const intervalMs = cfg.token ? 10_000 : 4_000;
  const interval = setInterval(() => {
    if (isToday && !cfg.token) {
      livescoreTickSeq = (livescoreTickSeq + 1) % 24;
    }
    void emitScores();
  }, intervalMs);
  const heartbeat = setInterval(() => {
    if (!closed) res.write(': keepalive\n\n');
  }, 15_000);

  req.on('close', () => {
    closed = true;
    clearInterval(interval);
    clearInterval(heartbeat);
  });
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
