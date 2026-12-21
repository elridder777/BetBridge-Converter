<?php

namespace App\Services;

use App\Jobs\ProcessConversionJob;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class ConversionService
{
    public function __construct(private readonly QuotaService $quotaService) {}

    public function queueConversion(array $input, ?string $userId, ?string $apiKeyId, string $idempotencyKey): array
    {
        $source = DB::table('bookmakers')->where('code', strtolower($input['source_bookmaker']))->first();
        $target = DB::table('bookmakers')->where('code', strtolower($input['target_bookmaker']))->first();

        if (! $source || ! $source->is_active || ! $source->supports_source) {
            throw new RuntimeException('SOURCE_BOOKMAKER_UNAVAILABLE');
        }
        if (! $target || ! $target->is_active || ! $target->supports_target) {
            throw new RuntimeException('BOOKMAKER_SOURCE_ONLY');
        }
        if ($source->id === $target->id) {
            throw new RuntimeException('IDENTICAL_BOOKMAKERS');
        }
        if ($target->circuit_state === 'OPEN') {
            throw new RuntimeException('TARGET_CIRCUIT_OPEN');
        }

        $this->quotaService->reserveConversionQuota($userId);

        $jobId = (string) Str::uuid();
        DB::table('conversion_jobs')->insert([
            'id' => $jobId,
            'user_id' => $userId,
            'api_key_id' => $apiKeyId,
            'idempotency_key' => $idempotencyKey,
            'source_bookmaker_id' => $source->id,
            'target_bookmaker_id' => $target->id,
            'input_code' => strtoupper(trim($input['code'])),
            'odds_variance_tolerance' => (float) ($input['odds_variance_tolerance'] ?? config('betbridge.default_odds_tolerance', 5.0)),
            'prematch_buffer_seconds' => (int) ($input['prematch_buffer_seconds'] ?? config('betbridge.prematch_buffer_seconds', 120)),
            'status' => 'QUEUED',
            'channel' => $apiKeyId ? 'API' : 'WEB',
            'quota_reserved' => $userId !== null,
            'is_anonymized_public' => true,
            'created_at' => now(),
        ]);

        ProcessConversionJob::dispatch($jobId)->onQueue("conv:{$target->code}");

        return [
            'id' => $jobId,
            'status' => 'QUEUED',
            'source_bookmaker' => $source->code,
            'target_bookmaker' => $target->code,
            'source_code' => strtoupper(trim($input['code'])),
        ];
    }
}
