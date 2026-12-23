<?php

namespace App\Http\Controllers\Api\V1;

use App\Services\SiteConfigService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PublicConfigController
{
    public function __construct(
        private readonly SiteConfigService $configService
    ) {}

    /**
     * GET /v1/config/public
     * Exposes swapmyslip public branding, Buy Me a Coffee, Contact/Social links,
     * ad placements (max 3/page), live feed rules (5 rows, ad after 3rd),
     * live odds badge flag, bookmaker referral URLs, and conversion counters.
     */
    public function show(): JsonResponse
    {
        $settings = $this->configService->getAllSettings();
        $bookmakers = DB::table('bookmakers')
            ->where('is_active', 1)
            ->orderBy('name')
            ->get()
            ->map(function ($bm) {
                return [
                    'code' => $bm->code,
                    'name' => $bm->name,
                    'short_code' => $bm->short_code,
                    'regions' => json_decode((string) $bm->regions, true) ?? [],
                    'source_only' => ((int) $bm->supports_target) === 0,
                    'affiliate_code' => $bm->affiliate_enabled ? $bm->affiliate_code : null,
                    'referral_url' => $this->configService->resolveAffiliateUrl($bm),
                ];
            })
            ->values();

        $ads = DB::table('ad_placements')
            ->where('is_active', 1)
            ->get()
            ->map(function ($ad) {
                $format = $ad->ad_format ?? 'link';
                $code = (string) ($ad->custom_code ?? '');
                $slotMeta = SiteConfigService::ALLOWED_AD_SLOTS[$ad->slot_id] ?? [];
                return [
                    'slot_id' => $ad->slot_id,
                    'page_group' => $ad->page_group ?? ($slotMeta['page_group'] ?? 'home'),
                    'dimensions' => $ad->dimensions ?? ($slotMeta['dimensions'] ?? ''),
                    'exclude_pages' => $slotMeta['exclude_pages'] ?? [],
                    'ad_format' => $format,
                    'brand_name' => $ad->brand_name,
                    'headline' => $ad->headline,
                    'cta_text' => $ad->cta_text,
                    'target_url' => $ad->target_url,
                    'custom_code' => $code,
                    'sandbox' => $format === 'link' ? null : (SiteConfigService::AD_SANDBOX_POLICIES[$format] ?? SiteConfigService::AD_SANDBOX_POLICIES['html']),
                    'srcdoc' => ($format !== 'link' && $code !== '') ? $this->configService->buildSandboxedAdSrcDoc($format, $code) : null,
                    'updated_at' => $ad->updated_at,
                ];
            })
            ->keyBy('slot_id');

        return response()->json([
            'brand' => 'SwapMySlip',
            'telegram_bot' => '@swapmyslipBot',
            'brand_colors' => [
                'contact' => config('betbridge.contact.brand_colors'),
                'social' => config('betbridge.social.brand_colors'),
            ],
            'settings' => $settings,
            'ads' => [
                'max_per_page' => SiteConfigService::MAX_ADS_PER_PAGE,
                'allowed_formats' => SiteConfigService::ALLOWED_AD_FORMATS,
                'sandbox_policies' => SiteConfigService::AD_SANDBOX_POLICIES,
                'placements' => $ads,
            ],
            'bookmakers' => $bookmakers,
            'conversion_stats' => $this->configService->getConversionStats(),
        ]);
    }

    /**
     * GET /v1/conversions/public-feed
     * Returns the 5 most recent anonymised conversion routes with ad_after_row metadata.
     */
    public function publicFeed(): JsonResponse
    {
        $settings = $this->configService->getAllSettings();
        $limit = max(1, min(5, $settings['live_feed']['limit']));

        $entries = DB::table('converted_codes')
            ->select([
                'public_ref as id',
                'source_bookmaker as sourceBookmakerId',
                'source_code as sourceCode',
                'target_bookmaker as targetBookmakerId',
                'target_code as targetCode',
                'matched_count as selectionsCount',
                'status',
                'created_at as createdAt',
            ])
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get();

        return response()->json([
            'limit' => $limit,
            'ad_after_row' => $settings['live_feed']['ad_after_row'],
            'live_odds_badge' => $settings['live_odds_badge']['enabled'],
            'odds_movement_colors' => $settings['live_odds_badge']['movement_colors'],
            'entries' => $entries,
        ]);
    }

    /**
     * POST /v1/bookmakers/{code}/affiliate-click
     * Records a referral click for a bookmaker and returns the safe redirect URL.
     */
    public function trackAffiliateClick(Request $request, string $code): JsonResponse
    {
        $bookmaker = DB::table('bookmakers')->where('code', strtolower($code))->first();
        if (! $bookmaker) {
            return response()->json(['error' => 'Bookmaker not found.'], 404);
        }

        $referralUrl = $this->configService->resolveAffiliateUrl($bookmaker);
        if (! $referralUrl) {
            return response()->json(['error' => 'No active referral link configured for this bookmaker.'], 404);
        }

        DB::table('bookmakers')
            ->where('id', $bookmaker->id)
            ->increment('affiliate_clicks');

        DB::table('affiliate_click_events')->insert([
            'bookmaker_code' => $bookmaker->code,
            'affiliate_code' => $bookmaker->affiliate_code,
            'referrer' => mb_substr((string) $request->headers->get('referer', ''), 0, 255),
            'ip_hash' => hash('sha256', (string) $request->ip() . config('app.key')),
            'clicked_at' => now(),
        ]);

        return response()->json([
            'bookmaker' => $bookmaker->code,
            'referral_url' => $referralUrl,
            'tracked' => true,
        ]);
    }
}
