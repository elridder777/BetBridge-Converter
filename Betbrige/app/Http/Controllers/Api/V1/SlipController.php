<?php

namespace App\Http\Controllers\Api\V1;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SlipController
{
    public function inspect(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'bookmaker' => ['required', 'string', 'max:32'],
            'code' => ['required', 'string', 'min:4', 'max:64'],
            'compare_bookmaker' => ['nullable', 'string', 'max:32'],
            'compare_code' => ['nullable', 'string', 'min:4', 'max:64'],
        ]);

        $bm = DB::table('bookmakers')->where('code', strtolower($validated['bookmaker']))->first();
        if (! $bm || ! $bm->is_active) {
            return response()->json(['error' => ['code' => 'BOOKMAKER_UNAVAILABLE', 'message' => 'Bookmaker not active.']], 404);
        }

        return response()->json([
            'data' => [
                'bookmaker' => $bm->code,
                'code' => strtoupper($validated['code']),
                'compare' => $validated['compare_code'] ?? null,
                'disclaimer' => config('betbridge.disclaimer'),
            ],
        ]);
    }
}
