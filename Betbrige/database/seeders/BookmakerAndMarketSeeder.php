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
            ['id' => $sportId, 'name' => 'Football', 'is_active' => true]
        );

        $bookmakers = [
            ['code' => 'sportybet', 'name' => 'Sportybet', 'short_code' => 'SB', 'regions' => '{NG,GH,KE}', 'supports_target' => true, 'supports_merge' => true, 'market_coverage' => 0.94],
            ['code' => 'bet9ja', 'name' => 'Bet9ja', 'short_code' => 'B9', 'regions' => '{NG}', 'supports_target' => true, 'supports_merge' => true, 'market_coverage' => 0.90],
            ['code' => 'msport', 'name' => 'MSport', 'short_code' => 'MS', 'regions' => '{NG,GH,KE}', 'supports_target' => true, 'supports_merge' => true, 'market_coverage' => 0.89],
            ['code' => 'footballcom', 'name' => 'Football.com', 'short_code' => 'FC', 'regions' => '{NG,KE}', 'supports_target' => true, 'supports_merge' => true, 'market_coverage' => 0.87],
            ['code' => 'bangbet', 'name' => 'Bangbet', 'short_code' => 'BB', 'regions' => '{NG,GH,KE}', 'supports_target' => true, 'supports_merge' => true, 'market_coverage' => 0.84],
            ['code' => 'betking', 'name' => 'BetKing', 'short_code' => 'BK', 'regions' => '{NG,KE}', 'supports_target' => true, 'supports_merge' => true, 'market_coverage' => 0.91],
            ['code' => '1xbet', 'name' => '1xBet', 'short_code' => '1X', 'regions' => '{NG,GH,KE,INT}', 'supports_target' => true, 'supports_merge' => true, 'market_coverage' => 0.98],
            ['code' => '22bet', 'name' => '22Bet', 'short_code' => '22', 'regions' => '{NG,GH,KE,INT}', 'supports_target' => true, 'supports_merge' => true, 'market_coverage' => 0.96],
            ['code' => 'paripesa', 'name' => 'Paripesa', 'short_code' => 'PP', 'regions' => '{NG,KE,INT}', 'supports_target' => true, 'supports_merge' => true, 'market_coverage' => 0.95],
            ['code' => 'betwinner', 'name' => 'BetWinner', 'short_code' => 'BW', 'regions' => '{NG,GH,KE,INT}', 'supports_target' => true, 'supports_merge' => true, 'market_coverage' => 0.96],
            ['code' => 'helabet', 'name' => 'Helabet', 'short_code' => 'HB', 'regions' => '{NG,KE,INT}', 'supports_target' => true, 'supports_merge' => true, 'market_coverage' => 0.93],
            ['code' => 'nairabet', 'name' => 'NairaBet', 'short_code' => 'NB', 'regions' => '{NG}', 'supports_target' => true, 'supports_merge' => true, 'market_coverage' => 0.82],
            ['code' => 'betwgb', 'name' => 'BetWGB', 'short_code' => 'WG', 'regions' => '{NG}', 'supports_target' => true, 'supports_merge' => true, 'market_coverage' => 0.80],
            ['code' => 'livescorebet', 'name' => 'LiveScore Bet', 'short_code' => 'LS', 'regions' => '{NG,INT}', 'supports_target' => true, 'supports_merge' => true, 'market_coverage' => 0.88],
            ['code' => 'bcgame', 'name' => 'BC.Game', 'short_code' => 'BC', 'regions' => '{INT}', 'supports_target' => true, 'supports_merge' => true, 'market_coverage' => 0.91],
            ['code' => 'betpawa', 'name' => 'BetPawa', 'short_code' => 'BP', 'regions' => '{GH,KE,INT}', 'supports_target' => true, 'supports_merge' => true, 'market_coverage' => 0.85],
            ['code' => 'betano', 'name' => 'Betano', 'short_code' => 'BN', 'regions' => '{NG,INT}', 'supports_target' => true, 'supports_merge' => true, 'market_coverage' => 0.93],
            ['code' => 'gokabet', 'name' => 'Gokabet', 'short_code' => 'GK', 'regions' => '{NG,GH}', 'supports_target' => false, 'supports_merge' => false, 'market_coverage' => 0.86],
            ['code' => 'stake', 'name' => 'Stake', 'short_code' => 'ST', 'regions' => '{INT}', 'supports_target' => false, 'supports_merge' => false, 'market_coverage' => 0.95],
        ];

        foreach ($bookmakers as $bm) {
            DB::table('bookmakers')->updateOrInsert(
                ['code' => $bm['code']],
                array_merge($bm, [
                    'id' => DB::table('bookmakers')->where('code', $bm['code'])->value('id') ?? (string) Str::uuid(),
                    'supports_source' => true,
                    'is_active' => true,
                    'updated_at' => now(),
                ])
            );
        }

        $markets = [
            ['canonical_code' => '1X2', 'display_name' => 'Full Time Result', 'conflict_group' => 'FULL_TIME_RESULT', 'outcome_schema' => '["1","X","2"]'],
            ['canonical_code' => 'DC', 'display_name' => 'Double Chance', 'conflict_group' => 'FULL_TIME_RESULT', 'outcome_schema' => '["1X","12","X2"]'],
            ['canonical_code' => 'OU_2_5', 'display_name' => 'Over/Under 2.5 Goals', 'conflict_group' => 'TOTAL_GOALS_2_5', 'outcome_schema' => '["OVER_2_5","UNDER_2_5"]'],
            ['canonical_code' => 'BTTS', 'display_name' => 'Both Teams To Score', 'conflict_group' => 'BTTS', 'outcome_schema' => '["YES","NO"]'],
            ['canonical_code' => 'AH', 'display_name' => 'Asian Handicap', 'conflict_group' => 'HANDICAP', 'outcome_schema' => '["HOME","AWAY"]'],
            ['canonical_code' => '1UP_2UP', 'display_name' => 'Early Payout (1UP/2UP)', 'conflict_group' => 'FULL_TIME_RESULT', 'outcome_schema' => '["HOME_1UP","AWAY_1UP","HOME_2UP","AWAY_2UP"]'],
        ];

        foreach ($markets as $m) {
            DB::table('markets')->updateOrInsert(
                ['canonical_code' => $m['canonical_code']],
                array_merge($m, [
                    'id' => DB::table('markets')->where('canonical_code', $m['canonical_code'])->value('id') ?? (string) Str::uuid(),
                    'sport_id' => $sportId,
                    'is_active' => true,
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
                    'is_active' => true,
                ]
            );
        }
    }
}
