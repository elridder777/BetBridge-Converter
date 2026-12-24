<?php

namespace Database\Seeders;

use App\Support\CanonicalMarkets;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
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
            ['code' => 'sportybet', 'name' => 'Sportybet', 'short_code' => 'SB', 'base_url' => 'https://www.sportybet.com/ng/', 'regions' => json_encode(['NG', 'GH', 'KE']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.940],
            ['code' => 'bet9ja', 'name' => 'Bet9ja', 'short_code' => 'B9', 'base_url' => 'https://www.bet9ja.com/', 'regions' => json_encode(['NG']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.900],
            ['code' => 'msport', 'name' => 'MSport', 'short_code' => 'MS', 'base_url' => 'https://www.msport.com/ng/', 'regions' => json_encode(['NG', 'GH', 'KE']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.890],
            ['code' => 'footballcom', 'name' => 'Football.com', 'short_code' => 'FC', 'base_url' => 'https://www.football.com/ng/', 'regions' => json_encode(['NG', 'KE']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.870],
            ['code' => 'bangbet', 'name' => 'Bangbet', 'short_code' => 'BB', 'base_url' => 'https://www.bangbet.com/ng/', 'regions' => json_encode(['NG', 'GH', 'KE']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.840],
            ['code' => 'betking', 'name' => 'BetKing', 'short_code' => 'BK', 'base_url' => 'https://www.betking.com/', 'regions' => json_encode(['NG', 'KE']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.910],
            ['code' => '1xbet', 'name' => '1xBet', 'short_code' => '1X', 'base_url' => 'https://1xbet.ng/', 'regions' => json_encode(['NG', 'GH', 'KE', 'INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.980],
            ['code' => '22bet', 'name' => '22Bet', 'short_code' => '22', 'base_url' => 'https://22bet.ng/', 'regions' => json_encode(['NG', 'GH', 'KE', 'INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.960],
            ['code' => 'paripesa', 'name' => 'Paripesa', 'short_code' => 'PP', 'base_url' => 'https://paripesa.ng/', 'regions' => json_encode(['NG', 'KE', 'INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.950],
            ['code' => 'betwinner', 'name' => 'BetWinner', 'short_code' => 'BW', 'base_url' => 'https://betwinner.ng/', 'regions' => json_encode(['NG', 'GH', 'KE', 'INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.960],
            ['code' => 'helabet', 'name' => 'Helabet', 'short_code' => 'HB', 'base_url' => 'https://helabet.ng/', 'regions' => json_encode(['NG', 'KE', 'INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.930],
            ['code' => 'nairabet', 'name' => 'NairaBet', 'short_code' => 'NB', 'base_url' => 'https://www.nairabet.com/', 'regions' => json_encode(['NG']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.820],
            ['code' => 'betwgb', 'name' => 'BetWGB', 'short_code' => 'WG', 'base_url' => 'https://www.betwgb.com/', 'regions' => json_encode(['NG']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.800],
            ['code' => 'livescorebet', 'name' => 'LiveScore Bet', 'short_code' => 'LS', 'base_url' => 'https://www.livescorebet.com/ng/', 'regions' => json_encode(['NG', 'INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.880],
            ['code' => 'bcgame', 'name' => 'BC.Game', 'short_code' => 'BC', 'base_url' => 'https://bc.game/', 'regions' => json_encode(['INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.910],
            ['code' => 'betpawa', 'name' => 'BetPawa', 'short_code' => 'BP', 'base_url' => 'https://www.betpawa.com/', 'regions' => json_encode(['GH', 'KE', 'INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.850],
            ['code' => 'betano', 'name' => 'Betano', 'short_code' => 'BN', 'base_url' => 'https://www.betano.ng/', 'regions' => json_encode(['NG', 'INT']), 'supports_target' => 1, 'supports_merge' => 1, 'market_coverage' => 0.930],
            ['code' => 'gokabet', 'name' => 'Gokabet', 'short_code' => 'GK', 'base_url' => 'https://www.gokabet.com/', 'regions' => json_encode(['NG', 'GH']), 'supports_target' => 0, 'supports_merge' => 0, 'market_coverage' => 0.860],
            ['code' => 'stake', 'name' => 'Stake', 'short_code' => 'ST', 'base_url' => 'https://stake.com/', 'regions' => json_encode(['INT']), 'supports_target' => 0, 'supports_merge' => 0, 'market_coverage' => 0.950],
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

        foreach (CanonicalMarkets::DEFINITIONS as $def) {
            $marketId = DB::table('markets')->where('canonical_code', $def['key'])->value('id') ?? (string) Str::uuid();
            DB::table('markets')->updateOrInsert(
                ['canonical_code' => $def['key']],
                [
                    'id' => $marketId,
                    'sport_id' => $sportId,
                    'display_name' => $def['full_name'],
                    'conflict_group' => strtoupper(str_replace([' ', '&'], ['_', 'AND'], $def['category'])),
                    'outcome_schema' => json_encode([
                        'short_form' => $def['default_short_form'],
                        'aliases' => $def['aliases'],
                        'requires_specifier' => $def['requires_specifier'],
                        'example' => $def['outcome_example'],
                    ]),
                    'is_active' => 1,
                ]
            );
        }

        // Preserve legacy 1UP/2UP alias market seed
        DB::table('markets')->updateOrInsert(
            ['canonical_code' => '1UP_2UP'],
            [
                'id' => DB::table('markets')->where('canonical_code', '1UP_2UP')->value('id') ?? (string) Str::uuid(),
                'sport_id' => $sportId,
                'display_name' => 'Early Payout (1UP/2UP)',
                'conflict_group' => 'CORE',
                'outcome_schema' => json_encode(['HOME_1UP', 'AWAY_1UP', 'HOME_2UP', 'AWAY_2UP']),
                'is_active' => 1,
            ]
        );

        $bet9jaId = DB::table('bookmakers')->where('code', 'bet9ja')->value('id');
        if ($bet9jaId) {
            $aliasSeeds = [
                ['label' => 'GG/NG', 'key' => 'BTTS', 'map' => ['GG' => 'YES', 'NG' => 'NO']],
                ['label' => '1X2', 'key' => 'MATCH_RESULT', 'map' => ['1' => '1', 'X' => 'X', '2' => '2']],
                ['label' => 'DC', 'key' => 'DOUBLE_CHANCE', 'map' => ['1X' => '1X', '12' => '12', 'X2' => 'X2']],
                ['label' => 'DNB', 'key' => 'DRAW_NO_BET', 'map' => ['1' => '1', '2' => '2']],
                ['label' => 'CS', 'key' => 'CORRECT_SCORE', 'map' => ['_disambiguate' => 'scoreline']],
                ['label' => 'CS_CLEAN', 'key' => 'CLEAN_SHEET', 'map' => ['_disambiguate' => 'team_yes_no']],
                ['label' => 'BP', 'key' => 'BOOKING_POINTS', 'map' => ['OVER' => 'OVER', 'UNDER' => 'UNDER']],
                ['label' => 'YC', 'key' => 'YELLOW_CARDS', 'map' => ['OVER' => 'OVER', 'UNDER' => 'UNDER']],
                ['label' => 'PIM', 'key' => 'PENALTY_IN_MATCH', 'map' => ['YES' => 'YES', 'NO' => 'NO']],
                ['label' => 'O/E', 'key' => 'ODD_EVEN_GOALS', 'map' => ['ODD' => 'ODD', 'EVEN' => 'EVEN']],
            ];
            foreach ($aliasSeeds as $seed) {
                $targetMarketId = DB::table('markets')->where('canonical_code', $seed['key'])->value('id');
                if ($targetMarketId) {
                    DB::table('bookmaker_market_aliases')->updateOrInsert(
                        ['bookmaker_id' => $bet9jaId, 'external_label' => $seed['label']],
                        [
                            'id' => DB::table('bookmaker_market_aliases')
                                ->where('bookmaker_id', $bet9jaId)
                                ->where('external_label', $seed['label'])
                                ->value('id') ?? (string) Str::uuid(),
                            'market_id' => $targetMarketId,
                            'outcome_map' => json_encode($seed['map']),
                            'is_active' => 1,
                        ]
                    );
                }
            }
        }

        if (Schema::hasTable('site_settings')) {
            $settings = [
                'max_ads_per_page' => '3',
                'live_feed_limit' => '5',
                'live_feed_ad_after_row' => '3',
                'live_odds_badge_enabled' => '1',
                'buy_me_a_coffee_enabled' => '1',
                'buy_me_a_coffee_url' => (string) config('betbridge.support.url'),
                'buy_me_a_coffee_label' => (string) config('betbridge.support.label'),
                'buy_me_a_coffee_title' => (string) config('betbridge.support.title'),
                'buy_me_a_coffee_description' => (string) config('betbridge.support.description'),
                'contact_email' => (string) config('betbridge.contact.email'),
                'contact_whatsapp_url' => (string) config('betbridge.contact.whatsapp_url'),
                'contact_telegram_url' => (string) config('betbridge.contact.telegram_url'),
                'social_x_url' => (string) config('betbridge.social.x_url'),
                'social_instagram_url' => (string) config('betbridge.social.instagram_url'),
                'social_facebook_url' => (string) config('betbridge.social.facebook_url'),
            ];
            foreach ($settings as $key => $value) {
                DB::table('site_settings')->updateOrInsert(
                    ['setting_key' => $key],
                    ['setting_value' => $value, 'updated_at' => now()]
                );
            }
        }

        if (Schema::hasTable('converted_codes')) {
            $seedCodes = [
                ['public_ref' => 'conv_seed_001', 'source_bookmaker' => '1xbet', 'source_code' => '8EDK2', 'target_bookmaker' => 'sportybet', 'target_code' => 'QGF38Q', 'matched_count' => 20, 'skipped_count' => 0, 'source_total_odds' => 84.50, 'target_total_odds' => 82.90, 'duration_ms' => 1420, 'status' => 'COMPLETED', 'channel' => 'WEB'],
                ['public_ref' => 'conv_seed_002', 'source_bookmaker' => 'bet9ja', 'source_code' => '58CFLYL', 'target_bookmaker' => 'msport', 'target_code' => 'MS720K', 'matched_count' => 7, 'skipped_count' => 1, 'source_total_odds' => 40.97, 'target_total_odds' => 28.70, 'duration_ms' => 1510, 'status' => 'PARTIAL', 'channel' => 'WEB'],
                ['public_ref' => 'conv_seed_003', 'source_bookmaker' => 'sportybet', 'source_code' => 'K9R4M2', 'target_bookmaker' => 'betking', 'target_code' => 'BK419P', 'matched_count' => 6, 'skipped_count' => 0, 'source_total_odds' => 14.20, 'target_total_odds' => 13.85, 'duration_ms' => 1180, 'status' => 'COMPLETED', 'channel' => 'API'],
                ['public_ref' => 'conv_seed_004', 'source_bookmaker' => 'stake', 'source_code' => 'ST88492A', 'target_bookmaker' => '1xbet', 'target_code' => 'X9P2K', 'matched_count' => 5, 'skipped_count' => 0, 'source_total_odds' => 9.45, 'target_total_odds' => 9.72, 'duration_ms' => 1340, 'status' => 'COMPLETED', 'channel' => 'TELEGRAM'],
                ['public_ref' => 'conv_seed_005', 'source_bookmaker' => 'gokabet', 'source_code' => 'GK219M', 'target_bookmaker' => 'bet9ja', 'target_code' => 'Z7T4P9M', 'matched_count' => 11, 'skipped_count' => 2, 'source_total_odds' => 31.10, 'target_total_odds' => 26.40, 'duration_ms' => 1690, 'status' => 'PARTIAL', 'channel' => 'WEB'],
            ];
            foreach ($seedCodes as $row) {
                DB::table('converted_codes')->updateOrInsert(
                    ['public_ref' => $row['public_ref']],
                    array_merge($row, ['created_at' => now()])
                );
            }
        }
    }
}
