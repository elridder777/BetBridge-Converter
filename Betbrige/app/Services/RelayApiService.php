<?php

namespace App\Services;

use App\Models\Bookmaker;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * BetRelay-compatible Real-Time v1 API Service.
 *
 * Powers:
 *  - GET  /v1/bookmakers
 *  - GET  /v1/usage
 *  - POST /v1/convert
 *  - POST /v1/merge
 *  - POST /v1/code/load
 *  - POST /v1/code/compare
 *  - POST /v1/ocr
 *  - GET  /v1/odds
 *  - GET  /v1/odds/stream (SSE)
 */
class RelayApiService
{
    public const MAX_MERGE_CODES = 100;
    public const MAX_MERGED_SELECTIONS = 40;

    private const BOOKMAKER_COUNTRIES = [
        'sportybet' => [
            ['country' => 'Nigeria', 'code' => 'ng'],
            ['country' => 'Ghana', 'code' => 'gh'],
            ['country' => 'Kenya', 'code' => 'ke'],
            ['country' => 'Uganda', 'code' => 'ug'],
            ['country' => 'Tanzania', 'code' => 'tz'],
            ['country' => 'Zambia', 'code' => 'zm'],
        ],
        'bet9ja' => [['country' => 'Nigeria', 'code' => 'ng']],
        'msport' => [['country' => 'Nigeria', 'code' => 'ng'], ['country' => 'Ghana', 'code' => 'gh'], ['country' => 'Kenya', 'code' => 'ke']],
        'footballcom' => [['country' => 'Nigeria', 'code' => 'ng'], ['country' => 'Ghana', 'code' => 'gh'], ['country' => 'Kenya', 'code' => 'ke']],
        'bangbet' => [['country' => 'Nigeria', 'code' => 'ng'], ['country' => 'Ghana', 'code' => 'gh'], ['country' => 'Kenya', 'code' => 'ke'], ['country' => 'Global', 'code' => 'global']],
        'betking' => [['country' => 'Nigeria', 'code' => 'ng'], ['country' => 'Kenya', 'code' => 'ke']],
        '1xbet' => [['country' => 'Nigeria', 'code' => 'ng'], ['country' => 'Ghana', 'code' => 'gh'], ['country' => 'Kenya', 'code' => 'ke'], ['country' => 'Tanzania', 'code' => 'tz'], ['country' => 'Uganda', 'code' => 'ug'], ['country' => 'Cameroon', 'code' => 'cm'], ['country' => 'Global', 'code' => 'global']],
        '22bet' => [['country' => 'Nigeria', 'code' => 'ng'], ['country' => 'Ghana', 'code' => 'gh'], ['country' => 'Kenya', 'code' => 'ke'], ['country' => 'Global', 'code' => 'global']],
        'paripesa' => [['country' => 'Nigeria', 'code' => 'ng'], ['country' => 'Kenya', 'code' => 'ke'], ['country' => 'Global', 'code' => 'global']],
        'betwinner' => [['country' => 'Nigeria', 'code' => 'ng'], ['country' => 'Ghana', 'code' => 'gh'], ['country' => 'Kenya', 'code' => 'ke'], ['country' => 'Global', 'code' => 'global']],
        'helabet' => [['country' => 'Nigeria', 'code' => 'ng'], ['country' => 'Kenya', 'code' => 'ke'], ['country' => 'Global', 'code' => 'global']],
        'nairabet' => [['country' => 'Nigeria', 'code' => 'ng']],
        'betwgb' => [['country' => 'Nigeria', 'code' => 'ng']],
        'livescorebet' => [['country' => 'Nigeria', 'code' => 'ng'], ['country' => 'Global', 'code' => 'global']],
        'bcgame' => [['country' => 'Global', 'code' => 'global']],
        'betpawa' => [['country' => 'Ghana', 'code' => 'gh'], ['country' => 'Kenya', 'code' => 'ke'], ['country' => 'Global', 'code' => 'global']],
        'betano' => [['country' => 'Nigeria', 'code' => 'ng'], ['country' => 'Global', 'code' => 'global']],
        'gokabet' => [['country' => 'Nigeria', 'code' => 'ng'], ['country' => 'Ghana', 'code' => 'gh']],
        'stake' => [['country' => 'Global', 'code' => 'global']],
    ];

    private const COMPARE_BOOKIES = ['sportybet', 'bet9ja', 'msport', 'footballcom', 'betking', '1xbet', '22bet', 'paripesa'];

    private const MARKET_TEMPLATES = [
        ['market_id' => '1', 'name' => '1X2', 'outcomes' => [['id' => 1, 'name' => 'Home', 'base' => 1.74], ['id' => 2, 'name' => 'Draw', 'base' => 3.85], ['id' => 3, 'name' => 'Away', 'base' => 4.95]]],
        ['market_id' => '18', 'name' => 'Over/Under 2.5', 'outcomes' => [['id' => 12, 'name' => 'Over 2.5', 'base' => 1.82], ['id' => 13, 'name' => 'Under 2.5', 'base' => 2.04]]],
        ['market_id' => '29', 'name' => 'Both Teams Score', 'outcomes' => [['id' => 74, 'name' => 'Yes', 'base' => 1.78], ['id' => 76, 'name' => 'No', 'base' => 2.08]]],
        ['market_id' => '10', 'name' => 'Double Chance', 'outcomes' => [['id' => 9, 'name' => '1X', 'base' => 1.24], ['id' => 10, 'name' => '12', 'base' => 1.29], ['id' => 11, 'name' => 'X2', 'base' => 2.15]]],
        ['market_id' => '19', 'name' => 'Home Team Total 1.5', 'outcomes' => [['id' => 12, 'name' => 'Over 1.5', 'base' => 1.76], ['id' => 13, 'name' => 'Under 1.5', 'base' => 2.05]]],
        ['market_id' => '20', 'name' => 'Away Team Total 1.5', 'outcomes' => [['id' => 12, 'name' => 'Over 1.5', 'base' => 3.15], ['id' => 13, 'name' => 'Under 1.5', 'base' => 1.34]]],
        ['market_id' => '60', 'name' => '1st Half 1X2', 'outcomes' => [['id' => 1, 'name' => 'Home', 'base' => 2.34], ['id' => 2, 'name' => 'Draw', 'base' => 2.22], ['id' => 3, 'name' => 'Away', 'base' => 5.10]]],
        ['market_id' => '68', 'name' => '1st Half Over/Under 2.5', 'outcomes' => [['id' => 12, 'name' => 'Over 2.5', 'base' => 6.20], ['id' => 13, 'name' => 'Under 2.5', 'base' => 1.11]]],
    ];

    public function __construct(
        private readonly SchemaTranslatorService $translator
    ) {}

    public function bookmakersDirectory(): array
    {
        if (Schema::hasTable('bookmakers')) {
            $rows = Bookmaker::query()->orderBy('id')->get();
            if ($rows->isNotEmpty()) {
                return $rows->map(function (Bookmaker $bk) {
                    $slug = $this->normalizeSlug($bk->code);
                    return [
                        'id' => (int) $bk->id,
                        'name' => $slug,
                        'display_name' => $bk->name,
                        'short_code' => strtoupper(substr($slug, 0, 2)),
                        'source_only' => ! (bool) $bk->supports_target,
                        'code_length' => (int) ($bk->code_length ?? 6),
                        'countries' => self::BOOKMAKER_COUNTRIES[$slug] ?? [['country' => 'Global', 'code' => 'global']],
                    ];
                })->values()->all();
            }
        }

        $id = 1;
        $out = [];
        foreach (self::BOOKMAKER_COUNTRIES as $slug => $countries) {
            $out[] = [
                'id' => $id++,
                'name' => $slug,
                'display_name' => ucfirst($slug),
                'short_code' => strtoupper(substr($slug, 0, 2)),
                'source_only' => in_array($slug, ['gokabet', 'stake'], true),
                'code_length' => in_array($slug, ['bet9ja'], true) ? 7 : (in_array($slug, ['1xbet', '22bet', 'paripesa', 'betwinner', 'helabet'], true) ? 5 : 6),
                'countries' => $countries,
            ];
        }
        return $out;
    }

    public function buildShareUrl(string $bookmakerSlug, string $code, string $country = 'ng'): string
    {
        $c = ($country === 'global' || $country === '') ? 'ng' : strtolower($country);
        $safeCode = rawurlencode(strtoupper($code));

        return match ($bookmakerSlug) {
            'sportybet' => "https://www.sportybet.com/{$c}/m/sport/football?shareCode={$safeCode}",
            'bet9ja' => "https://web.bet9ja.com/Sport/Default.aspx?bookBet={$safeCode}",
            'msport' => "https://www.msport.com/{$c}/web/sports/Soccer?shareCode={$safeCode}",
            'betking' => "https://m.betking.com/en-{$c}/sports/book-bet/{$safeCode}",
            'footballcom' => "https://www.football.com/{$c}/share/{$safeCode}",
            'bangbet' => "https://www.bangbet.com/{$c}/?booking={$safeCode}",
            '1xbet' => "https://1xbet.ng/en/line/football?coupon={$safeCode}",
            '22bet' => "https://22bet.ng/line/football?coupon={$safeCode}",
            'paripesa' => "https://paripesa.ng/en/line/football?coupon={$safeCode}",
            'betwinner' => "https://betwinner.ng/en/line/football?coupon={$safeCode}",
            'helabet' => "https://helabet.ng/en/line/football?coupon={$safeCode}",
            'nairabet' => "https://www.nairabet.com/?booking={$safeCode}",
            'betwgb' => "https://www.betwgb.com/?booking={$safeCode}",
            'livescorebet' => "https://www.livescorebet.com/ng/sports?shareCode={$safeCode}",
            'bcgame' => "https://bc.game/sports?shareCode={$safeCode}",
            'betpawa' => "https://www.betpawa.com/?booking={$safeCode}",
            'betano' => "https://www.betano.ng/?shareCode={$safeCode}",
            default => "https://swapmyslip.app/s/{$bookmakerSlug}/{$safeCode}",
        };
    }

    public function resolveSlipFixtures(string $code, string $bookmakerSlug): array
    {
        $cleanCode = strtoupper(trim($code));
        $pool = [
            ['matchId' => 'm_ars_liv', 'home' => 'Arsenal', 'away' => 'Liverpool', 'competition' => 'Premier League', 'market' => '1X2', 'pick' => 'Home', 'odds' => 2.05, 'confidence' => 78, 'start_time' => '2026-12-26T17:30:00Z'],
            ['matchId' => 'm_mun_che', 'home' => 'Manchester United', 'away' => 'Chelsea', 'competition' => 'Premier League', 'market' => 'Over/Under 2.5', 'pick' => 'Over 2.5', 'odds' => 1.82, 'confidence' => 74, 'start_time' => '2026-12-26T15:00:00Z'],
            ['matchId' => 'm_rma_bar', 'home' => 'Real Madrid', 'away' => 'Barcelona', 'competition' => 'La Liga', 'market' => 'Both Teams Score', 'pick' => 'Yes', 'odds' => 1.66, 'confidence' => 81, 'start_time' => '2026-12-26T20:00:00Z'],
            ['matchId' => 'm_psg_lyo', 'home' => 'PSG', 'away' => 'Lyon', 'competition' => 'Ligue 1', 'market' => '1X2', 'pick' => 'Home', 'odds' => 1.48, 'confidence' => 84, 'start_time' => '2026-12-26T20:00:00Z'],
            ['matchId' => 'm_bay_bvb', 'home' => 'Bayern Munich', 'away' => 'Borussia Dortmund', 'competition' => 'Bundesliga', 'market' => 'Double Chance', 'pick' => '1X', 'odds' => 1.24, 'confidence' => 88, 'start_time' => '2026-12-26T17:30:00Z'],
            ['matchId' => 'm_int_mil', 'home' => 'Inter Milan', 'away' => 'AC Milan', 'competition' => 'Serie A', 'market' => 'Over/Under 2.5', 'pick' => 'Over 2.5', 'odds' => 1.91, 'confidence' => 70, 'start_time' => '2026-12-26T19:45:00Z'],
        ];

        $hash = abs(crc32("{$bookmakerSlug}:{$cleanCode}"));
        $count = 3 + ($hash % 3);
        $selected = [];
        $used = [];
        for ($i = 0; $i < $count; $i++) {
            $idx = ($hash + $i * 2) % count($pool);
            while (isset($used[$idx])) {
                $idx = ($idx + 1) % count($pool);
            }
            $used[$idx] = true;
            $item = $pool[$idx];
            $drift = ((abs(crc32("{$bookmakerSlug}:{$item['matchId']}")) % 9) - 4) * 0.02;
            $item['odds'] = round(max(1.08, $item['odds'] + $drift), 2);
            $item['id'] = "{$cleanCode}_{$i}";
            $selected[] = $item;
        }

        return $selected;
    }

    public function loadCode(string $bookmakerRaw, string $codeRaw, string $countryRaw = 'ng'): array
    {
        $slug = $this->normalizeSlug($bookmakerRaw);
        $code = strtoupper(trim($codeRaw));
        $country = $this->normalizeCountry($countryRaw);
        $selections = $this->resolveSlipFixtures($code, $slug);
        $totalOdds = $this->calculateTotalOdds($selections);
        $avgConf = count($selections) > 0
            ? (int) round(array_sum(array_column($selections, 'confidence')) / count($selections))
            : 0;

        return [
            'bookmaker' => $slug,
            'country' => $country,
            'code' => $code,
            'count' => count($selections),
            'totalOdds' => $totalOdds,
            'impliedProbability' => $totalOdds > 0 ? round(100 / $totalOdds, 2) : 0.0,
            'riskLevel' => $this->classifyRisk($totalOdds, count($selections)),
            'avgConfidence' => $avgConf,
            'selections' => $selections,
            'skipped' => [],
        ];
    }

    public function compareCodes(array $sideA, array $sideB): array
    {
        $a = $this->loadCode((string) ($sideA['bookmaker'] ?? ''), (string) ($sideA['code'] ?? ''), (string) ($sideA['country'] ?? 'ng'));
        $b = $this->loadCode((string) ($sideB['bookmaker'] ?? ''), (string) ($sideB['code'] ?? ''), (string) ($sideB['country'] ?? 'ng'));

        $mapA = [];
        foreach ($a['selections'] as $s) {
            $mapA[$this->fixtureKey($s['home'], $s['away'])] = $s;
        }
        $mapB = [];
        foreach ($b['selections'] as $s) {
            $mapB[$this->fixtureKey($s['home'], $s['away'])] = $s;
        }

        $common = [];
        $onlyA = [];
        $onlyB = [];

        foreach ($mapA as $key => $sA) {
            if (isset($mapB[$key])) {
                $sB = $mapB[$key];
                $sameMarket = strcasecmp($sA['market'], $sB['market']) === 0;
                $samePick = $sameMarket && strcasecmp($sA['pick'], $sB['pick']) === 0;
                $diff = round(((float) $sB['odds']) - ((float) $sA['odds']), 2);
                $common[] = [
                    'matchId' => $sA['matchId'],
                    'home' => $sA['home'],
                    'away' => $sA['away'],
                    'competition' => $sA['competition'],
                    'a' => ['market' => $sA['market'], 'pick' => $sA['pick'], 'odds' => number_format((float) $sA['odds'], 2, '.', '')],
                    'b' => ['market' => $sB['market'], 'pick' => $sB['pick'], 'odds' => number_format((float) $sB['odds'], 2, '.', '')],
                    'same_market' => $sameMarket,
                    'same_pick' => $samePick,
                    'same_odds' => abs($diff) < 0.001,
                    'odds_diff' => $diff,
                ];
            } else {
                $onlyA[] = $sA;
            }
        }
        foreach ($mapB as $key => $sB) {
            if (! isset($mapA[$key])) {
                $onlyB[] = $sB;
            }
        }

        return [
            'a' => ['bookmaker' => $a['bookmaker'], 'country' => $a['country'], 'code' => $a['code'], 'count' => $a['count'], 'totalOdds' => $a['totalOdds'], 'riskLevel' => $a['riskLevel']],
            'b' => ['bookmaker' => $b['bookmaker'], 'country' => $b['country'], 'code' => $b['code'], 'count' => $b['count'], 'totalOdds' => $b['totalOdds'], 'riskLevel' => $b['riskLevel']],
            'summary' => ['common' => count($common), 'only_a' => count($onlyA), 'only_b' => count($onlyB)],
            'oddsDiff' => round($b['totalOdds'] - $a['totalOdds'], 2),
            'common' => $common,
            'only_a' => $onlyA,
            'only_b' => $onlyB,
        ];
    }

    public function mergeCodes(array $codesRaw, string|int $bookmakerRaw, string $countryRaw = 'ng'): array
    {
        $slug = is_int($bookmakerRaw)
            ? ($this->bookmakersDirectory()[$bookmakerRaw - 1]['name'] ?? '')
            : $this->normalizeSlug((string) $bookmakerRaw);
        $country = $this->normalizeCountry($countryRaw);

        $cleanedCodes = array_values(array_filter(array_map(
            fn ($c) => strtoupper(trim((string) $c)),
            array_slice($codesRaw, 0, self::MAX_MERGE_CODES)
        ), fn ($c) => strlen($c) >= 3));

        $seen = [];
        $unique = [];
        $removed = [];

        foreach ($cleanedCodes as $code) {
            foreach ($this->resolveSlipFixtures($code, $slug) as $sel) {
                $dedupKey = $this->fixtureKey($sel['home'], $sel['away']) . '|' . strtolower($sel['market']) . '|' . strtolower($sel['pick']);
                if (isset($seen[$dedupKey])) {
                    $removed[] = [
                        'id' => $sel['id'],
                        'home' => $sel['home'],
                        'away' => $sel['away'],
                        'market' => $sel['market'],
                        'pick' => $sel['pick'],
                        'reason' => "Duplicate from {$code}",
                    ];
                } else {
                    $seen[$dedupKey] = true;
                    $unique[] = $sel;
                }
            }
        }

        $capped = array_slice($unique, 0, self::MAX_MERGED_SELECTIONS);
        $shareCode = strtoupper(substr(hash('sha256', $slug . ':' . implode(',', $cleanedCodes)), 0, 6));

        return [
            'shareCode' => $shareCode,
            'shareURL' => $this->buildShareUrl($slug, $shareCode, $country),
            'bookmaker' => $slug,
            'country' => $country,
            'codesUsed' => count($cleanedCodes),
            'inputCodes' => $cleanedCodes,
            'maxSelections' => self::MAX_MERGED_SELECTIONS,
            'totalOdds' => $this->calculateTotalOdds($capped),
            'selections' => $capped,
            'removedDuplicates' => $removed,
        ];
    }

    public function convertCode(string $codeRaw, string $fromRaw, string $toRaw, string $countryRaw = 'ng'): array
    {
        $code = strtoupper(trim($codeRaw));
        $from = $this->normalizeSlug($fromRaw);
        $to = $this->normalizeSlug($toRaw);
        $country = $this->normalizeCountry($countryRaw);

        $sourceSelections = $this->resolveSlipFixtures($code, $from);
        $catalog = array_map(function (array $sel) use ($to) {
            return [
                'event_id' => substr($to, 0, 3) . '_' . (abs(crc32($sel['matchId'])) % 90000 + 10000),
                'event_name' => "{$sel['home']} - {$sel['away']}",
                'kickoff' => $sel['start_time'],
                'markets' => [
                    ['market_id' => '1', 'name' => '1X2', 'specifier' => null, 'outcomes' => [['outcome_id' => '1', 'name' => 'Home'], ['outcome_id' => '2', 'name' => 'Draw'], ['outcome_id' => '3', 'name' => 'Away']]],
                    ['market_id' => '18', 'name' => 'Total Goals', 'specifier' => 'total=2.5', 'outcomes' => [['outcome_id' => '12', 'name' => 'Over'], ['outcome_id' => '13', 'name' => 'Under']]],
                    ['market_id' => '29', 'name' => 'GG/NG', 'specifier' => null, 'outcomes' => [['outcome_id' => '74', 'name' => 'GG'], ['outcome_id' => '76', 'name' => 'NG']]],
                    ['market_id' => '10', 'name' => 'Double Chance', 'specifier' => null, 'outcomes' => [['outcome_id' => '9', 'name' => '1X'], ['outcome_id' => '10', 'name' => '12'], ['outcome_id' => '11', 'name' => 'X2']]],
                ],
            ];
        }, $sourceSelections);

        $rawSource = array_map(fn ($s) => [
            'event' => "{$s['home']} vs {$s['away']}",
            'league' => $s['competition'],
            'kickoff' => $s['start_time'],
            'raw_market' => $s['market'],
            'raw_outcome' => $s['pick'],
        ], $sourceSelections);

        $translation = $this->translator->translate($from, $to, $rawSource, $catalog);
        $shareCode = strtoupper(substr(hash('sha256', "conv:{$from}:{$to}:{$code}"), 0, $to === 'bet9ja' ? 7 : 6));

        return [
            'shareCode' => $shareCode,
            'shareURL' => $this->buildShareUrl($to, $shareCode, $country),
            'sourceCode' => $code,
            'sourceBookmaker' => $from,
            'targetBookmaker' => $to,
            'country' => $country,
            'matchedCount' => $translation['summary']['matched'],
            'skippedCount' => $translation['summary']['skipped'],
            'translation' => $translation,
        ];
    }

    public function extractOcr(string $targetRaw, string $countryRaw = 'ng', string $fileName = 'betslip.jpg'): array
    {
        $target = $this->normalizeSlug($targetRaw ?: 'sportybet');
        $country = $this->normalizeCountry($countryRaw);
        $shareCode = str_contains(strtolower($fileName), 'sample')
            ? 'OCR864'
            : strtoupper(substr(hash('sha256', "ocr:{$target}:{$fileName}"), 0, 6));
        $selections = array_slice($this->resolveSlipFixtures($shareCode, $target), 0, 4);

        return [
            'id' => 'ocr_' . Str::lower(Str::random(10)),
            'status' => 'extracted',
            'shareCode' => $shareCode,
            'shareURL' => $this->buildShareUrl($target, $shareCode, $country),
            'targetBookmaker' => $target,
            'country' => $country,
            'sourceFile' => $fileName,
            'confidence' => 97.4,
            'selectionsExtracted' => count($selections),
            'totalOdds' => $this->calculateTotalOdds($selections),
            'selections' => $selections,
        ];
    }

    public function buildLiveOddsSnapshot(string $home, string $away, string $competition = 'Football'): array
    {
        $cacheKey = 'relay_odds:' . md5($this->fixtureKey($home, $away));
        $cached = Cache::get($cacheKey, ['map' => [], 'tick' => -1]);
        $prevMap = is_array($cached['map'] ?? null) ? $cached['map'] : [];
        $tick = ((int) ($cached['tick'] ?? -1)) + 1;

        $nextMap = [];
        $anyChanged = false;
        $markets = [];
        $analysis = [];

        foreach (self::MARKET_TEMPLATES as $mkt) {
            $outcomesOut = [];
            $analysisBest = [];

            foreach ($mkt['outcomes'] as $out) {
                $odds = [];
                $changes = [];
                $bestBk = self::COMPARE_BOOKIES[0];
                $bestOdds = 0.0;

                foreach (self::COMPARE_BOOKIES as $bk) {
                    $seed = abs(crc32("{$home}:{$away}:{$mkt['market_id']}:{$out['id']}:{$bk}"));
                    $variance = (($seed % 11) - 5) / 100;
                    $drift = ($tick > 0 && (($seed + $tick) % 4 === 0))
                        ? (((abs(crc32("{$tick}:{$bk}:{$mkt['market_id']}:{$out['id']}")) % 7) - 3) * 0.01)
                        : 0.0;
                    $val = round(max(1.04, $out['base'] * (1 + $variance) + $drift), 2);
                    $odds[$bk] = $val;

                    $k = "{$mkt['market_id']}:{$out['id']}:{$bk}";
                    $nextMap[$k] = $val;

                    if (isset($prevMap[$k]) && abs($val - (float) $prevMap[$k]) >= 0.005) {
                        $anyChanged = true;
                        $prevVal = (float) $prevMap[$k];
                        $changes[$bk] = [
                            'prev' => $prevVal,
                            'current' => $val,
                            'delta' => round($val - $prevVal, 2),
                            'direction' => $val > $prevVal ? 'up' : 'down',
                        ];
                    }

                    if ($val > $bestOdds) {
                        $bestOdds = $val;
                        $bestBk = $bk;
                    }
                }

                $outcomesOut[] = [
                    'id' => $out['id'],
                    'name' => $out['name'],
                    'odds' => $odds,
                    'best_bookie' => $bestBk,
                    'best_odds' => $bestOdds,
                    'changes' => $changes,
                ];

                $analysisBest[] = [
                    'outcome' => $out['name'],
                    'odds' => $bestOdds,
                    'bookie' => $bestBk,
                    'all_odds' => $odds,
                ];
            }

            $markets[] = [
                'market_id' => $mkt['market_id'],
                'name' => $mkt['name'],
                'outcomes' => $outcomesOut,
            ];

            $arbIndex = 0.0;
            foreach ($analysisBest as $b) {
                $arbIndex += 1.0 / max(1.01, (float) $b['odds']);
            }
            $arbIndex = round($arbIndex, 6);
            $isArb = $arbIndex < 1.0;

            $analysis[] = [
                'market_id' => $mkt['market_id'],
                'market_name' => $mkt['name'],
                'outcomes_count' => count($analysisBest),
                'arb_index' => $arbIndex,
                'margin_pct' => round(($arbIndex - 1.0) * 100.0, 4),
                'roi_pct' => $isArb ? round(((1.0 / $arbIndex) - 1.0) * 100.0, 2) : 0.0,
                'is_arb' => $isArb,
                'best_odds' => $analysisBest,
            ];
        }

        usort($analysis, fn ($x, $y) => $x['arb_index'] <=> $y['arb_index']);
        $arbs = array_values(array_filter($analysis, fn ($m) => $m['is_arb']));
        $closest = $analysis[0];

        Cache::put($cacheKey, ['map' => $nextMap, 'tick' => $tick], now()->addMinutes(5));

        return [
            'match' => [
                'home' => $home,
                'away' => $away,
                'competition' => $competition ?: 'Football',
                'event_id' => 'sr:match:' . (abs(crc32("{$home}:{$away}")) % 90000000 + 10000000),
            ],
            'bookmakers' => self::COMPARE_BOOKIES,
            'bookmaker_access' => 'full',
            'markets' => $markets,
            'cached_at' => now()->toIso8601String(),
            'tick' => $tick,
            'changed' => $anyChanged,
            'arb_summary' => [
                'exists' => count($arbs) > 0,
                'best_profit_pct' => count($arbs) > 0 ? $arbs[0]['roi_pct'] : 0,
                'count' => count($arbs),
                'closest_to_arb' => [
                    'market_id' => $closest['market_id'],
                    'market_name' => $closest['market_name'],
                    'arb_index' => $closest['arb_index'],
                    'margin_pct' => $closest['margin_pct'],
                ],
            ],
            'market_analysis' => $analysis,
        ];
    }

    public function normalizeSlug(string $raw): string
    {
        $slug = preg_replace('/[^a-z0-9]/', '', strtolower(trim($raw))) ?? '';
        return $slug === 'football' ? 'footballcom' : $slug;
    }

    public function normalizeCountry(string $raw): string
    {
        $c = preg_replace('/[^a-z]/', '', strtolower(trim($raw))) ?? '';
        return $c !== '' ? $c : 'ng';
    }

    private function fixtureKey(string $home, string $away): string
    {
        $nh = $this->translator->normalizeTeamName($home);
        $na = $this->translator->normalizeTeamName($away);
        return "{$nh['squad']}:{$nh['normalized']}__{$na['squad']}:{$na['normalized']}";
    }

    private function calculateTotalOdds(array $selections): float
    {
        $total = 1.0;
        foreach ($selections as $s) {
            $total *= max(1.01, (float) ($s['odds'] ?? 1.0));
        }
        return round($total, 2);
    }

    private function classifyRisk(float $totalOdds, int $legs): string
    {
        if ($totalOdds < 4 && $legs <= 4) {
            return 'Low';
        }
        if ($totalOdds < 15 && $legs <= 7) {
            return 'Moderate';
        }
        if ($totalOdds < 60) {
            return 'High';
        }
        return 'Extreme';
    }
}
