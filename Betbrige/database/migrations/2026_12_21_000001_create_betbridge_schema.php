<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $sqlPath = database_path('schema/mysql_schema.sql');
        if (! file_exists($sqlPath)) {
            throw new RuntimeException("Schema SQL file not found at {$sqlPath}");
        }

        $sql = file_get_contents($sqlPath);
        // Strip mysql CLI DELIMITER directives and execute trigger blocks separately for PDO compatibility.
        $parts = preg_split('/DELIMITER\s+\$\$/i', $sql);
        DB::unprepared($parts[0]);

        if (isset($parts[1])) {
            $triggerSection = preg_replace('/DELIMITER\s*;/i', '', $parts[1]);
            $statements = array_filter(array_map('trim', explode('$$', (string) $triggerSection)));
            foreach ($statements as $stmt) {
                if (stripos($stmt, 'CREATE TRIGGER') !== false) {
                    DB::unprepared($stmt);
                }
            }
        }
    }

    public function down(): void
    {
        DB::statement('SET FOREIGN_KEY_CHECKS = 0');
        $tables = [
            'affiliate_click_events', 'site_settings', 'ad_placements', 'converted_codes',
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
            DB::statement("DROP TABLE IF EXISTS {$table}");
        }
        DB::statement('SET FOREIGN_KEY_CHECKS = 1');
    }
};
