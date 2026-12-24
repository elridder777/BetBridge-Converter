<?php

namespace App\Http\Controllers\Api\V1;

use App\Services\ConversionService;
use App\Services\SchemaTranslatorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class ConversionController
{
    public function __construct(private readonly ConversionService $conversionService) {}

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'source_bookmaker' => ['required', 'string', 'max:32'],
            'target_bookmaker' => ['required', 'string', 'max:32'],
            'code' => ['required', 'string', 'min:4', 'max:64'],
            'odds_variance_tolerance' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'prematch_buffer_seconds' => ['nullable', 'integer', 'min:0', 'max:3600'],
        ]);

        try {
            $result = $this->conversionService->queueConversion(
                $validated,
                $request->attributes->get('auth_user_id'),
                $request->attributes->get('auth_api_key_id'),
                (string) $request->header('Idempotency-Key')
            );
            return response()->json([
                'data' => $result,
                'disclaimer' => config('betbridge.disclaimer'),
            ], 202);
        } catch (RuntimeException $e) {
            $status = in_array($e->getMessage(), ['DAILY_QUOTA_EXCEEDED', 'MONTHLY_QUOTA_EXCEEDED'], true) ? 429 : 422;
            return response()->json([
                'error' => ['code' => $e->getMessage(), 'message' => 'Conversion request rejected.'],
            ], $status);
        }
    }

    public function show(string $id): JsonResponse
    {
        $job = DB::table('conversion_jobs')->where('id', $id)->first();
        if (! $job) {
            return response()->json(['error' => ['code' => 'NOT_FOUND', 'message' => 'Conversion job not found.']], 404);
        }
        $items = DB::table('conversion_items')->where('conversion_job_id', $id)->get();
        return response()->json(['data' => $job, 'items' => $items]);
    }

    public function index(Request $request): JsonResponse
    {
        $limit = min(max((int) $request->query('limit', 25), 1), 100);
        $cursor = $request->query('cursor');
        $userId = $request->attributes->get('auth_user_id');

        $query = DB::table('conversion_jobs')
            ->when($userId, fn ($q) => $q->where('user_id', $userId))
            ->when($cursor, fn ($q) => $q->where('created_at', '<', base64_decode((string) $cursor)))
            ->orderByDesc('created_at')
            ->limit($limit + 1)
            ->get();

        $hasMore = $query->count() > $limit;
        $rows = $query->take($limit)->values();
        $nextCursor = $hasMore ? base64_encode((string) $rows->last()->created_at) : null;

        return response()->json([
            'data' => $rows,
            'pagination' => ['next_cursor' => $nextCursor, 'has_more' => $hasMore],
        ]);
    }

    public function publicFeed(): JsonResponse
    {
        // PII-scrubbed, SWR cached for 5 seconds, capped at 5 recent routes
        $rows = Cache::remember('public_feed:latest', 5, function () {
            return DB::table('conversion_jobs as cj')
                ->join('bookmakers as src', 'src.id', '=', 'cj.source_bookmaker_id')
                ->join('bookmakers as tgt', 'tgt.id', '=', 'cj.target_bookmaker_id')
                ->where('cj.is_anonymized_public', true)
                ->whereIn('cj.status', ['COMPLETED', 'PARTIAL'])
                ->orderByDesc('cj.created_at')
                ->limit(5)
                ->select([
                    'cj.id',
                    'src.code as source_bookmaker',
                    'cj.input_code as source_code',
                    'tgt.code as target_bookmaker',
                    'cj.output_code as target_code',
                    'cj.matched_count as selections_count',
                    'cj.created_at',
                ])
                ->get();
        });

        return response()->json([
            'limit' => 5,
            'ad_after_row' => 3,
            'live_odds_badge' => (bool) config('betbridge.live_odds_badge.enabled', true),
            'data' => $rows,
        ]);
    }

    /**
     * Deterministic Sports Betting Schema Translator & Entity Resolution Engine.
     * Returns ONLY the exact canonical JSON schema without extra wrapper keys.
     */
    public function translate(Request $request, SchemaTranslatorService $translator): JsonResponse
    {
        $validated = $request->validate([
            'source_bookmaker' => ['required', 'string', 'max:64'],
            'target_bookmaker' => ['required', 'string', 'max:64'],
            'source_selections' => ['required', 'array', 'max:200'],
            'target_catalog' => ['required', 'array', 'max:500'],
        ]);

        $output = $translator->translate(
            $validated['source_bookmaker'],
            $validated['target_bookmaker'],
            $validated['source_selections'],
            $validated['target_catalog']
        );

        return response()->json($output);
    }
}
