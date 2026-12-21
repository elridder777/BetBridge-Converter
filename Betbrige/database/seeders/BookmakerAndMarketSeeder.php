<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BookmakerAndMarketSeeder extends Seeder
{
    public function run(): void
    {
        $sportId = DB::table('sports')->where('code', 'FOOTBALL')->value('id') ?? (string) Str::uuid();
        DB::table('sports')->updateOrInsert(
            ['code' => 'FOOTBALL'],
            ['id' => $sportId, 'name' => 'Football', 'is_active' => 1]
        );

        $bookmakers = [
            ['code' => 'sportybet', 'name' => 'Sportybet', 'short_code' => 'SB', 'regions' => json_encode(['NG', 'GH', 'KE']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.940],
            ['code' => 'bet9ja', 'name' => 'Bet9ja', 'short_code' => 'B9', 'regions' => json_encode(['NG']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.900],
            ['code' => 'msport', 'name' => 'MSport', 'short_code' => 'MS', 'regions' => json_encode(['NG', 'GH', 'KE']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.890],
            ['code' => 'footballcom', 'name' => 'Football.com', 'short_code' => 'FC', 'regions' => json_encode(['NG', 'KE']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.870],
            ['code' => 'bangbet', 'name' => 'Bangbet', 'short_code' => 'BB', 'regions' => json_encode(['NG', 'GH', 'KE']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.840],
            ['code' => 'betking', 'name' => 'BetKing', 'short_code' => 'BK', 'regions' => json_encode(['NG', 'KE']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.910],
            ['code' => '1xbet', 'name' => '1xBet', 'short_code' => '1X', 'regions' => json_encode(['NG', 'GH', 'KE', 'INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.980],
            ['code' => '22bet', 'name' => '22Bet', 'short_code' => '22', 'regions' => json_encode(['NG', 'GH', 'KE', 'INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.960],
            ['code' => 'paripesa', 'name' => 'Paripesa', 'short_code' => 'PP', 'regions' => json_encode(['NG', 'KE', 'INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.950],
            ['code' => 'betwinner', 'name' => 'BetWinner', 'short_code' => 'BW', 'regions' => json_encode(['NG', 'GH', 'KE', 'INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.960],
            ['code' => 'helabet', 'name' => 'Helabet', 'short_code' => 'HB', 'regions' => json_encode(['NG', 'KE', 'INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.930],
            ['code' => 'nairabet', 'name' => 'NairaBet', 'short_code' => 'NB', 'regions' => json_encode(['NG']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.820],
            ['code' => 'betwgb', 'name' => 'BetWGB', 'short_code' => 'WG', 'regions' => json_encode(['NG']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.800],
            ['code' => 'livescorebet', 'name' => 'LiveScore Bet', 'short_code' => 'LS', 'regions' => json_encode(['NG', 'INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.880],
            ['code' => 'bcgame', 'name' => 'BC.Game', 'short_code' => 'BC', 'regions' => json_encode(['INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.910],
            ['code' => 'betpawa', 'name' => 'BetPawa', 'short_code' => 'BP', 'regions' => json_encode(['GH', 'KE', 'INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.850],
            ['code' => 'betano', 'name' => 'Betano', 'short_code' => 'BN', 'regions' => json_encode(['NG', 'INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.930],
            ['code' => 'gokabet', 'name' => 'Gokabet', 'short_code' => 'GK', 'regions' => json_encode(['NG', 'GH']), 'supports_target' => 0, 'supports_merge' => 0, 'market_coverage' => 0.860],
            ['code' => 'stake', 'name' => 'Stake', 'short_code' => 'ST', 'regions' => json_encode(['INT']), 'supports_target' => 0, 'supports_merge' => 0, 'market_coverage' => 0.950],
        ];

        foreach ($bookmakers as $bm) {
            DB::table('bookmakers')->updateOrInsert(
                ['code' => $bm['code']],
                array_merge($bm, [
                    'id' => DB::table('bookmakers')->where('code', $bm['code'])->value('id') ?? (string) Str::uuid(),
                    'supports_source' => 1,
                    'is_active' => 1,
                    'updated_at' => now(),
                ])
            );
        }

        $markets = [
            ['canonical_code' => '1X2', 'display_name' => 'Full Time Result', 'conflict_group' => 'FULL_TIME_RESULT', 'outcome_schema' => json_encode(['1', 'X', '2'])],
            ['canonical_code' => 'DC', 'display_name' => 'Double Chance', 'conflict_group' => 'FULL_TIME_RESULT', 'outcome_schema' => json_encode(['1X', '12', 'X2'])],
            ['canonical_code' => 'OU_2_5', 'display_name' => 'Over/Under 2.5 Goals', 'conflict_group' => 'TOTAL_GOALS_2_5', 'outcome_schema' => json_encode(['OVER_2_5', 'UNDER_2_5'])],
            ['canonical_code' => 'BTTS', 'display_name' => 'Both Teams To Score', 'conflict_group' => 'BTTS', 'outcome_schema' => json_encode(['YES', 'NO'])],
            ['canonical_code' => 'AH', 'display_name' => 'Asian Handicap', 'conflict_group' => 'HANDICAP', 'outcome_schema' => json_encode(['HOME', 'AWAY'])],
            ['canonical_code' => '1UP_2UP', 'display_name' => 'Early Payout (1UP/2UP)', 'conflict_group' => 'FULL_TIME_RESULT', 'outcome_schema' => json_encode(['HOME_1UP', 'AWAY_1UP', 'HOME_2UP', 'AWAY_2UP'])],
        ];

        foreach ($markets as $m) {
            DB::table('markets')->updateOrInsert(
                ['canonical_code' => $m['canonical_code']],
                array_merge($m, [
                    'id' => DB::table('markets')->where('canonical_code', $m['canonical_code'])->value('id') ?? (string) Str::uuid(),
                    'sport_id' => $sportId,
                    'is_active' => 1,
                ])
            );
        }

        $bet9jaId = DB::table('bookmakers')->where('code', 'bet9ja')->value('id');
        $bttsId = DB::table('markets')->where('canonical_code', 'BTTS')->value('id');
        if ($bet9jaId && $bttsId) {
            DB::table('bookmaker_market_aliases')->updateOrInsert(
                ['bookmaker_id' => $bet9jaId, 'external_label' => 'GG/NG'],
                [
                    'id' => (string) Str::uuid(),
                    'market_id' => $bttsId,
                    'outcome_map' => json_encode(['GG' => 'YES', 'NG' => 'NO']),
                    'is_active' => 1,
                ]
            );
        }
    }
}
