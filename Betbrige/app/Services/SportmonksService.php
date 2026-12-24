<?php

namespace App\Services;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * SportMonks Football API v3 Client & Normalizer.
 *
 * Reads credentials strictly from config('betbridge.sportmonks.token').
 * Paginates /fixtures/date/{YYYY-MM-DD} to extract ALL daily matches across
 * every league, merges live /livescores/inplay deltas, and normalizes match
 * details (events, statistics, lineups, odds comparison, H2H, standings).
 */
class SportmonksService
{
    private const LEAGUE_PRIORITY = [
        'uefa champions league' => 1,
        'champions league' => 1,
        'uefa europa league' => 2,
        'premier league' => 3,
        'la liga' => 4,
        'laliga' => 4,
        'serie a' => 5,
        'bundesliga' => 6,
        'ligue 1' => 7,
        'npfl' => 8,
        'caf champions league' => 9,
        'championship' => 10,
        'eredivisie' => 11,
        'primeira liga' => 12,
        'gpl' => 13,
        'kpl' => 14,
    ];

    private const STAT_META = [
        45 => ['type' => 'possession', 'label' => 'Ball Possession', 'isPercent' => true],
        5304 => ['type' => 'xg', 'label' => 'Expected Goals (xG)', 'isPercent' => false],
        42 => ['type' => 'shots_total', 'label' => 'Total Shots', 'isPercent' => false],
        86 => ['type' => 'shots_on_target', 'label' => 'Shots on Target', 'isPercent' => false],
        41 => ['type' => 'shots_off_target', 'label' => 'Shots off Target', 'isPercent' => false],
        580 => ['type' => 'big_chances', 'label' => 'Big Chances', 'isPercent' => false],
        34 => ['type' => 'corners', 'label' => 'Corners', 'isPercent' => false],
        56 => ['type' => 'fouls', 'label' => 'Fouls', 'isPercent' => false],
        51 => ['type' => 'offsides', 'label' => 'Offsides', 'isPercent' => false],
        84 => ['type' => 'yellow_cards', 'label' => 'Yellow Cards', 'isPercent' => false],
        83 => ['type' => 'red_cards', 'label' => 'Red Cards', 'isPercent' => false],
        80 => ['type' => 'passes', 'label' => 'Total Passes', 'isPercent' => false],
        57 => ['type' => 'saves', 'label' => 'Goalkeeper Saves', 'isPercent' => false],
    ];

    public function token(): string
    {
        return trim((string) config('betbridge.sportmonks.token', ''));
    }

    public function isConfigured(): bool
    {
        return $this->token() !== '';
    }

    public function baseUrl(): string
    {
        $raw = rtrim(trim((string) config('betbridge.sportmonks.base_url', 'https://api.sportmonks.com/v3/football')), '/');
        $parts = parse_url($raw);
        if (
            is_array($parts)
            && ($parts['scheme'] ?? '') === 'https'
            && isset($parts['host'])
            && str_ends_with(strtolower($parts['host']), 'sportmonks.com')
        ) {
            return $raw;
        }
        return 'https://api.sportmonks.com/v3/football';
    }

    public function timezone(): string
    {
        return trim((string) config('betbridge.sportmonks.timezone', 'UTC')) ?: 'UTC';
    }

    public function maxPages(): int
    {
        return max(1, min(30, (int) config('betbridge.sportmonks.max_pages', 15)));
    }

    public function perPage(): int
    {
        return max(25, min(100, (int) config('betbridge.sportmonks.per_page', 100)));
    }

    public function isValidIsoDate(string $date): bool
    {
        if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
            return false;
        }
        $dt = CarbonImmutable::createFromFormat('Y-m-d', $date, 'UTC');
        return $dt !== false && $dt->toDateString() === $date;
    }

    public function isValidNumericId(string|int|null $id): bool
    {
        if ($id === null) {
            return false;
        }
        return (bool) preg_match('/^\d{1,12}$/', (string) $id);
    }

    public function sanitizeHttpsUrl(mixed $raw): ?string
    {
        if (! is_string($raw)) {
            return null;
        }
        $trimmed = trim($raw);
        if ($trimmed === '') {
            return null;
        }
        $parts = parse_url($trimmed);
        return is_array($parts) && ($parts['scheme'] ?? '') === 'https' ? $trimmed : null;
    }

    public function getProviderStatus(): array
    {
        return [
            'provider' => $this->isConfigured() ? 'sportmonks' : 'preview',
            'configured' => $this->isConfigured(),
            'baseUrl' => $this->baseUrl(),
            'timezone' => $this->timezone(),
            'maxDailyPages' => $this->maxPages(),
            'perPage' => $this->perPage(),
            'features' => ['daily_fixtures', 'inplay_sse', 'match_stats', 'lineups', 'h2h', 'standings', 'odds_comparison'],
        ];
    }

    public function buildAvailableDates(): array
    {
        $today = CarbonImmutable::now('UTC')->startOfDay();
        $dates = [];
        for ($delta = -3; $delta <= 3; $delta++) {
            $d = $today->addDays($delta);
            $dates[] = [
                'dateIso' => $d->toDateString(),
                'shortDay' => $d->format('D'),
                'displayDate' => $d->format('M j'),
                'label' => match ($delta) {
                    -1 => 'Yesterday',
                    0 => 'Today',
                    1 => 'Tomorrow',
                    default => $d->format('D'),
                },
                'isToday' => $delta === 0,
            ];
        }
        return $dates;
    }

    public function leaguePriority(string $name): int
    {
        $lower = strtolower(trim($name));
        if (isset(self::LEAGUE_PRIORITY[$lower])) {
            return self::LEAGUE_PRIORITY[$lower];
        }
        foreach (self::LEAGUE_PRIORITY as $key => $prio) {
            if (str_contains($lower, $key)) {
                return $prio;
            }
        }
        return 50;
    }

    public function fetchAllDailyFixtures(string $dateIso): array
    {
        if (! $this->isConfigured()) {
            throw new RuntimeException('SPORTMONKS_API_TOKEN is not configured.');
        }
        if (! $this->isValidIsoDate($dateIso)) {
            throw new RuntimeException("Invalid date format: {$dateIso}");
        }

        $todayIso = CarbonImmutable::now('UTC')->toDateString();
        $ttl = $dateIso === $todayIso ? 15 : 600;
        $cacheKey = "swapmyslip:sm:daily:{$dateIso}";

        return Cache::remember($cacheKey, $ttl, function () use ($dateIso, $todayIso) {
            $all = [];
            $seen = [];
            $page = 1;
            $hasMore = true;
            $pagesFetched = 0;

            while ($hasMore && $page <= $this->maxPages()) {
                $response = Http::timeout(12)
                    ->acceptJson()
                    ->get("{$this->baseUrl()}/fixtures/date/{$dateIso}", [
                        'api_token' => $this->token(),
                        'include' => 'participants;scores;state;league.country;events.type;periods;round;odds',
                        'per_page' => $this->perPage(),
                        'page' => $page,
                        'timezone' => $this->timezone(),
                    ]);

                if (! $response->successful()) {
                    throw new RuntimeException('SportMonks API returned HTTP ' . $response->status());
                }

                $json = $response->json();
                $rows = is_array($json['data'] ?? null) ? $json['data'] : [];
                $pagesFetched++;

                foreach ($rows as $row) {
                    $normalized = $this->normalizeFixture($row, $dateIso, $todayIso);
                    if (! isset($seen[$normalized['id']])) {
                        $seen[$normalized['id']] = true;
                        $all[] = $normalized;
                    }
                }

                $hasMore = (bool) ($json['pagination']['has_more'] ?? false);
                if (count($rows) === 0) {
                    break;
                }
                $page++;
            }

            if ($dateIso === $todayIso) {
                try {
                    $inplay = $this->fetchInplay();
                    $all = $this->mergeInplayIntoDaily($all, $inplay);
                } catch (\Throwable) {
                    // Keep full daily slate even if inplay temporarily errors
                }
            }

            $leagues = $this->buildLeagueSummaries($all);
            $counts = $this->computeStatusCounts($all);
            $dt = CarbonImmutable::createFromFormat('Y-m-d', $dateIso, 'UTC');
            $diff = CarbonImmutable::now('UTC')->startOfDay()->diffInDays($dt->startOfDay(), false);
            $offset = $diff < 0 ? -1 : ($diff > 0 ? 1 : 0);

            return [
                'provider' => 'sportmonks',
                'configured' => true,
                'dateOffset' => $offset,
                'dateIso' => $dateIso,
                'dateLabel' => $dateIso === $todayIso ? 'Today' : ($offset === -1 ? 'Yesterday' : ($offset === 1 ? 'Tomorrow' : $dt->format('M j'))),
                'displayDate' => $dt->format('M j'),
                'timezone' => $this->timezone(),
                'totalPagesFetched' => $pagesFetched,
                'tick' => 0,
                'updatedAt' => CarbonImmutable::now('UTC')->toIso8601String(),
                'availableDates' => $this->buildAvailableDates(),
                'counts' => $counts,
                'leagues' => array_column($leagues, 'name'),
                'leagueMeta' => $leagues,
                'matches' => $all,
            ];
        });
    }

    public function fetchInplay(): array
    {
        if (! $this->isConfigured()) {
            throw new RuntimeException('SPORTMONKS_API_TOKEN is not configured.');
        }

        $todayIso = CarbonImmutable::now('UTC')->toDateString();
        $response = Http::timeout(10)
            ->acceptJson()
            ->get("{$this->baseUrl()}/livescores/inplay", [
                'api_token' => $this->token(),
                'include' => 'participants;scores;state;league.country;events.type;periods;round;odds',
                'timezone' => $this->timezone(),
            ]);

        if (! $response->successful()) {
            throw new RuntimeException('SportMonks inplay API returned HTTP ' . $response->status());
        }

        $rows = $response->json('data') ?? [];
        return array_map(fn ($r) => $this->normalizeFixture($r, $todayIso, $todayIso), is_array($rows) ? $rows : []);
    }

    public function fetchFixtureDetail(string $fixtureId): array
    {
        if (! $this->isConfigured()) {
            throw new RuntimeException('SPORTMONKS_API_TOKEN is not configured.');
        }
        if (! $this->isValidNumericId($fixtureId)) {
            throw new RuntimeException("Invalid SportMonks fixture ID: {$fixtureId}");
        }

        return Cache::remember("swapmyslip:sm:fixture:{$fixtureId}", 60, function () use ($fixtureId) {
            $todayIso = CarbonImmutable::now('UTC')->toDateString();
            $response = Http::timeout(12)
                ->acceptJson()
                ->get("{$this->baseUrl()}/fixtures/{$fixtureId}", [
                    'api_token' => $this->token(),
                    'include' => 'participants;scores;state;league.country;round;venue;referees.referee;events.type;periods;statistics.type;lineups.position;formations;coaches;odds.bookmaker;odds.market',
                    'timezone' => $this->timezone(),
                ]);

            if (! $response->successful()) {
                throw new RuntimeException('SportMonks fixture detail returned HTTP ' . $response->status());
            }

            $raw = $response->json('data');
            if (! is_array($raw)) {
                throw new RuntimeException('Fixture not found.');
            }

            $base = $this->normalizeFixture($raw, $todayIso, $todayIso);
            $homeId = $base['homeTeamId'];
            $awayId = $base['awayTeamId'];
            $seasonId = $base['seasonId'];

            $h2hMatches = ($this->isValidNumericId($homeId) && $this->isValidNumericId($awayId))
                ? $this->safeFetchH2H((string) $homeId, (string) $awayId)
                : [];
            $standings = $this->isValidNumericId($seasonId)
                ? $this->safeFetchStandings((string) $seasonId)
                : [];

            $homeWins = 0;
            $draws = 0;
            $awayWins = 0;
            foreach ($h2hMatches as $m) {
                if ($m['homeScore'] === $m['awayScore']) {
                    $draws++;
                } else {
                    $winner = $m['homeScore'] > $m['awayScore'] ? $m['homeTeam'] : $m['awayTeam'];
                    if (strtolower($winner) === strtolower($base['homeTeam'])) {
                        $homeWins++;
                    } elseif (strtolower($winner) === strtolower($base['awayTeam'])) {
                        $awayWins++;
                    }
                }
            }

            return array_merge($base, [
                'provider' => 'sportmonks',
                'resultInfo' => isset($raw['result_info']) ? (string) $raw['result_info'] : null,
                'attendance' => is_numeric($raw['venue']['capacity'] ?? null) ? (int) $raw['venue']['capacity'] : null,
                'statistics' => $this->extractStatistics($raw, $homeId, $awayId),
                'lineups' => $this->extractLineups($raw, $homeId, $awayId),
                'bookmakerOdds' => $this->extractBookmakerOdds($raw),
                'h2h' => [
                    'homeWins' => $homeWins,
                    'draws' => $draws,
                    'awayWins' => $awayWins,
                    'matches' => $h2hMatches,
                ],
                'standings' => $standings,
            ]);
        });
    }

    public function fetchStandings(string $seasonId): array
    {
        if (! $this->isConfigured()) {
            throw new RuntimeException('SPORTMONKS_API_TOKEN is not configured.');
        }
        if (! $this->isValidNumericId($seasonId)) {
            throw new RuntimeException("Invalid season ID: {$seasonId}");
        }

        return Cache::remember("swapmyslip:sm:standings:{$seasonId}", 300, function () use ($seasonId) {
            $response = Http::timeout(10)
                ->acceptJson()
                ->get("{$this->baseUrl()}/standings/seasons/{$seasonId}", [
                    'api_token' => $this->token(),
                    'include' => 'participant;details;form;rule.type',
                ]);

            if (! $response->successful()) {
                throw new RuntimeException('SportMonks standings returned HTTP ' . $response->status());
            }

            $rows = $response->json('data') ?? [];
            $normalized = [];
            foreach (is_array($rows) ? $rows : [] as $r) {
                $details = is_array($r['details'] ?? null) ? $r['details'] : [];
                $getVal = function (int $typeId, int $fallback = 0) use ($details): int {
                    foreach ($details as $d) {
                        if ((int) ($d['type_id'] ?? 0) === $typeId) {
                            return (int) ($d['value'] ?? $fallback);
                        }
                    }
                    return $fallback;
                };
                $form = [];
                foreach (array_slice(is_array($r['form'] ?? null) ? $r['form'] : [], -5) as $f) {
                    $code = strtoupper(substr((string) ($f['form'] ?? ''), 0, 1));
                    if ($code !== '') {
                        $form[] = $code;
                    }
                }
                $pos = (int) ($r['position'] ?? 0);
                if ($pos <= 0) {
                    continue;
                }
                $gf = $getVal(133);
                $ga = $getVal(134);
                $normalized[] = [
                    'position' => $pos,
                    'teamId' => $r['participant_id'] ?? ($r['participant']['id'] ?? ''),
                    'teamName' => trim((string) ($r['participant']['name'] ?? 'Team')),
                    'teamLogo' => $this->sanitizeHttpsUrl($r['participant']['image_path'] ?? null),
                    'played' => $getVal(129),
                    'won' => $getVal(130),
                    'drawn' => $getVal(131),
                    'lost' => $getVal(132),
                    'goalsFor' => $gf,
                    'goalsAgainst' => $ga,
                    'goalDiff' => $getVal(179, $gf - $ga),
                    'points' => (int) ($r['points'] ?? $getVal(187)),
                    'form' => $form,
                    'qualification' => $r['rule']['type']['name'] ?? null,
                ];
            }
            usort($normalized, fn ($a, $b) => $a['position'] <=> $b['position']);
            return $normalized;
        });
    }

    public function fetchHeadToHead(string $homeTeamId, string $awayTeamId): array
    {
        if (! $this->isConfigured()) {
            throw new RuntimeException('SPORTMONKS_API_TOKEN is not configured.');
        }
        if (! $this->isValidNumericId($homeTeamId) || ! $this->isValidNumericId($awayTeamId)) {
            throw new RuntimeException('Invalid team IDs for H2H.');
        }

        return Cache::remember("swapmyslip:sm:h2h:{$homeTeamId}:{$awayTeamId}", 300, function () use ($homeTeamId, $awayTeamId) {
            $todayIso = CarbonImmutable::now('UTC')->toDateString();
            $response = Http::timeout(10)
                ->acceptJson()
                ->get("{$this->baseUrl()}/fixtures/head-to-head/{$homeTeamId}/{$awayTeamId}", [
                    'api_token' => $this->token(),
                    'include' => 'participants;scores;state;league',
                    'per_page' => 8,
                ]);

            if (! $response->successful()) {
                throw new RuntimeException('SportMonks H2H returned HTTP ' . $response->status());
            }

            $rows = $response->json('data') ?? [];
            $out = [];
            foreach (is_array($rows) ? $rows : [] as $row) {
                $f = $this->normalizeFixture($row, $todayIso, $todayIso);
                if ($f['homeScore'] === null || $f['awayScore'] === null) {
                    continue;
                }
                $out[] = [
                    'id' => $f['id'],
                    'date' => $f['dateIso'],
                    'league' => $f['league'],
                    'homeTeam' => $f['homeTeam'],
                    'awayTeam' => $f['awayTeam'],
                    'homeScore' => $f['homeScore'],
                    'awayScore' => $f['awayScore'],
                ];
                if (count($out) >= 6) {
                    break;
                }
            }
            return $out;
        });
    }

    private function safeFetchH2H(string $homeTeamId, string $awayTeamId): array
    {
        try {
            return $this->fetchHeadToHead($homeTeamId, $awayTeamId);
        } catch (\Throwable) {
            return [];
        }
    }

    private function safeFetchStandings(string $seasonId): array
    {
        try {
            return $this->fetchStandings($seasonId);
        } catch (\Throwable) {
            return [];
        }
    }

    public function mapState(?int $stateId, ?array $stateObj): array
    {
        $dev = strtoupper(trim((string) ($stateObj['developer_name'] ?? $stateObj['state'] ?? '')));
        $short = strtoupper(trim((string) ($stateObj['short_name'] ?? '')));

        if ($dev === 'HT' || $short === 'HT' || $stateId === 3) {
            return ['status' => 'HT', 'code' => 'HT'];
        }
        if (str_starts_with($dev, 'INPLAY') || in_array($short, ['LIVE', '1H', '2H', 'ET', 'PEN'], true) || in_array($stateId, [2, 4, 6, 9, 21, 22, 23, 25], true)) {
            return ['status' => 'LIVE', 'code' => $short ?: ($dev ?: 'LIVE')];
        }
        if (in_array($dev, ['FT', 'AET', 'FT_PEN', 'AWARDED', 'WO'], true) || in_array($short, ['FT', 'AET', 'PEN'], true) || in_array($stateId, [5, 7, 8, 17], true)) {
            return ['status' => 'FT', 'code' => $short ?: ($dev ?: 'FT')];
        }
        if (in_array($dev, ['POSTPONED', 'DELAYED', 'SUSPENDED', 'INTERRUPTED'], true) || in_array($stateId, [10, 14, 15, 26], true)) {
            return ['status' => 'POSTPONED', 'code' => $short ?: 'POSTP'];
        }
        if (in_array($dev, ['CANCELLED', 'ABANDONED', 'DELETED'], true) || in_array($stateId, [11, 12, 13, 16], true)) {
            return ['status' => 'CANCELLED', 'code' => $short ?: 'CANCL'];
        }
        return ['status' => 'SCHEDULED', 'code' => $short ?: 'NS'];
    }

    public function normalizeFixture(array $raw, string $fallbackDateIso, string $todayIso): array
    {
        $participants = is_array($raw['participants'] ?? null) ? $raw['participants'] : [];
        $home = null;
        $away = null;
        foreach ($participants as $p) {
            $loc = strtolower((string) ($p['meta']['location'] ?? ''));
            if ($loc === 'home') {
                $home = $p;
            } elseif ($loc === 'away') {
                $away = $p;
            }
        }
        $home ??= $participants[0] ?? [];
        $away ??= $participants[1] ?? [];

        $state = $this->mapState(isset($raw['state_id']) ? (int) $raw['state_id'] : null, is_array($raw['state'] ?? null) ? $raw['state'] : null);
        $homeId = $home['id'] ?? null;
        $awayId = $away['id'] ?? null;

        $homeScore = null;
        $awayScore = null;
        $htHome = null;
        $htAway = null;
        $penHome = null;
        $penAway = null;
        foreach (is_array($raw['scores'] ?? null) ? $raw['scores'] : [] as $s) {
            $desc = strtoupper((string) ($s['description'] ?? ''));
            $goals = is_numeric($s['score']['goals'] ?? null) ? (int) $s['score']['goals'] : null;
            if ($goals === null) {
                continue;
            }
            $loc = strtolower((string) ($s['score']['participant'] ?? ''));
            $pid = $s['participant_id'] ?? null;
            $isHome = $loc === 'home' || ($homeId !== null && (string) $pid === (string) $homeId);
            $isAway = $loc === 'away' || ($awayId !== null && (string) $pid === (string) $awayId);

            if ($desc === 'CURRENT') {
                if ($isHome) $homeScore = $goals;
                if ($isAway) $awayScore = $goals;
            } elseif ($desc === '1ST_HALF') {
                if ($isHome) $htHome = $goals;
                if ($isAway) $htAway = $goals;
            } elseif ($desc === 'PENALTIES') {
                if ($isHome) $penHome = $goals;
                if ($isAway) $penAway = $goals;
            }
        }
        if (in_array($state['status'], ['SCHEDULED', 'POSTPONED', 'CANCELLED'], true)) {
            $homeScore = null;
            $awayScore = null;
            $htHome = null;
            $htAway = null;
        }

        $minute = null;
        if ($state['status'] === 'HT') {
            $minute = 45;
        } elseif ($state['status'] === 'LIVE') {
            $periods = is_array($raw['periods'] ?? null) ? $raw['periods'] : [];
            $ticking = end($periods);
            foreach ($periods as $p) {
                if (! empty($p['ticking'])) {
                    $ticking = $p;
                    break;
                }
            }
            $minute = is_array($ticking) && is_numeric($ticking['minutes'] ?? null) ? (int) $ticking['minutes'] : 1;
        }

        $events = [];
        $homeRed = 0;
        $awayRed = 0;
        foreach (is_array($raw['events'] ?? null) ? $raw['events'] : [] as $ev) {
            $type = match ((int) ($ev['type_id'] ?? 0)) {
                14 => 'GOAL',
                15 => 'OWN_GOAL',
                16 => 'PENALTY',
                17 => 'MISSED_PENALTY',
                18 => 'SUBSTITUTION',
                19 => 'YELLOW',
                20 => 'RED',
                21 => 'YELLOW_RED',
                10 => 'VAR',
                default => null,
            };
            if (! $type) {
                continue;
            }
            $team = ($awayId !== null && (string) ($ev['participant_id'] ?? '') === (string) $awayId) ? 'away' : 'home';
            if (in_array($type, ['RED', 'YELLOW_RED'], true)) {
                if ($team === 'home') $homeRed++;
                else $awayRed++;
            }
            $events[] = [
                'minute' => (int) ($ev['minute'] ?? 0),
                'extraMinute' => ! empty($ev['extra_minute']) ? (int) $ev['extra_minute'] : null,
                'team' => $team,
                'type' => $type,
                'player' => trim((string) ($ev['player_name'] ?? 'Player')),
                'relatedPlayer' => isset($ev['related_player_name']) ? trim((string) $ev['related_player_name']) : null,
            ];
        }
        usort($events, fn ($a, $b) => $a['minute'] <=> $b['minute']);

        $startingAt = isset($raw['starting_at']) ? (string) $raw['starting_at'] : null;
        $dateIso = $startingAt ? substr($startingAt, 0, 10) : $fallbackDateIso;
        $offset = $dateIso < $todayIso ? -1 : ($dateIso > $todayIso ? 1 : 0);
        $kickoff = $startingAt && preg_match('/(\d{2}:\d{2})/', $startingAt, $m) ? $m[1] : '--:--';

        $oddsList = $this->extractBookmakerOdds($raw);
        $lead = $oddsList[0] ?? null;

        return [
            'id' => 'sm-' . ($raw['id'] ?? ''),
            'fixtureId' => $raw['id'] ?? '',
            'leagueId' => $raw['league_id'] ?? ($raw['league']['id'] ?? 'unknown'),
            'seasonId' => $raw['season_id'] ?? null,
            'league' => trim((string) ($raw['league']['name'] ?? 'International League')),
            'country' => trim((string) ($raw['league']['country']['name'] ?? 'World')),
            'leagueLogo' => $this->sanitizeHttpsUrl($raw['league']['image_path'] ?? null),
            'round' => isset($raw['round']['name']) ? 'Round ' . $raw['round']['name'] : null,
            'venue' => isset($raw['venue']['name']) ? (string) $raw['venue']['name'] : null,
            'referee' => isset($raw['referees'][0]['referee']['common_name']) ? (string) $raw['referees'][0]['referee']['common_name'] : null,
            'dateOffset' => $offset,
            'dateIso' => $dateIso,
            'startingAt' => $startingAt,
            'kickoff' => $kickoff,
            'homeTeamId' => $homeId,
            'awayTeamId' => $awayId,
            'homeTeam' => trim((string) ($home['name'] ?? 'Home Team')),
            'awayTeam' => trim((string) ($away['name'] ?? 'Away Team')),
            'homeShort' => $home['short_code'] ?? null,
            'awayShort' => $away['short_code'] ?? null,
            'homeLogo' => $this->sanitizeHttpsUrl($home['image_path'] ?? null),
            'awayLogo' => $this->sanitizeHttpsUrl($away['image_path'] ?? null),
            'homeScore' => $homeScore,
            'awayScore' => $awayScore,
            'htHome' => $htHome,
            'htAway' => $htAway,
            'penHome' => $penHome,
            'penAway' => $penAway,
            'homeRedCards' => $homeRed,
            'awayRedCards' => $awayRed,
            'minute' => $minute,
            'extraMinute' => null,
            'stateCode' => $state['code'],
            'status' => $state['status'],
            'odds' => [
                'home' => $lead['home'] ?? 0,
                'draw' => $lead['draw'] ?? 0,
                'away' => $lead['away'] ?? 0,
                'over25' => $lead['over25'] ?? null,
                'under25' => $lead['under25'] ?? null,
                'bttsYes' => $lead['bttsYes'] ?? null,
                'bttsNo' => $lead['bttsNo'] ?? null,
            ],
            'recentGoal' => null,
            'events' => $events,
        ];
    }

    private function extractBookmakerOdds(array $raw): array
    {
        $byBookmaker = [];
        foreach (is_array($raw['odds'] ?? null) ? $raw['odds'] : [] as $o) {
            $bm = trim((string) ($o['bookmaker']['name'] ?? $o['bookmaker_name'] ?? 'Consensus'));
            $val = (float) ($o['value'] ?? 0);
            if ($val < 1.01) {
                continue;
            }
            $mid = (int) ($o['market_id'] ?? 0);
            $desc = strtolower((string) ($o['market_description'] ?? ($o['market']['name'] ?? '')));
            $label = strtolower(trim((string) ($o['label'] ?? ($o['name'] ?? ''))));
            $total = trim((string) ($o['total'] ?? ''));

            $byBookmaker[$bm] ??= [
                'bookmaker' => $bm,
                'home' => null, 'draw' => null, 'away' => null,
                'over25' => null, 'under25' => null,
                'bttsYes' => null, 'bttsNo' => null,
                'dc1X' => null, 'dc12' => null, 'dcX2' => null,
            ];

            if ($mid === 1 || $desc === 'fulltime result' || $desc === '1x2') {
                if (in_array($label, ['home', '1'], true)) $byBookmaker[$bm]['home'] = $val;
                elseif (in_array($label, ['draw', 'x'], true)) $byBookmaker[$bm]['draw'] = $val;
                elseif (in_array($label, ['away', '2'], true)) $byBookmaker[$bm]['away'] = $val;
            } elseif ($mid === 80 || str_contains($desc, 'over/under')) {
                if ($total === '2.5' || str_contains($label, '2.5')) {
                    if (str_contains($label, 'over')) $byBookmaker[$bm]['over25'] = $val;
                    if (str_contains($label, 'under')) $byBookmaker[$bm]['under25'] = $val;
                }
            } elseif ($mid === 14 || str_contains($desc, 'both teams to score')) {
                if ($label === 'yes') $byBookmaker[$bm]['bttsYes'] = $val;
                if ($label === 'no') $byBookmaker[$bm]['bttsNo'] = $val;
            }
        }

        return array_slice(array_values(array_filter($byBookmaker, fn ($r) => $r['home'] !== null || $r['draw'] !== null || $r['away'] !== null)), 0, 12);
    }

    private function extractStatistics(array $raw, mixed $homeId, mixed $awayId): array
    {
        $map = [];
        foreach (is_array($raw['statistics'] ?? null) ? $raw['statistics'] : [] as $s) {
            $tid = (int) ($s['type_id'] ?? 0);
            if (! isset(self::STAT_META[$tid])) {
                continue;
            }
            $meta = self::STAT_META[$tid];
            $val = (float) ($s['data']['value'] ?? $s['value'] ?? 0);
            $loc = strtolower((string) ($s['location'] ?? ''));
            $isHome = $loc === 'home' || ($homeId !== null && (string) ($s['participant_id'] ?? '') === (string) $homeId);

            $map[$meta['type']] ??= [
                'type' => $meta['type'],
                'label' => $meta['label'],
                'home' => 0,
                'away' => 0,
                'isPercent' => $meta['isPercent'],
            ];
            if ($isHome) $map[$meta['type']]['home'] = $val;
            else $map[$meta['type']]['away'] = $val;
        }
        return array_values($map);
    }

    private function extractLineups(array $raw, mixed $homeId, mixed $awayId): array
    {
        $formations = is_array($raw['formations'] ?? null) ? $raw['formations'] : [];
        $homeForm = null;
        $awayForm = null;
        foreach ($formations as $f) {
            $loc = strtolower((string) ($f['location'] ?? ''));
            if ($loc === 'home') $homeForm = $f['formation'] ?? null;
            if ($loc === 'away') $awayForm = $f['formation'] ?? null;
        }

        $out = [
            'homeFormation' => $homeForm,
            'awayFormation' => $awayForm,
            'homeStarting' => [],
            'homeBench' => [],
            'awayStarting' => [],
            'awayBench' => [],
        ];

        foreach (is_array($raw['lineups'] ?? null) ? $raw['lineups'] : [] as $item) {
            $teamId = $item['team_id'] ?? ($item['participant_id'] ?? null);
            $side = ($awayId !== null && (string) $teamId === (string) $awayId) ? 'away' : 'home';
            $isBench = (int) ($item['type_id'] ?? 0) === 12;
            $player = [
                'id' => $item['player_id'] ?? ($item['id'] ?? ''),
                'name' => trim((string) ($item['player_name'] ?? 'Player')),
                'jerseyNumber' => is_numeric($item['jersey_number'] ?? null) ? (int) $item['jersey_number'] : null,
                'position' => trim((string) ($item['position']['name'] ?? 'MID')),
                'formationField' => $item['formation_field'] ?? null,
                'rating' => is_numeric($item['rating'] ?? null) ? round((float) $item['rating'], 1) : null,
                'captain' => ! empty($item['captain']),
            ];
            if ($side === 'home') {
                $out[$isBench ? 'homeBench' : 'homeStarting'][] = $player;
            } else {
                $out[$isBench ? 'awayBench' : 'awayStarting'][] = $player;
            }
        }
        return $out;
    }

    public function buildLeagueSummaries(array $matches): array
    {
        $map = [];
        foreach ($matches as $m) {
            $key = $m['league'];
            if (! isset($map[$key])) {
                $map[$key] = [
                    'id' => $m['leagueId'],
                    'name' => $m['league'],
                    'country' => $m['country'],
                    'logo' => $m['leagueLogo'] ?? null,
                    'matchCount' => 0,
                    'liveCount' => 0,
                    'priority' => $this->leaguePriority($m['league']),
                ];
            }
            $map[$key]['matchCount']++;
            if (in_array($m['status'], ['LIVE', 'HT'], true)) {
                $map[$key]['liveCount']++;
            }
        }
        $list = array_values($map);
        usort($list, fn ($a, $b) => $a['priority'] <=> $b['priority'] ?: $b['liveCount'] <=> $a['liveCount'] ?: strcmp($a['name'], $b['name']));
        return $list;
    }

    public function computeStatusCounts(array $matches): array
    {
        $live = 0;
        $finished = 0;
        $scheduled = 0;
        $postponed = 0;
        foreach ($matches as $m) {
            if (in_array($m['status'], ['LIVE', 'HT'], true)) $live++;
            elseif ($m['status'] === 'FT') $finished++;
            elseif (in_array($m['status'], ['POSTPONED', 'CANCELLED'], true)) $postponed++;
            else $scheduled++;
        }
        return [
            'all' => count($matches),
            'live' => $live,
            'finished' => $finished,
            'scheduled' => $scheduled,
            'postponed' => $postponed,
        ];
    }

    private function mergeInplayIntoDaily(array $daily, array $inplay): array
    {
        $byId = [];
        foreach ($daily as $m) {
            $byId[$m['id']] = $m;
        }
        foreach ($inplay as $live) {
            $prev = $byId[$live['id']] ?? null;
            $homeGoal = $prev && $live['homeScore'] !== null && $prev['homeScore'] !== null && $live['homeScore'] > $prev['homeScore'];
            $awayGoal = $prev && $live['awayScore'] !== null && $prev['awayScore'] !== null && $live['awayScore'] > $prev['awayScore'];
            $live['recentGoal'] = $homeGoal ? 'home' : ($awayGoal ? 'away' : null);
            if (($live['odds']['home'] ?? 0) <= 0 && $prev) {
                $live['odds'] = $prev['odds'];
            }
            $byId[$live['id']] = $live;
        }
        return array_values($byId);
    }
}
