-- =============================================================================
-- swapmyslip phpMyAdmin-Ready MySQL / MariaDB SQL Import File
-- File: /Betbrige/database/schema/betbridge_phpmyadmin.sql
--
-- HOW TO IMPORT INTO phpMyAdmin:
--   1. Log in to cPanel / XAMPP / VPS phpMyAdmin.
--   2. Create or select your empty database (e.g., betbridge_db).
--   3. Click the "Import" tab -> Choose File -> select this .sql file -> Go.
--   (No DELIMITER commands used — imports cleanly on MySQL 8.0+ & MariaDB 10.4+)
-- =============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET NAMES utf8mb4;
SET time_zone = "+00:00";
SET FOREIGN_KEY_CHECKS = 0;

-- -----------------------------------------------------------------------------
-- 1. USERS, SUBSCRIPTIONS, QUOTAS & API KEYS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` CHAR(36) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `display_name` VARCHAR(120) NOT NULL,
  `role` ENUM('USER', 'MODERATOR', 'ADMIN') NOT NULL DEFAULT 'USER',
  `region_code` ENUM('NG', 'GH', 'KE', 'INT') NOT NULL DEFAULT 'NG',
  `preferred_currency` ENUM('NGN', 'GHS', 'KES', 'USD') NOT NULL DEFAULT 'NGN',
  `telegram_user_id` BIGINT NULL,
  `conversions_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `email_verified_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  UNIQUE KEY `uq_users_telegram` (`telegram_user_id`),
  KEY `idx_users_role_active` (`role`, `is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `subscriptions` (
  `id` CHAR(36) NOT NULL,
  `user_id` CHAR(36) NOT NULL,
  `plan` ENUM('FREE', 'WEEKLY', 'PRO') NOT NULL DEFAULT 'FREE',
  `status` ENUM('ACTIVE', 'TRIALING', 'PAST_DUE', 'CANCELLED', 'EXPIRED') NOT NULL DEFAULT 'ACTIVE',
  `provider` VARCHAR(40) NOT NULL DEFAULT 'INTERNAL',
  `provider_ref` VARCHAR(128) NULL,
  `daily_conv_limit` INT UNSIGNED NOT NULL DEFAULT 10,
  `monthly_conv_limit` INT UNSIGNED NOT NULL DEFAULT 150,
  `current_period_start` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `current_period_end` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_subscriptions_user_status` (`user_id`, `status`),
  CONSTRAINT `fk_sub_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `usage_quotas` (
  `id` CHAR(36) NOT NULL,
  `user_id` CHAR(36) NOT NULL,
  `period_month` CHAR(7) NOT NULL,
  `period_day` DATE NOT NULL,
  `daily_used` INT UNSIGNED NOT NULL DEFAULT 0,
  `monthly_used` INT UNSIGNED NOT NULL DEFAULT 0,
  `ocr_daily_used` INT UNSIGNED NOT NULL DEFAULT 0,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_usage_quotas_user_day` (`user_id`, `period_day`),
  KEY `idx_usage_quotas_user_month` (`user_id`, `period_month`),
  CONSTRAINT `fk_quota_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `api_keys` (
  `id` CHAR(36) NOT NULL,
  `user_id` CHAR(36) NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `key_prefix` VARCHAR(20) NOT NULL,
  `key_hash` CHAR(64) NOT NULL,
  `scopes` LONGTEXT NOT NULL,
  `rate_limit_rpm` INT UNSIGNED NOT NULL DEFAULT 60,
  `last_used_at` DATETIME NULL,
  `revoked_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_api_keys_hash` (`key_hash`),
  KEY `idx_api_keys_user` (`user_id`),
  CONSTRAINT `fk_apikey_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 2. BOOKMAKERS (ALL 19 PLATFORMS PRE-SEEDED)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `bookmakers` (
  `id` VARCHAR(32) NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `short_code` VARCHAR(6) NOT NULL,
  `regions` VARCHAR(64) NOT NULL DEFAULT 'NG,GH,KE',
  `supports_source` TINYINT(1) NOT NULL DEFAULT 1,
  `supports_target` TINYINT(1) NOT NULL DEFAULT 1,
  `supports_merge` TINYINT(1) NOT NULL DEFAULT 1,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `circuit_state` ENUM('CLOSED', 'HALF_OPEN', 'OPEN') NOT NULL DEFAULT 'CLOSED',
  `affiliate_code` VARCHAR(64) NULL,
  `referral_url` VARCHAR(512) NULL,
  `affiliate_enabled` TINYINT(1) NOT NULL DEFAULT 0,
  `affiliate_clicks` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `conversions_count` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `bookmakers` (`id`, `name`, `short_code`, `regions`, `supports_source`, `supports_target`, `supports_merge`, `is_active`, `conversions_count`) VALUES
('sportybet', 'Sportybet', 'SB', 'NG,GH,KE', 1, 1, 1, 1, 4820),
('bet9ja', 'Bet9ja', 'B9', 'NG', 1, 1, 1, 1, 4310),
('msport', 'MSport', 'MS', 'NG,GH,KE', 1, 1, 1, 1, 2140),
('footballcom', 'Football.com', 'FC', 'NG,KE', 1, 1, 1, 1, 960),
('bangbet', 'Bangbet', 'BB', 'NG,GH,KE', 1, 1, 1, 1, 740),
('betking', 'BetKing', 'BK', 'NG,KE', 1, 1, 1, 1, 1890),
('1xbet', '1xBet', '1X', 'NG,GH,KE,INT', 1, 1, 1, 1, 2750),
('22bet', '22Bet', '22', 'NG,GH,KE,INT', 1, 1, 1, 1, 880),
('paripesa', 'Paripesa', 'PP', 'NG,KE,INT', 1, 1, 1, 1, 510),
('betwinner', 'BetWinner', 'BW', 'NG,GH,KE,INT', 1, 1, 1, 1, 690),
('helabet', 'Helabet', 'HB', 'NG,KE,INT', 1, 1, 1, 1, 310),
('nairabet', 'NairaBet', 'NB', 'NG', 1, 1, 1, 1, 220),
('betwgb', 'BetWGB', 'WG', 'NG', 1, 1, 1, 1, 140),
('livescorebet', 'LiveScore Bet', 'LS', 'NG,INT', 1, 1, 1, 1, 380),
('bcgame', 'BC.Game', 'BC', 'INT', 1, 1, 1, 1, 290),
('betpawa', 'BetPawa', 'BP', 'GH,KE,INT', 1, 1, 1, 1, 640),
('betano', 'Betano', 'BN', 'NG,INT', 1, 1, 1, 1, 530),
('gokabet', 'Gokabet', 'GK', 'NG,GH', 1, 0, 0, 1, 195),
('stake', 'Stake', 'ST', 'INT', 1, 0, 0, 1, 415)
ON DUPLICATE KEY UPDATE
  `name` = VALUES(`name`),
  `supports_target` = VALUES(`supports_target`),
  `supports_merge` = VALUES(`supports_merge`);

-- -----------------------------------------------------------------------------
-- 3. CONVERTED CODES STORAGE (FOR HOME FEED, LOGIN STATS & ADMIN DASHBOARD)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `converted_codes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_uid` VARCHAR(64) NOT NULL,
  `user_id` CHAR(36) NULL,
  `idempotency_key` VARCHAR(128) NULL,
  `source_bookmaker_id` VARCHAR(32) NOT NULL,
  `target_bookmaker_id` VARCHAR(32) NOT NULL,
  `source_code` VARCHAR(64) NOT NULL,
  `target_code` VARCHAR(64) NOT NULL,
  `matched_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `skipped_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `source_total_odds` DECIMAL(12,2) NOT NULL DEFAULT 1.00,
  `target_total_odds` DECIMAL(12,2) NOT NULL DEFAULT 1.00,
  `latency_ms` INT UNSIGNED NOT NULL DEFAULT 0,
  `status` ENUM('COMPLETED', 'PARTIAL', 'FAILED') NOT NULL DEFAULT 'COMPLETED',
  `channel` ENUM('WEB', 'API', 'TELEGRAM', 'OCR') NOT NULL DEFAULT 'WEB',
  `selections_json` LONGTEXT NULL,
  `is_public` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_converted_job_uid` (`job_uid`),
  UNIQUE KEY `uq_converted_idempotency` (`idempotency_key`),
  KEY `idx_converted_public_recent` (`is_public`, `status`, `created_at`),
  KEY `idx_converted_source_code` (`source_code`),
  KEY `idx_converted_target_code` (`target_code`),
  KEY `idx_converted_user` (`user_id`),
  CONSTRAINT `fk_cc_src_bm` FOREIGN KEY (`source_bookmaker_id`) REFERENCES `bookmakers` (`id`),
  CONSTRAINT `fk_cc_tgt_bm` FOREIGN KEY (`target_bookmaker_id`) REFERENCES `bookmakers` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 4. GLOBAL CONVERSION COUNTERS (SINGLE-ROW FAST READ FOR HOME / LOGIN / ADMIN)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `conversion_counters` (
  `id` TINYINT UNSIGNED NOT NULL,
  `total_converted_codes` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `total_matched_legs` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `today_converted_codes` INT UNSIGNED NOT NULL DEFAULT 0,
  `today_date` DATE NOT NULL,
  `last_source_code` VARCHAR(64) NULL,
  `last_target_code` VARCHAR(64) NULL,
  `last_converted_at` DATETIME NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `conversion_counters` (`id`, `total_converted_codes`, `total_matched_legs`, `today_converted_codes`, `today_date`, `last_source_code`, `last_target_code`, `last_converted_at`)
VALUES (1, 20100, 148740, 142, CURDATE(), '8EDK2', 'QGF38Q', NOW())
ON DUPLICATE KEY UPDATE `id` = `id`;

CREATE TABLE IF NOT EXISTS `conversion_daily_stats` (
  `stat_date` DATE NOT NULL,
  `total_conversions` INT UNSIGNED NOT NULL DEFAULT 0,
  `completed_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `partial_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `failed_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `avg_latency_ms` INT UNSIGNED NOT NULL DEFAULT 1260,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`stat_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `conversion_daily_stats` (`stat_date`, `total_conversions`, `completed_count`, `partial_count`, `failed_count`, `avg_latency_ms`)
VALUES (CURDATE(), 142, 118, 21, 3, 1261)
ON DUPLICATE KEY UPDATE `stat_date` = `stat_date`;

-- Pre-seed 8 anonymized recent conversions so Home Feed, Login Page & Admin Dashboard populate immediately
INSERT INTO `converted_codes` (`job_uid`, `source_bookmaker_id`, `target_bookmaker_id`, `source_code`, `target_code`, `matched_count`, `skipped_count`, `source_total_odds`, `target_total_odds`, `latency_ms`, `status`, `channel`, `is_public`, `created_at`) VALUES
('conv_seed_001', '1xbet', 'sportybet', '8EDK2', 'QGF38Q', 20, 0, 84.50, 82.90, 1420, 'COMPLETED', 'WEB', 1, NOW() - INTERVAL 1 MINUTE),
('conv_seed_002', 'bet9ja', 'msport', '58CFLYL', 'MS720K', 7, 1, 40.97, 28.70, 1510, 'PARTIAL', 'WEB', 1, NOW() - INTERVAL 4 MINUTE),
('conv_seed_003', 'sportybet', 'betking', 'K9R4M2', 'BK419P', 6, 0, 14.20, 13.85, 1180, 'COMPLETED', 'API', 1, NOW() - INTERVAL 9 MINUTE),
('conv_seed_004', 'stake', '1xbet', 'ST88492A', 'X9P2K', 5, 0, 9.45, 9.72, 1340, 'COMPLETED', 'TELEGRAM', 1, NOW() - INTERVAL 15 MINUTE),
('conv_seed_005', 'gokabet', 'bet9ja', 'GK219M', 'Z7T4P9M', 11, 2, 31.10, 26.40, 1690, 'PARTIAL', 'WEB', 1, NOW() - INTERVAL 22 MINUTE),
('conv_seed_006', 'betwinner', 'footballcom', 'BW41C', 'FC92PL', 7, 0, 18.60, 18.12, 1270, 'COMPLETED', 'WEB', 1, NOW() - INTERVAL 31 MINUTE),
('conv_seed_007', '22bet', 'betpawa', '22B88R', 'BP6182L', 6, 0, 11.40, 11.08, 1120, 'COMPLETED', 'OCR', 1, NOW() - INTERVAL 44 MINUTE),
('conv_seed_008', 'msport', 'betano', 'MS402J', 'BN7710Q', 9, 1, 22.80, 20.15, 1580, 'PARTIAL', 'WEB', 1, NOW() - INTERVAL 58 MINUTE)
ON DUPLICATE KEY UPDATE `job_uid` = `job_uid`;

-- -----------------------------------------------------------------------------
-- 5. OCR, MERGE JOBS, BANKROLL, SAFE BETS & AUDIT LOGS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `ocr_extractions` (
  `id` CHAR(36) NOT NULL,
  `user_id` CHAR(36) NULL,
  `storage_key` VARCHAR(512) NOT NULL,
  `target_bookmaker_id` VARCHAR(32) NULL,
  `raw_text` TEXT NULL,
  `parsed_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `confidence` DECIMAL(4,3) NULL,
  `generated_code` VARCHAR(64) NULL,
  `status` ENUM('UPLOADED', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'FAILED') NOT NULL DEFAULT 'UPLOADED',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ocr_status` (`status`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `bankroll_entries` (
  `id` CHAR(36) NOT NULL,
  `user_id` CHAR(36) NOT NULL,
  `conversion_job_uid` VARCHAR(64) NULL,
  `bookmaker_id` VARCHAR(32) NULL,
  `title` VARCHAR(160) NOT NULL,
  `currency` ENUM('NGN', 'GHS', 'KES', 'USD') NOT NULL DEFAULT 'NGN',
  `stake` DECIMAL(14,2) NOT NULL,
  `odds` DECIMAL(10,3) NOT NULL,
  `result` ENUM('PENDING', 'WON', 'LOST', 'VOID') NOT NULL DEFAULT 'PENDING',
  `profit_loss` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `notes` TEXT NULL,
  `placed_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_bankroll_user` (`user_id`, `placed_at`),
  CONSTRAINT `fk_bankroll_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ad_placements` (
  `slot_id` ENUM('left-sidebar', 'right-sidebar', 'feed-native', 'page-header-leaderboard', 'page-footer-leaderboard', 'safebets-leaderboard', 'predictions-leaderboard') NOT NULL,
  `page_group` ENUM('home', 'global', 'safe-bets', 'predictions') NOT NULL DEFAULT 'home',
  `dimensions` VARCHAR(32) NOT NULL,
  `ad_format` ENUM('link', 'html', 'javascript') NOT NULL DEFAULT 'link',
  `brand_name` VARCHAR(120) NOT NULL,
  `headline` VARCHAR(200) NULL,
  `cta_text` VARCHAR(48) NOT NULL DEFAULT 'Claim Bonus',
  `target_url` VARCHAR(512) NULL,
  `custom_code` MEDIUMTEXT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`slot_id`),
  KEY `idx_ad_page_active` (`page_group`, `is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `site_settings` (
  `setting_key` VARCHAR(64) NOT NULL,
  `setting_value` TEXT NOT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `site_settings` (`setting_key`, `setting_value`) VALUES
('max_ads_per_page', '3'),
('live_feed_limit', '5'),
('live_feed_ad_after_row', '3'),
('live_odds_badge_enabled', '1'),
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
('social_facebook_url', 'https://facebook.com/swapmyslip'),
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
('telegram_card_button_label', 'Copy @swapmyslipBot')
ON DUPLICATE KEY UPDATE `setting_key` = `setting_key`;

CREATE TABLE IF NOT EXISTS `admin_users` (
  `id` CHAR(36) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_sessions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `token_hash` CHAR(64) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `expires_at` DATETIME(3) NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_sessions_token` (`token_hash`),
  KEY `idx_admin_sessions_exp` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `actor_label` VARCHAR(120) NOT NULL,
  `action` VARCHAR(80) NOT NULL,
  `resource_type` VARCHAR(60) NOT NULL,
  `resource_id` VARCHAR(120) NOT NULL,
  `ip_address` VARCHAR(45) NULL,
  `severity` ENUM('info', 'warning', 'critical') NOT NULL DEFAULT 'info',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_time` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 6. DASHBOARD STATS VIEW (QUERY THIS FROM HOME, LOGIN & ADMIN DASHBOARD)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW `v_conversion_dashboard_stats` AS
SELECT
  c.`total_converted_codes`,
  c.`total_matched_legs`,
  CASE WHEN c.`today_date` = CURDATE() THEN c.`today_converted_codes` ELSE 0 END AS `converted_today`,
  (SELECT COUNT(*) FROM `converted_codes` WHERE `status` = 'COMPLETED') AS `completed_records`,
  (SELECT COUNT(*) FROM `converted_codes` WHERE `status` = 'PARTIAL') AS `partial_records`,
  (SELECT COUNT(*) FROM `converted_codes` WHERE `status` = 'FAILED') AS `failed_records`,
  (SELECT COUNT(*) FROM `bookmakers` WHERE `is_active` = 1) AS `active_bookmakers`,
  c.`last_source_code`,
  c.`last_target_code`,
  c.`last_converted_at`
FROM `conversion_counters` c
WHERE c.`id` = 1;

-- -----------------------------------------------------------------------------
-- 7. REFERENCE QUERIES FOR YOUR PHP / LARAVEL / NODE BACKEND
-- -----------------------------------------------------------------------------
-- Save a newly converted code & increment counts inside a transaction:
--   INSERT INTO converted_codes (job_uid, source_bookmaker_id, target_bookmaker_id, source_code, target_code, matched_count, skipped_count, source_total_odds, target_total_odds, latency_ms, status, channel)
--   VALUES ('conv_123', 'bet9ja', 'sportybet', '58CFLYL', 'QGF38Q', 7, 1, 40.97, 28.70, 1420, 'PARTIAL', 'WEB');
--   UPDATE conversion_counters
--   SET total_converted_codes = total_converted_codes + 1,
--       total_matched_legs = total_matched_legs + 7,
--       today_converted_codes = IF(today_date = CURDATE(), today_converted_codes + 1, 1),
--       today_date = CURDATE(),
--       last_source_code = '58CFLYL',
--       last_target_code = 'QGF38Q',
--       last_converted_at = NOW()
--   WHERE id = 1;
--   UPDATE bookmakers SET conversions_count = conversions_count + 1 WHERE id IN ('bet9ja', 'sportybet');
--
-- Fetch counts for Home Page, Login Page & Admin Dashboard:
--   SELECT * FROM v_conversion_dashboard_stats;
--
-- Fetch recent anonymized conversions for Home Feed & Login Page:
--   SELECT source_bookmaker_id, source_code, target_bookmaker_id, target_code, matched_count, created_at
--   FROM converted_codes WHERE is_public = 1 AND status IN ('COMPLETED', 'PARTIAL')
--   ORDER BY created_at DESC LIMIT 10;

SET FOREIGN_KEY_CHECKS = 1;
