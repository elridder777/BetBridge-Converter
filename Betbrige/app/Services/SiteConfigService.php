<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class SiteConfigService
{
    public const ALLOWED_AD_SLOTS = [
        'left-sidebar' => ['page_group' => 'home', 'dimensions' => '300x250'],
        'right-sidebar' => ['page_group' => 'home', 'dimensions' => '300x250'],
        'feed-native' => ['page_group' => 'home', 'dimensions' => 'Fluidx56'],
        'safebets-leaderboard' => ['page_group' => 'safe-bets', 'dimensions' => '728x90'],
        'predictions-leaderboard' => ['page_group' => 'predictions', 'dimensions' => '728x90'],
    ];

    public const MAX_ADS_PER_PAGE = 3;

    /**
     * Validate that a URL uses http:// or https:// and reject dangerous schemes.
     */
    public function sanitizeHttpUrl(?string $raw, bool $allowEmpty = true): ?string
    {
        $trimmed = trim((string) $raw);
        if ($trimmed === '') {
            if ($allowEmpty) {
                return '';
            }
            throw new InvalidArgumentException('A valid https:// or http:// URL is required.');
        }

        if (preg_match('/^(javascript|data|vbscript|file):/i', $trimmed)) {
            throw new InvalidArgumentException('Only https:// or http:// links are allowed.');
        }

        $candidate = preg_match('/^https?:\/\//i', $trimmed) ? $trimmed : "https://{$trimmed}";
        if (! filter_var($candidate, FILTER_VALIDATE_URL)) {
            throw new InvalidArgumentException('Enter a valid URL.');
        }

        $scheme = strtolower((string) parse_url($candidate, PHP_URL_SCHEME));
        if (! in_array($scheme, ['http', 'https'], true)) {
            throw new InvalidArgumentException('Only https:// or http:// links are allowed.');
        }

        return $candidate;
    }

    public function sanitizeEmail(?string $raw): string
    {
        $trimmed = trim((string) $raw);
        if ($trimmed === '') {
            return '';
        }
        if (! filter_var($trimmed, FILTER_VALIDATE_EMAIL)) {
            throw new InvalidArgumentException('Enter a valid contact email address.');
        }
        return $trimmed;
    }

    public function resolveAffiliateUrl(object $bookmaker): ?string
    {
        if (! ($bookmaker->affiliate_enabled ?? false)) {
            return null;
        }

        $customUrl = trim((string) ($bookmaker->referral_url ?? ''));
        if ($customUrl !== '') {
            try {
                return $this->sanitizeHttpUrl($customUrl, false);
            } catch (InvalidArgumentException) {
                return null;
            }
        }

        $code = trim((string) ($bookmaker->affiliate_code ?? ''));
        $base = trim((string) ($bookmaker->base_url ?? ''));
        if ($code === '' || $base === '') {
            return null;
        }

        $separator = str_contains($base, '?') ? '&' : '?';
        return $base . $separator . 'ref=' . rawurlencode($code);
    }

    public function getAllSettings(): array
    {
        $rows = DB::table('site_settings')->pluck('setting_value', 'setting_key')->toArray();

        return [
            'max_ads_per_page' => (int) ($rows['max_ads_per_page'] ?? self::MAX_ADS_PER_PAGE),
            'live_feed' => [
                'limit' => (int) ($rows['live_feed_limit'] ?? 5),
                'ad_after_row' => (int) ($rows['live_feed_ad_after_row'] ?? 3),
            ],
            'live_odds_badge' => [
                'enabled' => ($rows['live_odds_badge_enabled'] ?? '1') === '1',
                'movement_colors' => config('betbridge.live_odds_badge.movement_colors'),
            ],
            'site' => [
                'brandPrefix' => (string) ($rows['site_brand_prefix'] ?? config('betbridge.site.brand_prefix')),
                'brandAccent' => (string) ($rows['site_brand_accent'] ?? config('betbridge.site.brand_accent')),
                'heroTitle' => (string) ($rows['site_hero_title'] ?? config('betbridge.site.hero_title')),
                'heroSubtitle' => (string) ($rows['site_hero_subtitle'] ?? config('betbridge.site.hero_subtitle')),
                'footerTagline' => (string) ($rows['site_footer_tagline'] ?? config('betbridge.site.footer_tagline')),
                'footerDisclaimer' => (string) ($rows['site_footer_disclaimer'] ?? config('betbridge.site.footer_disclaimer')),
                'liveOddsBadgeEnabled' => ($rows['live_odds_badge_enabled'] ?? '1') === '1',
            ],
            'telegram' => [
                'enabled' => ($rows['telegram_card_enabled'] ?? '1') === '1',
                'title' => (string) ($rows['telegram_card_title'] ?? config('betbridge.telegram_card.title')),
                'handle' => (string) ($rows['telegram_card_handle'] ?? config('betbridge.telegram_card.handle')),
                'url' => (string) ($rows['telegram_card_url'] ?? config('betbridge.telegram_card.url')),
                'description' => (string) ($rows['telegram_card_description'] ?? config('betbridge.telegram_card.description')),
                'buttonLabel' => (string) ($rows['telegram_card_button_label'] ?? config('betbridge.telegram_card.button_label')),
            ],
            'support' => [
                'enabled' => ($rows['buy_me_a_coffee_enabled'] ?? '1') === '1',
                'url' => (string) ($rows['buy_me_a_coffee_url'] ?? config('betbridge.support.url')),
                'buttonLabel' => (string) ($rows['buy_me_a_coffee_label'] ?? 'Buy Me a Coffee'),
                'cardTitle' => (string) ($rows['buy_me_a_coffee_title'] ?? 'Support SwapMySlip'),
                'cardDescription' => (string) ($rows['buy_me_a_coffee_description'] ?? config('betbridge.support.description')),
            ],
            'contact' => [
                'email' => (string) ($rows['contact_email'] ?? config('betbridge.contact.email')),
                'whatsappUrl' => (string) ($rows['contact_whatsapp_url'] ?? config('betbridge.contact.whatsapp_url')),
                'telegramUrl' => (string) ($rows['contact_telegram_url'] ?? config('betbridge.contact.telegram_url')),
            ],
            'social' => [
                'xUrl' => (string) ($rows['social_x_url'] ?? config('betbridge.social.x_url')),
                'instagramUrl' => (string) ($rows['social_instagram_url'] ?? config('betbridge.social.instagram_url')),
                'facebookUrl' => (string) ($rows['social_facebook_url'] ?? config('betbridge.social.facebook_url')),
            ],
        ];
    }

    public function setSettings(array $pairs): void
    {
        foreach ($pairs as $key => $value) {
            DB::table('site_settings')->updateOrInsert(
                ['setting_key' => $key],
                ['setting_value' => (string) $value, 'updated_at' => now()]
            );
        }
    }

    public function getConversionStats(): array
    {
        $total = (int) DB::table('converted_codes')->count();
        $today = (int) DB::table('converted_codes')
            ->whereDate('created_at', now()->toDateString())
            ->count();
        $matchedLegs = (int) DB::table('converted_codes')->sum('matched_count');
        $activeBookmakers = (int) DB::table('bookmakers')->where('is_active', 1)->count();

        return [
            'total_converted_codes' => $total,
            'converted_today' => $today,
            'total_matched_legs' => $matchedLegs,
            'active_bookmakers' => $activeBookmakers,
        ];
    }

    public function saveAdPlacement(string $slotId, array $payload): array
    {
        if (! isset(self::ALLOWED_AD_SLOTS[$slotId])) {
            throw new InvalidArgumentException("Unsupported ad slot '{$slotId}'. Allowed slots: " . implode(', ', array_keys(self::ALLOWED_AD_SLOTS)));
        }

        $meta = self::ALLOWED_AD_SLOTS[$slotId];
        $activeOnPage = DB::table('ad_placements')
            ->where('page_group', $meta['page_group'])
            ->where('is_active', 1)
            ->where('slot_id', '!=', $slotId)
            ->count();

        if ($activeOnPage >= self::MAX_ADS_PER_PAGE) {
            throw new InvalidArgumentException('Maximum of ' . self::MAX_ADS_PER_PAGE . ' ads per page reached.');
        }

        $targetUrl = $this->sanitizeHttpUrl($payload['target_url'] ?? '', false);

        DB::table('ad_placements')->updateOrInsert(
            ['slot_id' => $slotId],
            [
                'page_group' => $meta['page_group'],
                'dimensions' => $meta['dimensions'],
                'brand_name' => mb_substr(trim((string) $payload['brand_name']), 0, 120),
                'headline' => mb_substr(trim((string) $payload['headline']), 0, 200),
                'cta_text' => mb_substr(trim((string) ($payload['cta_text'] ?? 'Claim Offer')), 0, 48),
                'target_url' => $targetUrl,
                'is_active' => 1,
                'updated_at' => now(),
            ]
        );

        return (array) DB::table('ad_placements')->where('slot_id', $slotId)->first();
    }
}
