-- =============================================================================
-- BetBridge Production Relational Database Schema (PostgreSQL 16+)
-- Location: /Betbrige/database/schema/postgresql_schema.sql
-- Stack: Laravel 11 + PostgreSQL (pg_trgm, pgcrypto, optional pgvector) + Redis + S3
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
-- Uncomment when pgvector is installed on your PostgreSQL host:
-- CREATE EXTENSION IF NOT EXISTS vector;

-- -----------------------------------------------------------------------------
-- 1. ENUM TYPES
-- -----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('USER', 'MODERATOR', 'ADMIN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE plan_tier AS ENUM ('FREE', 'WEEKLY', 'PRO');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE subscription_status AS ENUM ('ACTIVE', 'TRIALING', 'PAST_DUE', 'CANCELLED', 'EXPIRED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE event_status AS ENUM ('PRE_MATCH', 'LIVE', 'FINISHED', 'CANCELLED', 'POSTPONED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE squad_category AS ENUM ('SENIOR', 'U23', 'U21', 'U19', 'RESERVE', 'WOMEN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE job_status AS ENUM ('QUEUED', 'PROCESSING', 'COMPLETED', 'PARTIAL', 'FAILED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE conversion_disposition AS ENUM (
    'MATCHED',
    'SKIPPED_LIVE',
    'SKIPPED_UNAVAILABLE',
    'SKIPPED_ODDS_CHANGED',
    'SKIPPED_AMBIGUOUS_MATCH'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE ocr_status AS ENUM ('UPLOADED', 'PROCESSING', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'FAILED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE safe_bet_tier_code AS ENUM ('SAFE_2', 'SAFE_5', 'SAFE_10', 'SAFE_20', 'SAFE_50', 'SAFE_100_PLUS');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE bankroll_result AS ENUM ('PENDING', 'WON', 'LOST', 'VOID', 'CASHED_OUT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE circuit_state AS ENUM ('CLOSED', 'HALF_OPEN', 'OPEN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE webhook_delivery_status AS ENUM ('PENDING', 'DELIVERED', 'RETRYING', 'FAILED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- -----------------------------------------------------------------------------
-- 2. USERS, SUBSCRIPTIONS, USAGE QUOTAS & API KEYS
-- -----------------------------------------------------------------------------
CREATE TABLE users (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email             VARCHAR(255) NOT NULL UNIQUE,
  password_hash     VARCHAR(255) NOT NULL,
  display_name      VARCHAR(120) NOT NULL,
  role              user_role NOT NULL DEFAULT 'USER',
  region_code       VARCHAR(8) NOT NULL DEFAULT 'NG' CHECK (region_code IN ('NG', 'GH', 'KE', 'INT')),
  preferred_currency CHAR(3) NOT NULL DEFAULT 'NGN' CHECK (preferred_currency IN ('NGN', 'GHS', 'KES', 'USD')),
  telegram_user_id  BIGINT UNIQUE,
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  email_verified_at TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_role_active ON users (role, is_active);
CREATE INDEX idx_users_region ON users (region_code);

CREATE TABLE subscriptions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan                plan_tier NOT NULL DEFAULT 'FREE',
  status              subscription_status NOT NULL DEFAULT 'ACTIVE',
  provider            VARCHAR(40) NOT NULL DEFAULT 'INTERNAL', -- e.g. PAYSTACK, FLUTTERWAVE, STRIPE, INTERNAL
  provider_ref        VARCHAR(128),
  daily_conv_limit    INTEGER NOT NULL CHECK (daily_conv_limit >= 0),
  monthly_conv_limit  INTEGER NOT NULL CHECK (monthly_conv_limit >= daily_conv_limit),
  current_period_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  current_period_end  TIMESTAMPTZ,
  cancelled_at        TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_subscriptions_one_active_per_user
  ON subscriptions (user_id)
  WHERE status IN ('ACTIVE', 'TRIALING');

CREATE TABLE usage_quotas (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  period_month        CHAR(7) NOT NULL, -- Format: YYYY-MM
  period_day          DATE NOT NULL DEFAULT CURRENT_DATE,
  daily_used          INTEGER NOT NULL DEFAULT 0 CHECK (daily_used >= 0),
  monthly_used        INTEGER NOT NULL DEFAULT 0 CHECK (monthly_used >= 0),
  daily_reserved      INTEGER NOT NULL DEFAULT 0 CHECK (daily_reserved >= 0),
  monthly_reserved    INTEGER NOT NULL DEFAULT 0 CHECK (monthly_reserved >= 0),
  ocr_daily_used      INTEGER NOT NULL DEFAULT 0 CHECK (ocr_daily_used >= 0),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_usage_quotas_user_day UNIQUE (user_id, period_day),
  CONSTRAINT chk_quota_day_matches_month CHECK (to_char(period_day, 'YYYY-MM') = period_month)
);

CREATE INDEX idx_usage_quotas_user_month ON usage_quotas (user_id, period_month);

CREATE TABLE api_keys (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name            VARCHAR(80) NOT NULL,
  key_prefix      VARCHAR(20) NOT NULL,          -- e.g. bb_live_9f2a
  key_hash        CHAR(64) NOT NULL UNIQUE,      -- SHA-256 hex digest (raw secret never stored)
  scopes          TEXT[] NOT NULL DEFAULT ARRAY['convert:read', 'convert:write'],
  rate_limit_rpm  INTEGER NOT NULL DEFAULT 60 CHECK (rate_limit_rpm > 0),
  last_used_at    TIMESTAMPTZ,
  expires_at      TIMESTAMPTZ,
  revoked_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_api_keys_user_active ON api_keys (user_id) WHERE revoked_at IS NULL;

-- -----------------------------------------------------------------------------
-- 3. BOOKMAKERS, MARKETS & ALIASES
-- -----------------------------------------------------------------------------
CREATE TABLE bookmakers (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code              VARCHAR(32) NOT NULL UNIQUE,
  name              VARCHAR(80) NOT NULL,
  short_code        VARCHAR(6) NOT NULL,
  regions           TEXT[] NOT NULL DEFAULT '{}',
  base_url          TEXT,
  supports_source   BOOLEAN NOT NULL DEFAULT TRUE,
  supports_target   BOOLEAN NOT NULL DEFAULT TRUE,
  supports_merge    BOOLEAN NOT NULL DEFAULT TRUE,
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  circuit_state     circuit_state NOT NULL DEFAULT 'CLOSED',
  circuit_opened_at TIMESTAMPTZ,
  rate_limit_rpm    INTEGER NOT NULL DEFAULT 120 CHECK (rate_limit_rpm > 0),
  code_min_len      SMALLINT NOT NULL DEFAULT 4,
  code_max_len      SMALLINT NOT NULL DEFAULT 16,
  market_coverage   NUMERIC(4,3) NOT NULL DEFAULT 0.900 CHECK (market_coverage BETWEEN 0 AND 1),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_source_only_cannot_merge
    CHECK (supports_target = TRUE OR supports_merge = FALSE)
);

CREATE INDEX idx_bookmakers_active_caps ON bookmakers (is_active, supports_source, supports_target);

CREATE TABLE sports (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        VARCHAR(32) NOT NULL UNIQUE, -- FOOTBALL, BASKETBALL, TENNIS
  name        VARCHAR(80) NOT NULL,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE markets (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sport_id          UUID NOT NULL REFERENCES sports(id) ON DELETE RESTRICT,
  canonical_code    VARCHAR(48) NOT NULL UNIQUE, -- e.g. 1X2, OU_2_5, BTTS, AH, DC, 1UP_2UP
  display_name      VARCHAR(120) NOT NULL,
  outcome_schema    JSONB NOT NULL DEFAULT '[]'::jsonb, -- allowed outcome tokens
  conflict_group    VARCHAR(48), -- e.g. FULL_TIME_RESULT for merge conflict checks
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE bookmaker_market_aliases (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bookmaker_id    UUID NOT NULL REFERENCES bookmakers(id) ON DELETE CASCADE,
  market_id       UUID NOT NULL REFERENCES markets(id) ON DELETE CASCADE,
  external_label  VARCHAR(120) NOT NULL, -- e.g. "GG/NG" -> BTTS
  outcome_map     JSONB NOT NULL DEFAULT '{}'::jsonb, -- {"GG": "YES", "NG": "NO"}
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_bm_market_alias UNIQUE (bookmaker_id, external_label)
);

CREATE INDEX idx_bm_market_aliases_trgm ON bookmaker_market_aliases USING gin (lower(external_label) gin_trgm_ops);

-- -----------------------------------------------------------------------------
-- 4. ENTITIES, TRANSLATIONS & FUZZY MATCHING
-- -----------------------------------------------------------------------------
CREATE TABLE leagues (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sport_id        UUID NOT NULL REFERENCES sports(id) ON DELETE RESTRICT,
  canonical_name  VARCHAR(160) NOT NULL,
  country_code    CHAR(2),
  tier_rank       SMALLINT NOT NULL DEFAULT 3,
  is_youth        BOOLEAN NOT NULL DEFAULT FALSE,
  is_women        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_leagues_name_trgm ON leagues USING gin (lower(canonical_name) gin_trgm_ops);

CREATE TABLE league_aliases (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id     UUID NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  bookmaker_id  UUID REFERENCES bookmakers(id) ON DELETE SET NULL,
  alias_name    VARCHAR(180) NOT NULL,
  normalized    VARCHAR(180) NOT NULL,
  CONSTRAINT uq_league_alias UNIQUE (league_id, normalized)
);

CREATE INDEX idx_league_aliases_trgm ON league_aliases USING gin (normalized gin_trgm_ops);

CREATE TABLE teams (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sport_id        UUID NOT NULL REFERENCES sports(id) ON DELETE RESTRICT,
  canonical_name  VARCHAR(160) NOT NULL,
  normalized_name VARCHAR(160) NOT NULL,
  country_code    CHAR(2),
  squad_category  squad_category NOT NULL DEFAULT 'SENIOR',
  -- Optional pgvector embedding for semantic matching:
  -- name_embedding VECTOR(384),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_teams_normalized_squad UNIQUE (sport_id, normalized_name, squad_category)
);

CREATE INDEX idx_teams_name_trgm ON teams USING gin (normalized_name gin_trgm_ops);
CREATE INDEX idx_teams_squad ON teams (sport_id, squad_category);

CREATE TABLE team_aliases (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id       UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  bookmaker_id  UUID REFERENCES bookmakers(id) ON DELETE SET NULL,
  alias_name    VARCHAR(180) NOT NULL,
  normalized    VARCHAR(180) NOT NULL,
  lang_code     VARCHAR(10) NOT NULL DEFAULT 'en',
  CONSTRAINT uq_team_alias UNIQUE (team_id, normalized)
);

CREATE INDEX idx_team_aliases_trgm ON team_aliases USING gin (normalized gin_trgm_ops);

CREATE TABLE events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sport_id        UUID NOT NULL REFERENCES sports(id) ON DELETE RESTRICT,
  league_id       UUID NOT NULL REFERENCES leagues(id) ON DELETE RESTRICT,
  home_team_id    UUID NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
  away_team_id    UUID NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
  kickoff_at      TIMESTAMPTZ NOT NULL,
  status          event_status NOT NULL DEFAULT 'PRE_MATCH',
  external_refs   JSONB NOT NULL DEFAULT '{}'::jsonb, -- {"sportybet":"sr:match:123"}
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_distinct_teams CHECK (home_team_id <> away_team_id)
);

CREATE INDEX idx_events_kickoff_status ON events (status, kickoff_at);
CREATE INDEX idx_events_matchup_time ON events (home_team_id, away_team_id, kickoff_at);

-- -----------------------------------------------------------------------------
-- 5. CONVERSION & MERGING CORE
-- -----------------------------------------------------------------------------
CREATE TABLE conversion_jobs (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 UUID REFERENCES users(id) ON DELETE SET NULL,
  api_key_id              UUID REFERENCES api_keys(id) ON DELETE SET NULL,
  idempotency_key         VARCHAR(128) NOT NULL UNIQUE,
  source_bookmaker_id     UUID NOT NULL REFERENCES bookmakers(id),
  target_bookmaker_id     UUID NOT NULL REFERENCES bookmakers(id),
  input_code              VARCHAR(64) NOT NULL,
  output_code             VARCHAR(64),
  odds_variance_tolerance NUMERIC(5,2) NOT NULL DEFAULT 5.00 CHECK (odds_variance_tolerance BETWEEN 0 AND 100),
  prematch_buffer_seconds INTEGER NOT NULL DEFAULT 120 CHECK (prematch_buffer_seconds >= 0),
  source_total_odds       NUMERIC(14,4),
  target_total_odds       NUMERIC(14,4),
  matched_count           INTEGER NOT NULL DEFAULT 0,
  skipped_count           INTEGER NOT NULL DEFAULT 0,
  status                  job_status NOT NULL DEFAULT 'QUEUED',
  error_code              VARCHAR(64),
  error_message           TEXT,
  latency_ms              INTEGER,
  channel                 VARCHAR(20) NOT NULL DEFAULT 'WEB' CHECK (channel IN ('WEB', 'API', 'TELEGRAM', 'OCR')),
  quota_reserved          BOOLEAN NOT NULL DEFAULT FALSE,
  quota_refunded          BOOLEAN NOT NULL DEFAULT FALSE,
  is_anonymized_public    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at            TIMESTAMPTZ,
  CONSTRAINT chk_diff_bookmakers CHECK (source_bookmaker_id <> target_bookmaker_id)
);

CREATE INDEX idx_conv_jobs_user_created ON conversion_jobs (user_id, created_at DESC);
CREATE INDEX idx_conv_jobs_public_feed ON conversion_jobs (created_at DESC) WHERE is_anonymized_public = TRUE AND status IN ('COMPLETED', 'PARTIAL');
CREATE INDEX idx_conv_jobs_status_queue ON conversion_jobs (status, created_at) WHERE status IN ('QUEUED', 'PROCESSING');

CREATE TABLE conversion_items (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversion_job_id UUID NOT NULL REFERENCES conversion_jobs(id) ON DELETE CASCADE,
  event_id          UUID REFERENCES events(id) ON DELETE SET NULL,
  market_id         UUID REFERENCES markets(id) ON DELETE SET NULL,
  raw_event_label   VARCHAR(240) NOT NULL,
  raw_market_label  VARCHAR(160) NOT NULL,
  selection_code    VARCHAR(64) NOT NULL,
  source_odds       NUMERIC(10,3) NOT NULL CHECK (source_odds > 1.000),
  target_odds       NUMERIC(10,3) CHECK (target_odds IS NULL OR target_odds > 1.000),
  match_confidence  NUMERIC(4,3) NOT NULL DEFAULT 0.000 CHECK (match_confidence BETWEEN 0 AND 1),
  disposition       conversion_disposition NOT NULL,
  skip_reason       TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_conv_items_job ON conversion_items (conversion_job_id);
CREATE INDEX idx_conv_items_disposition ON conversion_items (disposition);

CREATE TABLE merge_jobs (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID REFERENCES users(id) ON DELETE SET NULL,
  idempotency_key     VARCHAR(128) NOT NULL UNIQUE,
  bookmaker_id        UUID NOT NULL REFERENCES bookmakers(id),
  merged_code         VARCHAR(64),
  deduplicated_count  INTEGER NOT NULL DEFAULT 0,
  conflicts_detected  INTEGER NOT NULL DEFAULT 0,
  unique_count        INTEGER NOT NULL DEFAULT 0,
  total_odds          NUMERIC(14,4),
  conflict_strategy   VARCHAR(24) NOT NULL DEFAULT 'KEEP_HIGHEST_ODDS'
                        CHECK (conflict_strategy IN ('REJECT', 'KEEP_FIRST', 'KEEP_HIGHEST_ODDS')),
  status              job_status NOT NULL DEFAULT 'QUEUED',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at        TIMESTAMPTZ
);

CREATE INDEX idx_merge_jobs_user ON merge_jobs (user_id, created_at DESC);

CREATE TABLE merge_job_sources (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merge_job_id    UUID NOT NULL REFERENCES merge_jobs(id) ON DELETE CASCADE,
  bookmaker_id    UUID NOT NULL REFERENCES bookmakers(id),
  source_code     VARCHAR(64) NOT NULL,
  selections_raw  JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_merge_job_source_code UNIQUE (merge_job_id, source_code)
);

-- Enforce same-bookmaker merge constraint and source-only target guard via triggers
CREATE OR REPLACE FUNCTION fn_enforce_conversion_bookmakers()
RETURNS TRIGGER AS $$
DECLARE
  v_src_ok BOOLEAN;
  v_tgt_ok BOOLEAN;
BEGIN
  SELECT supports_source AND is_active INTO v_src_ok FROM bookmakers WHERE id = NEW.source_bookmaker_id;
  SELECT supports_target AND is_active INTO v_tgt_ok FROM bookmakers WHERE id = NEW.target_bookmaker_id;
  IF COALESCE(v_src_ok, FALSE) = FALSE THEN
    RAISE EXCEPTION 'Source bookmaker is inactive or does not support source extraction';
  END IF;
  IF COALESCE(v_tgt_ok, FALSE) = FALSE THEN
    RAISE EXCEPTION 'Target bookmaker is inactive or source-only (supports_target = false)';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_enforce_conversion_bookmakers
  BEFORE INSERT OR UPDATE OF source_bookmaker_id, target_bookmaker_id ON conversion_jobs
  FOR EACH ROW EXECUTE FUNCTION fn_enforce_conversion_bookmakers();

CREATE OR REPLACE FUNCTION fn_enforce_same_bookmaker_merge()
RETURNS TRIGGER AS $$
DECLARE
  v_parent_bm UUID;
  v_can_merge BOOLEAN;
BEGIN
  SELECT bookmaker_id INTO v_parent_bm FROM merge_jobs WHERE id = NEW.merge_job_id;
  IF NEW.bookmaker_id <> v_parent_bm THEN
    RAISE EXCEPTION 'All merge_job_sources must share the same bookmaker_id as merge_jobs';
  END IF;
  SELECT supports_merge AND is_active INTO v_can_merge FROM bookmakers WHERE id = v_parent_bm;
  IF COALESCE(v_can_merge, FALSE) = FALSE THEN
    RAISE EXCEPTION 'Bookmaker does not support merge operations';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_enforce_same_bookmaker_merge
  BEFORE INSERT OR UPDATE ON merge_job_sources
  FOR EACH ROW EXECUTE FUNCTION fn_enforce_same_bookmaker_merge();

-- -----------------------------------------------------------------------------
-- 6. OCR INTAKE
-- -----------------------------------------------------------------------------
CREATE TABLE ocr_extractions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID REFERENCES users(id) ON DELETE SET NULL,
  storage_key         VARCHAR(512) NOT NULL, -- private S3 object key (never public URL)
  mime_type           VARCHAR(64) NOT NULL,
  file_size_bytes     INTEGER NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 10485760),
  target_bookmaker_id UUID REFERENCES bookmakers(id),
  conversion_job_id   UUID REFERENCES conversion_jobs(id) ON DELETE SET NULL,
  status              ocr_status NOT NULL DEFAULT 'UPLOADED',
  raw_text            TEXT,
  parsed_selections   JSONB NOT NULL DEFAULT '[]'::jsonb,
  confidence          NUMERIC(4,3) CHECK (confidence IS NULL OR confidence BETWEEN 0 AND 1),
  reviewed_by         UUID REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at         TIMESTAMPTZ,
  expires_at          TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ocr_status_created ON ocr_extractions (status, created_at DESC);

-- -----------------------------------------------------------------------------
-- 7. INTELLIGENCE: SAFE BETS (6 TIERS), PREDICTIONS, ODDS & ARBITRAGE
-- -----------------------------------------------------------------------------
CREATE TABLE safe_bet_slips (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tier              safe_bet_tier_code NOT NULL,
  title             VARCHAR(60) NOT NULL,
  min_confidence    NUMERIC(5,2) NOT NULL CHECK (min_confidence BETWEEN 1 AND 99),
  required_plan     plan_tier NOT NULL DEFAULT 'FREE',
  bookmaker_id      UUID NOT NULL REFERENCES bookmakers(id),
  booking_code      VARCHAR(64) NOT NULL,
  total_odds        NUMERIC(12,3) NOT NULL CHECK (total_odds > 1.0),
  valid_for_date    DATE NOT NULL DEFAULT CURRENT_DATE,
  is_published      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_safe_bet_tier_date UNIQUE (tier, valid_for_date)
);

CREATE TABLE safe_bet_selections (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  safe_bet_slip_id  UUID NOT NULL REFERENCES safe_bet_slips(id) ON DELETE CASCADE,
  event_id          UUID NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
  market_id         UUID NOT NULL REFERENCES markets(id) ON DELETE RESTRICT,
  pick_label        VARCHAR(120) NOT NULL,
  odds              NUMERIC(10,3) NOT NULL CHECK (odds > 1.000),
  confidence        NUMERIC(5,2) NOT NULL CHECK (confidence BETWEEN 1 AND 99),
  sort_order        SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE predictions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id          UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  market_id         UUID NOT NULL REFERENCES markets(id) ON DELETE RESTRICT,
  pick_label        VARCHAR(120) NOT NULL,
  implied_odds      NUMERIC(10,3) NOT NULL CHECK (implied_odds > 1.000),
  confidence        NUMERIC(5,2) NOT NULL CHECK (confidence BETWEEN 1 AND 99),
  xg_home           NUMERIC(4,2),
  xg_away           NUMERIC(4,2),
  rationale         TEXT NOT NULL,
  model_version     VARCHAR(40) NOT NULL DEFAULT 'v1.0',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_prediction_event_market UNIQUE (event_id, market_id, model_version)
);

CREATE INDEX idx_predictions_confidence ON predictions (confidence DESC, created_at DESC);

CREATE TABLE odds_snapshots (
  id              BIGSERIAL PRIMARY KEY,
  event_id        UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  bookmaker_id    UUID NOT NULL REFERENCES bookmakers(id) ON DELETE CASCADE,
  market_id       UUID NOT NULL REFERENCES markets(id) ON DELETE CASCADE,
  selection_code  VARCHAR(64) NOT NULL,
  odds            NUMERIC(10,3) NOT NULL CHECK (odds > 1.000),
  captured_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_odds_snap_lookup ON odds_snapshots (event_id, market_id, bookmaker_id, captured_at DESC);

CREATE TABLE arbitrage_opportunities (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id          UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  market_id         UUID NOT NULL REFERENCES markets(id) ON DELETE CASCADE,
  leg_a_bookmaker_id UUID NOT NULL REFERENCES bookmakers(id),
  leg_a_outcome     VARCHAR(80) NOT NULL,
  leg_a_odds        NUMERIC(10,3) NOT NULL CHECK (leg_a_odds > 1.000),
  leg_b_bookmaker_id UUID NOT NULL REFERENCES bookmakers(id),
  leg_b_outcome     VARCHAR(80) NOT NULL,
  leg_b_odds        NUMERIC(10,3) NOT NULL CHECK (leg_b_odds > 1.000),
  margin_pct        NUMERIC(6,3) NOT NULL, -- positive means guaranteed edge
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  detected_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at        TIMESTAMPTZ
);

CREATE INDEX idx_arb_active_margin ON arbitrage_opportunities (is_active, margin_pct DESC) WHERE is_active = TRUE;

-- -----------------------------------------------------------------------------
-- 8. USER BANKROLL
-- -----------------------------------------------------------------------------
CREATE TABLE bankroll_entries (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  conversion_job_id UUID REFERENCES conversion_jobs(id) ON DELETE SET NULL,
  bookmaker_id      UUID REFERENCES bookmakers(id) ON DELETE SET NULL,
  title             VARCHAR(160) NOT NULL,
  currency          CHAR(3) NOT NULL DEFAULT 'NGN',
  stake             NUMERIC(14,2) NOT NULL CHECK (stake > 0),
  odds              NUMERIC(10,3) NOT NULL CHECK (odds > 1.000),
  result            bankroll_result NOT NULL DEFAULT 'PENDING',
  profit_loss       NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  placed_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  settled_at        TIMESTAMPTZ,
  notes             TEXT
);

CREATE INDEX idx_bankroll_user_placed ON bankroll_entries (user_id, placed_at DESC);

-- -----------------------------------------------------------------------------
-- 9. AUDIT, WEBHOOKS & COMPLIANCE
-- -----------------------------------------------------------------------------
CREATE TABLE webhook_deliveries (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES users(id) ON DELETE SET NULL,
  endpoint_url  TEXT NOT NULL,
  event_type    VARCHAR(80) NOT NULL,
  payload       JSONB NOT NULL,
  signature_hex CHAR(64) NOT NULL, -- HMAC-SHA256
  http_status   SMALLINT,
  attempts      SMALLINT NOT NULL DEFAULT 0,
  status        webhook_delivery_status NOT NULL DEFAULT 'PENDING',
  latency_ms    INTEGER,
  next_retry_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_webhook_status_retry ON webhook_deliveries (status, next_retry_at) WHERE status IN ('PENDING', 'RETRYING');

CREATE TABLE rate_limit_events (
  id            BIGSERIAL PRIMARY KEY,
  subject_key   VARCHAR(160) NOT NULL, -- e.g. ip:102.x.x.x or key:bb_live_xxx
  scope         VARCHAR(120) NOT NULL,
  window_sec    INTEGER NOT NULL,
  limit_value   INTEGER NOT NULL,
  observed      INTEGER NOT NULL,
  action_taken  VARCHAR(32) NOT NULL DEFAULT 'THROTTLED_429',
  occurred_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_rate_limit_subject_time ON rate_limit_events (subject_key, occurred_at DESC);

CREATE TABLE audit_logs (
  id            BIGSERIAL PRIMARY KEY,
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  actor_label   VARCHAR(120) NOT NULL,
  action        VARCHAR(80) NOT NULL,
  resource_type VARCHAR(60) NOT NULL,
  resource_id   VARCHAR(120) NOT NULL,
  ip_address    INET,
  metadata      JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_resource_time ON audit_logs (resource_type, resource_id, created_at DESC);
