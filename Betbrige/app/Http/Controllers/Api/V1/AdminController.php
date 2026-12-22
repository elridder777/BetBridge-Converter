<?php

namespace App\Http\Controllers\Api\V1;

use App\Services\SiteConfigService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminController
{
    public function __construct(private readonly SiteConfigService $configService) {}

    public function overview(): JsonResponse
    {
        $settings = $this->configService->getAllSettings();
        $conversionStats = $this->configService->getConversionStats();

        return response()->json([
            'data' => [
                'conversions_24h' => DB::table('conversion_jobs')->where('created_at', '>=', now()->subDay())->count(),
                'total_converted_codes' => $conversionStats['total_converted_codes'],
                'converted_today' => $conversionStats['converted_today'],
                'active_bookmakers' => $conversionStats['active_bookmakers'],
                'open_circuits' => DB::table('bookmakers')->where('circuit_state', 'OPEN')->count(),
                'pending_ocr' => DB::table('ocr_extractions')->where('status', 'PENDING_REVIEW')->count(),
                'active_affiliates' => DB::table('bookmakers')->where('affiliate_enabled', 1)->count(),
                'affiliate_clicks_total' => (int) DB::table('bookmakers')->sum('affiliate_clicks'),
                'booked_ad_slots' => DB::table('ad_placements')->where('is_active', 1)->count(),
                'max_ads_per_page' => SiteConfigService::MAX_ADS_PER_PAGE,
                'support_enabled' => $settings['support']['enabled'],
            ],
        ]);
    }

    public function bookmakers(): JsonResponse
    {
        $rows = DB::table('bookmakers')->orderBy('name')->get()->map(function ($bm) {
            $bm->resolved_referral_url = $this->configService->resolveAffiliateUrl($bm);
            return $bm;
        });

        return response()->json(['data' => $rows]);
    }

    public function updateBookmaker(Request $request, string $code): JsonResponse
    {
        $v = $request->validate([
            'is_active' => ['nullable', 'boolean'],
            'supports_source' => ['nullable', 'boolean'],
            'supports_target' => ['nullable', 'boolean'],
            'supports_merge' => ['nullable', 'boolean'],
        ]);

        if (isset($v['supports_target']) && $v['supports_target'] === false) {
            $v['supports_merge'] = false; // Keep source-only invariant aligned with DB CHECK constraint
        }

        DB::table('bookmakers')->where('code', strtolower($code))->update(array_merge($v, ['updated_at' => now()]));
        DB::table('audit_logs')->insert([
            'actor_label' => 'admin',
            'action' => 'BOOKMAKER_UPDATED',
            'resource_type' => 'bookmaker',
            'resource_id' => $code,
            'metadata' => json_encode($v),
            'created_at' => now(),
        ]);

        return response()->json(['status' => 'updated', 'code' => $code]);
    }

    public function resetCircuit(string $code): JsonResponse
    {
        DB::table('bookmakers')->where('code', strtolower($code))->update([
            'circuit_state' => 'CLOSED',
            'circuit_opened_at' => null,
            'updated_at' => now(),
        ]);
        return response()->json(['status' => 'closed', 'code' => $code]);
    }

    public function ocrReviews(): JsonResponse
    {
        return response()->json([
            'data' => DB::table('ocr_extractions')->orderByDesc('created_at')->limit(50)->get(),
        ]);
    }

    public function reviewOcr(Request $request, string $id): JsonResponse
    {
        $v = $request->validate(['status' => ['required', 'in:APPROVED,REJECTED']]);
        DB::table('ocr_extractions')->where('id', $id)->update([
            'status' => $v['status'],
            'reviewed_at' => now(),
        ]);
        return response()->json(['id' => $id, 'status' => $v['status']]);
    }

    public function auditLogs(): JsonResponse
    {
        return response()->json([
            'data' => DB::table('audit_logs')->orderByDesc('created_at')->limit(100)->get(),
        ]);
    }
}
