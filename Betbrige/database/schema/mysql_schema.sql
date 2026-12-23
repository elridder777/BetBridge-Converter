-- =============================================================================
-- swapmyslip (formerly BetBridge) Production Relational Database Schema (MySQL 8.0+)
-- Location: /Betbrige/database/schema/mysql_schema.sql
-- Stack: Laravel 11 + MySQL 8.0 (InnoDB, utf8mb4, FULLTEXT) + Redis 7 + S3
-- =============================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';
SET FOREIGN_KEY_CHECKS = 0;

-- -----------------------------------------------------------------------------
-- 1. USERS, SUBSCRIPTIONS, USAGE QUOTAS & API KEYS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id                 CHAR(36) NOT NULL,
  email              VARCHAR(255) NOT NULL,
  password_hash      VARCHAR(255) NOT NULL,
  display_name       VARCHAR(120) NOT NULL,
  role               ENUM('USER', 'MODERATOR', 'ADMIN') NOT NULL DEFAULT 'USER',
  region_code        ENUM('NG', 'GH', 'KE', 'INT') NOT NULL DEFAULT 'NG',
  preferred_currency ENUM('NGN', 'GHS', 'KES', 'USD') NOT NULL DEFAULT 'NGN',
  telegram_user_id   BIGINT NULL,
  is_active          TINYINT(1) NOT NULL DEFAULT 1,
  email_verified_at  DATETIME(3) NULL,
  created_at         DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at         DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_telegram (telegram_user_id),
  KEY idx_users_role_active (role, is_active),
  KEY idx_users_region (region_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subscriptions (
  id                   CHAR(36) NOT NULL,
  user_id              CHAR(36) NOT NULL,
  plan                 ENUM('FREE', 'WEEKLY', 'PRO') NOT NULL DEFAULT 'FREE',
  status               ENUM('ACTIVE', 'TRIALING', 'PAST_DUE', 'CANCELLED', 'EXPIRED') NOT NULL DEFAULT 'ACTIVE',
  active_slot          TINYINT GENERATED ALWAYS AS (CASE WHEN status IN ('ACTIVE', 'TRIALING') THEN 1 ELSE NULL END) STORED,
  provider             VARCHAR(40) NOT NULL DEFAULT 'INTERNAL',
  provider_ref         VARCHAR(128) NULL,
  daily_conv_limit     INT NOT NULL,
  monthly_conv_limit   INT NOT NULL,
  current_period_start DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  current_period_end   DATETIME(3) NULL,
  cancelled_at         DATETIME(3) NULL,
  created_at           DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at           DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_subscriptions_one_active_per_user (user_id, active_slot),
  CONSTRAINT fk_subscriptions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT chk_sub_limits CHECK (daily_conv_limit >= 0 AND monthly_conv_limit >= daily_conv_limit)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS usage_quotas (
  id               CHAR(36) NOT NULL,
  user_id          CHAR(36) NOT NULL,
  period_month     CHAR(7) NOT NULL, -- Format: YYYY-MM
  period_day       DATE NOT NULL,
  daily_used       INT NOT NULL DEFAULT 0,
  monthly_used     INT NOT NULL DEFAULT 0,
  daily_reserved   INT NOT NULL DEFAULT 0,
  monthly_reserved INT NOT NULL DEFAULT 0,
  ocr_daily_used   INT NOT NULL DEFAULT 0,
  updated_at       DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_usage_quotas_user_day (user_id, period_day),
  KEY idx_usage_quotas_user_month (user_id, period_month),
  CONSTRAINT fk_usage_quotas_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT chk_quota_non_negative CHECK (
    daily_used >= 0 AND monthly_used >= 0 AND daily_reserved >= 0 AND monthly_reserved >= 0 AND ocr_daily_used >= 0
  ),
  CONSTRAINT chk_quota_day_matches_month CHECK (DATE_FORMAT(period_day, '%Y-%m') = period_month)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS api_keys (
  id             CHAR(36) NOT NULL,
  user_id        CHAR(36) NOT NULL,
  name           VARCHAR(80) NOT NULL,
  key_prefix     VARCHAR(20) NOT NULL,
  key_hash       CHAR(64) NOT NULL, -- SHA-256 hex digest (raw secret never stored)
  scopes         JSON NOT NULL,
  rate_limit_rpm INT NOT NULL DEFAULT 60,
  last_used_at   DATETIME(3) NULL,
  expires_at     DATETIME(3) NULL,
  revoked_at     DATETIME(3) NULL,
  created_at     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_api_keys_hash (key_hash),
  KEY idx_api_keys_user_revoked (user_id, revoked_at),
  CONSTRAINT fk_api_keys_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT chk_api_keys_rpm CHECK (rate_limit_rpm > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 2. BOOKMAKERS, SPORTS, MARKETS & ALIASES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bookmakers (
  id                CHAR(36) NOT NULL,
  code              VARCHAR(32) NOT NULL,
  name              VARCHAR(80) NOT NULL,
  short_code        VARCHAR(6) NOT NULL,
  regions           JSON NOT NULL, -- e.g. ["NG","GH","KE"]
  base_url          TEXT NULL,
  supports_source   TINYINT(1) NOT NULL DEFAULT 1,
  supports_target   TINYINT(1) NOT NULL DEFAULT 1,
  supports_merge    TINYINT(1) NOT NULL DEFAULT 1,
  is_active         TINYINT(1) NOT NULL DEFAULT 1,
  circuit_state     ENUM('CLOSED', 'HALF_OPEN', 'OPEN') NOT NULL DEFAULT 'CLOSED',
  circuit_opened_at DATETIME(3) NULL,
  rate_limit_rpm    INT NOT NULL DEFAULT 120,
  code_min_len      SMALLINT NOT NULL DEFAULT 4,
  code_max_len      SMALLINT NOT NULL DEFAULT 16,
  market_coverage   DECIMAL(4,3) NOT NULL DEFAULT 0.900,
  affiliate_code    VARCHAR(64) NULL,
  referral_url      VARCHAR(512) NULL,
  affiliate_enabled TINYINT(1) NOT NULL DEFAULT 0,
  affiliate_clicks  BIGINT UNSIGNED NOT NULL DEFAULT 0,
  created_at        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_bookmakers_code (code),
  KEY idx_bookmakers_active_caps (is_active, supports_source, supports_target),
  CONSTRAINT chk_source_only_cannot_merge CHECK (supports_target = 1 OR supports_merge = 0),
  CONSTRAINT chk_bookmakers_rpm CHECK (rate_limit_rpm > 0),
  CONSTRAINT chk_bookmakers_coverage CHECK (market_coverage BETWEEN 0 AND 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sports (
  id        CHAR(36) NOT NULL,
  code      VARCHAR(32) NOT NULL,
  name      VARCHAR(80) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sports_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS markets (
  id             CHAR(36) NOT NULL,
  sport_id       CHAR(36) NOT NULL,
  canonical_code VARCHAR(48) NOT NULL, -- 1X2, OU_2_5, BTTS, AH, DC, 1UP_2UP
  display_name   VARCHAR(120) NOT NULL,
  outcome_schema JSON NOT NULL,
  conflict_group VARCHAR(48) NULL,
  is_active      TINYINT(1) NOT NULL DEFAULT 1,
  created_at     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_markets_code (canonical_code),
  CONSTRAINT fk_markets_sport FOREIGN KEY (sport_id) REFERENCES sports(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bookmaker_market_aliases (
  id             CHAR(36) NOT NULL,
  bookmaker_id   CHAR(36) NOT NULL,
  market_id      CHAR(36) NOT NULL,
  external_label VARCHAR(120) NOT NULL, -- e.g. "GG/NG" -> BTTS
  outcome_map    JSON NOT NULL,
  is_active      TINYINT(1) NOT NULL DEFAULT 1,
  created_at     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_bm_market_alias (bookmaker_id, external_label),
  FULLTEXT KEY ftx_bm_market_alias_label (external_label),
  CONSTRAINT fk_bma_bookmaker FOREIGN KEY (bookmaker_id) REFERENCES bookmakers(id) ON DELETE CASCADE,
  CONSTRAINT fk_bma_market FOREIGN KEY (market_id) REFERENCES markets(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 3. ENTITIES, TRANSLATIONS & FUZZY MATCHING (FULLTEXT + NORMALIZED ALIASES)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS leagues (
  id             CHAR(36) NOT NULL,
  sport_id       CHAR(36) NOT NULL,
  canonical_name VARCHAR(160) NOT NULL,
  country_code   CHAR(2) NULL,
  tier_rank      SMALLINT NOT NULL DEFAULT 3,
  is_youth       TINYINT(1) NOT NULL DEFAULT 0,
  is_women       TINYINT(1) NOT NULL DEFAULT 0,
  created_at     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  FULLTEXT KEY ftx_leagues_name (canonical_name),
  CONSTRAINT fk_leagues_sport FOREIGN KEY (sport_id) REFERENCES sports(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS league_aliases (
  id           CHAR(36) NOT NULL,
  league_id    CHAR(36) NOT NULL,
  bookmaker_id CHAR(36) NULL,
  alias_name   VARCHAR(180) NOT NULL,
  normalized   VARCHAR(180) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_league_alias (league_id, normalized),
  FULLTEXT KEY ftx_league_aliases_norm (normalized),
  CONSTRAINT fk_la_league FOREIGN KEY (league_id) REFERENCES leagues(id) ON DELETE CASCADE,
  CONSTRAINT fk_la_bookmaker FOREIGN KEY (bookmaker_id) REFERENCES bookmakers(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS teams (
  id              CHAR(36) NOT NULL,
  sport_id        CHAR(36) NOT NULL,
  canonical_name  VARCHAR(160) NOT NULL,
  normalized_name VARCHAR(160) NOT NULL,
  country_code    CHAR(2) NULL,
  squad_category  ENUM('SENIOR', 'U23', 'U21', 'U19', 'RESERVE', 'WOMEN') NOT NULL DEFAULT 'SENIOR',
  created_at      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_teams_normalized_squad (sport_id, normalized_name, squad_category),
  KEY idx_teams_squad (sport_id, squad_category),
  FULLTEXT KEY ftx_teams_norm_name (normalized_name),
  CONSTRAINT fk_teams_sport FOREIGN KEY (sport_id) REFERENCES sports(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS team_aliases (
  id           CHAR(36) NOT NULL,
  team_id      CHAR(36) NOT NULL,
  bookmaker_id CHAR(36) NULL,
  alias_name   VARCHAR(180) NOT NULL,
  normalized   VARCHAR(180) NOT NULL,
  lang_code    VARCHAR(10) NOT NULL DEFAULT 'en',
  PRIMARY KEY (id),
  UNIQUE KEY uq_team_alias (team_id, normalized),
  FULLTEXT KEY ftx_team_aliases_norm (normalized),
  CONSTRAINT fk_ta_team FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
  CONSTRAINT fk_ta_bookmaker FOREIGN KEY (bookmaker_id) REFERENCES bookmakers(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS events (
  id            CHAR(36) NOT NULL,
  sport_id      CHAR(36) NOT NULL,
  league_id     CHAR(36) NOT NULL,
  home_team_id  CHAR(36) NOT NULL,
  away_team_id  CHAR(36) NOT NULL,
  kickoff_at    DATETIME(3) NOT NULL,
  status        ENUM('PRE_MATCH', 'LIVE', 'FINISHED', 'CANCELLED', 'POSTPONED') NOT NULL DEFAULT 'PRE_MATCH',
  external_refs JSON NOT NULL,
  created_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_events_kickoff_status (status, kickoff_at),
  KEY idx_events_matchup_time (home_team_id, away_team_id, kickoff_at),
  CONSTRAINT fk_events_sport FOREIGN KEY (sport_id) REFERENCES sports(id) ON DELETE RESTRICT,
  CONSTRAINT fk_events_league FOREIGN KEY (league_id) REFERENCES leagues(id) ON DELETE RESTRICT,
  CONSTRAINT fk_events_home FOREIGN KEY (home_team_id) REFERENCES teams(id) ON DELETE RESTRICT,
  CONSTRAINT fk_events_away FOREIGN KEY (away_team_id) REFERENCES teams(id) ON DELETE RESTRICT,
  CONSTRAINT chk_distinct_teams CHECK (home_team_id <> away_team_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 4. CONVERSION & MERGING CORE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS conversion_jobs (
  id                      CHAR(36) NOT NULL,
  user_id                 CHAR(36) NULL,
  api_key_id              CHAR(36) NULL,
  idempotency_key         VARCHAR(128) NOT NULL,
  source_bookmaker_id     CHAR(36) NOT NULL,
  target_bookmaker_id     CHAR(36) NOT NULL,
  input_code              VARCHAR(64) NOT NULL,
  output_code             VARCHAR(64) NULL,
  odds_variance_tolerance DECIMAL(5,2) NOT NULL DEFAULT 5.00,
  prematch_buffer_seconds INT NOT NULL DEFAULT 120,
  source_total_odds       DECIMAL(14,4) NULL,
  target_total_odds       DECIMAL(14,4) NULL,
  matched_count           INT NOT NULL DEFAULT 0,
  skipped_count           INT NOT NULL DEFAULT 0,
  status                  ENUM('QUEUED', 'PROCESSING', 'COMPLETED', 'PARTIAL', 'FAILED') NOT NULL DEFAULT 'QUEUED',
  error_code              VARCHAR(64) NULL,
  error_message           TEXT NULL,
  latency_ms              INT NULL,
  channel                 ENUM('WEB', 'API', 'TELEGRAM', 'OCR') NOT NULL DEFAULT 'WEB',
  quota_reserved          TINYINT(1) NOT NULL DEFAULT 0,
  quota_refunded          TINYINT(1) NOT NULL DEFAULT 0,
  is_anonymized_public    TINYINT(1) NOT NULL DEFAULT 0,
  created_at              DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  completed_at            DATETIME(3) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_conv_jobs_idempotency (idempotency_key),
  KEY idx_conv_jobs_user_created (user_id, created_at),
  KEY idx_conv_jobs_public_feed (is_anonymized_public, status, created_at),
  KEY idx_conv_jobs_status_queue (status, created_at),
  CONSTRAINT fk_conv_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_conv_api_key FOREIGN KEY (api_key_id) REFERENCES api_keys(id) ON DELETE SET NULL,
  CONSTRAINT fk_conv_src_bm FOREIGN KEY (source_bookmaker_id) REFERENCES bookmakers(id),
  CONSTRAINT fk_conv_tgt_bm FOREIGN KEY (target_bookmaker_id) REFERENCES bookmakers(id),
  CONSTRAINT chk_diff_bookmakers CHECK (source_bookmaker_id <> target_bookmaker_id),
  CONSTRAINT chk_odds_tolerance CHECK (odds_variance_tolerance BETWEEN 0 AND 100),
  CONSTRAINT chk_prematch_buffer CHECK (prematch_buffer_seconds >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS conversion_items (
  id                CHAR(36) NOT NULL,
  conversion_job_id CHAR(36) NOT NULL,
  event_id          CHAR(36) NULL,
  market_id         CHAR(36) NULL,
  raw_event_label   VARCHAR(240) NOT NULL,
  raw_market_label  VARCHAR(160) NOT NULL,
  selection_code    VARCHAR(64) NOT NULL,
  source_odds       DECIMAL(10,3) NOT NULL,
  target_odds       DECIMAL(10,3) NULL,
  match_confidence  DECIMAL(4,3) NOT NULL DEFAULT 0.000,
  disposition       ENUM('MATCHED', 'SKIPPED_LIVE', 'SKIPPED_UNAVAILABLE', 'SKIPPED_ODDS_CHANGED', 'SKIPPED_AMBIGUOUS_MATCH') NOT NULL,
  skip_reason       TEXT NULL,
  created_at        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_conv_items_job (conversion_job_id),
  KEY idx_conv_items_disposition (disposition),
  CONSTRAINT fk_ci_job FOREIGN KEY (conversion_job_id) REFERENCES conversion_jobs(id) ON DELETE CASCADE,
  CONSTRAINT fk_ci_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL,
  CONSTRAINT fk_ci_market FOREIGN KEY (market_id) REFERENCES markets(id) ON DELETE SET NULL,
  CONSTRAINT chk_ci_source_odds CHECK (source_odds > 1.000),
  CONSTRAINT chk_ci_target_odds CHECK (target_odds IS NULL OR target_odds > 1.000),
  CONSTRAINT chk_ci_confidence CHECK (match_confidence BETWEEN 0 AND 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS merge_jobs (
  id                 CHAR(36) NOT NULL,
  user_id            CHAR(36) NULL,
  idempotency_key    VARCHAR(128) NOT NULL,
  bookmaker_id       CHAR(36) NOT NULL,
  merged_code        VARCHAR(64) NULL,
  deduplicated_count INT NOT NULL DEFAULT 0,
  conflicts_detected INT NOT NULL DEFAULT 0,
  unique_count       INT NOT NULL DEFAULT 0,
  total_odds         DECIMAL(14,4) NULL,
  conflict_strategy  ENUM('REJECT', 'KEEP_FIRST', 'KEEP_HIGHEST_ODDS') NOT NULL DEFAULT 'KEEP_HIGHEST_ODDS',
  status             ENUM('QUEUED', 'PROCESSING', 'COMPLETED', 'PARTIAL', 'FAILED') NOT NULL DEFAULT 'QUEUED',
  created_at         DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  completed_at       DATETIME(3) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_merge_jobs_idempotency (idempotency_key),
  KEY idx_merge_jobs_user (user_id, created_at),
  CONSTRAINT fk_mj_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_mj_bookmaker FOREIGN KEY (bookmaker_id) REFERENCES bookmakers(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS merge_job_sources (
  id             CHAR(36) NOT NULL,
  merge_job_id   CHAR(36) NOT NULL,
  bookmaker_id   CHAR(36) NOT NULL,
  source_code    VARCHAR(64) NOT NULL,
  selections_raw JSON NULL,
  created_at     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_merge_job_source_code (merge_job_id, source_code),
  CONSTRAINT fk_mjs_job FOREIGN KEY (merge_job_id) REFERENCES merge_jobs(id) ON DELETE CASCADE,
  CONSTRAINT fk_mjs_bookmaker FOREIGN KEY (bookmaker_id) REFERENCES bookmakers(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 5. OCR INTAKE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ocr_extractions (
  id                  CHAR(36) NOT NULL,
  user_id             CHAR(36) NULL,
  storage_key         VARCHAR(512) NOT NULL, -- private S3 object key (never public URL)
  mime_type           VARCHAR(64) NOT NULL,
  file_size_bytes     INT NOT NULL,
  target_bookmaker_id CHAR(36) NULL,
  conversion_job_id   CHAR(36) NULL,
  status              ENUM('UPLOADED', 'PROCESSING', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'FAILED') NOT NULL DEFAULT 'UPLOADED',
  raw_text            TEXT NULL,
  parsed_selections   JSON NULL,
  confidence          DECIMAL(4,3) NULL,
  reviewed_by         CHAR(36) NULL,
  reviewed_at         DATETIME(3) NULL,
  expires_at          DATETIME(3) NOT NULL,
  created_at          DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_ocr_status_created (status, created_at),
  CONSTRAINT fk_ocr_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_ocr_bm FOREIGN KEY (target_bookmaker_id) REFERENCES bookmakers(id) ON DELETE SET NULL,
  CONSTRAINT fk_ocr_job FOREIGN KEY (conversion_job_id) REFERENCES conversion_jobs(id) ON DELETE SET NULL,
  CONSTRAINT fk_ocr_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT chk_ocr_size CHECK (file_size_bytes > 0 AND file_size_bytes <= 10485760),
  CONSTRAINT chk_ocr_confidence CHECK (confidence IS NULL OR confidence BETWEEN 0 AND 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 6. INTELLIGENCE: SAFE BETS (6 TIERS), PREDICTIONS, ODDS & ARBITRAGE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS safe_bet_slips (
  id             CHAR(36) NOT NULL,
  tier           ENUM('SAFE_2', 'SAFE_5', 'SAFE_10', 'SAFE_20', 'SAFE_50', 'SAFE_100_PLUS') NOT NULL,
  title          VARCHAR(60) NOT NULL,
  min_confidence DECIMAL(5,2) NOT NULL,
  required_plan  ENUM('FREE', 'WEEKLY', 'PRO') NOT NULL DEFAULT 'FREE',
  bookmaker_id   CHAR(36) NOT NULL,
  booking_code   VARCHAR(64) NOT NULL,
  total_odds     DECIMAL(12,3) NOT NULL,
  valid_for_date DATE NOT NULL,
  is_published   TINYINT(1) NOT NULL DEFAULT 1,
  created_at     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_safe_bet_tier_date (tier, valid_for_date),
  CONSTRAINT fk_sbs_bm FOREIGN KEY (bookmaker_id) REFERENCES bookmakers(id),
  CONSTRAINT chk_sbs_conf CHECK (min_confidence BETWEEN 1 AND 99),
  CONSTRAINT chk_sbs_odds CHECK (total_odds > 1.0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS safe_bet_selections (
  id               CHAR(36) NOT NULL,
  safe_bet_slip_id CHAR(36) NOT NULL,
  event_id         CHAR(36) NOT NULL,
  market_id        CHAR(36) NOT NULL,
  pick_label       VARCHAR(120) NOT NULL,
  odds             DECIMAL(10,3) NOT NULL,
  confidence       DECIMAL(5,2) NOT NULL,
  sort_order       SMALLINT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  CONSTRAINT fk_sbsel_slip FOREIGN KEY (safe_bet_slip_id) REFERENCES safe_bet_slips(id) ON DELETE CASCADE,
  CONSTRAINT fk_sbsel_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE RESTRICT,
  CONSTRAINT fk_sbsel_market FOREIGN KEY (market_id) REFERENCES markets(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS predictions (
  id            CHAR(36) NOT NULL,
  event_id      CHAR(36) NOT NULL,
  market_id     CHAR(36) NOT NULL,
  pick_label    VARCHAR(120) NOT NULL,
  implied_odds  DECIMAL(10,3) NOT NULL,
  confidence    DECIMAL(5,2) NOT NULL,
  xg_home       DECIMAL(4,2) NULL,
  xg_away       DECIMAL(4,2) NULL,
  rationale     TEXT NOT NULL,
  model_version VARCHAR(40) NOT NULL DEFAULT 'v1.0',
  created_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_prediction_event_market (event_id, market_id, model_version),
  KEY idx_predictions_confidence (confidence, created_at),
  CONSTRAINT fk_pred_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  CONSTRAINT fk_pred_market FOREIGN KEY (market_id) REFERENCES markets(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS odds_snapshots (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  event_id       CHAR(36) NOT NULL,
  bookmaker_id   CHAR(36) NOT NULL,
  market_id      CHAR(36) NOT NULL,
  selection_code VARCHAR(64) NOT NULL,
  odds           DECIMAL(10,3) NOT NULL,
  captured_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_odds_snap_lookup (event_id, market_id, bookmaker_id, captured_at),
  CONSTRAINT fk_os_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  CONSTRAINT fk_os_bm FOREIGN KEY (bookmaker_id) REFERENCES bookmakers(id) ON DELETE CASCADE,
  CONSTRAINT fk_os_market FOREIGN KEY (market_id) REFERENCES markets(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS arbitrage_opportunities (
  id                 CHAR(36) NOT NULL,
  event_id           CHAR(36) NOT NULL,
  market_id          CHAR(36) NOT NULL,
  leg_a_bookmaker_id CHAR(36) NOT NULL,
  leg_a_outcome      VARCHAR(80) NOT NULL,
  leg_a_odds         DECIMAL(10,3) NOT NULL,
  leg_b_bookmaker_id CHAR(36) NOT NULL,
  leg_b_outcome      VARCHAR(80) NOT NULL,
  leg_b_odds         DECIMAL(10,3) NOT NULL,
  margin_pct         DECIMAL(6,3) NOT NULL,
  is_active          TINYINT(1) NOT NULL DEFAULT 1,
  detected_at        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  expires_at         DATETIME(3) NULL,
  PRIMARY KEY (id),
  KEY idx_arb_active_margin (is_active, margin_pct),
  CONSTRAINT fk_arb_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  CONSTRAINT fk_arb_market FOREIGN KEY (market_id) REFERENCES markets(id) ON DELETE CASCADE,
  CONSTRAINT fk_arb_bm_a FOREIGN KEY (leg_a_bookmaker_id) REFERENCES bookmakers(id),
  CONSTRAINT fk_arb_bm_b FOREIGN KEY (leg_b_bookmaker_id) REFERENCES bookmakers(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 7. USER BANKROLL
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bankroll_entries (
  id                CHAR(36) NOT NULL,
  user_id           CHAR(36) NOT NULL,
  conversion_job_id CHAR(36) NULL,
  bookmaker_id      CHAR(36) NULL,
  title             VARCHAR(160) NOT NULL,
  currency          ENUM('NGN', 'GHS', 'KES', 'USD') NOT NULL DEFAULT 'NGN',
  stake             DECIMAL(14,2) NOT NULL,
  odds              DECIMAL(10,3) NOT NULL,
  result            ENUM('PENDING', 'WON', 'LOST', 'VOID', 'CASHED_OUT') NOT NULL DEFAULT 'PENDING',
  profit_loss       DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  placed_at         DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  settled_at        DATETIME(3) NULL,
  notes             TEXT NULL,
  PRIMARY KEY (id),
  KEY idx_bankroll_user_placed (user_id, placed_at),
  CONSTRAINT fk_br_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_br_job FOREIGN KEY (conversion_job_id) REFERENCES conversion_jobs(id) ON DELETE SET NULL,
  CONSTRAINT fk_br_bm FOREIGN KEY (bookmaker_id) REFERENCES bookmakers(id) ON DELETE SET NULL,
  CONSTRAINT chk_br_stake_odds CHECK (stake > 0 AND odds > 1.000)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 8. AUDIT, WEBHOOKS & COMPLIANCE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS webhook_deliveries (
  id            CHAR(36) NOT NULL,
  user_id       CHAR(36) NULL,
  endpoint_url  TEXT NOT NULL,
  event_type    VARCHAR(80) NOT NULL,
  payload       JSON NOT NULL,
  signature_hex CHAR(64) NOT NULL, -- HMAC-SHA256
  http_status   SMALLINT NULL,
  attempts      SMALLINT NOT NULL DEFAULT 0,
  status        ENUM('PENDING', 'DELIVERED', 'RETRYING', 'FAILED') NOT NULL DEFAULT 'PENDING',
  latency_ms    INT NULL,
  next_retry_at DATETIME(3) NULL,
  created_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_webhook_status_retry (status, next_retry_at),
  CONSTRAINT fk_wh_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rate_limit_events (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  subject_key  VARCHAR(160) NOT NULL,
  scope        VARCHAR(120) NOT NULL,
  window_sec   INT NOT NULL,
  limit_value  INT NOT NULL,
  observed     INT NOT NULL,
  action_taken VARCHAR(32) NOT NULL DEFAULT 'THROTTLED_429',
  occurred_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_rate_limit_subject_time (subject_key, occurred_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  actor_user_id CHAR(36) NULL,
  actor_label   VARCHAR(120) NOT NULL,
  action        VARCHAR(80) NOT NULL,
  resource_type VARCHAR(60) NOT NULL,
  resource_id   VARCHAR(120) NOT NULL,
  ip_address    VARCHAR(45) NULL, -- IPv4 / IPv6
  metadata      JSON NULL,
  created_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_audit_resource_time (resource_type, resource_id, created_at),
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS converted_codes (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_ref        VARCHAR(40) NOT NULL,
  source_bookmaker  VARCHAR(32) NOT NULL,
  source_code       VARCHAR(32) NOT NULL,
  target_bookmaker  VARCHAR(32) NOT NULL,
  target_code       VARCHAR(32) NOT NULL,
  matched_count     SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  skipped_count     SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  source_total_odds DECIMAL(12,2) NOT NULL DEFAULT 1.00,
  target_total_odds DECIMAL(12,2) NOT NULL DEFAULT 1.00,
  duration_ms       INT UNSIGNED NOT NULL DEFAULT 0,
  status            ENUM('COMPLETED', 'PARTIAL', 'FAILED') NOT NULL DEFAULT 'COMPLETED',
  channel           ENUM('WEB', 'API', 'TELEGRAM', 'OCR') NOT NULL DEFAULT 'WEB',
  user_id           CHAR(36) NULL,
  created_at        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_converted_public_ref (public_ref),
  KEY idx_converted_created (created_at),
  KEY idx_converted_route (source_bookmaker, target_bookmaker),
  CONSTRAINT fk_conv_codes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ad_placements (
  slot_id     ENUM('left-sidebar', 'right-sidebar', 'feed-native', 'page-header-leaderboard', 'page-footer-leaderboard', 'safebets-leaderboard', 'predictions-leaderboard') NOT NULL,
  page_group  ENUM('home', 'global', 'safe-bets', 'predictions') NOT NULL DEFAULT 'home',
  dimensions  VARCHAR(32) NOT NULL,
  ad_format   ENUM('link', 'html', 'javascript') NOT NULL DEFAULT 'link',
  brand_name  VARCHAR(120) NOT NULL,
  headline    VARCHAR(200) NULL,
  cta_text    VARCHAR(48) NOT NULL DEFAULT 'Claim Offer',
  target_url  VARCHAR(512) NULL,
  custom_code MEDIUMTEXT NULL,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  updated_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (slot_id),
  KEY idx_ad_page_active (page_group, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_settings (
  setting_key   VARCHAR(64) NOT NULL,
  setting_value TEXT NOT NULL,
  updated_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS affiliate_click_events (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  bookmaker_code VARCHAR(32) NOT NULL,
  affiliate_code VARCHAR(64) NULL,
  referrer       VARCHAR(255) NULL,
  ip_hash        CHAR(64) NULL,
  clicked_at     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_aff_click_bm_time (bookmaker_code, clicked_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_users (
  id            CHAR(36) NOT NULL,
  email         VARCHAR(160) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_sessions (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  token_hash CHAR(64) NOT NULL,
  email      VARCHAR(160) NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_sessions_token (token_hash),
  KEY idx_admin_sessions_exp (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO site_settings (setting_key, setting_value) VALUES
  ('max_ads_per_page', '3'),
  ('live_feed_limit', '5'),
  ('live_feed_ad_after_row', '3'),
  ('live_odds_badge_enabled', '1'),
  ('site_brand_prefix', 'SwapMy'),
  ('site_brand_accent', 'Slip'),
  ('site_hero_title', 'Free Bet Code Converter'),
  ('site_hero_subtitle', 'Instantly convert, merge, inspect, and extract booking codes across 19 bookmakers in Nigeria, Ghana, Kenya, and international markets. Totally free for everyone.'),
  ('site_footer_tagline', 'Nigeria, Ghana, Kenya & International'),
  ('site_footer_disclaimer', '18+ Please bet responsibly'),
  ('telegram_card_enabled', '1'),
  ('telegram_card_title', 'Telegram Bot'),
  ('telegram_card_handle', '@swapmyslipBot'),
  ('telegram_card_url', 'https://t.me/swapmyslipBot'),
  ('telegram_card_description', 'Forward any booking code or bet slip screenshot in Telegram to convert instantly and receive live match score & prediction alerts.'),
  ('telegram_card_button_label', 'Copy @swapmyslipBot'),
  ('buy_me_a_coffee_enabled', '1'),
  ('buy_me_a_coffee_url', 'https://buymeacoffee.com/swapmyslip'),
  ('buy_me_a_coffee_label', 'Buy Me a Coffee'),
  ('buy_me_a_coffee_title', 'Support SwapMySlip'),
  ('buy_me_a_coffee_description', 'SwapMySlip is totally free for every bettor. Support server costs & new bookmaker routes with a coffee.'),
  ('contact_email', 'support@swapmyslip.app'),
  ('contact_whatsapp_url', 'https://wa.me/2348000000000'),
  ('contact_telegram_url', 'https://t.me/swapmyslipBot'),
  ('social_x_url', 'https://x.com/swapmyslip'),
  ('social_instagram_url', 'https://instagram.com/swapmyslip'),
  ('social_facebook_url', 'https://facebook.com/swapmyslip')
ON DUPLICATE KEY UPDATE setting_key = setting_key;

-- -----------------------------------------------------------------------------
-- 9. TRIGGERS (SOURCE-ONLY & SAME-BOOKMAKER MERGE ENFORCEMENT)
-- -----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_enforce_conversion_bookmakers;
DROP TRIGGER IF EXISTS trg_enforce_conversion_bookmakers_upd;
DROP TRIGGER IF EXISTS trg_enforce_same_bookmaker_merge;
DROP TRIGGER IF EXISTS trg_enforce_same_bookmaker_merge_upd;

DELIMITER $$

CREATE TRIGGER trg_enforce_conversion_bookmakers
BEFORE INSERT ON conversion_jobs
FOR EACH ROW
BEGIN
  DECLARE v_src_ok TINYINT(1) DEFAULT 0;
  DECLARE v_tgt_ok TINYINT(1) DEFAULT 0;

  SELECT (supports_source = 1 AND is_active = 1) INTO v_src_ok
  FROM bookmakers WHERE id = NEW.source_bookmaker_id;

  SELECT (supports_target = 1 AND is_active = 1) INTO v_tgt_ok
  FROM bookmakers WHERE id = NEW.target_bookmaker_id;

  IF COALESCE(v_src_ok, 0) = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Source bookmaker is inactive or does not support source extraction';
  END IF;

  IF COALESCE(v_tgt_ok, 0) = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Target bookmaker is inactive or source-only (supports_target = 0)';
  END IF;
END$$

CREATE TRIGGER trg_enforce_conversion_bookmakers_upd
BEFORE UPDATE ON conversion_jobs
FOR EACH ROW
BEGIN
  DECLARE v_src_ok TINYINT(1) DEFAULT 0;
  DECLARE v_tgt_ok TINYINT(1) DEFAULT 0;

  IF NEW.source_bookmaker_id <> OLD.source_bookmaker_id OR NEW.target_bookmaker_id <> OLD.target_bookmaker_id THEN
    SELECT (supports_source = 1 AND is_active = 1) INTO v_src_ok
    FROM bookmakers WHERE id = NEW.source_bookmaker_id;

    SELECT (supports_target = 1 AND is_active = 1) INTO v_tgt_ok
    FROM bookmakers WHERE id = NEW.target_bookmaker_id;

    IF COALESCE(v_src_ok, 0) = 0 THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Source bookmaker is inactive or does not support source extraction';
    END IF;

    IF COALESCE(v_tgt_ok, 0) = 0 THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Target bookmaker is inactive or source-only (supports_target = 0)';
    END IF;
  END IF;
END$$

CREATE TRIGGER trg_enforce_same_bookmaker_merge
BEFORE INSERT ON merge_job_sources
FOR EACH ROW
BEGIN
  DECLARE v_parent_bm CHAR(36);
  DECLARE v_can_merge TINYINT(1) DEFAULT 0;

  SELECT bookmaker_id INTO v_parent_bm FROM merge_jobs WHERE id = NEW.merge_job_id;
  IF NEW.bookmaker_id <> v_parent_bm THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'All merge_job_sources must share the same bookmaker_id as merge_jobs';
  END IF;

  SELECT (supports_merge = 1 AND is_active = 1) INTO v_can_merge
  FROM bookmakers WHERE id = v_parent_bm;

  IF COALESCE(v_can_merge, 0) = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Bookmaker does not support merge operations';
  END IF;
END$$

CREATE TRIGGER trg_enforce_same_bookmaker_merge_upd
BEFORE UPDATE ON merge_job_sources
FOR EACH ROW
BEGIN
  DECLARE v_parent_bm CHAR(36);
  DECLARE v_can_merge TINYINT(1) DEFAULT 0;

  SELECT bookmaker_id INTO v_parent_bm FROM merge_jobs WHERE id = NEW.merge_job_id;
  IF NEW.bookmaker_id <> v_parent_bm THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'All merge_job_sources must share the same bookmaker_id as merge_jobs';
  END IF;

  SELECT (supports_merge = 1 AND is_active = 1) INTO v_can_merge
  FROM bookmakers WHERE id = v_parent_bm;

  IF COALESCE(v_can_merge, 0) = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Bookmaker does not support merge operations';
  END IF;
END$$

DELIMITER ;

SET FOREIGN_KEY_CHECKS = 1;
