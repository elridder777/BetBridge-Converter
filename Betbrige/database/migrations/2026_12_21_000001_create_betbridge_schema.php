<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $sqlPath = database_path('schema/postgresql_schema.sql');
        if (! file_exists($sqlPath)) {
            throw new RuntimeException("Schema SQL file not found at {$sqlPath}");
        }
        DB::unprepared(file_get_contents($sqlPath));
    }

    public function down(): void
    {
        $tables = [
            'audit_logs', 'rate_limit_events', 'webhook_deliveries',
            'bankroll_entries', 'arbitrage_opportunities', 'odds_snapshots',
            'predictions', 'safe_bet_selections', 'safe_bet_slips',
            'ocr_extractions', 'merge_job_sources', 'merge_jobs',
            'conversion_items', 'conversion_jobs', 'events',
            'team_aliases', 'teams', 'league_aliases', 'leagues',
            'bookmaker_market_aliases', 'markets', 'sports',
            'bookmakers', 'api_keys', 'usage_quotas', 'subscriptions', 'users',
        ];
        foreach ($tables as $table) {
            DB::statement("DROP TABLE IF EXISTS {$table} CASCADE");
        }
    }
};
