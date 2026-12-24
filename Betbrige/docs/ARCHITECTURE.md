# SwapMySlip Backend Architecture, Domain Logic & API Specification

This document defines the production engineering specification for **SwapMySlip** (formerly BetBridge, implemented in Laravel 11 + MySQL 8.0 + Redis 7 + S3-compatible storage inside `/Betbrige`).

---

## 1. Core Domain Logic & Edge Cases

### 1.1 Pre-Match Enforcement
- Every selection passes `PreMatchGuardService` before inclusion in target slip generation.
- Configurable buffer (`BETBRIDGE_PREMATCH_BUFFER_SECONDS`, default `120` seconds).
- If `event.status !== 'PRE_MATCH'` **OR** `event.kickoff_at <= NOW() + buffer`:
  - The item is excluded from the target slip.
  - Persisted in `conversion_items` with `disposition = 'SKIPPED_LIVE'` and a clear `skip_reason`.
- If **all** legs are skipped, the job completes with `status = 'FAILED'`, `error_code = 'NO_PREMATCH_SELECTIONS'`, and **refunds the user's quota atomically**.

### 1.2 Fuzzy Entity Resolution (No False Merges)
Matching cross-bookmaker team names runs in a strict 3-stage pipeline (`EntityMatcherService`):
1. **Hard Normalization & Squad Guard:**
   - Lowercase, strip diacritics, remove noise suffixes/sponsors (`FC`, `SC`, `AFC`, `CF`, `Sponsored by ...`).
   - Extract `squad_category` (`SENIOR`, `U23`, `U21`, `U19`, `RESERVE`, `WOMEN`).
   - **Invariant:** Teams with different `squad_category` values can **never** match (prevents merging `Arsenal` with `Arsenal U21` or `Arsenal Women`).
2. **Exact Alias Lookup:**
   - Query `team_aliases` / `league_aliases` scoped by bookmaker first, then global canonical alias.
3. **MySQL 8 `FULLTEXT` + Normalized Similarity Re-ranking:**
   - Filter candidates by same `sport_id`, same `squad_category`, and kickoff window `±90 minutes`.
   - Accept automatically only when similarity `>= 0.86` **and** gap over second-best candidate `>= 0.10`.
   - Otherwise record `disposition = 'SKIPPED_AMBIGUOUS_MATCH'` for human/dictionary review.

### 1.3 Source-Only Bookmakers (`supports_target = false`)
Platforms such as **Gokabet** and **Stake** are read-only sources. Enforced at **three layers**:
1. **HTTP Validation:** `POST /v1/conversions` rejects `target` where `supports_target = false` with `422 BOOKMAKER_SOURCE_ONLY`.
2. **Queue Worker:** `ProcessConversionJob` re-checks live database flags before dispatching upstream HTTP calls.
3. **MySQL Trigger/Constraint:** `chk_source_only_cannot_merge` and `trg_enforce_conversion_bookmakers` prevent invalid rows even from direct SQL writes.

### 1.4 Same-Bookmaker Merge & Deduplication
- `POST /v1/merges` enforces identical `bookmaker_id` across all codes (validated in Laravel + `trg_enforce_same_bookmaker_merge`).
- Exact duplicates `(event_id, market_id, selection_code)` collapse into a single leg and increment `deduplicated_count`.
- **Conflicting markets** on the same event inside the same `conflict_group` (e.g., `1X2 Home Win` + `Double Chance X2`):
  - Controlled by `conflict_strategy`:
    - `REJECT` → returns `409 MERGE_CONFLICT` with the exact conflicting event IDs.
    - `KEEP_FIRST` → preserves the first code's pick.
    - `KEEP_HIGHEST_ODDS` (default) → keeps the highest-odds leg and increments `conflicts_detected`.

### 1.5 Quota & Idempotency (Atomic + Rollback)
- All mutating endpoints (`POST /v1/conversions`, `POST /v1/merges`) accept `Idempotency-Key` (header).
- **Redis Lock + MySQL InnoDB Transaction:**
  1. Check `idempotency:{key}` in Redis / `conversion_jobs.idempotency_key`. If already exists, return the stored response immediately with `X-Idempotent-Replay: true` (zero extra quota consumed).
  2. Atomically increment `usage_quotas.daily_reserved` and `monthly_reserved` via Redis Lua / row lock `SELECT ... FOR UPDATE`.
  3. On worker **success**: convert `reserved` → `used`.
  4. On upstream **failure** / timeout / zero matched legs: decrement `reserved`, set `quota_refunded = true`, and record `QUOTA_ROLLBACK` in `audit_logs`.

---

## 2. REST API Specification (`/v1`)

### Authentication Schemes
- **Web / Telegram:** `Authorization: Bearer <JWT>`
- **B2B Developer API:** `X-API-Key: bb_live_<secret>` (looked up by SHA-256 hash in `api_keys.key_hash`; raw secret is never stored)
- **Telegram Webhook:** `X-Telegram-Bot-Api-Secret-Token` matched with `hash_equals()`.

### Standard Error Envelope
```json
{
  "error": {
    "code": "BOOKMAKER_SOURCE_ONLY",
    "message": "Stake supports source extraction only and cannot be used as a conversion target.",
    "details": { "bookmaker": "stake", "supports_target": false },
    "request_id": "req_01JXYZ89ABC"
  }
}
```

### Cursor Pagination
List endpoints accept `?cursor=<opaque_token>&limit=25` (max `100`) and return:
```json
{
  "data": [],
  "pagination": { "next_cursor": "eyJjIjoiMjAyNi0xMi0yMVQxMDowMDowMFoifQ==", "has_more": true }
}
```

### Key Endpoints & Examples

#### `POST /v1/conversions`
Headers: `Idempotency-Key: idem_58cflyl_001`
```json
// Request
{
  "source_bookmaker": "bet9ja",
  "target_bookmaker": "sportybet",
  "code": "58CFLYL",
  "odds_variance_tolerance": 5.0,
  "prematch_buffer_seconds": 120
}
// Response (202 Accepted or 200 OK on fast hit)
{
  "id": "job_98241",
  "status": "PARTIAL",
  "source_code": "58CFLYL",
  "target_code": "QGF38Q",
  "source_total_odds": 24.82,
  "target_total_odds": 25.44,
  "matched_count": 7,
  "skipped_count": 1,
  "latency_ms": 1420,
  "quota_remaining": { "daily": 42, "monthly": 841 }
}
```

#### `GET /v1/conversions/:id` & `GET /v1/conversions`
Returns full item list with `disposition` (`MATCHED`, `SKIPPED_LIVE`, `SKIPPED_UNAVAILABLE`, `SKIPPED_ODDS_CHANGED`, `SKIPPED_AMBIGUOUS_MATCH`).

#### `GET /v1/conversions/public-feed`
Unauthenticated SWR-cached (5s) feed with PII stripped (`user_id`, `ip_address`, `email` never exposed).

#### `POST /v1/merges`
```json
{
  "bookmaker": "sportybet",
  "codes": ["QGF38Q", "SB771M"],
  "conflict_strategy": "KEEP_HIGHEST_ODDS"
}
```

#### `GET /v1/slips/inspect?bookmaker=bet9ja&code=58CFLYL&compare_code=MS720K&compare_bookmaker=msport`
Returns legs, implied probability, risk classification, and optional side-by-side overlap.

#### `POST /v1/ocr/extractions`
`multipart/form-data` with `image` (`jpg/png/webp`, max `10MB`) and `target_bookmaker`. Stores object privately in S3 and returns signed 15-minute review URL only to the owner/admin.

#### `GET /v1/safe-bets`
Returns the 6 tiers (`SAFE_2`, `SAFE_5`, `SAFE_10`, `SAFE_20`, `SAFE_50`, `SAFE_100_PLUS`) with tier gating based on active subscription.

#### `GET /v1/predictions`, `GET /v1/arbitrage`, `CRUD /v1/bankroll/entries`, `CRUD /v1/api-keys`, `POST /v1/webhooks/telegram`
All wired inside `/Betbrige/routes/api.php`.

---

## 3. Workers, Caching & Security Controls
- **Per-Bookmaker Queues:** `conv:sportybet`, `conv:bet9ja`, `conv:1xbet`, etc. Each worker obeys `bookmakers.rate_limit_rpm` via Redis token buckets.
- **Circuit Breakers:** Track rolling 60s error rate per bookmaker; trip `CLOSED -> OPEN` at `>= 15%` errors across 20+ calls; probe `HALF_OPEN` after 60s.
- **SWR Caching:** Public feed (`5s`), Safe Bets (`60s`), Predictions (`120s`), Bookmaker metadata (`300s`).
- **SSRF Protection (`SsrfGuard`):** Block private/loopback/link-local/metadata IP ranges (`10.0.0.0/8`, `127.0.0.0/8`, `169.254.169.254`, `172.16.0.0/12`, `192.168.0.0/16`, `::1`) on outbound webhooks and scraper URLs. Enforce HTTPS-only webhook destinations.
- **PII Scrubbing:** Public feed SQL selects only `source_bookmaker_id`, `target_bookmaker_id`, codes, counts, and timestamps.
- **Short-Lived Signed OCR URLs:** Uploaded images live in a private S3 bucket (`acl=private`), auto-expired via lifecycle rule after `24h`, and served with `temporaryUrl(..., now()->addMinutes(15))`.
- **Responsible Gambling & Pre-Match Disclaimers:** Every API conversion payload carries pre-match status notes; UI displays `18+ Please bet responsibly`.

---

## 4. Platform Features & Policy Sync (SwapMySlip)
- **Brand, Logo & Hidden Admin Routing:** Rebranded to **SwapMySlip** (`SwapMy` white + `Slip` cyan `#06B6D4` in both header and footer logos; `@swapmyslipBot`, `https://swapmyslip.app`). Admin links are removed from header and footer; operators access the console via `/#admin` or `/admin`.
- **Converted Codes Log & Live Counters:** `ProcessConversionJob` records completed jobs in `converted_codes` so totals update live on Home, Login/Sign Up, and Admin Overview (`GET /v1/config/public`, `GET /v1/admin/converted-codes`).
- **Live Odds Fluctuation Badge:** Controlled via `live_odds_badge_enabled` in `site_settings` and exposes `movement_colors` (`GET /v1/config/public`) / `odds_movement_colors` (`GET /v1/conversions/public-feed`) with green (`#22C55E` / `#4ADE80`) for increasing odds, red (`#EF4444` / `#F87171`) for reducing odds, and cyan (`#22D3EE`) for neutral live state.
- **Live Conversions Feed:** Capped at **5 recent routes** (`live_feed_limit = 5`) with an in-feed native ad placed after the **3rd** row (`live_feed_ad_after_row = 3`).
- **Ad Placement Cap (3 Ads Max Per Page) & Creative Formats:** `ad_placements` and `SiteConfigService::saveAdPlacement()` allow 5 slots (`left-sidebar`, `right-sidebar` below Support SwapMySlip, `feed-native` after 3rd feed row on Home; `page-header-leaderboard` after header and `page-footer-leaderboard` before footer on every public page **except** Home/Converter and Admin), reject more than **3 active ads per page**, and accept `ad_format` values of `link`, `html`, or `javascript` (`custom_code` up to 20,000 chars). Public config exposes isolated iframe `srcdoc`, `exclude_pages`, and strict `sandbox` policies (`html` without `allow-scripts`; `javascript` with `allow-scripts` and without `allow-same-origin` or `allow-top-navigation`).
- **Buy Me a Coffee / Support SwapMySlip:** Stored in `site_settings` (`buy_me_a_coffee_*`) and managed via `PUT /v1/admin/settings/support` with strict `http://`/`https://` URL validation.
- **Bookmaker Affiliate Referral Codes:** `bookmakers` stores `affiliate_code`, `referral_url`, `affiliate_enabled`, and `affiliate_clicks`; managed via `PUT/DELETE /v1/admin/bookmakers/{code}/affiliate` and tracked via `POST /v1/bookmakers/{code}/affiliate-click`.
- **Contact Us & Follow Us Footer Links:** Stored in `site_settings` (`contact_email`, `contact_whatsapp_url`, `contact_telegram_url`, `social_x_url`, `social_instagram_url`, `social_facebook_url`), managed via `PUT /v1/admin/settings/social`, exposed with official brand colors (`brand_colors` in `GET /v1/config/public`: Email `#EA4335`, WhatsApp `#25D366`, Telegram `#26A5E4`, X `#FFFFFF`, Instagram gradient, Facebook `#1877F2`), and rendered above the final brand/links/Buy Me a Coffee footer row with tightened vertical spacing beneath the Live Conversions Feed (`32px`).
- **Admin-Only Editing & Web Admin Auth:** Public pages render zero editing, booking, or clear controls (empty ad slots are passive read-only placeholders; live ads open sponsor links directly). All `/v1/admin/*` routes are protected by `AuthenticateAdmin` (`admin.auth`), accepting a SHA-256-hashed 24h Bearer session issued by `POST /v1/admin/login` or one-time `POST /v1/admin/bootstrap` (overridden when `ADMIN_PASSCODE` is configured) or optional `X-Admin-Token` matching `ADMIN_API_TOKEN`. Branding, hero copy, footer tagline/disclaimer, live odds badge, and Telegram Bot sidebar card settings are edited via `PUT /v1/admin/settings/site`.
- **Deterministic Schema Translator & Entity Resolution Engine (`POST /v1/translate`, `GET /v1/markets`):** `SchemaTranslatorService` + `App\Support\CanonicalMarkets` convert raw `source_selections` against a target bookmaker's `target_catalog` using accent/punctuation/suffix stripping (`United -> Utd`), strict squad isolation (`SENIOR`, `WOMEN`, `U17`, `U19`, `U21`, `U23`, `RESERVE`/`II`/`B`), a **±15-minute** kickoff window, a **≥ 0.85** confidence threshold, the **top 30 standardized football betting markets** with `CS` (`CORRECT_SCORE` vs `CLEAN_SHEET`) and `NG` (`BTTS` [No] vs `NO_GOALSCORER`) collision disambiguation, preserved dynamic specifiers, additive `canonical_market_key`/`canonical_market_name`/`short_form` metadata, and exact skip codes (`NOT_FOUND`, `MARKET_UNAVAILABLE`, `LOW_CONFIDENCE`, `LIVE_EVENT`).
- **Real-Time v1 REST + SSE API Suite (`RelayApiController` / `RelayApiService`):** Implements `GET /v1/bookmakers`, `GET /v1/markets` (searchable 30-market dictionary + disambiguation rules), `GET /v1/usage`, `POST /v1/convert`, `POST /v1/merge`, `POST /v1/code/load`, `POST /v1/code/compare`, `POST /v1/ocr`, `GET /v1/odds`, and `GET /v1/odds/stream` (`text/event-stream` SSE pushing live odds deltas every 2.5s across 8 markets with `best_bookie`, `arb_summary`, and `closest_to_arb`), returning `X-API-Mode` and `X-RateLimit-*` response headers.
- **Daily Livescores & Match Center — SportMonks Football API v3 (`SportmonksService` / `LivescoreService` / `LivescoreController`):** Reads `SPORTMONKS_API_TOKEN` from server `.env` (never exposed to browser clients), paginates `GET /v3/football/fixtures/date/{YYYY-MM-DD}` (`per_page=100` until `has_more === false`) to extract **all daily matches**, merges `/livescores/inplay` deltas, caches snapshots via Redis/Cache (`15s` today, `10m` other dates, `60s` match detail, `5m` standings/H2H), and exposes `GET /v1/livescores/status`, `GET /v1/livescores`, `GET /v1/livescores/fixtures/{fixtureId}`, `GET /v1/livescores/standings/{seasonId}`, `GET /v1/livescores/h2h/{homeTeamId}/{awayTeamId}`, and SSE `GET /v1/livescores/stream` — with a graceful preview schema fallback when `SPORTMONKS_API_TOKEN` is unset.

