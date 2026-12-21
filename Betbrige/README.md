# Betbrige — BetBridge Hosting-Ready Laravel 11 Backend

Production-ready **Laravel 11 + MySQL 8.0 + Redis 7 + S3** backend package for **BetBridge**, including the normalized 27-table InnoDB schema, domain guards, `/v1` REST API controllers, queue workers, and Docker/Nginx/cPanel deployment files.

## Contents
- `database/schema/mysql_schema.sql` — Complete MySQL 8.0+ DDL (`InnoDB`, `utf8mb4`, `FULLTEXT` indexes, `JSON` columns, enums, composite indexes, source-only `CHECK` constraints & triggers).
- `database/migrations/` & `database/seeders/BookmakerAndMarketSeeder.php` — Seeds all 19 bookmakers (with `Gokabet` and `Stake` marked source-only) and canonical markets (`1X2`, `DC`, `OU_2_5`, `BTTS`, `AH`, `1UP_2UP` + `GG/NG` alias).
- `app/Http/Middleware/` — `AuthenticateApiKey` (SHA-256 hash lookup + RPM rate limiting) & `IdempotencyMiddleware` (Redis lock replay guard).
- `app/Services/` — `QuotaService`, `EntityMatcherService`, `PreMatchGuardService`, `ConversionService`, `MergeService`, `SsrfGuard`, `TelegramWebhookService`.
- `app/Http/Controllers/Api/V1/` — Full `/v1` API including Admin Console endpoints (`/v1/admin/*`).
- `app/Jobs/ProcessConversionJob.php` — Queue worker with layer-2 target capability guard and automatic quota rollback on failure.
- `docs/ARCHITECTURE.md` — Detailed domain logic, edge cases, API contract & security documentation.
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

## Shared / cPanel Hosting Notes
1. Upload the contents of `Betbrige/` above `public_html` (or point the subdomain document root directly to `Betbrige/public`).
2. `public/.htaccess` forwards `Authorization` and `X-API-Key` headers cleanly to PHP.
3. Run `composer install --no-dev --optimize-autoloader`, `php artisan key:generate`, and `php artisan migrate --seed`.
4. Add a cron job for scheduled cleanup: `* * * * * php /path/to/Betbrige/artisan schedule:run >> /dev/null 2>&1`.
5. Run queue workers under Supervisor (VPS) or a minute-based cron (`php artisan queue:work --stop-when-empty`).

## Railway / Render Deployment
- Set root directory to `Betbrige`, point to `Dockerfile`, attach managed MySQL 8.0 + Redis 7 services, copy variables from `.env.example`, and set the worker service command to `php artisan queue:work redis`.
