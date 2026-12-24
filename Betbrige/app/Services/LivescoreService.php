<?php

namespace App\Services;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Cache;

/**
 * Daily Livescores Service delegating to SportMonks Football API v3 when
 * SPORTMONKS_API_TOKEN is configured, and gracefully serving the enriched
 * multi-league SportMonks v3 preview schema until credentials are added.
 */
class LivescoreService
{
    private const CACHE_TICK_KEY = 'swapmyslip:livescores:tick';

    public function __construct(
        private readonly SportmonksService $sportmonks
    ) {}

    private const FIXTURE_SEEDS = [
        ['id' => 'ls-y-1', 'fixtureId' => 19401001, 'leagueId' => 8, 'seasonId' => 23614, 'league' => 'Premier League', 'country' => 'England', 'round' => 'Round 18', 'venue' => 'Old Trafford', 'referee' => 'M. Oliver', 'dateOffset' => -1, 'kickoff' => '20:00', 'homeTeamId' => 14, 'awayTeamId' => 13, 'homeTeam' => 'Manchester United', 'awayTeam' => 'Everton', 'homeShort' => 'MUN', 'awayShort' => 'EVE', 'homeScore' => 2, 'awayScore' => 1, 'htHome' => 1, 'htAway' => 1, 'minute' => null, 'status' => 'FT', 'odds' => ['home' => 1.72, 'draw' => 3.75, 'away' => 4.90, 'over25' => 1.84, 'under25' => 1.98, 'bttsYes' => 1.76, 'bttsNo' => 2.04], 'events' => [['minute' => 18, 'team' => 'home', 'type' => 'GOAL', 'player' => 'B. Fernandes'], ['minute' => 36, 'team' => 'away', 'type' => 'GOAL', 'player' => 'D. Calvert-Lewin'], ['minute' => 74, 'team' => 'home', 'type' => 'GOAL', 'player' => 'A. Garnacho']]],
        ['id' => 'ls-y-7', 'fixtureId' => 19401007, 'leagueId' => 2, 'seasonId' => 23619, 'league' => 'UEFA Champions League', 'country' => 'Europe', 'round' => 'League Phase · MD 6', 'venue' => 'Allianz Arena', 'referee' => 'C. Turpin', 'dateOffset' => -1, 'kickoff' => '20:00', 'homeTeamId' => 503, 'awayTeamId' => 591, 'homeTeam' => 'Bayern Munich', 'awayTeam' => 'PSG', 'homeShort' => 'BAY', 'awayShort' => 'PSG', 'homeScore' => 1, 'awayScore' => 0, 'htHome' => 1, 'htAway' => 0, 'awayRedCards' => 1, 'minute' => null, 'status' => 'FT', 'odds' => ['home' => 1.66, 'draw' => 4.10, 'away' => 4.75, 'over25' => 1.60, 'under25' => 2.32, 'bttsYes' => 1.62, 'bttsNo' => 2.24], 'events' => [['minute' => 38, 'team' => 'home', 'type' => 'GOAL', 'player' => 'M. Kim'], ['minute' => 56, 'team' => 'away', 'type' => 'YELLOW_RED', 'player' => 'O. Dembele']]],
        ['id' => 'ls-y-6', 'fixtureId' => 19401006, 'leagueId' => 980, 'seasonId' => 24101, 'league' => 'NPFL (Nigeria)', 'country' => 'Nigeria', 'round' => 'Matchday 19', 'venue' => 'Remo Stars Stadium', 'referee' => 'A. Quadri', 'dateOffset' => -1, 'kickoff' => '16:00', 'homeTeamId' => 9101, 'awayTeamId' => 9102, 'homeTeam' => 'Remo Stars', 'awayTeam' => 'Bendel Insurance', 'homeShort' => 'REM', 'awayShort' => 'BEN', 'homeScore' => 1, 'awayScore' => 0, 'htHome' => 0, 'htAway' => 0, 'minute' => null, 'status' => 'FT', 'odds' => ['home' => 1.62, 'draw' => 3.30, 'away' => 5.50, 'over25' => 2.38, 'under25' => 1.56, 'bttsYes' => 2.25, 'bttsNo' => 1.60], 'events' => [['minute' => 63, 'team' => 'home', 'type' => 'GOAL', 'player' => 'S. Ismail']]],

        ['id' => 'ls-t-ucl-1', 'fixtureId' => 19402001, 'leagueId' => 2, 'seasonId' => 23619, 'league' => 'UEFA Champions League', 'country' => 'Europe', 'round' => 'League Phase · MD 6', 'venue' => 'Estadi Olimpic', 'referee' => 'S. Marciniak', 'dateOffset' => 0, 'kickoff' => '15:00', 'homeTeamId' => 83, 'awayTeamId' => 40, 'homeTeam' => 'Barcelona', 'awayTeam' => 'Inter Milan', 'homeShort' => 'BAR', 'awayShort' => 'INT', 'homeScore' => 2, 'awayScore' => 1, 'htHome' => 1, 'htAway' => 0, 'minute' => 71, 'status' => 'LIVE', 'odds' => ['home' => 1.85, 'draw' => 3.70, 'away' => 4.15, 'over25' => 1.68, 'under25' => 2.18, 'bttsYes' => 1.60, 'bttsNo' => 2.28], 'events' => [['minute' => 21, 'team' => 'home', 'type' => 'GOAL', 'player' => 'R. Lewandowski'], ['minute' => 49, 'team' => 'away', 'type' => 'GOAL', 'player' => 'L. Martinez'], ['minute' => 66, 'team' => 'home', 'type' => 'GOAL', 'player' => 'Raphinha']]],
        ['id' => 'ls-t-1', 'fixtureId' => 19402003, 'leagueId' => 8, 'seasonId' => 23614, 'league' => 'Premier League', 'country' => 'England', 'round' => 'Round 18', 'venue' => 'Emirates Stadium', 'referee' => 'A. Taylor', 'dateOffset' => 0, 'kickoff' => '15:00', 'homeTeamId' => 19, 'awayTeamId' => 18, 'homeTeam' => 'Arsenal', 'awayTeam' => 'Chelsea', 'homeShort' => 'ARS', 'awayShort' => 'CHE', 'homeScore' => 2, 'awayScore' => 1, 'htHome' => 1, 'htAway' => 1, 'minute' => 67, 'status' => 'LIVE', 'odds' => ['home' => 1.62, 'draw' => 3.90, 'away' => 5.20, 'over25' => 1.72, 'under25' => 2.12, 'bttsYes' => 1.68, 'bttsNo' => 2.16], 'events' => [['minute' => 19, 'team' => 'home', 'type' => 'GOAL', 'player' => 'B. Saka'], ['minute' => 38, 'team' => 'away', 'type' => 'GOAL', 'player' => 'C. Palmer'], ['minute' => 52, 'team' => 'away', 'type' => 'YELLOW', 'player' => 'M. Caicedo'], ['minute' => 61, 'team' => 'home', 'type' => 'GOAL', 'player' => 'K. Havertz']]],
        ['id' => 'ls-t-2', 'fixtureId' => 19402004, 'leagueId' => 8, 'seasonId' => 23614, 'league' => 'Premier League', 'country' => 'England', 'round' => 'Round 18', 'venue' => 'Etihad Stadium', 'referee' => 'P. Tierney', 'dateOffset' => 0, 'kickoff' => '15:30', 'homeTeamId' => 9, 'awayTeamId' => 6, 'homeTeam' => 'Man City', 'awayTeam' => 'Tottenham', 'homeShort' => 'MCI', 'awayShort' => 'TOT', 'homeScore' => 1, 'awayScore' => 1, 'htHome' => 1, 'htAway' => 1, 'minute' => 45, 'status' => 'HT', 'odds' => ['home' => 1.54, 'draw' => 4.40, 'away' => 5.60, 'over25' => 1.48, 'under25' => 2.60, 'bttsYes' => 1.52, 'bttsNo' => 2.48], 'events' => [['minute' => 11, 'team' => 'home', 'type' => 'GOAL', 'player' => 'E. Haaland'], ['minute' => 33, 'team' => 'away', 'type' => 'GOAL', 'player' => 'H. Son']]],
        ['id' => 'ls-t-4', 'fixtureId' => 19402006, 'leagueId' => 564, 'seasonId' => 23621, 'league' => 'La Liga', 'country' => 'Spain', 'round' => 'Round 18', 'venue' => 'Santiago Bernabeu', 'referee' => 'R. De Burgos', 'dateOffset' => 0, 'kickoff' => '15:15', 'homeTeamId' => 3468, 'awayTeamId' => 676, 'homeTeam' => 'Real Madrid', 'awayTeam' => 'Sevilla', 'homeShort' => 'RMA', 'awayShort' => 'SEV', 'homeScore' => 2, 'awayScore' => 0, 'htHome' => 1, 'htAway' => 0, 'awayRedCards' => 1, 'minute' => 58, 'status' => 'LIVE', 'odds' => ['home' => 1.38, 'draw' => 4.85, 'away' => 7.40, 'over25' => 1.64, 'under25' => 2.24, 'bttsYes' => 1.94, 'bttsNo' => 1.84], 'events' => [['minute' => 22, 'team' => 'home', 'type' => 'GOAL', 'player' => 'K. Mbappe'], ['minute' => 41, 'team' => 'away', 'type' => 'RED', 'player' => 'L. Bade'], ['minute' => 49, 'team' => 'home', 'type' => 'GOAL', 'player' => 'Vinicius Jr']]],
        ['id' => 'ls-t-6', 'fixtureId' => 19402009, 'leagueId' => 82, 'seasonId' => 23744, 'league' => 'Bundesliga', 'country' => 'Germany', 'round' => 'Round 16', 'venue' => 'Allianz Arena', 'referee' => 'D. Siebert', 'dateOffset' => 0, 'kickoff' => '14:30', 'homeTeamId' => 503, 'awayTeamId' => 3321, 'homeTeam' => 'Bayern Munich', 'awayTeam' => 'Bayer Leverkusen', 'homeShort' => 'BAY', 'awayShort' => 'B04', 'homeScore' => 3, 'awayScore' => 2, 'htHome' => 2, 'htAway' => 1, 'minute' => null, 'status' => 'FT', 'odds' => ['home' => 1.78, 'draw' => 3.95, 'away' => 4.10, 'over25' => 1.54, 'under25' => 2.42, 'bttsYes' => 1.52, 'bttsNo' => 2.48], 'events' => [['minute' => 9, 'team' => 'home', 'type' => 'GOAL', 'player' => 'H. Kane'], ['minute' => 81, 'team' => 'home', 'type' => 'GOAL', 'player' => 'M. Olise']]],
        ['id' => 'ls-t-9', 'fixtureId' => 19402013, 'leagueId' => 980, 'seasonId' => 24101, 'league' => 'NPFL (Nigeria)', 'country' => 'Nigeria', 'round' => 'Matchday 19', 'venue' => 'Enyimba Intl Stadium', 'referee' => 'B. Mohammed', 'dateOffset' => 0, 'kickoff' => '15:00', 'homeTeamId' => 9103, 'awayTeamId' => 9104, 'homeTeam' => 'Enyimba', 'awayTeam' => 'Rangers Int.', 'homeShort' => 'ENY', 'awayShort' => 'RAN', 'homeScore' => 1, 'awayScore' => 1, 'htHome' => 0, 'htAway' => 1, 'minute' => 64, 'status' => 'LIVE', 'odds' => ['home' => 1.95, 'draw' => 3.10, 'away' => 4.05, 'over25' => 2.28, 'under25' => 1.62, 'bttsYes' => 2.12, 'bttsNo' => 1.68], 'events' => [['minute' => 26, 'team' => 'away', 'type' => 'GOAL', 'player' => 'K. Agu'], ['minute' => 55, 'team' => 'home', 'type' => 'GOAL', 'player' => 'C. Mbaoma']]],

        ['id' => 'ls-tm-1', 'fixtureId' => 19403001, 'leagueId' => 8, 'seasonId' => 23614, 'league' => 'Premier League', 'country' => 'England', 'round' => 'Round 19', 'venue' => 'Old Trafford', 'referee' => 'M. Salisbury', 'dateOffset' => 1, 'kickoff' => '16:30', 'homeTeamId' => 14, 'awayTeamId' => 15, 'homeTeam' => 'Man United', 'awayTeam' => 'Aston Villa', 'homeShort' => 'MUN', 'awayShort' => 'AVL', 'homeScore' => null, 'awayScore' => null, 'htHome' => null, 'htAway' => null, 'minute' => null, 'status' => 'SCHEDULED', 'odds' => ['home' => 2.12, 'draw' => 3.50, 'away' => 3.30, 'over25' => 1.74, 'under25' => 2.08, 'bttsYes' => 1.62, 'bttsNo' => 2.26], 'events' => []],
        ['id' => 'ls-tm-5', 'fixtureId' => 19403005, 'leagueId' => 2, 'seasonId' => 23619, 'league' => 'UEFA Champions League', 'country' => 'Europe', 'round' => 'League Phase · MD 6', 'venue' => 'Civitas Metropolitano', 'referee' => 'M. Oliver', 'dateOffset' => 1, 'kickoff' => '20:00', 'homeTeamId' => 7980, 'awayTeamId' => 682, 'homeTeam' => 'Atletico Madrid', 'awayTeam' => 'PSV', 'homeShort' => 'ATM', 'awayShort' => 'PSV', 'homeScore' => null, 'awayScore' => null, 'htHome' => null, 'htAway' => null, 'minute' => null, 'status' => 'SCHEDULED', 'odds' => ['home' => 1.58, 'draw' => 4.05, 'away' => 5.50, 'over25' => 1.72, 'under25' => 2.12, 'bttsYes' => 1.78, 'bttsNo' => 2.02], 'events' => []],
    ];

    public function resolveIsoDate(?string $raw): string
    {
        $today = CarbonImmutable::now('UTC')->startOfDay();
        $norm = strtolower(trim((string) ($raw ?? 'today')));
        if ($norm === 'yesterday' || $norm === '-1') {
            return $today->subDay()->toDateString();
        }
        if ($norm === 'tomorrow' || $norm === '1' || $norm === '+1') {
            return $today->addDay()->toDateString();
        }
        if ($this->sportmonks->isValidIsoDate($norm)) {
            return $norm;
        }
        return $today->toDateString();
    }

    public function currentTick(): int
    {
        return (int) Cache::get(self::CACHE_TICK_KEY, 0);
    }

    public function advanceTick(): int
    {
        $next = ($this->currentTick() + 1) % 24;
        Cache::put(self::CACHE_TICK_KEY, $next, now()->addHours(1));
        return $next;
    }

    public function getProviderStatus(): array
    {
        return $this->sportmonks->getProviderStatus();
    }

    public function getDailyLivescores(
        ?string $dateParam = 'today',
        string $statusFilter = 'ALL',
        string $leagueFilter = 'ALL',
        string $query = '',
        ?int $tickSeq = null
    ): array {
        $dateIso = $this->resolveIsoDate($dateParam);

        if ($this->sportmonks->isConfigured()) {
            try {
                $snapshot = $this->sportmonks->fetchAllDailyFixtures($dateIso);
            } catch (\Throwable) {
                $snapshot = array_merge($this->buildPreviewDaily($dateIso, $tickSeq), ['configured' => true]);
            }
        } else {
            $snapshot = $this->buildPreviewDaily($dateIso, $tickSeq);
        }

        $statusNorm = strtoupper(trim($statusFilter ?: 'ALL'));
        $leagueNorm = trim($leagueFilter ?: 'ALL');
        $q = strtolower(trim($query));

        $snapshot['matches'] = array_values(array_filter($snapshot['matches'], function (array $m) use ($statusNorm, $leagueNorm, $q) {
            if ($statusNorm === 'LIVE' && ! in_array($m['status'], ['LIVE', 'HT'], true)) {
                return false;
            }
            if ($statusNorm === 'POSTPONED' && ! in_array($m['status'], ['POSTPONED', 'CANCELLED'], true)) {
                return false;
            }
            if (! in_array($statusNorm, ['ALL', 'LIVE', 'POSTPONED'], true) && $m['status'] !== $statusNorm) {
                return false;
            }
            if ($leagueNorm !== 'ALL' && $m['league'] !== $leagueNorm) {
                return false;
            }
            if ($q !== '') {
                $hay = strtolower("{$m['homeTeam']} {$m['awayTeam']} {$m['league']} {$m['country']}");
                if (! str_contains($hay, $q)) {
                    return false;
                }
            }
            return true;
        }));

        return $snapshot;
    }

    public function getFixtureDetail(string $rawId): ?array
    {
        $numericId = preg_replace('/^sm-/', '', $rawId) ?? '';
        if ($this->sportmonks->isConfigured() && $this->sportmonks->isValidNumericId($numericId)) {
            return $this->sportmonks->fetchFixtureDetail($numericId);
        }

        $seed = null;
        foreach (self::FIXTURE_SEEDS as $s) {
            if ($s['id'] === $rawId || (string) $s['fixtureId'] === $numericId) {
                $seed = $s;
                break;
            }
        }
        if (! $seed) {
            return null;
        }

        $dateIso = CarbonImmutable::now('UTC')->addDays($seed['dateOffset'])->toDateString();
        $base = $this->formatSeedMatch($seed, $dateIso, $seed['dateOffset'] === 0 ? $this->currentTick() : 0);
        $home = $base['odds']['home'];
        $draw = $base['odds']['draw'];
        $away = $base['odds']['away'];

        return array_merge($base, [
            'provider' => 'preview',
            'resultInfo' => $base['status'] === 'FT' ? "{$base['homeScore']}-{$base['awayScore']} Full Time" : null,
            'attendance' => 54000,
            'statistics' => $base['status'] === 'SCHEDULED' ? [] : [
                ['type' => 'possession', 'label' => 'Ball Possession', 'home' => 56, 'away' => 44, 'isPercent' => true],
                ['type' => 'shots_total', 'label' => 'Total Shots', 'home' => 14, 'away' => 9, 'isPercent' => false],
                ['type' => 'shots_on_target', 'label' => 'Shots on Target', 'home' => 6, 'away' => 4, 'isPercent' => false],
                ['type' => 'corners', 'label' => 'Corners', 'home' => 7, 'away' => 4, 'isPercent' => false],
                ['type' => 'fouls', 'label' => 'Fouls', 'home' => 10, 'away' => 13, 'isPercent' => false],
            ],
            'lineups' => [
                'homeFormation' => '4-3-3',
                'awayFormation' => '4-2-3-1',
                'homeStarting' => [],
                'homeBench' => [],
                'awayStarting' => [],
                'awayBench' => [],
            ],
            'bookmakerOdds' => [
                ['bookmaker' => 'Sportybet', 'home' => $home, 'draw' => $draw, 'away' => $away, 'over25' => $base['odds']['over25'], 'under25' => $base['odds']['under25'], 'bttsYes' => $base['odds']['bttsYes'], 'bttsNo' => $base['odds']['bttsNo']],
                ['bookmaker' => 'Bet9ja', 'home' => round($home + 0.02, 2), 'draw' => round($draw - 0.04, 2), 'away' => round($away + 0.05, 2), 'over25' => $base['odds']['over25'], 'under25' => $base['odds']['under25'], 'bttsYes' => $base['odds']['bttsYes'], 'bttsNo' => $base['odds']['bttsNo']],
                ['bookmaker' => '1xBet', 'home' => round($home + 0.04, 2), 'draw' => round($draw + 0.05, 2), 'away' => round($away + 0.10, 2), 'over25' => round(($base['odds']['over25'] ?? 1.8) + 0.03, 2), 'under25' => $base['odds']['under25'], 'bttsYes' => $base['odds']['bttsYes'], 'bttsNo' => $base['odds']['bttsNo']],
            ],
            'h2h' => ['homeWins' => 2, 'draws' => 1, 'awayWins' => 1, 'matches' => []],
            'standings' => [],
        ]);
    }

    public function getStandings(string $seasonId): array
    {
        return $this->sportmonks->fetchStandings($seasonId);
    }

    public function getHeadToHead(string $homeTeamId, string $awayTeamId): array
    {
        return $this->sportmonks->fetchHeadToHead($homeTeamId, $awayTeamId);
    }

    private function buildPreviewDaily(string $dateIso, ?int $tickSeq): array
    {
        $now = CarbonImmutable::now('UTC');
        $todayIso = $now->toDateString();
        $dt = CarbonImmutable::createFromFormat('Y-m-d', $dateIso, 'UTC');
        $offset = $dateIso < $todayIso ? -1 : ($dateIso > $todayIso ? 1 : 0);
        $tick = $offset === 0 ? ($tickSeq ?? $this->currentTick()) : 0;

        $seeds = array_values(array_filter(self::FIXTURE_SEEDS, fn (array $f) => $f['dateOffset'] === $offset));
        $matches = array_map(fn (array $f, int $i) => $this->formatSeedMatch($f, $dateIso, $tick, $i), $seeds, array_keys($seeds));
        $leagues = $this->sportmonks->buildLeagueSummaries($matches);

        return [
            'provider' => 'preview',
            'configured' => false,
            'dateOffset' => $offset,
            'dateIso' => $dateIso,
            'dateLabel' => $dateIso === $todayIso ? 'Today' : ($offset === -1 ? 'Yesterday' : ($offset === 1 ? 'Tomorrow' : $dt->format('M j'))),
            'displayDate' => $dt->format('M j'),
            'timezone' => 'UTC',
            'totalPagesFetched' => 1,
            'tick' => $tick,
            'updatedAt' => $now->toIso8601String(),
            'availableDates' => $this->sportmonks->buildAvailableDates(),
            'counts' => $this->sportmonks->computeStatusCounts($matches),
            'leagues' => array_column($leagues, 'name'),
            'leagueMeta' => $leagues,
            'matches' => $matches,
        ];
    }

    private function formatSeedMatch(array $f, string $dateIso, int $tick, int $idx = 0): array
    {
        $minute = $f['minute'];
        $status = $f['status'];
        $homeScore = $f['homeScore'];
        $awayScore = $f['awayScore'];
        $recentGoal = null;
        $events = $f['events'];
        $odds = $f['odds'];

        if ($f['dateOffset'] === 0 && $status === 'LIVE' && $tick > 0 && $minute !== null) {
            $progressed = $minute + $tick;
            if ($progressed <= 90) {
                $minute = $progressed;
            } else {
                $minute = null;
                $status = 'FT';
            }
            $goalTick = 3 + ($idx * 4);
            if ($tick >= $goalTick && $homeScore !== null && $awayScore !== null) {
                $scoringTeam = ($idx % 2 === 0) ? 'home' : 'away';
                if ($scoringTeam === 'home') $homeScore++;
                else $awayScore++;
                $events[] = ['minute' => min(90, ((int) $f['minute']) + $goalTick), 'team' => $scoringTeam, 'type' => 'GOAL', 'player' => 'Late Goal'];
                if ($tick === $goalTick) $recentGoal = $scoringTeam;
            }
            $drift = ((($tick + $idx) % 3) - 1) * 0.02;
            $odds['home'] = round(max(1.06, $odds['home'] + $drift), 2);
            $odds['away'] = round(max(1.08, $odds['away'] - $drift), 2);
        }

        return [
            'id' => $f['id'],
            'fixtureId' => $f['fixtureId'],
            'leagueId' => $f['leagueId'],
            'seasonId' => $f['seasonId'],
            'league' => $f['league'],
            'country' => $f['country'],
            'round' => $f['round'],
            'venue' => $f['venue'],
            'referee' => $f['referee'],
            'dateOffset' => $f['dateOffset'],
            'dateIso' => $dateIso,
            'startingAt' => "{$dateIso} {$f['kickoff']}:00",
            'kickoff' => $f['kickoff'],
            'homeTeamId' => $f['homeTeamId'],
            'awayTeamId' => $f['awayTeamId'],
            'homeTeam' => $f['homeTeam'],
            'awayTeam' => $f['awayTeam'],
            'homeShort' => $f['homeShort'],
            'awayShort' => $f['awayShort'],
            'homeScore' => $homeScore,
            'awayScore' => $awayScore,
            'htHome' => $f['htHome'],
            'htAway' => $f['htAway'],
            'homeRedCards' => $f['homeRedCards'] ?? 0,
            'awayRedCards' => $f['awayRedCards'] ?? 0,
            'minute' => $minute,
            'extraMinute' => null,
            'stateCode' => $status,
            'status' => $status,
            'odds' => $odds,
            'recentGoal' => $recentGoal,
            'events' => $events,
        ];
    }
}
