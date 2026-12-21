<?php

namespace App\Http\Controllers\Api\V1;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class IntelligenceController
{
    public function safeBets(): JsonResponse
    {
        $slips = Cache::remember('safe_bets:today', 60, function () {
            return DB::table('safe_bet_slips')
                ->where('is_published', true)
                ->orderBy('total_odds')
                ->get();
        });
        return response()->json(['data' => $slips]);
    }

    public function predictions(Request $request): JsonResponse
    {
        $minConf = (float) $request->query('min_confidence', 0);
        $items = Cache::remember("predictions:{$minConf}", 120, function () use ($minConf) {
            return DB::table('predictions')
                ->where('confidence', '>=', $minConf)
                ->orderByDesc('confidence')
                ->limit(50)
                ->get();
        });
        return response()->json(['data' => $items]);
    }

    public function arbitrage(): JsonResponse
    {
        $opps = DB::table('arbitrage_opportunities')
            ->where('is_active', true)
            ->orderByDesc('margin_pct')
            ->limit(50)
            ->get();
        return response()->json(['data' => $opps]);
    }
}
