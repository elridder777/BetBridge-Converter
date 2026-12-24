<?php

use App\Http\Controllers\Api\V1\AdminAuthController;
use App\Http\Controllers\Api\V1\AdminController;
use App\Http\Controllers\Api\V1\AdminSettingsController;
use App\Http\Controllers\Api\V1\ApiKeyController;
use App\Http\Controllers\Api\V1\BankrollController;
use App\Http\Controllers\Api\V1\ConversionController;
use App\Http\Controllers\Api\V1\IntelligenceController;
use App\Http\Controllers\Api\V1\LivescoreController;
use App\Http\Controllers\Api\V1\MergeController;
use App\Http\Controllers\Api\V1\OcrController;
use App\Http\Controllers\Api\V1\PublicConfigController;
use App\Http\Controllers\Api\V1\RelayApiController;
use App\Http\Controllers\Api\V1\SlipController;
use App\Http\Controllers\Api\V1\TelegramWebhookController;
use Illuminate\Support\Facades\Route;

// Public frontend bootstrap & tracking routes (no API key required)
Route::prefix('v1')->group(function () {
    Route::get('/config/public', [PublicConfigController::class, 'show']);
    Route::get('/conversions/public-feed', [PublicConfigController::class, 'publicFeed']);
    Route::post('/translate', [ConversionController::class, 'translate']);
    Route::post('/bookmakers/{code}/affiliate-click', [PublicConfigController::class, 'trackAffiliateClick']);

    // BetRelay-compatible Real-Time v1 API Suite (REST + SSE odds stream)
    Route::get('/bookmakers', [RelayApiController::class, 'bookmakers']);
    Route::get('/markets', [RelayApiController::class, 'markets']);
    Route::get('/usage', [RelayApiController::class, 'usage']);
    Route::post('/convert', [RelayApiController::class, 'convert']);
    Route::post('/merge', [RelayApiController::class, 'merge']);
    Route::post('/code/load', [RelayApiController::class, 'loadCode']);
    Route::post('/code/compare', [RelayApiController::class, 'compareCodes']);
    Route::post('/ocr', [RelayApiController::class, 'ocr']);
    Route::get('/odds', [RelayApiController::class, 'odds']);
    Route::get('/odds/stream', [RelayApiController::class, 'streamOdds']);

    // Daily Livescores & Match Center (SportMonks Football API v3 + SSE stream)
    Route::get('/livescores/status', [LivescoreController::class, 'status']);
    Route::get('/livescores', [LivescoreController::class, 'index']);
    Route::get('/livescores/fixtures/{fixtureId}', [LivescoreController::class, 'fixtureDetail']);
    Route::get('/livescores/standings/{seasonId}', [LivescoreController::class, 'standings']);
    Route::get('/livescores/h2h/{homeTeamId}/{awayTeamId}', [LivescoreController::class, 'headToHead']);
    Route::get('/livescores/stream', [LivescoreController::class, 'stream']);

    // Web Admin Auth endpoints (public login / one-time first-run setup)
    Route::get('/admin/status', [AdminAuthController::class, 'status']);
    Route::post('/admin/bootstrap', [AdminAuthController::class, 'bootstrap']);
    Route::post('/admin/login', [AdminAuthController::class, 'login']);
    Route::post('/admin/logout', [AdminAuthController::class, 'logout']);
});

Route::prefix('v1')->middleware(['api.key'])->group(function () {
    // Public read routes (SWR cached, PII scrubbed)
    Route::get('/safe-bets', [IntelligenceController::class, 'safeBets']);
    Route::get('/predictions', [IntelligenceController::class, 'predictions']);
    Route::get('/slips/inspect', [SlipController::class, 'inspect']);

    // Telegram Bot Webhook (verified via X-Telegram-Bot-Api-Secret-Token)
    Route::post('/webhooks/telegram', [TelegramWebhookController::class, 'handle']);

    // Conversion & Merge (idempotent + atomic quota reservation)
    Route::post('/conversions', [ConversionController::class, 'store'])->middleware('idempotency');
    Route::get('/conversions/{id}', [ConversionController::class, 'show']);
    Route::get('/conversions', [ConversionController::class, 'index']);
    Route::post('/merges', [MergeController::class, 'store'])->middleware('idempotency');

    // OCR screenshot intake
    Route::post('/ocr/extractions', [OcrController::class, 'store']);
    Route::get('/ocr/extractions/{id}', [OcrController::class, 'show']);

    // Pro intelligence
    Route::get('/arbitrage', [IntelligenceController::class, 'arbitrage']);

    // Authenticated User Resources
    Route::get('/bankroll/entries', [BankrollController::class, 'index']);
    Route::post('/bankroll/entries', [BankrollController::class, 'store']);
    Route::patch('/bankroll/entries/{id}', [BankrollController::class, 'update']);
    Route::delete('/bankroll/entries/{id}', [BankrollController::class, 'destroy']);

    Route::get('/api-keys', [ApiKeyController::class, 'index']);
    Route::post('/api-keys', [ApiKeyController::class, 'store']);
    Route::delete('/api-keys/{id}', [ApiKeyController::class, 'destroy']);

    // Protected Admin Operations Console (requires Bearer session token or X-Admin-Token)
    Route::prefix('admin')->middleware(['admin.auth'])->group(function () {
        Route::get('/overview', [AdminController::class, 'overview']);
        Route::get('/bookmakers', [AdminController::class, 'bookmakers']);
        Route::patch('/bookmakers/{code}', [AdminController::class, 'updateBookmaker']);
        Route::post('/bookmakers/{code}/reset-circuit', [AdminController::class, 'resetCircuit']);

        // Bookmaker Affiliate Referral Codes
        Route::put('/bookmakers/{code}/affiliate', [AdminSettingsController::class, 'updateAffiliate']);
        Route::delete('/bookmakers/{code}/affiliate', [AdminSettingsController::class, 'clearAffiliate']);

        // All Website Editable Settings (Branding/Hero/Footer/Telegram, Socials & Buy Me a Coffee)
        Route::get('/settings', [AdminSettingsController::class, 'getSettings']);
        Route::put('/settings/site', [AdminSettingsController::class, 'updateSiteContent']);
        Route::put('/settings/support', [AdminSettingsController::class, 'updateSupport']);
        Route::put('/settings/social', [AdminSettingsController::class, 'updateSocial']);

        // Ad Inventory Management (admin-only, enforced 3 ads max per page)
        Route::get('/ads', [AdminSettingsController::class, 'listAds']);
        Route::put('/ads/{slotId}', [AdminSettingsController::class, 'saveAd']);
        Route::delete('/ads/{slotId}', [AdminSettingsController::class, 'clearAd']);

        // Stored Converted Codes Log & Live Counts
        Route::get('/converted-codes', [AdminSettingsController::class, 'convertedCodes']);

        Route::get('/ocr-reviews', [AdminController::class, 'ocrReviews']);
        Route::patch('/ocr-reviews/{id}', [AdminController::class, 'reviewOcr']);
        Route::get('/audit-logs', [AdminController::class, 'auditLogs']);
    });
});
