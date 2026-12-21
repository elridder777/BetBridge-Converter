<?php

namespace App\Http\Controllers\Api\V1;

use App\Services\MergeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

class MergeController
{
    public function __construct(private readonly MergeService $mergeService) {}

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'bookmaker' => ['required', 'string', 'max:32'],
            'codes' => ['required', 'array', 'min:2', 'max:10'],
            'codes.*' => ['required', 'string', 'min:4', 'max:64'],
            'conflict_strategy' => ['nullable', 'in:REJECT,KEEP_FIRST,KEEP_HIGHEST_ODDS'],
        ]);

        try {
            $result = $this->mergeService->mergeSameBookmaker(
                $validated['bookmaker'],
                $validated['codes'],
                $validated['conflict_strategy'] ?? 'KEEP_HIGHEST_ODDS',
                $request->attributes->get('auth_user_id'),
                (string) $request->header('Idempotency-Key')
            );
            return response()->json(['data' => $result], 202);
        } catch (RuntimeException $e) {
            return response()->json([
                'error' => ['code' => $e->getMessage(), 'message' => 'Merge request rejected.'],
            ], str_starts_with($e->getMessage(), 'MERGE_CONFLICT') ? 409 : 422);
        }
    }
}
