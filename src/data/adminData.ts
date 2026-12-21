import { BOOKMAKERS } from './mockData';
import type { PlanTier } from '../types';

export type CircuitState = 'CLOSED' | 'HALF_OPEN' | 'OPEN';

export interface AdminBookmakerConfig {
  id: string;
  name: string;
  shortCode: string;
  regions: string[];
  isActive: boolean;
  supportsSource: boolean;
  supportsTarget: boolean;
  supportsMerge: boolean;
  circuitState: CircuitState;
  p95LatencyMs: number;
  errorRatePct: number;
  queueDepth: number;
  dailyConversions: number;
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  region: 'NG' | 'GH' | 'KE' | 'INT';
  plan: PlanTier;
  dailyUsed: number;
  dailyLimit: number;
  monthlyUsed: number;
  monthlyLimit: number;
  apiKeysCount: number;
  status: 'active' | 'suspended';
  lastActive: string;
}

export type JobStatus = 'COMPLETED' | 'PARTIAL' | 'FAILED' | 'PROCESSING';

export interface AdminConversionJobItem {
  event: string;
  market: string;
  sourceOdds: number;
  targetOdds: number | null;
  confidence: number;
  disposition: 'MATCHED' | 'SKIPPED_LIVE' | 'SKIPPED_UNAVAILABLE' | 'SKIPPED_ODDS_CHANGED';
}

export interface AdminConversionJob {
  id: string;
  idempotencyKey: string;
  inputCode: string;
  outputCode: string | null;
  sourceBookmakerId: string;
  targetBookmakerId: string;
  status: JobStatus;
  latencyMs: number;
  matchedCount: number;
  skippedCount: number;
  channel: 'WEB' | 'API' | 'TELEGRAM' | 'OCR';
  createdAt: string;
  items: AdminConversionJobItem[];
}

export interface AdminOcrRecord {
  id: string;
  userEmail: string;
  storageKey: string;
  targetBookmakerId: string;
  confidence: number;
  status: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
  rawText: string;
  parsedCount: number;
  generatedCode: string | null;
  createdAt: string;
}

export interface AdminAuditLog {
  id: string;
  actor: string;
  action: string;
  resource: string;
  ipAddress: string;
  severity: 'info' | 'warning' | 'critical';
  timestamp: string;
}

export interface AdminWebhookDelivery {
  id: string;
  endpoint: string;
  eventType: string;
  httpStatus: number;
  attempts: number;
  hmacValid: boolean;
  status: 'DELIVERED' | 'RETRYING' | 'FAILED';
  latencyMs: number;
  timestamp: string;
}

export interface AdminRateLimitEvent {
  id: string;
  subject: string;
  scope: string;
  windowKey: string;
  limit: number;
  observed: number;
  action: 'THROTTLED_429' | 'BLOCKED_TEMP';
  timestamp: string;
}

export const INITIAL_ADMIN_BOOKMAKERS: AdminBookmakerConfig[] = BOOKMAKERS.map((b, idx) => {
  const circuitState: CircuitState =
    b.id === 'betwgb' ? 'HALF_OPEN' : b.id === 'nairabet' ? 'OPEN' : 'CLOSED';
  return {
    id: b.id,
    name: b.name,
    shortCode: b.shortCode,
    regions: b.regions,
    isActive: true,
    supportsSource: true,
    supportsTarget: !b.sourceOnly,
    supportsMerge: !b.sourceOnly,
    circuitState,
    p95LatencyMs: 620 + ((idx * 173) % 1450),
    errorRatePct: circuitState === 'OPEN' ? 18.4 : circuitState === 'HALF_OPEN' ? 6.2 : Number((0.2 + ((idx * 17) % 18) / 10).toFixed(1)),
    queueDepth: circuitState === 'OPEN' ? 42 : circuitState === 'HALF_OPEN' ? 14 : (idx * 3) % 11,
    dailyConversions: 420 + ((idx * 891) % 7200),
  };
});

export const INITIAL_ADMIN_USERS: AdminUserRecord[] = [
  { id: 'usr-101', name: 'Chinedu Okafor', email: 'chinedu@lagosbet.ng', region: 'NG', plan: 'Pro', dailyUsed: 84, dailyLimit: 500, monthlyUsed: 1842, monthlyLimit: 10000, apiKeysCount: 3, status: 'active', lastActive: '2m ago' },
  { id: 'usr-102', name: 'Kwame Mensah', email: 'kwame@accratips.gh', region: 'GH', plan: 'Weekly', dailyUsed: 27, dailyLimit: 50, monthlyUsed: 412, monthlyLimit: 1000, apiKeysCount: 1, status: 'active', lastActive: '9m ago' },
  { id: 'usr-103', name: 'Wanjiku Kamau', email: 'wanjiku@nairobiodds.ke', region: 'KE', plan: 'Free', dailyUsed: 9, dailyLimit: 10, monthlyUsed: 118, monthlyLimit: 150, apiKeysCount: 0, status: 'active', lastActive: '14m ago' },
  { id: 'usr-104', name: 'Tunde Adeyemi', email: 'tunde@surepicks.io', region: 'NG', plan: 'Pro', dailyUsed: 192, dailyLimit: 500, monthlyUsed: 6410, monthlyLimit: 10000, apiKeysCount: 5, status: 'active', lastActive: '22m ago' },
  { id: 'usr-105', name: 'Daniel Boateng', email: 'dboateng@ghpunters.com', region: 'GH', plan: 'Free', dailyUsed: 10, dailyLimit: 10, monthlyUsed: 149, monthlyLimit: 150, apiKeysCount: 0, status: 'active', lastActive: '41m ago' },
  { id: 'usr-106', name: 'Brian Kipchoge', email: 'brian@kplstats.ke', region: 'KE', plan: 'Weekly', dailyUsed: 18, dailyLimit: 50, monthlyUsed: 284, monthlyLimit: 1000, apiKeysCount: 2, status: 'active', lastActive: '1h ago' },
  { id: 'usr-107', name: 'Alex Morgan', email: 'alex@arbdesk.co', region: 'INT', plan: 'Pro', dailyUsed: 311, dailyLimit: 500, monthlyUsed: 8190, monthlyLimit: 10000, apiKeysCount: 4, status: 'active', lastActive: '3m ago' },
  { id: 'usr-108', name: 'Abuse Bot #49', email: 'scraper49@temp-mail.xyz', region: 'INT', plan: 'Free', dailyUsed: 10, dailyLimit: 10, monthlyUsed: 150, monthlyLimit: 150, apiKeysCount: 0, status: 'suspended', lastActive: '5h ago' },
];

export const INITIAL_ADMIN_JOBS: AdminConversionJob[] = [
  {
    id: 'job_98241',
    idempotencyKey: 'idem_f3a90c12',
    inputCode: '58CFLYL',
    outputCode: 'QGF38Q',
    sourceBookmakerId: 'bet9ja',
    targetBookmakerId: 'sportybet',
    status: 'PARTIAL',
    latencyMs: 1420,
    matchedCount: 7,
    skippedCount: 1,
    channel: 'WEB',
    createdAt: '1m ago',
    items: [
      { event: 'Arsenal vs Chelsea', market: '1X2 · Home Win', sourceOdds: 1.62, targetOdds: 1.65, confidence: 0.99, disposition: 'MATCHED' },
      { event: 'Man City vs Tottenham', market: 'OU_2_5 · Over 2.5', sourceOdds: 1.48, targetOdds: 1.51, confidence: 0.98, disposition: 'MATCHED' },
      { event: 'Liverpool vs Newcastle', market: 'BTTS · Yes', sourceOdds: 1.65, targetOdds: 1.63, confidence: 0.97, disposition: 'MATCHED' },
      { event: 'Enyimba vs Rangers Int.', market: 'DC · 1X', sourceOdds: 1.24, targetOdds: null, confidence: 0.94, disposition: 'SKIPPED_LIVE' },
    ],
  },
  {
    id: 'job_98240',
    idempotencyKey: 'idem_88b2e711',
    inputCode: '8EDK2',
    outputCode: 'MS720K',
    sourceBookmakerId: '1xbet',
    targetBookmakerId: 'msport',
    status: 'COMPLETED',
    latencyMs: 1890,
    matchedCount: 12,
    skippedCount: 0,
    channel: 'API',
    createdAt: '3m ago',
    items: [
      { event: 'Real Madrid vs Sevilla', market: '1X2 · Home Win', sourceOdds: 1.38, targetOdds: 1.36, confidence: 0.99, disposition: 'MATCHED' },
      { event: 'Bayern vs Leverkusen', market: 'BTTS · Yes', sourceOdds: 1.56, targetOdds: 1.54, confidence: 0.96, disposition: 'MATCHED' },
    ],
  },
  {
    id: 'job_98239',
    idempotencyKey: 'idem_4d01aa9f',
    inputCode: 'ST88492A',
    outputCode: null,
    sourceBookmakerId: 'stake',
    targetBookmakerId: 'nairabet',
    status: 'FAILED',
    latencyMs: 4210,
    matchedCount: 0,
    skippedCount: 5,
    channel: 'TELEGRAM',
    createdAt: '6m ago',
    items: [
      { event: 'Inter Milan vs AC Milan', market: 'DC · 1X', sourceOdds: 1.29, targetOdds: null, confidence: 0.95, disposition: 'SKIPPED_UNAVAILABLE' },
      { event: 'PSG vs Lyon', market: 'OU_2_5 · Over 2.5', sourceOdds: 1.44, targetOdds: null, confidence: 0.97, disposition: 'SKIPPED_ODDS_CHANGED' },
    ],
  },
  {
    id: 'job_98238',
    idempotencyKey: 'idem_90cc11e4',
    inputCode: 'OCR864',
    outputCode: 'SB864OCR',
    sourceBookmakerId: 'betking',
    targetBookmakerId: 'sportybet',
    status: 'COMPLETED',
    latencyMs: 2140,
    matchedCount: 4,
    skippedCount: 0,
    channel: 'OCR',
    createdAt: '11m ago',
    items: [
      { event: 'Man City vs Arsenal', market: '1X2 · Home Win', sourceOdds: 1.75, targetOdds: 1.78, confidence: 0.97, disposition: 'MATCHED' },
      { event: 'Real Madrid vs Atletico', market: '1X2 · Home Win', sourceOdds: 1.90, targetOdds: 1.91, confidence: 0.96, disposition: 'MATCHED' },
    ],
  },
  {
    id: 'job_98237',
    idempotencyKey: 'idem_12e90bb2',
    inputCode: 'GK219M',
    outputCode: 'B9X74K2',
    sourceBookmakerId: 'gokabet',
    targetBookmakerId: 'bet9ja',
    status: 'PARTIAL',
    latencyMs: 1640,
    matchedCount: 9,
    skippedCount: 2,
    channel: 'WEB',
    createdAt: '16m ago',
    items: [
      { event: 'Dortmund vs RB Leipzig', market: 'CORNERS · O9.5', sourceOdds: 1.74, targetOdds: null, confidence: 0.91, disposition: 'SKIPPED_UNAVAILABLE' },
      { event: 'Napoli vs AS Roma', market: 'AH · -0.75', sourceOdds: 1.88, targetOdds: 1.85, confidence: 0.95, disposition: 'MATCHED' },
    ],
  },
];

export const INITIAL_OCR_RECORDS: AdminOcrRecord[] = [
  {
    id: 'ocr_4021',
    userEmail: 'wanjiku@nairobiodds.ke',
    storageKey: 'ocr/2026/12/slip_4021_redacted.jpg',
    targetBookmakerId: 'sportybet',
    confidence: 0.974,
    status: 'APPROVED',
    rawText: 'Man City v Arsenal (1 @ 1.75) | Real Madrid v Atletico (1 @ 1.90) | Bayern v Dortmund (1 @ 1.65) | Inter v Juventus (X @ 3.40)',
    parsedCount: 4,
    generatedCode: 'OCR864',
    createdAt: '11m ago',
  },
  {
    id: 'ocr_4022',
    userEmail: 'kwame@accratips.gh',
    storageKey: 'ocr/2026/12/slip_4022_redacted.png',
    targetBookmakerId: 'msport',
    confidence: 0.742,
    status: 'PENDING_REVIEW',
    rawText: 'Arsenal U21 v Chelsea U21 (1 @ 1.88)? | Kotoko vs Hearts (1X @ 1.32) | Liverpool - Newcastle GG/NG Yes @ 1.64',
    parsedCount: 3,
    generatedCode: null,
    createdAt: '24m ago',
  },
  {
    id: 'ocr_4023',
    userEmail: 'chinedu@lagosbet.ng',
    storageKey: 'ocr/2026/12/slip_4023_redacted.jpg',
    targetBookmakerId: 'bet9ja',
    confidence: 0.681,
    status: 'PENDING_REVIEW',
    rawText: 'FC Barcelona [blurry] vs Sociedad O2.5 @ 1.71 | Enyimba 1UP Home @ 1.45',
    parsedCount: 2,
    generatedCode: null,
    createdAt: '39m ago',
  },
];

export const INITIAL_AUDIT_LOGS: AdminAuditLog[] = [
  { id: 'aud_1', actor: 'admin@betbridge.app', action: 'CIRCUIT_OPENED', resource: 'bookmaker:nairabet', ipAddress: '102.89.32.14', severity: 'critical', timestamp: '8m ago' },
  { id: 'aud_2', actor: 'system:quota_guard', action: 'QUOTA_ROLLBACK', resource: 'job:job_98239', ipAddress: 'internal', severity: 'warning', timestamp: '6m ago' },
  { id: 'aud_3', actor: 'admin@betbridge.app', action: 'API_KEY_REVOKED', resource: 'key:bb_live_9f2a***', ipAddress: '102.89.32.14', severity: 'info', timestamp: '42m ago' },
  { id: 'aud_4', actor: 'system:pre_match_guard', action: 'SKIPPED_LIVE_EVENT', resource: 'event:npfl-eny-ran', ipAddress: 'internal', severity: 'info', timestamp: '1m ago' },
  { id: 'aud_5', actor: 'system:ssrf_guard', action: 'WEBHOOK_TARGET_BLOCKED', resource: 'http://169.254.169.254', ipAddress: '41.203.78.9', severity: 'critical', timestamp: '2h ago' },
];

export const INITIAL_WEBHOOK_DELIVERIES: AdminWebhookDelivery[] = [
  { id: 'wh_901', endpoint: 'https://bot.accratips.gh/webhooks/betbridge', eventType: 'conversion.completed', httpStatus: 200, attempts: 1, hmacValid: true, status: 'DELIVERED', latencyMs: 184, timestamp: '3m ago' },
  { id: 'wh_902', endpoint: 'https://api.surepicks.io/hooks/slip-ready', eventType: 'ocr.extracted', httpStatus: 200, attempts: 1, hmacValid: true, status: 'DELIVERED', latencyMs: 241, timestamp: '11m ago' },
  { id: 'wh_903', endpoint: 'https://alerts.kplstats.ke/betbridge', eventType: 'conversion.failed', httpStatus: 503, attempts: 3, hmacValid: true, status: 'RETRYING', latencyMs: 3002, timestamp: '6m ago' },
  { id: 'wh_904', endpoint: 'https://legacy.tipsterhub.ng/cb', eventType: 'arb.detected', httpStatus: 401, attempts: 5, hmacValid: false, status: 'FAILED', latencyMs: 410, timestamp: '51m ago' },
];

export const INITIAL_RATE_LIMIT_EVENTS: AdminRateLimitEvent[] = [
  { id: 'rl_301', subject: 'ip:41.184.22.90', scope: 'POST /v1/conversions', windowKey: '60s', limit: 30, observed: 48, action: 'THROTTLED_429', timestamp: '4m ago' },
  { id: 'rl_302', subject: 'key:bb_live_7d4c***', scope: 'POST /v1/ocr', windowKey: '60s', limit: 15, observed: 19, action: 'THROTTLED_429', timestamp: '18m ago' },
  { id: 'rl_303', subject: 'usr:usr-108', scope: 'GET /v1/slips/:code', windowKey: '60s', limit: 60, observed: 214, action: 'BLOCKED_TEMP', timestamp: '5h ago' },
];

export const HOURLY_CONVERSION_VOLUME = [
  { label: '00h', count: 420, failPct: 1.2 },
  { label: '02h', count: 310, failPct: 0.9 },
  { label: '04h', count: 290, failPct: 1.1 },
  { label: '06h', count: 580, failPct: 1.4 },
  { label: '08h', count: 940, failPct: 1.8 },
  { label: '10h', count: 1480, failPct: 1.5 },
  { label: '12h', count: 2160, failPct: 2.1 },
  { label: '14h', count: 2890, failPct: 2.4 },
  { label: '16h', count: 3420, failPct: 1.9 },
  { label: '18h', count: 3150, failPct: 1.6 },
  { label: '20h', count: 2640, failPct: 1.3 },
  { label: '22h', count: 1820, failPct: 1.0 },
];

export const V1_API_ENDPOINTS = [
  { method: 'POST', path: '/v1/conversions', auth: 'JWT | X-API-Key', notes: 'Idempotency-Key required; atomic Redis/DB quota reservation' },
  { method: 'GET', path: '/v1/conversions/:id', auth: 'JWT | X-API-Key', notes: 'Fetch conversion job status, odds diff & item dispositions' },
  { method: 'GET', path: '/v1/conversions', auth: 'JWT', notes: 'Cursor-paginated user history (?cursor=&limit=)' },
  { method: 'GET', path: '/v1/conversions/public-feed', auth: 'Public', notes: 'PII-scrubbed anonymized live feed (SWR cached 5s)' },
  { method: 'POST', path: '/v1/merges', auth: 'JWT | X-API-Key', notes: 'Same-bookmaker constraint + conflict detection' },
  { method: 'GET', path: '/v1/slips/inspect', auth: 'JWT | X-API-Key', notes: 'Inspect code or compare two codes side-by-side' },
  { method: 'POST', path: '/v1/ocr/extractions', auth: 'JWT | X-API-Key', notes: 'Multipart upload -> S3 signed key -> async OCR' },
  { method: 'GET', path: '/v1/safe-bets', auth: 'JWT | Public', notes: '6 risk tiers (Safe 2..100+ Odds) with plan gating' },
  { method: 'GET', path: '/v1/predictions', auth: 'Public | JWT', notes: 'Filter by league, kickoff window, min confidence' },
  { method: 'GET', path: '/v1/arbitrage', auth: 'JWT (Pro)', notes: 'Real-time cross-bookmaker arb spreads & edge %' },
  { method: 'CRUD', path: '/v1/bankroll/entries', auth: 'JWT', notes: 'Stake/odds/status tracking & optional conversion link' },
  { method: 'CRUD', path: '/v1/api-keys', auth: 'JWT', notes: 'Issue SHA-256 hashed secrets, scopes & revoke' },
  { method: 'POST', path: '/v1/webhooks/telegram', auth: 'HMAC Secret', notes: 'X-Telegram-Bot-Api-Secret-Token verified updates' },
  { method: 'GET/PATCH', path: '/v1/admin/*', auth: 'JWT (Admin)', notes: 'Bookmaker toggles, circuit resets, OCR review & logs' },
];

export const SCHEMA_DDL_PREVIEW = `-- BetBridge Production PostgreSQL 16 DDL (Excerpt)
-- Full file located at: /Betbrige/database/schema/postgresql_schema.sql

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
-- Optional semantic vector matching:
-- CREATE EXTENSION IF NOT EXISTS vector;

CREATE TYPE plan_tier AS ENUM ('FREE', 'WEEKLY', 'PRO');
CREATE TYPE event_status AS ENUM ('PRE_MATCH', 'LIVE', 'FINISHED', 'CANCELLED');
CREATE TYPE conversion_disposition AS ENUM (
  'MATCHED', 'SKIPPED_LIVE', 'SKIPPED_UNAVAILABLE', 'SKIPPED_ODDS_CHANGED'
);

CREATE TABLE bookmakers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL,
  regions TEXT[] NOT NULL DEFAULT '{}',
  supports_source BOOLEAN NOT NULL DEFAULT TRUE,
  supports_target BOOLEAN NOT NULL DEFAULT TRUE,
  supports_merge BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  circuit_state VARCHAR(16) NOT NULL DEFAULT 'CLOSED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_source_only_no_merge
    CHECK (supports_target = TRUE OR supports_merge = FALSE)
);

CREATE TABLE teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sport_id UUID NOT NULL REFERENCES sports(id),
  canonical_name VARCHAR(160) NOT NULL,
  country_code CHAR(2),
  squad_category VARCHAR(24) NOT NULL DEFAULT 'SENIOR', -- guards U21/WOMEN/RESERVES
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_teams_name_trgm ON teams USING gin (lower(canonical_name) gin_trgm_ops);

CREATE TABLE conversion_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  idempotency_key VARCHAR(128) NOT NULL UNIQUE,
  source_bookmaker_id UUID NOT NULL REFERENCES bookmakers(id),
  target_bookmaker_id UUID NOT NULL REFERENCES bookmakers(id),
  input_code VARCHAR(64) NOT NULL,
  output_code VARCHAR(64),
  odds_variance_tolerance NUMERIC(5,2) NOT NULL DEFAULT 5.00,
  status VARCHAR(20) NOT NULL DEFAULT 'QUEUED',
  latency_ms INTEGER,
  is_anonymized_public BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- See /Betbrige/database/schema/postgresql_schema.sql for all 27 tables,
-- composite indexes, trigram aliases, safe_bet_slips (6 tiers), OCR,
-- bankroll_entries, webhook_deliveries, rate_limit_events & audit_logs.`;
