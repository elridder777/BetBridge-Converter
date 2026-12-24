# Betbrige — SwapMySlip Hosting-Ready Laravel 11 Backend

Production-ready **Laravel 11 + MySQL 8.0 + Redis 7 + S3** backend package for **SwapMySlip** (formerly BetBridge), including the normalized InnoDB schema, phpMyAdmin-ready SQL import file, domain guards, `/v1` REST API controllers, queue workers, and Docker/Nginx/cPanel deployment files.

## Included Features (Synced with Frontend)
- **Brand, Logo & Direct Admin Routing**: Rebranded to **SwapMySlip** (`SwapMy` white + `Slip` cyan `#06B6D4` in both header and footer logos; `@swapmyslipBot`, `https://swapmyslip.app`). Admin Console links are removed from header/footer and accessed directly via `/#admin` or `/admin`.
- **Deterministic Schema Translator & 30-Market Canonical Dictionary (`POST /v1/translate`, `GET /v1/markets`)**: `SchemaTranslatorService` + `App\Support\CanonicalMarkets` normalize team names (accents, punctuation, club suffixes, `United -> Utd`, `PSG` ↔ `Paris Saint-Germain`, `Lyon` ↔ `Olympique Lyonnais`), enforce a strict **±15-minute** kickoff window, isolate senior/youth (`U17`/`U19`/`U21`/`U23`)/reserve (`II`/`B`/`Reserves`)/women's (`Women`/`W`) squads, require **≥ 0.85 confidence**, standardize the **top 30 football betting markets** with collision-free canonical keys (`CS` disambiguated between `CORRECT_SCORE` and `CLEAN_SHEET`; `NG` disambiguated between `BTTS` [No] and `NO_GOALSCORER`), preserve dynamic specifiers (e.g. `total=2.5`, `1&O2.5`, `AH -0.75`), return additive `canonical_market_key`, `canonical_market_name`, and `short_form` metadata, and gracefully skip unsupported markets (e.g. corners, throw-ins, offsides, player shots) as `MARKET_UNAVAILABLE`.
- **Real-Time Bet Conversion, Merge, Compare, OCR & Odds SSE API (`/v1/*`)**: `RelayApiService` + `RelayApiController` expose `GET /v1/bookmakers`, `GET /v1/markets` (searchable 30-market legend + disambiguation rules), `GET /v1/usage`, `POST /v1/convert`, `POST /v1/merge` (up to 100 codes, 40 selections cap, slug or numeric ID), `POST /v1/code/load`, `POST /v1/code/compare` (aligned via normalized team names & squad isolation), `POST /v1/ocr` (deterministic screenshot-to-code returning `shareCode` + `shareURL`), `GET /v1/odds` (8 markets, `best_bookie`, `changes`, `arb_summary`, `closest_to_arb`), and `GET /v1/odds/stream` (Server-Sent Events pushing live ticks every 2.5s) with `X-API-Mode` and `X-RateLimit-*` headers (`sms_live_` / `sms_test_`).
- **Daily Livescores & Match Center — SportMonks Football API v3 (`GET /v1/livescores*`)**: `SportmonksService` + `LivescoreService` + `LivescoreController` read `SPORTMONKS_API_TOKEN` from `.env` (server-side only), paginate `GET /v3/football/fixtures/date/{YYYY-MM-DD}` (`per_page=100` until `has_more === false`) to extract **all daily matches**, merge `/livescores/inplay` deltas, and serve `GET /v1/livescores/status`, `GET /v1/livescores`, `GET /v1/livescores/fixtures/{fixtureId}` (events, stats, lineups, odds comparison, H2H, standings), `GET /v1/livescores/standings/{seasonId}`, `GET /v1/livescores/h2h/{homeTeamId}/{awayTeamId}`, and SSE `GET /v1/livescores/stream` — with a graceful enriched preview schema when `SPORTMONKS_API_TOKEN` is unset.
- **MySQL Storage for Converted Codes & Live Counts**: `converted_codes` table tracks every conversion with live totals displayed on **Home**, **Login / Sign Up**, and **Admin Dashboard**.
- **Live Odds Fluctuation Badge**: Config flag (`live_odds_badge_enabled`) exposes the real-time `LIVE` badge indicator status next to converted target odds, alongside `movement_colors` / `odds_movement_colors` (`up`: green `#22C55E` / `#4ADE80`, `down`: red `#EF4444` / `#F87171`, `neutral`: cyan `#22D3EE`).
- **Live Conversions Feed Rules**: Capped at **5 recent routes** (`live_feed_limit = 5`) with the in-feed native sponsor slot positioned after the **3rd** conversion row (`live_feed_ad_after_row = 3`).
- **Ad Inventory Cap (3 Ads Max Per Page) & Creative Formats**: `ad_placements` enforces **3 ads max per page** across 5 allowed slots and supports **Link Banners** (`link`), **Custom HTML** (`html`), and **JavaScript Ad Tags** (`javascript`, up to 20,000 chars, rendered inside isolated sandboxed iframes without `allow-same-origin`):
  - Home / Converter (`3`): `left-sidebar` (300×250), `right-sidebar` (300×250 below **Support SwapMySlip**), `feed-native` (Fluid×56 after 3rd row)
  - All Other Public Pages — After Header & Before Footer (`2`, excluded on Home/Converter & Admin): `page-header-leaderboard` (728×90), `page-footer-leaderboard` (728×90)
- **Buy Me a Coffee / Support SwapMySlip**: Managed from **Admin → Support & Coffee** (`site_settings` keys `buy_me_a_coffee_*`) with URL validation blocking unsafe schemes.
- **Bookmaker Affiliate & Referral Codes**: Per-bookmaker `affiliate_code`, `referral_url`, `affiliate_enabled`, `affiliate_clicks` columns + `affiliate_click_events` table and click-tracking endpoint (`POST /v1/bookmakers/{code}/affiliate-click`).
- **Contact Us & Follow Us Footer Links**: Configurable `contact_email`, `contact_whatsapp_url`, `contact_telegram_url`, `social_x_url`, `social_instagram_url`, and `social_facebook_url` stored in `site_settings`, styled in official brand colors (Email `#EA4335`, WhatsApp `#25D366`, Telegram `#26A5E4`, X `#FFFFFF`, Instagram gradient, Facebook `#1877F2`) above the final brand/links/Buy Me a Coffee footer row with tightened **32px** vertical spacing below the Live Conversions Feed.
- **Authenticated Admin-Only Website Editing**: All website-editable features — branding (`site_brand_prefix`, `site_brand_accent`), hero headline/subtitle, footer tagline/disclaimer, live odds badge, Telegram Bot promo card, Contact/Social links, Buy Me a Coffee, 19 bookmaker affiliate codes, and all 5 ad slots — live strictly behind the web admin login (`AdminAuthController` + `AuthenticateAdmin` middleware using `admin_users` / `admin_sessions` with SHA-256-hashed Bearer tokens or `ADMIN_PASSCODE` / `ADMIN_API_TOKEN` env overrides). Public pages display strictly read-only slots with zero booking/edit/clear controls.

## Contents
- `database/schema/mysql_schema.sql` — Complete MySQL 8.0+ DDL (`InnoDB`, `utf8mb4`, `FULLTEXT`, `JSON`, constraints & triggers).
- `database/schema/betbridge_phpmyadmin.sql` — Zero-`DELIMITER` phpMyAdmin-ready SQL import file (MySQL 8.0+ / MariaDB 10.4+).
- `database/migrations/` — Initial schema migration + incremental `2026_12_22_000002_add_affiliates_ads_support_social_features.php` (including `admin_users`, `admin_sessions`, and site/telegram `site_settings`).
- `database/seeders/BookmakerAndMarketSeeder.php` — Seeds all 19 bookmakers (with `Gokabet` & `Stake` source-only, `base_url` for referral codes), all **30 canonical football markets** + short-form aliases, `site_settings`, and sample `converted_codes`.
- `app/Support/CanonicalMarkets.php` — Collision-free constant dictionary of all 30 canonical markets, aliases, categories, and `CS`/`NG` disambiguation engine.
- `app/Services/` — `SportmonksService`, `LivescoreService`, `RelayApiService`, `SchemaTranslatorService`, `SiteConfigService`, `QuotaService`, `EntityMatcherService`, `PreMatchGuardService`, `ConversionService`, `MergeService`, `SsrfGuard`, `TelegramWebhookService`.
- `app/Http/Controllers/Api/V1/` — `LivescoreController`, `RelayApiController`, `AdminAuthController`, `PublicConfigController`, and `AdminSettingsController` for SportMonks v3 livescores/match center, real-time v1 REST + SSE endpoints, web admin login/bootstrap, public config, live feed (5 rows), referral clicks, branding/hero/footer/Telegram Bot, Buy Me a Coffee, Contact/Social links, ad placements (3 max/page), and stored converted codes log.
- `app/Http/Middleware/` — `AuthenticateAdmin`, `AuthenticateApiKey` & `IdempotencyMiddleware`.
- `app/Jobs/ProcessConversionJob.php` — Queue worker with layer-2 target capability guard and quota rollback.
- `Dockerfile`, `docker-compose.yml`, `nginx/default.conf`, `public/.htaccess`.

## Quick Start (Docker VPS / Cloud VM)
```bash
cd Betbrige
cp .env.example .env
# Edit .env with strong database, Redis, S3, and webhook secrets
docker compose up -d --build
docker compose exec app php artisan key:generate
docker compose exec app php artisan migrate --seed
```
API health check: `GET http://localhost:8080/health`

## phpMyAdmin Direct Import
1. Create a MySQL database (utf8mb4) in phpMyAdmin.
2. Open **Import** and upload `Betbrige/database/schema/betbridge_phpmyadmin.sql`.

## Shared / cPanel Hosting Notes
1. Upload the contents of `Betbrige/` above `public_html` (or point the subdomain document root directly to `Betbrige/public`).
2. `public/.htaccess` forwards `Authorization` and `X-API-Key` headers cleanly to PHP.
3. Run `composer install --no-dev --optimize-autoloader`, `php artisan key:generate`, and `php artisan migrate --seed`.
4. Add a cron job for scheduled cleanup: `* * * * * php /path/to/Betbrige/artisan schedule:run >> /dev/null 2>&1`.
5. Run queue workers under Supervisor (VPS) or a minute-based cron (`php artisan queue:work --stop-when-empty`).
