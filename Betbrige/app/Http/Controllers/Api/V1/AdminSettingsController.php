<?php

namespace App\Http\Controllers\Api\V1;

use App\Services\SiteConfigService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class AdminSettingsController
{
    public function __construct(
        private readonly SiteConfigService $configService
    ) {}

    public function getSettings(): JsonResponse
    {
        return response()->json($this->configService->getAllSettings());
    }

    /**
     * PUT /v1/admin/settings/site
     * Updates website branding, hero copy, footer tagline/disclaimer, live odds badge, and Telegram Bot card.
     */
    public function updateSiteContent(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'brand_prefix' => ['required', 'string', 'max:24'],
            'brand_accent' => ['required', 'string', 'max:24'],
            'hero_title' => ['required', 'string', 'max:80'],
            'hero_subtitle' => ['required', 'string', 'max:280'],
            'footer_tagline' => ['required', 'string', 'max:90'],
            'footer_disclaimer' => ['required', 'string', 'max:90'],
            'live_odds_badge_enabled' => ['required', 'boolean'],
            'telegram_enabled' => ['required', 'boolean'],
            'telegram_title' => ['required', 'string', 'max:40'],
            'telegram_handle' => ['required', 'string', 'max:48'],
            'telegram_url' => ['nullable', 'string', 'max:512'],
            'telegram_description' => ['required', 'string', 'max:240'],
            'telegram_button_label' => ['required', 'string', 'max:40'],
        ]);

        try {
            $safeTelegramUrl = $this->configService->sanitizeHttpUrl($validated['telegram_url'] ?? '', true);
        } catch (InvalidArgumentException $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        }

        $rawHandle = trim($validated['telegram_handle']);
        $handle = str_starts_with($rawHandle, '@') ? $rawHandle : '@' . $rawHandle;

        $this->configService->setSettings([
            'site_brand_prefix' => trim($validated['brand_prefix']),
            'site_brand_accent' => trim($validated['brand_accent']),
            'site_hero_title' => trim($validated['hero_title']),
            'site_hero_subtitle' => trim($validated['hero_subtitle']),
            'site_footer_tagline' => trim($validated['footer_tagline']),
            'site_footer_disclaimer' => trim($validated['footer_disclaimer']),
            'live_odds_badge_enabled' => $validated['live_odds_badge_enabled'] ? '1' : '0',
            'telegram_card_enabled' => $validated['telegram_enabled'] ? '1' : '0',
            'telegram_card_title' => trim($validated['telegram_title']),
            'telegram_card_handle' => $handle,
            'telegram_card_url' => $safeTelegramUrl,
            'telegram_card_description' => trim($validated['telegram_description']),
            'telegram_card_button_label' => trim($validated['telegram_button_label']),
        ]);

        return response()->json([
            'updated' => true,
            'settings' => $this->configService->getAllSettings(),
        ]);
    }

    /**
     * PUT /v1/admin/settings/support
     * Updates Buy Me a Coffee / Support SwapMySlip configuration.
     */
    public function updateSupport(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'enabled' => ['required', 'boolean'],
            'url' => ['required', 'string', 'max:512'],
            'button_label' => ['required', 'string', 'max:32'],
            'card_title' => ['required', 'string', 'max:60'],
            'card_description' => ['required', 'string', 'max:220'],
        ]);

        try {
            $safeUrl = $this->configService->sanitizeHttpUrl($validated['url'], false);
        } catch (InvalidArgumentException $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        }

        $this->configService->setSettings([
            'buy_me_a_coffee_enabled' => $validated['enabled'] ? '1' : '0',
            'buy_me_a_coffee_url' => $safeUrl,
            'buy_me_a_coffee_label' => trim($validated['button_label']),
            'buy_me_a_coffee_title' => trim($validated['card_title']),
            'buy_me_a_coffee_description' => trim($validated['card_description']),
        ]);

        return response()->json([
            'updated' => true,
            'support' => $this->configService->getAllSettings()['support'],
        ]);
    }

    /**
     * PUT /v1/admin/settings/social
     * Updates footer Contact Us (Email, WhatsApp, Telegram) & Follow Us (X, Instagram, Facebook) links.
     */
    public function updateSocial(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['nullable', 'string', 'max:160'],
            'whatsapp_url' => ['nullable', 'string', 'max:512'],
            'telegram_url' => ['nullable', 'string', 'max:512'],
            'x_url' => ['nullable', 'string', 'max:512'],
            'instagram_url' => ['nullable', 'string', 'max:512'],
            'facebook_url' => ['nullable', 'string', 'max:512'],
        ]);

        try {
            $pairs = [
                'contact_email' => $this->configService->sanitizeEmail($validated['email'] ?? ''),
                'contact_whatsapp_url' => $this->configService->sanitizeHttpUrl($validated['whatsapp_url'] ?? '', true),
                'contact_telegram_url' => $this->configService->sanitizeHttpUrl($validated['telegram_url'] ?? '', true),
                'social_x_url' => $this->configService->sanitizeHttpUrl($validated['x_url'] ?? '', true),
                'social_instagram_url' => $this->configService->sanitizeHttpUrl($validated['instagram_url'] ?? '', true),
                'social_facebook_url' => $this->configService->sanitizeHttpUrl($validated['facebook_url'] ?? '', true),
            ];
        } catch (InvalidArgumentException $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        }

        $this->configService->setSettings($pairs);

        return response()->json([
            'updated' => true,
            'settings' => $this->configService->getAllSettings(),
        ]);
    }

    /**
     * PUT /v1/admin/bookmakers/{code}/affiliate
     */
    public function updateAffiliate(Request $request, string $code): JsonResponse
    {
        $bookmaker = DB::table('bookmakers')->where('code', strtolower($code))->first();
        if (! $bookmaker) {
            return response()->json(['error' => 'Bookmaker not found.'], 404);
        }

        $validated = $request->validate([
            'enabled' => ['required', 'boolean'],
            'affiliate_code' => ['nullable', 'string', 'max:64'],
            'referral_url' => ['nullable', 'string', 'max:512'],
        ]);

        try {
            $safeUrl = $this->configService->sanitizeHttpUrl($validated['referral_url'] ?? '', true);
        } catch (InvalidArgumentException $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        }

        $affCode = trim((string) ($validated['affiliate_code'] ?? ''));
        if ($validated['enabled'] && $affCode === '' && $safeUrl === '') {
            return response()->json([
                'error' => 'Provide an affiliate code or a custom referral URL before enabling.',
            ], 422);
        }

        DB::table('bookmakers')
            ->where('id', $bookmaker->id)
            ->update([
                'affiliate_enabled' => $validated['enabled'] ? 1 : 0,
                'affiliate_code' => $affCode !== '' ? $affCode : null,
                'referral_url' => $safeUrl !== '' ? $safeUrl : null,
                'updated_at' => now(),
            ]);

        $updated = DB::table('bookmakers')->where('id', $bookmaker->id)->first();

        return response()->json([
            'bookmaker' => $updated->code,
            'affiliate_enabled' => (bool) $updated->affiliate_enabled,
            'affiliate_code' => $updated->affiliate_code,
            'referral_url' => $this->configService->resolveAffiliateUrl($updated),
            'affiliate_clicks' => (int) $updated->affiliate_clicks,
        ]);
    }

    /**
     * DELETE /v1/admin/bookmakers/{code}/affiliate
     */
    public function clearAffiliate(string $code): JsonResponse
    {
        DB::table('bookmakers')
            ->where('code', strtolower($code))
            ->update([
                'affiliate_enabled' => 0,
                'affiliate_code' => null,
                'referral_url' => null,
                'updated_at' => now(),
            ]);

        return response()->json(['cleared' => true, 'bookmaker' => strtolower($code)]);
    }

    /**
     * GET /v1/admin/ads
     */
    public function listAds(): JsonResponse
    {
        return response()->json([
            'max_per_page' => SiteConfigService::MAX_ADS_PER_PAGE,
            'allowed_formats' => SiteConfigService::ALLOWED_AD_FORMATS,
            'max_code_length' => SiteConfigService::MAX_AD_CODE_LENGTH,
            'sandbox_policies' => SiteConfigService::AD_SANDBOX_POLICIES,
            'allowed_slots' => SiteConfigService::ALLOWED_AD_SLOTS,
            'placements' => DB::table('ad_placements')->get()->keyBy('slot_id'),
        ]);
    }

    /**
     * PUT /v1/admin/ads/{slotId}
     * Supports link banners, custom HTML code, and JavaScript ad network tags.
     */
    public function saveAd(Request $request, string $slotId): JsonResponse
    {
        $validated = $request->validate([
            'ad_format' => ['nullable', 'string', 'in:link,html,javascript'],
            'brand_name' => ['required', 'string', 'max:120'],
            'headline' => ['nullable', 'string', 'max:200'],
            'cta_text' => ['nullable', 'string', 'max:48'],
            'target_url' => ['nullable', 'string', 'max:512'],
            'custom_code' => ['nullable', 'string', 'max:' . SiteConfigService::MAX_AD_CODE_LENGTH],
        ]);

        try {
            $placement = $this->configService->saveAdPlacement($slotId, $validated);
        } catch (InvalidArgumentException $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        }

        return response()->json(['saved' => true, 'placement' => $placement]);
    }

    /**
     * DELETE /v1/admin/ads/{slotId}
     */
    public function clearAd(string $slotId): JsonResponse
    {
        DB::table('ad_placements')->where('slot_id', $slotId)->delete();
        return response()->json(['cleared' => true, 'slot_id' => $slotId]);
    }

    /**
     * GET /v1/admin/converted-codes
     */
    public function convertedCodes(Request $request): JsonResponse
    {
        $limit = max(1, min(100, (int) $request->query('limit', 25)));
        $records = DB::table('converted_codes')
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get();

        return response()->json([
            'stats' => $this->configService->getConversionStats(),
            'records' => $records,
        ]);
    }
}
