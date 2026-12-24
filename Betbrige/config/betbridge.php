<?php

return [
    'brand_name' => 'SwapMySlip',
    'support_brand_title' => 'Support SwapMySlip',
    'telegram_handle' => '@swapmyslipBot',

    'admin' => [
        'email' => env('ADMIN_EMAIL', ''),
        'passcode' => env('ADMIN_PASSCODE', ''),
        'api_token' => env('ADMIN_API_TOKEN', ''),
    ],

    'site' => [
        'brand_prefix' => env('SITE_BRAND_PREFIX', 'SwapMy'),
        'brand_accent' => env('SITE_BRAND_ACCENT', 'Slip'),
        'hero_title' => env('SITE_HERO_TITLE', 'Free Bet Code Converter'),
        'hero_subtitle' => env(
            'SITE_HERO_SUBTITLE',
            'Instantly convert, merge, inspect, and extract booking codes across 19 bookmakers in Nigeria, Ghana, Kenya, and international markets. Totally free for everyone.'
        ),
        'footer_tagline' => env('SITE_FOOTER_TAGLINE', 'Nigeria, Ghana, Kenya & International'),
        'footer_disclaimer' => env('SITE_FOOTER_DISCLAIMER', '18+ Please bet responsibly'),
    ],

    'telegram_card' => [
        'enabled' => (bool) env('TELEGRAM_CARD_ENABLED', true),
        'title' => env('TELEGRAM_CARD_TITLE', 'Telegram Bot'),
        'handle' => env('TELEGRAM_CARD_HANDLE', '@swapmyslipBot'),
        'url' => env('TELEGRAM_CARD_URL', 'https://t.me/swapmyslipBot'),
        'description' => env(
            'TELEGRAM_CARD_DESCRIPTION',
            'Forward any booking code or bet slip screenshot in Telegram to convert instantly and receive live match score & prediction alerts.'
        ),
        'button_label' => env('TELEGRAM_CARD_BUTTON_LABEL', 'Copy @swapmyslipBot'),
    ],

    'prematch_buffer_seconds' => (int) env('BETBRIDGE_PREMATCH_BUFFER_SECONDS', 120),
    'default_odds_tolerance' => (float) env('BETBRIDGE_DEFAULT_ODDS_TOLERANCE', 5.0),
    'ocr_signed_url_ttl_minutes' => (int) env('BETBRIDGE_OCR_SIGNED_URL_TTL_MINUTES', 15),
    'ocr_max_bytes' => 10 * 1024 * 1024, // 10 MB

    'live_odds_badge' => [
        'enabled' => (bool) env('LIVE_ODDS_BADGE_ENABLED', true),
        'movement_colors' => [
            'up' => '#22C55E',
            'up_text' => '#4ADE80',
            'down' => '#EF4444',
            'down_text' => '#F87171',
            'neutral' => '#22D3EE',
        ],
    ],

    'live_feed' => [
        'limit' => (int) env('LIVE_FEED_LIMIT', 5),
        'ad_after_row' => (int) env('LIVE_FEED_AD_AFTER_ROW', 3),
    ],

    'ads' => [
        'max_per_page' => (int) env('MAX_ADS_PER_PAGE', 3),
        'allowed_formats' => ['link', 'html', 'javascript'],
        'max_code_length' => (int) env('MAX_AD_CODE_LENGTH', 20000),
        'sandbox_policies' => [
            'html' => 'allow-popups allow-popups-to-escape-sandbox',
            'javascript' => 'allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms',
        ],
        'slots' => [
            'left-sidebar' => ['page' => 'home', 'dimensions' => '300x250', 'label' => 'Left Sidebar Spot'],
            'right-sidebar' => ['page' => 'home', 'dimensions' => '300x250', 'label' => 'Right Sidebar Spot (Below Support SwapMySlip)'],
            'feed-native' => ['page' => 'home', 'dimensions' => 'Fluidx56', 'label' => 'Live Feed Native Row (After 3rd)'],
            'page-header-leaderboard' => ['page' => 'global', 'exclude_pages' => ['home', 'converter', 'admin'], 'dimensions' => '728x90', 'label' => 'After Header (All Pages Except Home)'],
            'page-footer-leaderboard' => ['page' => 'global', 'exclude_pages' => ['home', 'converter', 'admin'], 'dimensions' => '728x90', 'label' => 'Before Footer (All Pages Except Home)'],
        ],
    ],

    'support' => [
        'enabled' => (bool) env('BUY_ME_A_COFFEE_ENABLED', true),
        'url' => env('BUY_ME_A_COFFEE_URL', 'https://buymeacoffee.com/swapmyslip'),
        'label' => env('BUY_ME_A_COFFEE_LABEL', 'Buy Me a Coffee'),
        'title' => env('BUY_ME_A_COFFEE_TITLE', 'Support SwapMySlip'),
        'description' => env(
            'BUY_ME_A_COFFEE_DESCRIPTION',
            'SwapMySlip is totally free for every bettor. Support server costs & new bookmaker routes with a coffee.'
        ),
    ],

    'contact' => [
        'email' => env('CONTACT_EMAIL', 'support@swapmyslip.app'),
        'whatsapp_url' => env('CONTACT_WHATSAPP_URL', 'https://wa.me/2348000000000'),
        'telegram_url' => env('CONTACT_TELEGRAM_URL', 'https://t.me/swapmyslipBot'),
        'brand_colors' => [
            'email' => '#EA4335',
            'whatsapp' => '#25D366',
            'telegram' => '#26A5E4',
        ],
    ],

    'social' => [
        'x_url' => env('SOCIAL_X_URL', 'https://x.com/swapmyslip'),
        'instagram_url' => env('SOCIAL_INSTAGRAM_URL', 'https://instagram.com/swapmyslip'),
        'facebook_url' => env('SOCIAL_FACEBOOK_URL', 'https://facebook.com/swapmyslip'),
        'brand_colors' => [
            'x' => '#FFFFFF',
            'instagram' => 'linear-gradient(45deg, #F58529, #DD2A7B, #8134AF, #515BD4)',
            'facebook' => '#1877F2',
        ],
    ],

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

    'sportmonks' => [
        'token' => env('SPORTMONKS_API_TOKEN', ''),
        'base_url' => env('SPORTMONKS_BASE_URL', 'https://api.sportmonks.com/v3/football'),
        'timezone' => env('SPORTMONKS_TIMEZONE', 'UTC'),
        'max_pages' => (int) env('SPORTMONKS_MAX_PAGES', 15),
        'per_page' => (int) env('SPORTMONKS_PER_PAGE', 100),
    ],

    'webhook_hmac_secret' => env('BETBRIDGE_WEBHOOK_HMAC_SECRET', ''),
    'frontend_url' => env('FRONTEND_URL', 'https://swapmyslip.app'),

    'disclaimer' => '18+ Please bet responsibly. Pre-match odds can move prior to bet placement.',
];
