<?php

use App\Http\Controllers\Api\V1\AdminController;
use App\Http\Controllers\Api\V1\ApiKeyController;
use App\Http\Controllers\Api\V1\BankrollController;
use App\Http\Controllers\Api\V1\ConversionController;
use App\Http\Controllers\Api\V1\IntelligenceController;
use App\Http\Controllers\Api\V1\MergeController;
use App\Http\Controllers\Api\V1\OcrController;
use App\Http\Controllers\Api\V1\SlipController;
use App\Http\Controllers\Api\V1\TelegramWebhookController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->middleware(['api.key'])->group(function () {
    // Public read routes (SWR cached, PII scrubbed)
    Route::get('/conversions/public-feed', [ConversionController::class, 'publicFeed']);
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

    // Admin Operations Console
    Route::prefix('admin')->group(function () {
        Route::get('/overview', [AdminController::class, 'overview']);
        Route::get('/bookmakers', [AdminController::class, 'bookmakers']);
        Route::patch('/bookmakers/{code}', [AdminController::class, 'updateBookmaker']);
        Route::post('/bookmakers/{code}/reset-circuit', [AdminController::class, 'resetCircuit']);
        Route::get('/ocr-reviews', [AdminController::class, 'ocrReviews']);
        Route::patch('/ocr-reviews/{id}', [AdminController::class, 'reviewOcr']);
        Route::get('/audit-logs', [AdminController::class, 'auditLogs']);
    });
});
