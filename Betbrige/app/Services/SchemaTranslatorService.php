<?php

namespace App\Services;

use App\Support\CanonicalMarkets;
use Illuminate\Support\Str;

/**
 * Deterministic Sports Betting Schema Translator & Entity Resolution Engine.
 *
 * Rules:
 *  - Normalizes accents, punctuation, suffixes/prefixes (FC, SC, AFC, CF, United -> Utd, etc.).
 *  - Verifies kickoff timestamp matches within a strict +/- 15-minute window.
 *  - Strictly isolates senior, youth (U17/U19/U21/U23), reserve (II/B/Reserves), and women's (Women/W) squads.
 *  - Matches only when confidence_score >= 0.85.
 *  - Translates 1X2, TOTAL_GOALS, BTTS (GG/NG), DOUBLE_CHANCE, HANDICAP, and COMBO into canonical schema.
 *  - Skips missing, ambiguous, unsupported, or live events with exact reason codes without guessing.
 */
class SchemaTranslatorService
{
    public const MATCH_CONFIDENCE_THRESHOLD = 0.85;
    public const KICKOFF_WINDOW_SECONDS = 900; // +/- 15 minutes

    private const LIVE_STATUSES = [
        'LIVE', 'IN_PLAY', 'INPLAY', 'STARTED', 'FIRST_HALF', 'SECOND_HALF',
        'HALF_TIME', 'HT', '1H', '2H', 'ET', 'EXTRA_TIME', 'PENALTIES',
    ];

    private const CLUB_ALIASES = [
        'psg' => 'paris st germain',
        'paris sg' => 'paris st germain',
        'paris saint germain' => 'paris st germain',
        'olympique lyonnais' => 'lyon',
        'olympique lyon' => 'lyon',
        'olympique marseille' => 'marseille',
        'olympique de marseille' => 'marseille',
        'sporting lisbon' => 'sporting',
        'sporting cp' => 'sporting',
        'rb leipzig' => 'leipzig',
        'juventus turin' => 'juventus',
        'bvb' => 'borussia dortmund',
        'dortmund' => 'borussia dortmund',
        'man utd' => 'manchester utd',
        'man city' => 'manchester city',
        'spurs' => 'tottenham',
        'tottenham hotspur' => 'tottenham',
        'inter milan' => 'inter',
        'internazionale' => 'inter',
        'bayern munich' => 'bayern munchen',
        'bayern' => 'bayern munchen',
        'leverkusen' => 'bayer leverkusen',
        'ac milan' => 'milan',
        'as roma' => 'roma',
        'rangers int' => 'rangers intl',
        'rangers international' => 'rangers intl',
        'enugu rangers' => 'rangers intl',
        'newcastle utd' => 'newcastle',
        'west ham utd' => 'west ham',
        'brighton hove albion' => 'brighton',
        'brighton and hove albion' => 'brighton',
        'wolverhampton wanderers' => 'wolves',
        'wolverhampton' => 'wolves',
    ];

    public function translate(
        string $sourceBookmaker,
        string $targetBookmaker,
        array $sourceSelections,
        array $targetCatalog
    ): array {
        $converted = [];
        $skipped = [];

        foreach ($sourceSelections as $sel) {
            if (! is_array($sel)) {
                continue;
            }

            $teams = $this->parseEventTeams(
                $sel['event'] ?? $sel['match'] ?? null,
                $sel['home_team'] ?? $sel['homeTeam'] ?? null,
                $sel['away_team'] ?? $sel['awayTeam'] ?? null
            );

            $rawMarket = trim((string) ($sel['market'] ?? $sel['raw_market'] ?? $sel['market_name'] ?? ''));
            $rawOutcome = trim((string) ($sel['outcome'] ?? $sel['raw_outcome'] ?? $sel['pick'] ?? $sel['selection'] ?? ''));
            $sourceMarketLabel = $rawOutcome !== '' ? "{$rawMarket} - {$rawOutcome}" : ($rawMarket !== '' ? $rawMarket : 'UNKNOWN');

            if ($this->isLive($sel['status'] ?? null, $sel['is_live'] ?? false)) {
                $skipped[] = [
                    'source_event' => $teams['display'],
                    'source_market' => $sourceMarketLabel,
                    'reason' => 'LIVE_EVENT',
                ];
                continue;
            }

            $sourceKickoff = $this->parseKickoff($sel['kickoff'] ?? $sel['kickoff_time'] ?? $sel['start_time'] ?? null);
            $resolution = $this->resolveEventMatch(
                $teams['home'],
                $teams['away'],
                $sourceKickoff,
                isset($sel['league']) ? (string) $sel['league'] : null,
                $targetCatalog
            );

            if ($resolution['best'] === null) {
                $skipped[] = [
                    'source_event' => $teams['display'],
                    'source_market' => $sourceMarketLabel,
                    'reason' => 'NOT_FOUND',
                ];
                continue;
            }

            if (! $resolution['matched']) {
                $skipped[] = [
                    'source_event' => $teams['display'],
                    'source_market' => $sourceMarketLabel,
                    'reason' => $resolution['had_candidate'] ? 'LOW_CONFIDENCE' : 'NOT_FOUND',
                ];
                continue;
            }

            $targetEvent = $resolution['best']['event'];

            if ($this->isLive($targetEvent['status'] ?? null, $targetEvent['is_live'] ?? false)) {
                $skipped[] = [
                    'source_event' => $teams['display'],
                    'source_market' => $sourceMarketLabel,
                    'reason' => 'LIVE_EVENT',
                ];
                continue;
            }

            $canonical = $this->translateMarketToCanonical(
                $rawMarket,
                $rawOutcome,
                $sel['specifier'] ?? $sel['line'] ?? null,
                $teams['home'],
                $teams['away']
            );

            if ($canonical === null) {
                $skipped[] = [
                    'source_event' => $teams['display'],
                    'source_market' => $sourceMarketLabel,
                    'reason' => 'MARKET_UNAVAILABLE',
                ];
                continue;
            }

            $flatMarkets = $this->flattenCatalogMarkets($targetEvent);
            $matchedMarket = null;

            foreach ($flatMarkets as $cm) {
                if (
                    $cm['canonical_market'] === $canonical['canonical_market'] &&
                    strtoupper($cm['outcome']) === strtoupper($canonical['outcome']) &&
                    $this->compareSpecifiers($cm['specifier'], $canonical['specifier'])
                ) {
                    $matchedMarket = $cm;
                    break;
                }
            }

            if ($matchedMarket === null) {
                $skipped[] = [
                    'source_event' => $teams['display'],
                    'source_market' => $sourceMarketLabel,
                    'reason' => 'MARKET_UNAVAILABLE',
                ];
                continue;
            }

            $targetEventName = trim((string) (
                $targetEvent['event_name']
                ?? (($targetEvent['home_team'] ?? '') . ' vs ' . ($targetEvent['away_team'] ?? ''))
            ));

            $meta30 = CanonicalMarkets::resolve(
                $rawMarket,
                $rawOutcome,
                $sel['specifier'] ?? $sel['line'] ?? null,
                $teams['home'],
                $teams['away']
            );

            $row = [
                'source_event' => $teams['display'],
                'target_event_id' => (string) $targetEvent['event_id'],
                'target_event_name' => $targetEventName,
                'confidence_score' => $resolution['best']['confidence'],
                'canonical_market' => $canonical['canonical_market'],
                'target_market_id' => $matchedMarket['market_id'],
                'target_outcome_id' => $matchedMarket['outcome_id'],
                'specifier' => $matchedMarket['raw_specifier'] ?? $matchedMarket['specifier'] ?? $canonical['specifier'] ?? null,
                'status' => 'MATCHED',
            ];
            if ($meta30 !== null) {
                $row['canonical_market_key'] = $meta30['canonical_key'];
                $row['canonical_market_name'] = $meta30['full_name'];
                $row['short_form'] = $meta30['short_badge'];
            }
            $converted[] = $row;
        }

        return [
            'source_bookmaker' => trim($sourceBookmaker),
            'target_bookmaker' => trim($targetBookmaker),
            'summary' => [
                'total_input' => count($sourceSelections),
                'matched' => count($converted),
                'skipped' => count($skipped),
            ],
            'converted_selections' => $converted,
            'skipped_selections' => $skipped,
        ];
    }

    public function detectSquadCategory(string $raw): string
    {
        $ascii = Str::lower(Str::ascii(trim($raw)));

        if (preg_match('/\b(women|woman|ladies|fem|feminino|femenino|wfc|frauen)\b/', $ascii) || preg_match('/\(\s*w\s*\)$|\s+w$/', $ascii)) {
            return 'WOMEN';
        }
        if (preg_match('/\b(u-?23|under\s*23)\b/', $ascii)) {
            return 'U23';
        }
        if (preg_match('/\b(u-?21|under\s*21)\b/', $ascii)) {
            return 'U21';
        }
        if (preg_match('/\b(u-?19|under\s*19)\b/', $ascii)) {
            return 'U19';
        }
        if (preg_match('/\b(u-?17|under\s*17)\b/', $ascii)) {
            return 'U17';
        }
        if (preg_match('/\b(reserves?|b\s+team|castilla|jong)\b/', $ascii) || preg_match('/\(\s*(b|ii|res)\s*\)$|\s+(ii|b)$/', $ascii)) {
            return 'RESERVE';
        }

        return 'SENIOR';
    }

    public function normalizeTeamName(string $raw): array
    {
        $squad = $this->detectSquadCategory($raw);
        $text = Str::lower(Str::ascii(trim($raw)));

        $text = (string) preg_replace('/\(\s*(w|b|ii|res|women|u-?\d{2})\s*\)/', ' ', $text);
        $text = (string) preg_replace('/\b(u-?23|u-?21|u-?19|u-?17|under\s*(?:23|21|19|17))\b/', ' ', $text);
        $text = (string) preg_replace('/\b(women|woman|ladies|fem|feminino|femenino|wfc|frauen|reserves?|b\s+team)\b/', ' ', $text);
        $text = (string) preg_replace('/\s+(w|ii|b)$/', ' ', $text);
        $text = (string) preg_replace('/[^a-z0-9\s]/', ' ', $text);

        $text = (string) preg_replace('/\bunited\b/', 'utd', $text);
        $text = (string) preg_replace('/\binternational\b|\bint\b/', 'intl', $text);
        $text = (string) preg_replace('/\bsaint\b/', 'st', $text);
        $text = (string) preg_replace('/\b(fc|sc|afc|cf|fk|ssc|as|ac|cd|rc|sv|vfb|tsg|de|da|do|la|el|the)\b/', ' ', $text);
        $text = trim((string) preg_replace('/\s+/', ' ', $text));

        if (isset(self::CLUB_ALIASES[$text])) {
            $text = self::CLUB_ALIASES[$text];
        } else {
            $text = (string) preg_replace('/^manchester\s+/', 'man ', $text);
            if (isset(self::CLUB_ALIASES[$text])) {
                $text = self::CLUB_ALIASES[$text];
            }
        }

        $text = (string) preg_replace('/\bmanchester\b/', 'man', $text);
        $text = (string) preg_replace('/\bunited\b/', 'utd', $text);
        $text = trim((string) preg_replace('/\s+/', ' ', $text));

        return ['normalized' => $text, 'squad' => $squad];
    }

    public function teamSimilarity(string $rawA, string $rawB): float
    {
        $a = $this->normalizeTeamName($rawA);
        $b = $this->normalizeTeamName($rawB);

        if ($a['squad'] !== $b['squad'] || $a['normalized'] === '' || $b['normalized'] === '') {
            return 0.0;
        }
        if ($a['normalized'] === $b['normalized']) {
            return 1.0;
        }

        similar_text($a['normalized'], $b['normalized'], $pct);
        $charScore = $pct / 100.0;

        $ta = array_values(array_filter(explode(' ', $a['normalized'])));
        $tb = array_values(array_filter(explode(' ', $b['normalized'])));
        $common = count(array_intersect($ta, $tb));
        $tokScore = (count($ta) + count($tb)) > 0 ? (2 * $common) / (count($ta) + count($tb)) : 0.0;

        $score = ($charScore * 0.65) + ($tokScore * 0.35);

        return min(1.0, max(0.0, $score));
    }

    private function resolveEventMatch(
        string $sourceHome,
        string $sourceAway,
        ?int $sourceKickoff,
        ?string $sourceLeague,
        array $catalog
    ): array {
        $srcH = $this->normalizeTeamName($sourceHome);
        $srcA = $this->normalizeTeamName($sourceAway);
        $best = null;

        foreach ($catalog as $event) {
            if (! is_array($event) || empty($event['event_id'])) {
                continue;
            }
            $parsed = $this->parseEventTeams(
                $event['event_name'] ?? null,
                $event['home_team'] ?? null,
                $event['away_team'] ?? null
            );
            if ($parsed['home'] === '' || $parsed['away'] === '') {
                continue;
            }

            $tgtH = $this->normalizeTeamName($parsed['home']);
            $tgtA = $this->normalizeTeamName($parsed['away']);

            // Strict squad isolation
            if ($srcH['squad'] !== $tgtH['squad'] || $srcA['squad'] !== $tgtA['squad']) {
                continue;
            }

            $targetKickoff = $this->parseKickoff($event['kickoff'] ?? $event['kickoff_time'] ?? $event['start_time'] ?? null);
            $kickoffBonus = 0.0;
            if ($sourceKickoff !== null && $targetKickoff !== null) {
                $diff = abs($sourceKickoff - $targetKickoff);
                if ($diff > self::KICKOFF_WINDOW_SECONDS) {
                    continue;
                }
                $kickoffBonus = $diff <= 300 ? 0.02 : 0.0;
            }

            $homeScore = $this->teamSimilarity($sourceHome, $parsed['home']);
            $awayScore = $this->teamSimilarity($sourceAway, $parsed['away']);
            if ($homeScore < 0.4 && $awayScore < 0.4) {
                continue;
            }

            $leagueBonus = 0.0;
            if ($sourceLeague && ! empty($event['league'])) {
                if ($this->teamSimilarity($sourceLeague, (string) $event['league']) >= 0.75) {
                    $leagueBonus = 0.01;
                }
            }

            $rawScore = ($homeScore * 0.5) + ($awayScore * 0.5);
            $minSide = min($homeScore, $awayScore);
            $confidence = round(min(0.99, max(0.0, $rawScore * ($minSide < 0.65 ? 0.85 : 1.0) + $kickoffBonus + $leagueBonus)), 2);

            if ($best === null || $confidence > $best['confidence']) {
                $best = ['event' => $event, 'confidence' => $confidence];
            }
        }

        if ($best === null) {
            return ['best' => null, 'matched' => false, 'had_candidate' => false];
        }

        return [
            'best' => $best,
            'matched' => $best['confidence'] >= self::MATCH_CONFIDENCE_THRESHOLD,
            'had_candidate' => $best['confidence'] >= 0.45,
        ];
    }

    public function translateMarketToCanonical(
        string $rawMarket,
        string $rawOutcome,
        mixed $explicitSpecifier = null,
        string $homeTeam = '',
        string $awayTeam = ''
    ): ?array {
        $m = Str::lower(Str::ascii(trim($rawMarket)));
        $o = Str::lower(Str::ascii(trim($rawOutcome)));
        $combined = "{$m} {$o}";

        // Exclude unsupported niche markets outside the 30-market dictionary (corners, throw-ins, offsides, fouls, shots)
        if (preg_match('/\b(corners?|throws?|throw[\s-]*ins?|offsides?|fouls?|red\s*cards?|player\s*shots?|shots?\s*on\s*target|sot)\b/', $combined)) {
            return null;
        }

        // COMBO
        if (preg_match('/(&|\band\b|\+)/', $m) && (preg_match('/(1x2|match result|full time|win|result)/', $m) || preg_match('/\b(over|under|o\/u|u\/o|btts|gg)\b/', $m))) {
            $side = '1';
            if (preg_match('/^\s*(1|x|2|home|draw|away)\b/', $o, $sm)) {
                $side = in_array($sm[1], ['home', '1'], true) ? '1' : (in_array($sm[1], ['draw', 'x'], true) ? 'X' : '2');
            }
            $hasOutcomeOu = (bool) preg_match('/\b(over|under|ov|un)\s*(\d+(?:\.\d+)?)?\b/', $o, $oom);
            $hasCombinedOu = (bool) preg_match('/\b(over|under|ov|un)\s*(\d+(?:\.\d+)?)\b/', $combined, $om);
            if ($hasOutcomeOu || $hasCombinedOu) {
                $token = $hasOutcomeOu ? $oom[1] : $om[1];
                $lineRaw = ($hasOutcomeOu && isset($oom[2]) && $oom[2] !== '') ? $oom[2] : ($hasCombinedOu ? $om[2] : ($explicitSpecifier ?? $m));
                $ou = str_starts_with($token, 'o') ? 'OVER' : 'UNDER';
                return ['canonical_market' => 'COMBO', 'outcome' => "{$side}_{$ou}", 'specifier' => $this->normalizeNumber($lineRaw)];
            }
            if (preg_match('/\b(btts|gg|ng)\b/', $combined)) {
                $btts = preg_match('/\b(no|ng)\b/', $o) ? 'NO' : 'YES';
                return ['canonical_market' => 'COMBO', 'outcome' => "{$side}_{$btts}", 'specifier' => null];
            }
            return ['canonical_market' => 'COMBO', 'outcome' => strtoupper(str_replace(' ', '_', $o)), 'specifier' => $this->normalizeNumber($explicitSpecifier ?? $m)];
        }

        // BTTS (GG / NG — guard against Goalscorer / 0-0 NG collision)
        $isGoalscorerNg = (bool) preg_match('/\b(goal\s*scorer|goalscorer|scorer|fgs|ags|ngs|player)\b/', $m)
            || (bool) preg_match('/\b(no\s*goal\s*scorer|no\s*goalscorer|no\s*scorer)\b/', $o)
            || (bool) preg_match('/^\s*0\s*[-:]\s*0\s*$/', $o);
        if (! $isGoalscorerNg && (preg_match('/\b(btts|both teams|gg\s*\/?\s*ng|gg|ng)\b/', $m) || preg_match('/^(gg|ng)$/', $o))) {
            if (preg_match('/\b(yes|gg|both)\b/', $o)) {
                return ['canonical_market' => 'BTTS', 'outcome' => 'YES', 'specifier' => null];
            }
            if (preg_match('/\b(no|ng)\b/', $o)) {
                return ['canonical_market' => 'BTTS', 'outcome' => 'NO', 'specifier' => null];
            }
            return null;
        }

        // DOUBLE_CHANCE
        if (preg_match('/\b(double chance|dc)\b/', $m) || preg_match('/^(1x|x1|12|21|x2|2x)$/', str_replace(' ', '', $o))) {
            $cleanO = (string) preg_replace('/[^a-z0-9]/', '', $o);
            if (in_array($cleanO, ['1x', 'x1'], true) || str_contains($cleanO, 'homedraw')) {
                return ['canonical_market' => 'DOUBLE_CHANCE', 'outcome' => '1X', 'specifier' => null];
            }
            if (in_array($cleanO, ['12', '21'], true) || str_contains($cleanO, 'homeaway')) {
                return ['canonical_market' => 'DOUBLE_CHANCE', 'outcome' => '12', 'specifier' => null];
            }
            if (in_array($cleanO, ['x2', '2x'], true) || str_contains($cleanO, 'drawaway')) {
                return ['canonical_market' => 'DOUBLE_CHANCE', 'outcome' => 'X2', 'specifier' => null];
            }
            return null;
        }

        // HANDICAP
        if (preg_match('/\b(handicap|asian|ehc|ah|spread|hcp)\b/', $m)) {
            $spec = $this->normalizeNumber($explicitSpecifier, true)
                ?? $this->normalizeNumber($o, true)
                ?? $this->normalizeNumber($m, true);

            $normH = $homeTeam !== '' ? $this->normalizeTeamName($homeTeam)['normalized'] : '';
            $normA = $awayTeam !== '' ? $this->normalizeTeamName($awayTeam)['normalized'] : '';
            $normO = $this->normalizeTeamName((string) preg_replace('/[+-]?\d+(?:\.\d+)?/', '', $o))['normalized'];

            $outcome = 'HOME';
            if (preg_match('/^(2|away|a)\b/', $o) || ($normA !== '' && str_contains($normO, $normA))) {
                $outcome = 'AWAY';
            } elseif (preg_match('/^(x|draw|tie)\b/', $o)) {
                $outcome = 'DRAW';
            } elseif (preg_match('/^(1|home|h)\b/', $o) || ($normH !== '' && str_contains($normO, $normH))) {
                $outcome = 'HOME';
            }

            return ['canonical_market' => 'HANDICAP', 'outcome' => $outcome, 'specifier' => $spec];
        }

        // TOTAL_GOALS (avoid swallowing YC, BP, 1H/2H O/U)
        $isSpecializedOu = (bool) preg_match('/\b(yc|yellow|cards?|bp|bookings?|fh|ht|1st|first|2nd|second|shg|1h|2h|sh|penalt|pim)\b/', $m);
        if (! $isSpecializedOu && (preg_match('/\b(over\s*\/?\s*under|under\s*\/?\s*over|total\s*goals?|totals?|o\s*\/\s*u|u\s*\/\s*o|goals?)\b/', $m) || preg_match('/^(over|under|ov|un)\s*\d/', $o))) {
            $isOver = (bool) preg_match('/\b(over|ov)\b|^o\s*\d/', $o);
            $isUnder = (bool) preg_match('/\b(under|un)\b|^u\s*\d/', $o);
            if (! $isOver && ! $isUnder) {
                return null;
            }
            $spec = $this->normalizeNumber($explicitSpecifier) ?? $this->normalizeNumber($o) ?? $this->normalizeNumber($m);
            if ($spec === null) {
                return null;
            }
            return ['canonical_market' => 'TOTAL_GOALS', 'outcome' => $isOver ? 'OVER' : 'UNDER', 'specifier' => $spec];
        }

        // 1X2
        if (preg_match('/\b(1x2|match result|full\s*time|match winner|winner|moneyline|ft result|straight win|3\s*way)\b/', $m)) {
            $normH = $homeTeam !== '' ? $this->normalizeTeamName($homeTeam)['normalized'] : '';
            $normA = $awayTeam !== '' ? $this->normalizeTeamName($awayTeam)['normalized'] : '';
            $normO = $this->normalizeTeamName((string) preg_replace('/\bto win\b/', '', $o))['normalized'];

            if (preg_match('/^(1|home|home win|w1|team 1)$/', $o) || ($normH !== '' && str_contains($normO, $normH))) {
                return ['canonical_market' => '1X2', 'outcome' => '1', 'specifier' => null];
            }
            if (preg_match('/^(x|draw|tie|d)$/', $o)) {
                return ['canonical_market' => '1X2', 'outcome' => 'X', 'specifier' => null];
            }
            if (preg_match('/^(2|away|away win|w2|team 2)$/', $o) || ($normA !== '' && str_contains($normO, $normA))) {
                return ['canonical_market' => '1X2', 'outcome' => '2', 'specifier' => null];
            }
            return null;
        }

        // Delegate remaining markets to the 30-market canonical dictionary (with CS / NG disambiguation)
        $resolved30 = CanonicalMarkets::resolve($rawMarket, $rawOutcome, $explicitSpecifier, $homeTeam, $awayTeam);
        if ($resolved30 !== null) {
            return [
                'canonical_market' => $resolved30['canonical_key'],
                'outcome' => $resolved30['outcome'],
                'specifier' => $resolved30['specifier'],
            ];
        }

        return null;
    }

    private function flattenCatalogMarkets(array $event): array
    {
        $flat = [];
        $markets = $event['markets'] ?? [];
        if (! is_array($markets)) {
            return $flat;
        }

        foreach ($markets as $entry) {
            if (! is_array($entry)) {
                continue;
            }
            if (isset($entry['outcomes']) && is_array($entry['outcomes'])) {
                foreach ($entry['outcomes'] as $out) {
                    if (! is_array($out)) {
                        continue;
                    }
                    $rawSpec = $out['specifier'] ?? $entry['specifier'] ?? null;
                    $rawSpecStr = ($rawSpec === null || trim((string) $rawSpec) === '') ? null : trim((string) $rawSpec);
                    $resolved = $this->resolveCatalogMarket(
                        (string) ($entry['canonical_market'] ?? $entry['market_name'] ?? $entry['name'] ?? $entry['market_id'] ?? ''),
                        (string) ($out['outcome'] ?? $out['outcome_name'] ?? $out['name'] ?? $out['outcome_id'] ?? ''),
                        $rawSpec,
                        (string) ($event['home_team'] ?? ''),
                        (string) ($event['away_team'] ?? '')
                    );
                    $flat[] = [
                        'market_id' => (string) $entry['market_id'],
                        'canonical_market' => $resolved['canonical'],
                        'outcome_id' => (string) $out['outcome_id'],
                        'outcome' => $resolved['outcome'],
                        'specifier' => $resolved['specifier'],
                        'raw_specifier' => $rawSpecStr,
                    ];
                }
            } else {
                $rawSpec = $entry['specifier'] ?? null;
                $rawSpecStr = ($rawSpec === null || trim((string) $rawSpec) === '') ? null : trim((string) $rawSpec);
                $resolved = $this->resolveCatalogMarket(
                    (string) ($entry['canonical_market'] ?? $entry['market_name'] ?? $entry['name'] ?? $entry['market_id'] ?? ''),
                    (string) ($entry['outcome'] ?? $entry['outcome_name'] ?? $entry['name_outcome'] ?? $entry['outcome_id'] ?? ''),
                    $rawSpec,
                    (string) ($event['home_team'] ?? ''),
                    (string) ($event['away_team'] ?? '')
                );
                $flat[] = [
                    'market_id' => (string) $entry['market_id'],
                    'canonical_market' => $resolved['canonical'],
                    'outcome_id' => (string) $entry['outcome_id'],
                    'outcome' => $resolved['outcome'],
                    'specifier' => $resolved['specifier'],
                    'raw_specifier' => $rawSpecStr,
                ];
            }
        }

        return $flat;
    }

    private function resolveCatalogMarket(
        string $marketLabel,
        string $outcomeLabel,
        mixed $specifier,
        string $homeTeam,
        string $awayTeam
    ): array {
        $upper = strtoupper(trim($marketLabel));
        $knownKeys = array_merge(['1X2', 'TOTAL_GOALS', 'BTTS', 'DOUBLE_CHANCE', 'HANDICAP', 'COMBO'], CanonicalMarkets::allKeys());
        if (in_array($upper, $knownKeys, true)) {
            $cleanOut = strtoupper(trim($outcomeLabel));
            if ($upper === 'BTTS') {
                $cleanOut = in_array($cleanOut, ['GG', 'YES'], true) ? 'YES' : (in_array($cleanOut, ['NG', 'NO'], true) ? 'NO' : $cleanOut);
            } elseif (in_array($upper, ['1X2', 'MATCH_RESULT', 'DRAW_NO_BET', 'FIRST_HALF_1X2', 'SECOND_HALF_1X2'], true)) {
                $cleanOut = in_array($cleanOut, ['HOME', 'HOME WIN', '1'], true) ? '1' : (in_array($cleanOut, ['DRAW', 'X'], true) ? 'X' : (in_array($cleanOut, ['AWAY', 'AWAY WIN', '2'], true) ? '2' : $cleanOut));
            } elseif ($upper === 'DOUBLE_CHANCE') {
                $cleanOut = (string) preg_replace('/[^A-Z0-9]/', '', $cleanOut);
            }
            return [
                'canonical' => $upper,
                'outcome' => $cleanOut,
                'specifier' => $this->normalizeNumber($specifier, in_array($upper, ['HANDICAP', 'ASIAN_HANDICAP', 'EUROPEAN_HANDICAP'], true)),
            ];
        }

        $translated = $this->translateMarketToCanonical($marketLabel, $outcomeLabel, $specifier, $homeTeam, $awayTeam);
        if ($translated !== null) {
            return [
                'canonical' => $translated['canonical_market'],
                'outcome' => $translated['outcome'],
                'specifier' => $translated['specifier'],
            ];
        }

        return [
            'canonical' => null,
            'outcome' => strtoupper(trim($outcomeLabel)),
            'specifier' => $specifier !== null && trim((string) $specifier) !== '' ? strtoupper(trim((string) $specifier)) : null,
        ];
    }

    private function parseEventTeams(?string $eventStr, ?string $homeTeam, ?string $awayTeam): array
    {
        if ($homeTeam !== null && trim($homeTeam) !== '' && $awayTeam !== null && trim($awayTeam) !== '') {
            $h = trim($homeTeam);
            $a = trim($awayTeam);
            return ['home' => $h, 'away' => $a, 'display' => "{$h} vs {$a}"];
        }
        $raw = trim((string) $eventStr);
        if ($raw === '') {
            return ['home' => '', 'away' => '', 'display' => 'Unknown Event'];
        }
        $parts = preg_split('/\s+(?:vs\.?|v\.?|-|–|—|@)\s+/i', $raw);
        if (is_array($parts) && count($parts) >= 2) {
            $h = trim($parts[0]);
            $a = trim(implode(' ', array_slice($parts, 1)));
            return ['home' => $h, 'away' => $a, 'display' => "{$h} vs {$a}"];
        }
        return ['home' => $raw, 'away' => '', 'display' => $raw];
    }

    private function parseKickoff(mixed $raw): ?int
    {
        if (! is_string($raw) || trim($raw) === '') {
            return null;
        }
        $ts = strtotime(trim($raw));
        return $ts === false ? null : $ts;
    }

    private function isLive(mixed $status, mixed $isLiveFlag): bool
    {
        if ($isLiveFlag === true) {
            return true;
        }
        if (! is_string($status) || trim($status) === '') {
            return false;
        }
        $norm = strtoupper((string) preg_replace('/[\s-]+/', '_', trim($status)));
        return in_array($norm, self::LIVE_STATUSES, true);
    }

    private function normalizeNumber(mixed $raw, bool $keepSign = false): ?string
    {
        if ($raw === null) {
            return null;
        }
        $str = trim((string) $raw);
        if (! preg_match('/([+-]?\d+(?:\.\d+)?)/', $str, $m)) {
            return null;
        }
        $val = (float) $m[1];
        $formatted = rtrim(rtrim(number_format($val, 2, '.', ''), '0'), '.');
        if ($formatted === '' || $formatted === '-0') {
            $formatted = '0';
        }
        return ($keepSign && $val > 0) ? "+{$formatted}" : $formatted;
    }

    private function compareSpecifiers(?string $a, ?string $b): bool
    {
        if ($a === null && $b === null) {
            return true;
        }
        if ($a === null || $b === null) {
            return false;
        }
        $numA = $this->normalizeNumber($a);
        $numB = $this->normalizeNumber($b);
        if ($numA !== null && $numB !== null) {
            return abs(((float) $numA) - ((float) $numB)) < 0.0001;
        }
        return strtoupper($a) === strtoupper($b);
    }
}
