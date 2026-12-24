<?php

namespace App\Support;

use Illuminate\Support\Str;

/**
 * Top 30 Football Betting Markets — Collision-Free Canonical Dictionary
 * & Disambiguation Engine (CS: CORRECT_SCORE vs CLEAN_SHEET;
 * NG: BTTS [No] vs NO_GOALSCORER).
 */
class CanonicalMarkets
{
    public const DEFINITIONS = [
        [
            'rank' => 1,
            'key' => 'MATCH_RESULT',
            'legacy_key' => '1X2',
            'full_name' => 'Match Result',
            'default_short_form' => '1X2',
            'aliases' => ['1X2', 'WDW', 'FT Result', 'Match Winner'],
            'category' => 'Core',
            'requires_specifier' => false,
            'outcome_example' => 'Home=1, Draw=X, Away=2',
            'description' => 'Standard 90-minute full-time outcome.',
        ],
        [
            'rank' => 2,
            'key' => 'DOUBLE_CHANCE',
            'legacy_key' => 'DOUBLE_CHANCE',
            'full_name' => 'Double Chance',
            'default_short_form' => 'DC',
            'aliases' => ['DC', '1X', 'X2', '12'],
            'category' => 'Core',
            'requires_specifier' => false,
            'outcome_example' => '1X, 12, X2',
            'description' => 'Covers two of the three full-time match results.',
        ],
        [
            'rank' => 3,
            'key' => 'DRAW_NO_BET',
            'legacy_key' => 'DRAW_NO_BET',
            'full_name' => 'Draw No Bet',
            'default_short_form' => 'DNB',
            'aliases' => ['DNB'],
            'category' => 'Core',
            'requires_specifier' => false,
            'outcome_example' => 'Home (1), Away (2)',
            'description' => 'Stake refunded if the match ends in a draw.',
        ],
        [
            'rank' => 4,
            'key' => 'OVER_UNDER_GOALS',
            'legacy_key' => 'TOTAL_GOALS',
            'full_name' => 'Over/Under Goals',
            'default_short_form' => 'O/U',
            'aliases' => ['O/U', 'O2.5', 'U2.5', 'U/O', 'Over/Under'],
            'category' => 'Goals & Lines',
            'requires_specifier' => true,
            'outcome_example' => 'Over 2.5, Under 2.5',
            'description' => 'Total goals over or under a preserved decimal line.',
        ],
        [
            'rank' => 5,
            'key' => 'BTTS',
            'legacy_key' => 'BTTS',
            'full_name' => 'Both Teams To Score',
            'default_short_form' => 'GG/NG',
            'aliases' => ['BTTS', 'GG/NG', 'GG', 'NG'],
            'category' => 'Goals & Lines',
            'requires_specifier' => false,
            'outcome_example' => 'Yes=GG, No=NG',
            'description' => 'Whether both teams score at least one goal.',
            'disambiguation_note' => 'NG maps to BTTS (No) in a BTTS/GG/NG context, not NO_GOALSCORER.',
        ],
        [
            'rank' => 6,
            'key' => 'ASIAN_HANDICAP',
            'legacy_key' => 'HANDICAP',
            'full_name' => 'Asian Handicap',
            'default_short_form' => 'AH',
            'aliases' => ['AH', 'Asian HCP'],
            'category' => 'Handicaps',
            'requires_specifier' => true,
            'outcome_example' => 'Home -0.75, Away +1.5',
            'description' => 'Two-way goal spread preserving quarter/half/whole specifier line.',
        ],
        [
            'rank' => 7,
            'key' => 'EUROPEAN_HANDICAP',
            'legacy_key' => 'HANDICAP',
            'full_name' => 'European Handicap',
            'default_short_form' => 'EH',
            'aliases' => ['EH', '1H', 'XH', '2H', 'HCP', '3-Way Handicap'],
            'category' => 'Handicaps',
            'requires_specifier' => true,
            'outcome_example' => '1H -1, XH +1, 2H +2',
            'description' => 'Three-way integer goal handicap preserving specifier line.',
        ],
        [
            'rank' => 8,
            'key' => 'HALF_TIME_FULL_TIME',
            'legacy_key' => 'HALF_TIME_FULL_TIME',
            'full_name' => 'Half Time / Full Time',
            'default_short_form' => 'HT/FT',
            'aliases' => ['HT/FT', 'HTFT'],
            'category' => 'Halves & Periods',
            'requires_specifier' => false,
            'outcome_example' => '1/1, X/1, 2/2',
            'description' => 'Combined result at half-time and full-time.',
        ],
        [
            'rank' => 9,
            'key' => 'CORRECT_SCORE',
            'legacy_key' => 'CORRECT_SCORE',
            'full_name' => 'Correct Score',
            'default_short_form' => 'CS',
            'aliases' => ['CS', 'Exact Score'],
            'category' => 'Goals & Lines',
            'requires_specifier' => false,
            'outcome_example' => '2-1, 1:0, 0-0',
            'description' => 'Exact full-time final scoreline prediction.',
            'disambiguation_note' => 'CS maps to CORRECT_SCORE when outcome is a scoreline (e.g. 2-1, 1:0).',
        ],
        [
            'rank' => 10,
            'key' => 'FIRST_HALF_1X2',
            'legacy_key' => 'FIRST_HALF_1X2',
            'full_name' => 'First Half 1X2',
            'default_short_form' => '1H 1X2',
            'aliases' => ['1H 1X2', 'HT 1X2', '1st Half 1X2'],
            'category' => 'Halves & Periods',
            'requires_specifier' => false,
            'outcome_example' => '1, X, 2',
            'description' => 'Match result at the end of the first 45 minutes.',
        ],
        [
            'rank' => 11,
            'key' => 'SECOND_HALF_1X2',
            'legacy_key' => 'SECOND_HALF_1X2',
            'full_name' => 'Second Half 1X2',
            'default_short_form' => '2H 1X2',
            'aliases' => ['2H 1X2', '2nd Half 1X2'],
            'category' => 'Halves & Periods',
            'requires_specifier' => false,
            'outcome_example' => '1, X, 2',
            'description' => 'Result counted strictly during the second half.',
        ],
        [
            'rank' => 12,
            'key' => 'FIRST_HALF_OVER_UNDER',
            'legacy_key' => 'FIRST_HALF_OVER_UNDER',
            'full_name' => 'First Half Over/Under',
            'default_short_form' => 'FH O/U',
            'aliases' => ['FH O/U', 'HT O/U', '1H O/U'],
            'category' => 'Halves & Periods',
            'requires_specifier' => true,
            'outcome_example' => 'Over 0.5, Under 1.5',
            'description' => 'Total first-half goals over or under the specified line.',
        ],
        [
            'rank' => 13,
            'key' => 'SECOND_HALF_OVER_UNDER',
            'legacy_key' => 'SECOND_HALF_OVER_UNDER',
            'full_name' => 'Second Half Over/Under',
            'default_short_form' => '2H O/U',
            'aliases' => ['SHG', '2H O/U', 'SH O/U'],
            'category' => 'Halves & Periods',
            'requires_specifier' => true,
            'outcome_example' => 'Over 1.5, Under 2.5',
            'description' => 'Total second-half goals over or under the specified line.',
        ],
        [
            'rank' => 14,
            'key' => 'TOTAL_GOALS',
            'legacy_key' => 'TOTAL_GOALS',
            'full_name' => 'Total Goals',
            'default_short_form' => 'TG',
            'aliases' => ['TG', 'Total Goals Range', 'Exact Goals'],
            'category' => 'Goals & Lines',
            'requires_specifier' => false,
            'outcome_example' => '0-1, 2-3, 4+',
            'description' => 'Total match goals band or exact goals count.',
        ],
        [
            'rank' => 15,
            'key' => 'WIN_TO_NIL',
            'legacy_key' => 'WIN_TO_NIL',
            'full_name' => 'Win To Nil',
            'default_short_form' => 'WTN',
            'aliases' => ['WTN'],
            'category' => 'Team & Props',
            'requires_specifier' => false,
            'outcome_example' => 'Home Yes, Away Yes',
            'description' => 'Selected team wins without conceding a goal.',
        ],
        [
            'rank' => 16,
            'key' => 'CLEAN_SHEET',
            'legacy_key' => 'CLEAN_SHEET',
            'full_name' => 'Clean Sheet',
            'default_short_form' => 'CS',
            'aliases' => ['CS', 'Home CS', 'Away CS'],
            'category' => 'Team & Props',
            'requires_specifier' => false,
            'outcome_example' => 'Home Yes/No, Away Yes/No',
            'description' => 'Whether the named Home or Away team concedes zero goals.',
            'disambiguation_note' => 'CS maps to CLEAN_SHEET when outcome is Yes/No for a specific team.',
        ],
        [
            'rank' => 17,
            'key' => 'WINNING_MARGIN',
            'legacy_key' => 'WINNING_MARGIN',
            'full_name' => 'Winning Margin',
            'default_short_form' => 'WM',
            'aliases' => ['WM'],
            'category' => 'Team & Props',
            'requires_specifier' => false,
            'outcome_example' => 'Home by 1, Away by 2+',
            'description' => 'Exact goal difference by which a team wins.',
        ],
        [
            'rank' => 18,
            'key' => 'TEAM_TO_SCORE',
            'legacy_key' => 'TEAM_TO_SCORE',
            'full_name' => 'Team To Score',
            'default_short_form' => 'TTS',
            'aliases' => ['TTS', 'Home to Score', 'Away to Score'],
            'category' => 'Team & Props',
            'requires_specifier' => false,
            'outcome_example' => 'Home Yes/No, Away Yes/No',
            'description' => 'Whether the specified team scores at least once.',
        ],
        [
            'rank' => 19,
            'key' => 'RESULT_AND_BTTS',
            'legacy_key' => 'COMBO',
            'full_name' => 'Result & BTTS',
            'default_short_form' => 'RBTTS',
            'aliases' => ['RBTTS', '1&GG', '2&GG', '1&NG', '2&NG', 'X&GG', 'X&NG'],
            'category' => 'Combos',
            'requires_specifier' => false,
            'outcome_example' => '1&GG, 2&NG',
            'description' => 'Combines full-time match result with Both Teams To Score.',
        ],
        [
            'rank' => 20,
            'key' => 'RESULT_AND_OVER_UNDER',
            'legacy_key' => 'COMBO',
            'full_name' => 'Result & Over/Under',
            'default_short_form' => '1X2&O/U',
            'aliases' => ['1&O2.5', 'X&U2.5', '2&O2.5', '1X2 & O/U'],
            'category' => 'Combos',
            'requires_specifier' => true,
            'outcome_example' => '1&O2.5, X&U2.5, 2&O3.5',
            'description' => 'Combines match result with a dynamic goals line.',
        ],
        [
            'rank' => 21,
            'key' => 'BTTS_AND_OVER_UNDER',
            'legacy_key' => 'COMBO',
            'full_name' => 'BTTS & Over/Under',
            'default_short_form' => 'GG&O/U',
            'aliases' => ['GG&O2.5', 'NG&U2.5', 'BTTS & O/U'],
            'category' => 'Combos',
            'requires_specifier' => true,
            'outcome_example' => 'GG&O2.5, NG&U2.5',
            'description' => 'Combines Both Teams To Score with a dynamic goals line.',
        ],
        [
            'rank' => 22,
            'key' => 'FIRST_GOALSCORER',
            'legacy_key' => 'FIRST_GOALSCORER',
            'full_name' => 'First Goalscorer',
            'default_short_form' => 'FGS',
            'aliases' => ['FGS', '1st Goalscorer'],
            'category' => 'Goalscorers',
            'requires_specifier' => false,
            'outcome_example' => 'Player Name',
            'description' => 'Player who scores the opening goal of the match.',
        ],
        [
            'rank' => 23,
            'key' => 'ANYTIME_GOALSCORER',
            'legacy_key' => 'ANYTIME_GOALSCORER',
            'full_name' => 'Anytime Goalscorer',
            'default_short_form' => 'AGS',
            'aliases' => ['AGS'],
            'category' => 'Goalscorers',
            'requires_specifier' => false,
            'outcome_example' => 'Player Name',
            'description' => 'Player to score at any point in regular time.',
        ],
        [
            'rank' => 24,
            'key' => 'NEXT_GOALSCORER',
            'legacy_key' => 'NEXT_GOALSCORER',
            'full_name' => 'Next Goalscorer',
            'default_short_form' => 'NGS',
            'aliases' => ['NGS'],
            'category' => 'Goalscorers',
            'requires_specifier' => false,
            'outcome_example' => 'Player Name',
            'description' => 'Player to score the next goal in the match.',
        ],
        [
            'rank' => 25,
            'key' => 'NO_GOALSCORER',
            'legacy_key' => 'NO_GOALSCORER',
            'full_name' => 'No Goalscorer',
            'default_short_form' => 'NG',
            'aliases' => ['NG', 'No Scorer'],
            'category' => 'Goalscorers',
            'requires_specifier' => false,
            'outcome_example' => '0-0 / No Goalscorer',
            'description' => 'No player scores during regular 90 minutes (0-0).',
            'disambiguation_note' => 'NG maps to NO_GOALSCORER only in a Goalscorer / 0-0 player market context.',
        ],
        [
            'rank' => 26,
            'key' => 'SCORECAST',
            'legacy_key' => 'SCORECAST',
            'full_name' => 'Scorecast',
            'default_short_form' => 'SC',
            'aliases' => ['SC'],
            'category' => 'Goalscorers',
            'requires_specifier' => false,
            'outcome_example' => 'Player & 2-1',
            'description' => 'Combined first goalscorer and exact correct score.',
        ],
        [
            'rank' => 27,
            'key' => 'BOOKING_POINTS',
            'legacy_key' => 'BOOKING_POINTS',
            'full_name' => 'Booking Points',
            'default_short_form' => 'BP',
            'aliases' => ['BP', 'Bookings'],
            'category' => 'Discipline',
            'requires_specifier' => true,
            'outcome_example' => 'Over 35.5, Under 45.5',
            'description' => 'Total disciplinary booking points (yellow=10, red=25).',
        ],
        [
            'rank' => 28,
            'key' => 'YELLOW_CARDS',
            'legacy_key' => 'YELLOW_CARDS',
            'full_name' => 'Yellow Cards',
            'default_short_form' => 'YC',
            'aliases' => ['YC', 'Total Yellow Cards', 'Cards'],
            'category' => 'Discipline',
            'requires_specifier' => true,
            'outcome_example' => 'Over 3.5, Under 4.5',
            'description' => 'Total yellow cards shown during regular time.',
        ],
        [
            'rank' => 29,
            'key' => 'PENALTY_IN_MATCH',
            'legacy_key' => 'PENALTY_IN_MATCH',
            'full_name' => 'Penalty In Match',
            'default_short_form' => 'PIM',
            'aliases' => ['PIM', 'Penalty Awarded'],
            'category' => 'Discipline',
            'requires_specifier' => false,
            'outcome_example' => 'Yes, No',
            'description' => 'Whether a penalty kick is awarded in regular time.',
        ],
        [
            'rank' => 30,
            'key' => 'ODD_EVEN_GOALS',
            'legacy_key' => 'ODD_EVEN_GOALS',
            'full_name' => 'Odd/Even Goals',
            'default_short_form' => 'O/E',
            'aliases' => ['O/E', 'OE', 'Odd/Even'],
            'category' => 'Goals & Lines',
            'requires_specifier' => false,
            'outcome_example' => 'Odd, Even',
            'description' => 'Whether the total full-time goal count is odd or even.',
        ],
    ];

    public static function disambiguationRules(): array
    {
        return [
            [
                'short_form' => 'CS',
                'title' => 'CS -> CORRECT_SCORE vs CLEAN_SHEET',
                'rule' => 'Scoreline outcome (e.g. 2-1, 1:0) maps to CORRECT_SCORE; Yes/No for a specific Home/Away team maps to CLEAN_SHEET.',
            ],
            [
                'short_form' => 'NG',
                'title' => 'NG -> BTTS (No) vs NO_GOALSCORER',
                'rule' => 'BTTS/GG/NG market maps to BTTS (No); Goalscorer or 0-0 player market maps to NO_GOALSCORER.',
            ],
        ];
    }

    public static function allKeys(): array
    {
        return array_column(self::DEFINITIONS, 'key');
    }

    public static function findByKey(string $key): ?array
    {
        $upper = strtoupper(trim($key));
        foreach (self::DEFINITIONS as $def) {
            if ($def['key'] === $upper) {
                return $def;
            }
        }
        return null;
    }

    public static function search(string $query = '', string $category = 'All'): array
    {
        $q = Str::lower(Str::ascii(trim($query)));
        $cat = trim($category);

        return array_values(array_filter(self::DEFINITIONS, function (array $def) use ($q, $cat) {
            if ($cat !== '' && strcasecmp($cat, 'All') !== 0 && strcasecmp($def['category'], $cat) !== 0) {
                return false;
            }
            if ($q === '') {
                return true;
            }
            if (
                str_contains(strtolower($def['key']), $q) ||
                str_contains(strtolower($def['full_name']), $q) ||
                str_contains(strtolower($def['default_short_form']), $q) ||
                str_contains(strtolower($def['category']), $q) ||
                str_contains(strtolower($def['description']), $q)
            ) {
                return true;
            }
            foreach ($def['aliases'] as $alias) {
                if (str_contains(strtolower($alias), $q)) {
                    return true;
                }
            }
            return false;
        }));
    }

    /**
     * Resolve raw bookmaker market & outcome into one of the 30 collision-free
     * canonical keys with strict CS and NG disambiguation.
     */
    public static function resolve(
        string $rawMarket,
        string $rawOutcome,
        mixed $explicitSpecifier = null,
        string $homeTeam = '',
        string $awayTeam = ''
    ): ?array {
        $m = Str::lower(Str::ascii(trim($rawMarket)));
        $o = Str::lower(Str::ascii(trim($rawOutcome)));
        $combined = trim("{$m} {$o}");

        if ($combined === '') {
            return null;
        }

        // Unsupported niche markets outside the 30-market dictionary -> MARKET_UNAVAILABLE
        if (preg_match('/\b(corners?|throws?|throw[\s-]*ins?|offsides?|fouls?|red\s*cards?|player\s*shots?|shots?\s*on\s*target|sot)\b/', $combined)) {
            return null;
        }

        // Disambiguation #1: CS -> CORRECT_SCORE (scoreline) vs CLEAN_SHEET (team Yes/No)
        if (preg_match('/\bcs\b/', $m) && ! preg_match('/\b(correct|exact|clean\s*sheet)\b/', $m)) {
            if (preg_match('/^\s*\d{1,2}\s*[-:]\s*\d{1,2}\s*$/', $o) || preg_match('/\d{1,2}\s*[-:]\s*\d{1,2}/', $o)) {
                return self::build('CORRECT_SCORE', str_replace([' ', ':'], ['', '-'], $o), null, 'CS', true);
            }
            if (preg_match('/\b(yes|no|home|away)\b/', $o) || preg_match('/^(y|n)$/', $o)) {
                $side = self::detectSide($combined, $homeTeam, $awayTeam) ?? 'HOME';
                $yn = preg_match('/\bno\b|^n$/', $o) ? 'NO' : 'YES';
                return self::build('CLEAN_SHEET', "{$side}_{$yn}", null, 'CS', true);
            }
            return null;
        }

        // Disambiguation #2: NG -> NO_GOALSCORER (0-0 / goalscorer) vs BTTS (No)
        $isGoalscorerCtx = (bool) preg_match('/\b(goal\s*scorer|goalscorer|scorer|fgs|ags|ngs|no\s*scorer|no\s*goalscorer|player)\b/', $m);
        $isNoScorerOut = (bool) preg_match('/\b(no\s*goal\s*scorer|no\s*goalscorer|no\s*scorer|none)\b/', $o)
            || ($isGoalscorerCtx && preg_match('/^\s*0\s*[-:]\s*0\s*$/', $o));

        if ($m === 'ng' || $o === 'ng') {
            if ($isGoalscorerCtx || $isNoScorerOut || preg_match('/^\s*0\s*[-:]\s*0\s*$/', $o)) {
                return self::build('NO_GOALSCORER', 'NO_SCORER', null, 'NG', true);
            }
            if (! str_contains($m, '&') && ! str_contains($o, '&')) {
                return self::build('BTTS', 'NO', null, 'NG', true);
            }
        }

        if (preg_match('/\b(no\s*goal\s*scorer|no\s*goalscorer|no\s*scorer)\b/', $m) || ($isGoalscorerCtx && $isNoScorerOut)) {
            return self::build('NO_GOALSCORER', 'NO_SCORER', null, 'NG');
        }

        $mCompact = (string) preg_replace('/\s+/', '', $m);
        $oCompact = (string) preg_replace('/\s+/', '', $o);

        // BTTS & Over/Under (GG&O2.5, NG&U2.5)
        if (preg_match('/^(gg|ng)&([ou])(\d+(?:\.\d+)?)$/', $mCompact, $sm) || preg_match('/^(gg|ng)&([ou])(\d+(?:\.\d+)?)$/', $oCompact, $sm)) {
            $b = strtoupper($sm[1]);
            $ou = $sm[2] === 'o' ? 'OVER' : 'UNDER';
            $line = self::num($sm[3]) ?? '2.5';
            return self::build('BTTS_AND_OVER_UNDER', "{$b}_{$ou}", $line, "{$b}&" . strtoupper($sm[2]) . $line);
        }
        $hasCombo = (bool) preg_match('/(&|\band\b|\+)/', $m);
        if ($hasCombo && preg_match('/\b(btts|gg|ng|both\s*teams)\b/', $m) && preg_match('/\b(over|under|o\/u|u\/o|ov|un)\b/', $combined)) {
            $b = preg_match('/\b(no|ng)\b/', $o) ? 'NG' : 'GG';
            $ouMatch = preg_match('/\b(over|under|ov|un)\s*(\d+(?:\.\d+)?)?\b/', $o, $om)
                || preg_match('/\b(over|under|ov|un)\s*(\d+(?:\.\d+)?)\b/', $combined, $om);
            $ou = ($ouMatch && str_starts_with($om[1], 'u')) ? 'UNDER' : 'OVER';
            $line = self::num(($ouMatch && ! empty($om[2])) ? $om[2] : ($explicitSpecifier ?? $m));
            $badge = $line ? "{$b}&" . ($ou === 'OVER' ? 'O' : 'U') . $line : 'GG&O/U';
            return self::build('BTTS_AND_OVER_UNDER', "{$b}_{$ou}", $line, $badge);
        }

        // Result & BTTS (RBTTS, 1&GG, 2&GG, 1&NG, 2&NG)
        if (preg_match('/^([1x2])&(gg|ng)$/', $mCompact, $sm) || preg_match('/^([1x2])&(gg|ng)$/', $oCompact, $sm)) {
            $side = strtoupper($sm[1]);
            $b = $sm[2] === 'gg' ? 'YES' : 'NO';
            return self::build('RESULT_AND_BTTS', "{$side}_{$b}", null, "{$side}&" . strtoupper($sm[2]));
        }
        if (preg_match('/\brbtts\b/', $m) || ($hasCombo && preg_match('/\b(1x2|match\s*result|result|full\s*time|win)\b/', $m) && preg_match('/\b(btts|both\s*teams|gg|ng)\b/', $combined))) {
            $side = '1';
            if (preg_match('/^\s*(1|x|2|home|draw|away)\b/', $o, $sm)) {
                $side = in_array($sm[1], ['home', '1'], true) ? '1' : (in_array($sm[1], ['draw', 'x'], true) ? 'X' : '2');
            }
            $isNo = (bool) preg_match('/\b(no|ng)\b/', $o);
            return self::build('RESULT_AND_BTTS', "{$side}_" . ($isNo ? 'NO' : 'YES'), null, preg_match('/\brbtts\b/', $m) ? 'RBTTS' : "{$side}&" . ($isNo ? 'NG' : 'GG'));
        }

        // Result & Over/Under (1&O2.5, X&U2.5, 2&O2.5)
        if (preg_match('/^([1x2])&([ou])(\d+(?:\.\d+)?)$/', $mCompact, $sm) || preg_match('/^([1x2])&([ou])(\d+(?:\.\d+)?)$/', $oCompact, $sm)) {
            $side = strtoupper($sm[1]);
            $ou = $sm[2] === 'o' ? 'OVER' : 'UNDER';
            $line = self::num($sm[3]) ?? '2.5';
            return self::build('RESULT_AND_OVER_UNDER', "{$side}_{$ou}", $line, "{$side}&" . strtoupper($sm[2]) . $line);
        }
        if ($hasCombo && preg_match('/\b(1x2|match\s*result|result|full\s*time|win)\b/', $m) && preg_match('/\b(over|under|o\/u|u\/o|ov|un)\b/', $combined)) {
            $side = '1';
            if (preg_match('/^\s*(1|x|2|home|draw|away)\b/', $o, $sm)) {
                $side = in_array($sm[1], ['home', '1'], true) ? '1' : (in_array($sm[1], ['draw', 'x'], true) ? 'X' : '2');
            }
            $ouMatch = preg_match('/\b(over|under|ov|un)\s*(\d+(?:\.\d+)?)?\b/', $o, $om)
                || preg_match('/\b(over|under|ov|un)\s*(\d+(?:\.\d+)?)\b/', $combined, $om);
            $ou = ($ouMatch && str_starts_with($om[1], 'u')) ? 'UNDER' : 'OVER';
            $line = self::num(($ouMatch && ! empty($om[2])) ? $om[2] : ($explicitSpecifier ?? $m));
            $badge = $line ? "{$side}&" . ($ou === 'OVER' ? 'O' : 'U') . $line : '1X2&O/U';
            return self::build('RESULT_AND_OVER_UNDER', "{$side}_{$ou}", $line, $badge);
        }

        // Goalscorers & Scorecast
        if (preg_match('/\bscorecast\b/', $m) || $m === 'sc') {
            return self::build('SCORECAST', strtoupper(trim($rawOutcome)), null, 'SC');
        }
        if (preg_match('/\b(first\s*goal\s*scorer|first\s*goalscorer|1st\s*goalscorer|fgs)\b/', $m)) {
            return self::build('FIRST_GOALSCORER', trim($rawOutcome), null, 'FGS');
        }
        if (preg_match('/\b(anytime\s*goal\s*scorer|anytime\s*goalscorer|ags)\b/', $m)) {
            return self::build('ANYTIME_GOALSCORER', trim($rawOutcome), null, 'AGS');
        }
        if (preg_match('/\b(next\s*goal\s*scorer|next\s*goalscorer|ngs)\b/', $m)) {
            return self::build('NEXT_GOALSCORER', trim($rawOutcome), null, 'NGS');
        }

        // Discipline
        if (preg_match('/\b(booking\s*points?|bookings?|bp)\b/', $m)) {
            $isOver = (bool) preg_match('/\b(over|ov)\b|^o\s*\d/', $o);
            $isUnder = (bool) preg_match('/\b(under|un)\b|^u\s*\d/', $o);
            $spec = self::num($explicitSpecifier) ?? self::num($o) ?? self::num($m);
            return self::build('BOOKING_POINTS', $isOver ? 'OVER' : ($isUnder ? 'UNDER' : strtoupper(trim($rawOutcome))), $spec, 'BP');
        }
        if (preg_match('/\b(yellow\s*cards?|yc|total\s*cards?|cards?)\b/', $m)) {
            $isOver = (bool) preg_match('/\b(over|ov)\b|^o\s*\d/', $o);
            $isUnder = (bool) preg_match('/\b(under|un)\b|^u\s*\d/', $o);
            $spec = self::num($explicitSpecifier) ?? self::num($o) ?? self::num($m);
            return self::build('YELLOW_CARDS', $isOver ? 'OVER' : ($isUnder ? 'UNDER' : strtoupper(trim($rawOutcome))), $spec, 'YC');
        }
        if (preg_match('/\b(penalty\s*in\s*match|penalty\s*awarded|penalties?\s*awarded|pim)\b/', $m)) {
            if (! preg_match('/\b(yes|no)\b/', $o) && ! preg_match('/^(y|n)$/', $o)) {
                return null;
            }
            return self::build('PENALTY_IN_MATCH', preg_match('/\bno\b|^n$/', $o) ? 'NO' : 'YES', null, 'PIM');
        }

        // Halves & HT/FT
        if (preg_match('/\b(ht\s*\/\s*ft|htft|half\s*time\s*\/?\s*full\s*time|halftime\s*\/?\s*fulltime)\b/', $m)) {
            $norm = str_replace([' ', 'HOME', 'DRAW', 'AWAY'], ['', '1', 'X', '2'], strtoupper($o));
            return self::build('HALF_TIME_FULL_TIME', $norm, null, 'HT/FT');
        }
        if (preg_match('/\b(fh\s*o\s*\/?\s*u|ht\s*o\s*\/?\s*u|1h\s*o\s*\/?\s*u|1st\s*half\s*over\s*\/?\s*under|first\s*half\s*over\s*\/?\s*under|half\s*time\s*over\s*\/?\s*under)\b/', $m)) {
            $isOver = (bool) preg_match('/\b(over|ov)\b|^o\s*\d/', $o);
            $isUnder = (bool) preg_match('/\b(under|un)\b|^u\s*\d/', $o);
            $spec = self::num($explicitSpecifier) ?? self::num($o) ?? self::num($m);
            return ($isOver || $isUnder) && $spec !== null
                ? self::build('FIRST_HALF_OVER_UNDER', $isOver ? 'OVER' : 'UNDER', $spec, preg_match('/\bht\b/', $m) ? 'HT O/U' : 'FH O/U')
                : null;
        }
        if (preg_match('/\b(shg|2h\s*o\s*\/?\s*u|sh\s*o\s*\/?\s*u|2nd\s*half\s*over\s*\/?\s*under|second\s*half\s*over\s*\/?\s*under|2nd\s*half\s*goals?)\b/', $m)) {
            $isOver = (bool) preg_match('/\b(over|ov)\b|^o\s*\d/', $o);
            $isUnder = (bool) preg_match('/\b(under|un)\b|^u\s*\d/', $o);
            $spec = self::num($explicitSpecifier) ?? self::num($o) ?? self::num($m);
            return ($isOver || $isUnder) && $spec !== null
                ? self::build('SECOND_HALF_OVER_UNDER', $isOver ? 'OVER' : 'UNDER', $spec, preg_match('/\bshg\b/', $m) ? 'SHG' : '2H O/U')
                : null;
        }
        if (preg_match('/\b(1h\s*1x2|ht\s*1x2|1st\s*half\s*1x2|first\s*half\s*1x2|1st\s*half\s*result|half\s*time\s*result)\b/', $m)) {
            $out = preg_match('/^(1|home|home win|w1)$/', $o) ? '1' : (preg_match('/^(x|draw|tie|d)$/', $o) ? 'X' : (preg_match('/^(2|away|away win|w2)$/', $o) ? '2' : null));
            return $out ? self::build('FIRST_HALF_1X2', $out, null, preg_match('/\bht\b/', $m) ? 'HT 1X2' : '1H 1X2') : null;
        }
        if (preg_match('/\b(2h\s*1x2|2nd\s*half\s*1x2|second\s*half\s*1x2|2nd\s*half\s*result)\b/', $m)) {
            $out = preg_match('/^(1|home|home win|w1)$/', $o) ? '1' : (preg_match('/^(x|draw|tie|d)$/', $o) ? 'X' : (preg_match('/^(2|away|away win|w2)$/', $o) ? '2' : null));
            return $out ? self::build('SECOND_HALF_1X2', $out, null, '2H 1X2') : null;
        }

        // Explicit Correct Score, Clean Sheet, Win To Nil, Winning Margin, Team To Score, Odd/Even, DNB
        if (preg_match('/\b(correct\s*score|exact\s*score)\b/', $m)) {
            return self::build('CORRECT_SCORE', str_replace([' ', ':'], ['', '-'], $o), null, 'CS');
        }
        if (preg_match('/\bclean\s*sheet\b/', $m)) {
            $side = self::detectSide($combined, $homeTeam, $awayTeam) ?? 'HOME';
            $yn = preg_match('/\bno\b|^n$/', $o) ? 'NO' : 'YES';
            return self::build('CLEAN_SHEET', "{$side}_{$yn}", null, 'CS');
        }
        if (preg_match('/\b(win\s*to\s*nil|wtn)\b/', $m)) {
            $side = self::detectSide($combined, $homeTeam, $awayTeam) ?? 'HOME';
            $yn = preg_match('/\bno\b|^n$/', $o) ? 'NO' : 'YES';
            return self::build('WIN_TO_NIL', "{$side}_{$yn}", null, 'WTN');
        }
        if (preg_match('/\b(winning\s*margin|wm)\b/', $m)) {
            return self::build('WINNING_MARGIN', strtoupper(str_replace(' ', '_', trim($rawOutcome))), null, 'WM');
        }
        if (preg_match('/\b(team\s*to\s*score|tts|home\s*(?:team\s*)?to\s*score|away\s*(?:team\s*)?to\s*score)\b/', $m)) {
            $side = self::detectSide($combined, $homeTeam, $awayTeam) ?? 'HOME';
            $yn = preg_match('/\bno\b|^n$/', $o) ? 'NO' : 'YES';
            return self::build('TEAM_TO_SCORE', "{$side}_{$yn}", null, 'TTS');
        }
        if (preg_match('/\b(odd\s*\/?\s*even|even\s*\/?\s*odd|o\s*\/\s*e|oe)\b/', $m) || preg_match('/^(odd|even)$/', $o)) {
            return self::build('ODD_EVEN_GOALS', preg_match('/\beven\b/', $o) ? 'EVEN' : 'ODD', null, 'O/E');
        }
        if (preg_match('/\b(draw\s*no\s*bet|dnb)\b/', $m)) {
            $side = self::detectSide($o, $homeTeam, $awayTeam);
            $out = (preg_match('/^(1|home|w1)$/', $o) || $side === 'HOME') ? '1' : ((preg_match('/^(2|away|w2)$/', $o) || $side === 'AWAY') ? '2' : null);
            return $out ? self::build('DRAW_NO_BET', $out, null, 'DNB') : null;
        }

        // BTTS, Double Chance, Handicaps, Total Goals (TG), O/U, Match Result (1X2 / WDW)
        if (preg_match('/\b(btts|both\s*teams|gg\s*\/?\s*ng|gg)\b/', $m) || $o === 'gg') {
            if (preg_match('/\b(yes|gg|both)\b/', $o)) {
                return self::build('BTTS', 'YES', null, strcasecmp(trim($rawOutcome), 'GG') === 0 ? 'GG' : 'GG/NG');
            }
            if (preg_match('/\b(no|ng)\b/', $o)) {
                return self::build('BTTS', 'NO', null, strcasecmp(trim($rawOutcome), 'NG') === 0 ? 'NG' : 'GG/NG');
            }
            return null;
        }
        if (preg_match('/\b(double\s*chance|dc)\b/', $m) || preg_match('/^(1x|x1|12|21|x2|2x)$/', $oCompact)) {
            $cleanO = (string) preg_replace('/[^a-z0-9]/', '', $o);
            $out = (in_array($cleanO, ['1x', 'x1'], true) || str_contains($cleanO, 'homedraw')) ? '1X'
                : ((in_array($cleanO, ['12', '21'], true) || str_contains($cleanO, 'homeaway')) ? '12'
                : ((in_array($cleanO, ['x2', '2x'], true) || str_contains($cleanO, 'drawaway')) ? 'X2' : null));
            return $out ? self::build('DOUBLE_CHANCE', $out, null, strcasecmp(trim($rawMarket), 'DC') === 0 ? 'DC' : $out) : null;
        }
        if (preg_match('/\b(handicap|asian|ehc|eh|ah|spread|hcp|1h|xh|2h)\b/', $m)) {
            $isAsian = (bool) preg_match('/\b(asian|ah)\b/', $m);
            $spec = self::num($explicitSpecifier, true) ?? self::num($o, true) ?? self::num($m, true);
            $outcome = 'HOME';
            if (in_array($m, ['1h', 'xh', '2h'], true)) {
                $outcome = $m === '1h' ? 'HOME' : ($m === 'xh' ? 'DRAW' : 'AWAY');
            } elseif (preg_match('/^(2|away|a)\b/', $o)) {
                $outcome = 'AWAY';
            } elseif (preg_match('/^(x|draw|tie)\b/', $o)) {
                $outcome = 'DRAW';
            }
            return $isAsian
                ? self::build('ASIAN_HANDICAP', $outcome, $spec, 'AH')
                : self::build('EUROPEAN_HANDICAP', $outcome, $spec, in_array($m, ['1h', 'xh', '2h'], true) ? strtoupper($m) : 'EH');
        }
        if (($m === 'tg' || preg_match('/\btotal\s*goals?\b/', $m)) && ! preg_match('/\b(over|under|ov|un)\b/', $o) && ! preg_match('/^[ou]\s*\d/', $o)) {
            return self::build('TOTAL_GOALS', strtoupper(trim($rawOutcome)), null, 'TG');
        }
        if (
            preg_match('/\b(over\s*\/?\s*under|under\s*\/?\s*over|total\s*goals?|totals?|o\s*\/\s*u|u\s*\/\s*o|goals?)\b/', $m)
            || preg_match('/^[ou]\s*\d+(?:\.\d+)?$/', $m)
            || preg_match('/^(over|under|ov|un)\s*\d/', $o)
            || preg_match('/^[ou]\s*\d+(?:\.\d+)?$/', $o)
        ) {
            $isOver = (bool) (preg_match('/\b(over|ov)\b|^o\s*\d/', $o) || (! preg_match('/\b(under|un)\b/', $o) && preg_match('/^o\s*\d/', $m)));
            $isUnder = (bool) (preg_match('/\b(under|un)\b|^u\s*\d/', $o) || (! preg_match('/\b(over|ov)\b/', $o) && preg_match('/^u\s*\d/', $m)));
            $spec = self::num($explicitSpecifier) ?? self::num($o) ?? self::num($m);
            if (($isOver || $isUnder) && $spec !== null) {
                return self::build('OVER_UNDER_GOALS', $isOver ? 'OVER' : 'UNDER', $spec, ($isOver ? 'O' : 'U') . $spec);
            }
            return null;
        }
        if (preg_match('/\b(1x2|wdw|match\s*result|full\s*time|match\s*winner|winner|moneyline|ft\s*result|straight\s*win|3\s*way)\b/', $m)) {
            $out = preg_match('/^(1|home|home win|w1|team 1)$/', $o) ? '1'
                : (preg_match('/^(x|draw|tie|d)$/', $o) ? 'X'
                : (preg_match('/^(2|away|away win|w2|team 2)$/', $o) ? '2'
                : (preg_match('/\bto win\b/', $o) ? '1' : null)));
            return $out ? self::build('MATCH_RESULT', $out, null, strcasecmp(trim($rawMarket), 'WDW') === 0 ? 'WDW' : '1X2') : null;
        }

        return null;
    }

    private static function build(string $key, string $outcome, ?string $specifier, string $shortBadge, bool $disambiguated = false): array
    {
        $def = self::findByKey($key);
        return [
            'canonical_key' => $key,
            'legacy_key' => $def['legacy_key'] ?? $key,
            'full_name' => $def['full_name'] ?? $key,
            'short_badge' => $shortBadge,
            'outcome' => $outcome,
            'specifier' => $specifier,
            'category' => $def['category'] ?? 'Core',
            'disambiguated' => $disambiguated,
        ];
    }

    private static function detectSide(string $raw, string $homeTeam, string $awayTeam): ?string
    {
        if (preg_match('/\b(home|team\s*1|t1|host)\b/', $raw)) {
            return 'HOME';
        }
        if (preg_match('/\b(away|team\s*2|t2|visitor)\b/', $raw)) {
            return 'AWAY';
        }
        $h = $homeTeam !== '' ? trim(Str::lower(Str::ascii($homeTeam))) : '';
        $a = $awayTeam !== '' ? trim(Str::lower(Str::ascii($awayTeam))) : '';
        if ($h !== '' && str_contains($raw, $h)) {
            return 'HOME';
        }
        if ($a !== '' && str_contains($raw, $a)) {
            return 'AWAY';
        }
        return null;
    }

    private static function num(mixed $raw, bool $keepSign = false): ?string
    {
        if ($raw === null) {
            return null;
        }
        if (! preg_match('/([+-]?\d+(?:\.\d+)?)/', trim((string) $raw), $m)) {
            return null;
        }
        $val = (float) $m[1];
        $formatted = rtrim(rtrim(number_format($val, 2, '.', ''), '0'), '.');
        if ($formatted === '' || $formatted === '-0') {
            $formatted = '0';
        }
        return ($keepSign && $val > 0) ? "+{$formatted}" : $formatted;
    }
}
