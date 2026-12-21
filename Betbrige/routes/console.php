<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schedule;

// Prune expired OCR metadata daily (S3 lifecycle rule deletes raw objects after 24h)
Schedule::call(function () {
    DB::table('ocr_extractions')
        ->where('expires_at', '<', now())
        ->whereIn('status', ['UPLOADED', 'REJECTED', 'FAILED'])
        ->delete();
})->daily();

// Expire stale arbitrage opportunities every 5 minutes
Schedule::call(function () {
    DB::table('arbitrage_opportunities')
        ->where('is_active', true)
        ->whereNotNull('expires_at')
        ->where('expires_at', '<', now())
        ->update(['is_active' => false]);
})->everyFiveMinutes();
