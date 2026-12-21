<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class MergeService
{
    public function mergeSameBookmaker(string $bookmakerCode, array $codes, string $strategy = 'KEEP_HIGHEST_ODDS', ?string $userId = null, string $idempotencyKey = ''): array
    {
        $bm = DB::table('bookmakers')->where('code', strtolower($bookmakerCode))->first();
        if (! $bm || ! $bm->is_active || ! $bm->supports_merge) {
            throw new RuntimeException('BOOKMAKER_MERGE_UNSUPPORTED');
        }

        $cleanCodes = array_values(array_unique(array_map(fn ($c) => strtoupper(trim($c)), $codes)));
        if (count($cleanCodes) < 2) {
            throw new RuntimeException('MIN_TWO_CODES_REQUIRED');
        }

        $jobId = (string) Str::uuid();
        DB::transaction(function () use ($jobId, $userId, $idempotencyKey, $bm, $cleanCodes, $strategy) {
            DB::table('merge_jobs')->insert([
                'id' => $jobId,
                'user_id' => $userId,
                'idempotency_key' => $idempotencyKey ?: 'mrg_'.Str::random(24),
                'bookmaker_id' => $bm->id,
                'conflict_strategy' => $strategy,
                'status' => 'QUEUED',
                'created_at' => now(),
            ]);

            foreach ($cleanCodes as $code) {
                DB::table('merge_job_sources')->insert([
                    'id' => (string) Str::uuid(),
                    'merge_job_id' => $jobId,
                    'bookmaker_id' => $bm->id,
                    'source_code' => $code,
                    'created_at' => now(),
                ]);
            }
        });

        return [
            'id' => $jobId,
            'bookmaker' => $bm->code,
            'input_codes' => $cleanCodes,
            'conflict_strategy' => $strategy,
            'status' => 'QUEUED',
        ];
    }

    /**
     * Resolve exact duplicates and conflicting markets sharing a conflict_group on the same event.
     */
    public function deduplicateSelections(array $selections, string $strategy = 'KEEP_HIGHEST_ODDS'): array
    {
        $byEventGroup = [];
        $dedupCount = 0;
        $conflicts = 0;

        foreach ($selections as $sel) {
            $groupKey = $sel['event_id'].':'.($sel['conflict_group'] ?? $sel['market_code']);
            if (! isset($byEventGroup[$groupKey])) {
                $byEventGroup[$groupKey] = $sel;
                continue;
            }

            $existing = $byEventGroup[$groupKey];
            if ($existing['selection_code'] === $sel['selection_code'] && $existing['market_code'] === $sel['market_code']) {
                $dedupCount++;
                continue;
            }

            $conflicts++;
            if ($strategy === 'REJECT') {
                throw new RuntimeException("MERGE_CONFLICT:{$sel['event_id']}");
            }
            if ($strategy === 'KEEP_HIGHEST_ODDS' && (float) $sel['odds'] > (float) $existing['odds']) {
                $byEventGroup[$groupKey] = $sel;
            }
        }

        return [
            'unique' => array_values($byEventGroup),
            'deduplicated_count' => $dedupCount,
            'conflicts_detected' => $conflicts,
        ];
    }
}
