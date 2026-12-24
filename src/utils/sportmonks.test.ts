import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAvailableDates,
  fetchAllDailyFixturesFromSportMonks,
  isValidIsoDate,
  isValidNumericId,
  mapSportMonksState,
  mergeInplayIntoDaily,
  normalizeSportMonksFixture,
  normalizeSportMonksFixtureDetail,
  normalizeSportMonksStandings,
  sanitizeHttpsUrl,
} from './sportmonks.ts';

describe('sportmonks v3 client & normalizer', () => {
  it('validates ISO dates and numeric IDs strictly', () => {
    assert.equal(isValidIsoDate('2026-12-24'), true);
    assert.equal(isValidIsoDate('2026-02-30'), false);
    assert.equal(isValidIsoDate('../../etc/passwd'), false);
    assert.equal(isValidNumericId(19146700), true);
    assert.equal(isValidNumericId('980'), true);
    assert.equal(isValidNumericId('12;DROP'), false);
    assert.equal(sanitizeHttpsUrl('https://cdn.sportmonks.com/team.png'), 'https://cdn.sportmonks.com/team.png');
    assert.equal(sanitizeHttpsUrl('javascript:alert(1)'), null);
    assert.equal(sanitizeHttpsUrl('http://insecure.example.com/a.png'), null);
  });

  it('maps SportMonks v3 state IDs and developer names accurately', () => {
    assert.deepEqual(mapSportMonksState(1, null), { status: 'SCHEDULED', code: 'NS' });
    assert.deepEqual(mapSportMonksState(2, { developer_name: 'INPLAY_1ST_HALF', short_name: '1H' }), { status: 'LIVE', code: '1H' });
    assert.deepEqual(mapSportMonksState(3, null), { status: 'HT', code: 'HT' });
    assert.deepEqual(mapSportMonksState(5, null), { status: 'FT', code: 'FT' });
    assert.deepEqual(mapSportMonksState(22, null), { status: 'LIVE', code: 'LIVE' });
  });

  it('normalizes participants by meta.location, scores by description, events, stats, lineups, and odds', () => {
    const rawFixture = {
      id: 19146700,
      league_id: 8,
      season_id: 23614,
      state_id: 22,
      starting_at: '2026-12-24 15:00:00',
      league: { id: 8, name: 'Premier League', country: { name: 'England' }, image_path: 'https://cdn.sportmonks.com/pl.png' },
      round: { name: '18' },
      venue: { name: 'Emirates Stadium', capacity: 60704 },
      // Intentionally reversed order: away first, home second
      participants: [
        { id: 18, name: 'Chelsea', short_code: 'CHE', image_path: 'https://cdn.sportmonks.com/che.png', meta: { location: 'away' } },
        { id: 19, name: 'Arsenal', short_code: 'ARS', image_path: 'https://cdn.sportmonks.com/ars.png', meta: { location: 'home' } },
      ],
      scores: [
        { description: 'CURRENT', participant_id: 19, score: { goals: 2, participant: 'home' } },
        { description: 'CURRENT', participant_id: 18, score: { goals: 1, participant: 'away' } },
        { description: '1ST_HALF', participant_id: 19, score: { goals: 1, participant: 'home' } },
        { description: '1ST_HALF', participant_id: 18, score: { goals: 1, participant: 'away' } },
      ],
      periods: [{ minutes: 67, ticking: true }],
      events: [
        { type_id: 14, participant_id: 19, minute: 22, player_name: 'B. Saka' },
        { type_id: 16, participant_id: 18, minute: 38, player_name: 'C. Palmer' },
        { type_id: 20, participant_id: 18, minute: 59, player_name: 'M. Caicedo' },
      ],
      statistics: [
        { type_id: 45, participant_id: 19, location: 'home', data: { value: 58 } },
        { type_id: 45, participant_id: 18, location: 'away', data: { value: 42 } },
        { type_id: 86, participant_id: 19, location: 'home', data: { value: 6 } },
        { type_id: 86, participant_id: 18, location: 'away', data: { value: 3 } },
      ],
      formations: [
        { participant_id: 19, location: 'home', formation: '4-3-3' },
        { participant_id: 18, location: 'away', formation: '4-2-3-1' },
      ],
      lineups: [
        { player_id: 101, team_id: 19, type_id: 11, player_name: 'D. Raya', jersey_number: 22, position: { name: 'GK' } },
        { player_id: 202, team_id: 18, type_id: 12, player_name: 'C. Nkunku', jersey_number: 18, position: { name: 'FWD' } },
      ],
      odds: [
        { market_id: 1, bookmaker: { name: 'Bet365' }, label: 'Home', value: '1.65' },
        { market_id: 1, bookmaker: { name: 'Bet365' }, label: 'Draw', value: '3.85' },
        { market_id: 1, bookmaker: { name: 'Bet365' }, label: 'Away', value: '5.10' },
        { market_id: 80, bookmaker: { name: 'Bet365' }, label: 'Over', total: '2.5', value: '1.74' },
        { market_id: 80, bookmaker: { name: 'Bet365' }, label: 'Under', total: '2.5', value: '2.10' },
      ],
    };

    const normalized = normalizeSportMonksFixture(rawFixture, '2026-12-24', '2026-12-24');
    assert.equal(normalized.homeTeam, 'Arsenal');
    assert.equal(normalized.awayTeam, 'Chelsea');
    assert.equal(normalized.homeScore, 2);
    assert.equal(normalized.awayScore, 1);
    assert.equal(normalized.htHome, 1);
    assert.equal(normalized.minute, 67);
    assert.equal(normalized.status, 'LIVE');
    assert.equal(normalized.awayRedCards, 1);
    assert.equal(normalized.odds.home, 1.65);
    assert.equal(normalized.odds.over25, 1.74);

    const detail = normalizeSportMonksFixtureDetail(rawFixture, '2026-12-24');
    assert.equal(detail.statistics[0].label, 'Ball Possession');
    assert.equal(detail.statistics[0].home, 58);
    assert.equal(detail.lineups.homeFormation, '4-3-3');
    assert.equal(detail.lineups.homeStarting[0].name, 'D. Raya');
    assert.equal(detail.lineups.awayBench[0].name, 'C. Nkunku');
  });

  it('paginates ALL daily fixtures until pagination.has_more is false', async () => {
    const requestedPages: string[] = [];
    const mockFetch = (async (input: string | URL | Request) => {
      const url = new URL(String(input));
      const page = url.searchParams.get('page') || '1';
      requestedPages.push(page);
      const idBase = Number(page) * 100;
      return new Response(
        JSON.stringify({
          data: [
            {
              id: idBase + 1,
              league_id: 8,
              state_id: 1,
              starting_at: '2026-12-24 15:00:00',
              league: { name: 'Premier League', country: { name: 'England' } },
              participants: [
                { id: 1, name: `Home ${page}`, meta: { location: 'home' } },
                { id: 2, name: `Away ${page}`, meta: { location: 'away' } },
              ],
            },
          ],
          pagination: { has_more: page !== '3' },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as typeof fetch;

    const result = await fetchAllDailyFixturesFromSportMonks(
      '2026-12-24',
      { token: 'test-token', baseUrl: 'https://api.sportmonks.com/v3/football', timezone: 'UTC', maxPages: 10, perPage: 100 },
      mockFetch
    );
    assert.deepEqual(requestedPages, ['1', '2', '3']);
    assert.equal(result.totalPagesFetched, 3);
    assert.equal(result.matches.length, 3);
  });

  it('merges inplay deltas and marks recentGoal accurately', () => {
    const daily = [
      normalizeSportMonksFixture(
        { id: 55, state_id: 2, starting_at: '2026-12-24 15:00:00', participants: [{ id: 1, name: 'A', meta: { location: 'home' } }, { id: 2, name: 'B', meta: { location: 'away' } }], scores: [{ description: 'CURRENT', participant_id: 1, score: { goals: 1 } }, { description: 'CURRENT', participant_id: 2, score: { goals: 0 } }] },
        '2026-12-24',
        '2026-12-24'
      ),
    ];
    const inplay = [
      normalizeSportMonksFixture(
        { id: 55, state_id: 2, starting_at: '2026-12-24 15:00:00', participants: [{ id: 1, name: 'A', meta: { location: 'home' } }, { id: 2, name: 'B', meta: { location: 'away' } }], scores: [{ description: 'CURRENT', participant_id: 1, score: { goals: 2 } }, { description: 'CURRENT', participant_id: 2, score: { goals: 0 } }] },
        '2026-12-24',
        '2026-12-24'
      ),
    ];
    const merged = mergeInplayIntoDaily(daily, inplay);
    assert.equal(merged[0].homeScore, 2);
    assert.equal(merged[0].recentGoal, 'home');
  });

  it('builds 7-day calendar strip and normalizes standings', () => {
    const dates = buildAvailableDates(new Date('2026-12-24T12:00:00Z'));
    assert.equal(dates.length, 7);
    assert.equal(dates[2].label, 'Yesterday');
    assert.equal(dates[3].label, 'Today');
    assert.equal(dates[4].label, 'Tomorrow');

    const table = normalizeSportMonksStandings([
      {
        position: 1,
        points: 42,
        participant_id: 19,
        participant: { name: 'Arsenal' },
        details: [
          { type_id: 129, value: 18 },
          { type_id: 130, value: 13 },
          { type_id: 131, value: 3 },
          { type_id: 132, value: 2 },
          { type_id: 133, value: 39 },
          { type_id: 134, value: 15 },
          { type_id: 179, value: 24 },
        ],
        form: [{ form: 'W' }, { form: 'W' }, { form: 'D' }],
      },
    ]);
    assert.equal(table[0].teamName, 'Arsenal');
    assert.equal(table[0].points, 42);
    assert.equal(table[0].goalDiff, 24);
    assert.deepEqual(table[0].form, ['W', 'W', 'D']);
  });
});
