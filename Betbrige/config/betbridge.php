<?php

return [
    'prematch_buffer_seconds' => (int) env('BETBRIDGE_PREMATCH_BUFFER_SECONDS', 120),
    'default_odds_tolerance' => (float) env('BETBRIDGE_DEFAULT_ODDS_TOLERANCE', 5.0),
    'ocr_signed_url_ttl_minutes' => (int) env('BETBRIDGE_OCR_SIGNED_URL_TTL_MINUTES', 15),
    'ocr_max_bytes' => 10 * 1024 * 1024, // 10 MB

    'circuit_breaker' => [
        'error_threshold' => (float) env('BETBRIDGE_CIRCUIT_ERROR_THRESHOLD', 0.15),
        'min_samples' => (int) env('BETBRIDGE_CIRCUIT_MIN_SAMPLES', 20),
        'cooldown_seconds' => 60,
    ],

    'quotas' => [
        'FREE' => ['daily' => 10, 'monthly' => 150, 'ocr_daily' => 2],
        'WEEKLY' => ['daily' => 50, 'monthly' => 1000, 'ocr_daily' => 15],
        'PRO' => ['daily' => 500, 'monthly' => 10000, 'ocr_daily' => 100],
    ],

    'telegram' => [
        'webhook_secret' => env('BETBRIDGE_TELEGRAM_WEBHOOK_SECRET', ''),
        'bot_token' => env('BETBRIDGE_TELEGRAM_BOT_TOKEN', ''),
    ],

    'webhook_hmac_secret' => env('BETBRIDGE_WEBHOOK_HMAC_SECRET', ''),
    'frontend_url' => env('FRONTEND_URL', 'https://betbridge.app'),

    'disclaimer' => '18+ Please bet responsibly. Pre-match odds can move prior to bet placement.',
];
