<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class QuotaService
{
    public function reserveConversionQuota(?string $userId): void
    {
        if (! $userId) {
            return;
        }

        DB::transaction(function () use ($userId) {
            $sub = DB::table('subscriptions')
                ->where('user_id', $userId)
                ->whereIn('status', ['ACTIVE', 'TRIALING'])
                ->first();

            $plan = $sub?->plan ?? 'FREE';
            $limits = config("betbridge.quotas.{$plan}");
            $dailyLimit = $sub?->daily_conv_limit ?? $limits['daily'];
            $monthlyLimit = $sub?->monthly_conv_limit ?? $limits['monthly'];

            $today = now()->toDateString();
            $month = now()->format('Y-m');

            $quota = DB::table('usage_quotas')
                ->where('user_id', $userId)
                ->where('period_day', $today)
                ->lockForUpdate()
                ->first();

            if (! $quota) {
                DB::table('usage_quotas')->insert([
                    'id' => (string) Str::uuid(),
                    'user_id' => $userId,
                    'period_day' => $today,
                    'period_month' => $month,
                    'daily_used' => 0,
                    'monthly_used' => 0,
                    'daily_reserved' => 0,
                    'monthly_reserved' => 0,
                    'updated_at' => now(),
                ]);
                $quota = DB::table('usage_quotas')
                    ->where('user_id', $userId)
                    ->where('period_day', $today)
                    ->lockForUpdate()
                    ->first();
            }

            if (($quota->daily_used + $quota->daily_reserved) >= $dailyLimit) {
                throw new RuntimeException('DAILY_QUOTA_EXCEEDED');
            }
            if (($quota->monthly_used + $quota->monthly_reserved) >= $monthlyLimit) {
                throw new RuntimeException('MONTHLY_QUOTA_EXCEEDED');
            }

            DB::table('usage_quotas')
                ->where('id', $quota->id)
                ->update([
                    'daily_reserved' => $quota->daily_reserved + 1,
                    'monthly_reserved' => $quota->monthly_reserved + 1,
                    'updated_at' => now(),
                ]);
        });
    }

    public function commitReserved(?string $userId): void
    {
        if (! $userId) {
            return;
        }
        DB::table('usage_quotas')
            ->where('user_id', $userId)
            ->where('period_day', now()->toDateString())
            ->where('daily_reserved', '>', 0)
            ->update([
                'daily_reserved' => DB::raw('GREATEST(daily_reserved - 1, 0)'),
                'monthly_reserved' => DB::raw('GREATEST(monthly_reserved - 1, 0)'),
                'daily_used' => DB::raw('daily_used + 1'),
                'monthly_used' => DB::raw('monthly_used + 1'),
                'updated_at' => now(),
            ]);
    }

    public function rollbackReserved(?string $userId, string $jobId): void
    {
        if (! $userId) {
            return;
        }
        DB::transaction(function () use ($userId, $jobId) {
            DB::table('usage_quotas')
                ->where('user_id', $userId)
                ->where('period_day', now()->toDateString())
                ->update([
                    'daily_reserved' => DB::raw('GREATEST(daily_reserved - 1, 0)'),
                    'monthly_reserved' => DB::raw('GREATEST(monthly_reserved - 1, 0)'),
                    'updated_at' => now(),
                ]);

            DB::table('audit_logs')->insert([
                'actor_user_id' => $userId,
                'actor_label' => 'system:quota_guard',
                'action' => 'QUOTA_ROLLBACK',
                'resource_type' => 'conversion_job',
                'resource_id' => $jobId,
                'created_at' => now(),
            ]);
        });
    }
}
