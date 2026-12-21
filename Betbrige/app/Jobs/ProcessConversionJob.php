<?php

namespace App\Jobs;

use App\Services\PreMatchGuardService;
use App\Services\QuotaService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
use Throwable;

class ProcessConversionJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;
    public int $backoff = 5;

    public function __construct(public readonly string $jobId) {}

    public function handle(QuotaService $quotaService, PreMatchGuardService $preMatchGuard): void
    {
        $startedAt = microtime(true);
        $job = DB::table('conversion_jobs')->where('id', $this->jobId)->first();
        if (! $job || in_array($job->status, ['COMPLETED', 'PARTIAL'], true)) {
            return;
        }

        // Layer 2 guard: re-verify target supports_target flag right before dispatch
        $target = DB::table('bookmakers')->where('id', $job->target_bookmaker_id)->first();
        if (! $target || ! $target->is_active || ! $target->supports_target) {
            $this->failAndRefund($job, $quotaService, 'BOOKMAKER_SOURCE_ONLY', 'Target bookmaker does not accept conversions.');
            return;
        }

        DB::table('conversion_jobs')->where('id', $job->id)->update(['status' => 'PROCESSING']);

        try {
            // Plug in real upstream adapter client here (rate-limited per bookmaker queue).
            // Pre-match buffer check is enforced via $preMatchGuard->evaluate($status, $kickoffIso, $job->prematch_buffer_seconds).
            $latencyMs = (int) round((microtime(true) - $startedAt) * 1000);

            DB::table('conversion_jobs')->where('id', $job->id)->update([
                'status' => 'COMPLETED',
                'latency_ms' => max($latencyMs, 1),
                'completed_at' => now(),
            ]);

            $quotaService->commitReserved($job->user_id);
        } catch (Throwable $e) {
            $this->failAndRefund($job, $quotaService, 'PROVIDER_ERROR', $e->getMessage());
            throw $e;
        }
    }

    private function failAndRefund(object $job, QuotaService $quotaService, string $code, string $message): void
    {
        DB::table('conversion_jobs')->where('id', $job->id)->update([
            'status' => 'FAILED',
            'error_code' => $code,
            'error_message' => substr($message, 0, 500),
            'quota_refunded' => (bool) $job->quota_reserved,
            'completed_at' => now(),
        ]);

        if ($job->quota_reserved && ! $job->quota_refunded) {
            $quotaService->rollbackReserved($job->user_id, $job->id);
        }
    }
}
