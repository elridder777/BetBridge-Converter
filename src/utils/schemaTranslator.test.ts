import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  normalizeTeamName,
  translateMarketToCanonical,
  translateSelections,
} from './schemaTranslator';
import { SAMPLE_TRANSLATOR_INPUT } from '../data/targetCatalog';

describe('schemaTranslator entity resolution', () => {
  it('normalizes accents, punctuation, club suffixes, and United -> Utd', () => {
    const a = normalizeTeamName('Atlético Madrid CF');
    const b = normalizeTeamName('Atletico Madrid');
    assert.equal(a.normalized, b.normalized);
    assert.equal(a.squad, 'SENIOR');

    const m1 = normalizeTeamName('Manchester United FC');
    const m2 = normalizeTeamName('Man Utd');
    assert.equal(m1.normalized, m2.normalized);
  });

  it('strictly separates senior, women, reserve/II/B, and youth squads', () => {
    assert.equal(normalizeTeamName('Arsenal').squad, 'SENIOR');
    assert.equal(normalizeTeamName('Arsenal U21').squad, 'U21');
    assert.equal(normalizeTeamName('Arsenal U23').squad, 'U23');
    assert.equal(normalizeTeamName('Arsenal Women').squad, 'WOMEN');
    assert.equal(normalizeTeamName('Arsenal (W)').squad, 'WOMEN');
    assert.equal(normalizeTeamName('Barcelona II').squad, 'RESERVE');
    assert.equal(normalizeTeamName('Barcelona B').squad, 'RESERVE');

    const output = translateSelections({
      source_bookmaker: 'Sportybet',
      target_bookmaker: 'Bet9ja',
      source_selections: [
        {
          home_team: 'Arsenal',
          away_team: 'Chelsea',
          kickoff: '2026-12-24T16:30:00Z',
          market: '1X2',
          outcome: '1',
        },
        {
          home_team: 'Barcelona',
          away_team: 'Sevilla',
          kickoff: '2026-12-24T20:00:00Z',
          market: '1X2',
          outcome: '1',
        },
      ],
      target_catalog: [
        {
          event_id: 'E-U21',
          home_team: 'Arsenal U21',
          away_team: 'Chelsea U21',
          kickoff: '2026-12-24T16:30:00Z',
          status: 'PRE_MATCH',
          markets: [{ market_id: 'S_1X2', canonical_market: '1X2', outcome_id: '1', outcome: '1', specifier: null }],
        },
        {
          event_id: 'E-W',
          home_team: 'Arsenal Women',
          away_team: 'Chelsea Women',
          kickoff: '2026-12-24T16:30:00Z',
          status: 'PRE_MATCH',
          markets: [{ market_id: 'S_1X2', canonical_market: '1X2', outcome_id: '1', outcome: '1', specifier: null }],
        },
        {
          event_id: 'E-II',
          home_team: 'Barcelona II',
          away_team: 'Sevilla B',
          kickoff: '2026-12-24T20:00:00Z',
          status: 'PRE_MATCH',
          markets: [{ market_id: 'S_1X2', canonical_market: '1X2', outcome_id: '1', outcome: '1', specifier: null }],
        },
      ],
    });

    assert.equal(output.summary.matched, 0);
    assert.equal(output.summary.skipped, 2);
    assert.equal(output.skipped_selections[0].reason, 'NOT_FOUND');
    assert.equal(output.skipped_selections[1].reason, 'NOT_FOUND');
  });

  it('enforces the ±15-minute kickoff window strictly', () => {
    const out = translateSelections({
      source_bookmaker: 'Sportybet',
      target_bookmaker: 'Bet9ja',
      source_selections: [
        { home_team: 'Arsenal', away_team: 'Chelsea', kickoff: '2026-12-24T16:30:00Z', market: '1X2', outcome: '1' },
        { home_team: 'Liverpool', away_team: 'Newcastle', kickoff: '2026-12-24T18:00:00Z', market: '1X2', outcome: '1' },
      ],
      target_catalog: [
        {
          event_id: 'OK-14M',
          home_team: 'Arsenal FC',
          away_team: 'Chelsea FC',
          kickoff: '2026-12-24T16:44:00Z',
          status: 'PRE_MATCH',
          markets: [{ market_id: 'S_1X2', canonical_market: '1X2', outcome_id: '1', outcome: '1', specifier: null }],
        },
        {
          event_id: 'BAD-16M',
          home_team: 'Liverpool FC',
          away_team: 'Newcastle United',
          kickoff: '2026-12-24T18:16:00Z',
          status: 'PRE_MATCH',
          markets: [{ market_id: 'S_1X2', canonical_market: '1X2', outcome_id: '1', outcome: '1', specifier: null }],
        },
      ],
    });

    assert.equal(out.summary.matched, 1);
    assert.equal(out.converted_selections[0].target_event_id, 'OK-14M');
    assert.equal(out.summary.skipped, 1);
    assert.equal(out.skipped_selections[0].reason, 'NOT_FOUND');
  });

  it('maps all 6 canonical market types accurately', () => {
    assert.deepEqual(translateMarketToCanonical('1X2', 'Home Win'), {
      canonical_market: '1X2',
      outcome: '1',
      specifier: null,
    });
    assert.deepEqual(translateMarketToCanonical('Over/Under 2.5', 'Over 2.5 Goals'), {
      canonical_market: 'TOTAL_GOALS',
      outcome: 'OVER',
      specifier: '2.5',
    });
    assert.deepEqual(translateMarketToCanonical('BTTS', 'GG'), {
      canonical_market: 'BTTS',
      outcome: 'YES',
      specifier: null,
    });
    assert.deepEqual(translateMarketToCanonical('GG/NG', 'NG'), {
      canonical_market: 'BTTS',
      outcome: 'NO',
      specifier: null,
    });
    assert.deepEqual(translateMarketToCanonical('Double Chance', '1X'), {
      canonical_market: 'DOUBLE_CHANCE',
      outcome: '1X',
      specifier: null,
    });
    const hcp = translateMarketToCanonical('Asian Handicap', 'Napoli -0.75', null, 'Napoli', 'AS Roma');
    assert.equal(hcp?.canonical_market, 'HANDICAP');
    assert.equal(hcp?.outcome, 'HOME');
    assert.equal(hcp?.specifier, '-0.75');

    const combo = translateMarketToCanonical('1X2 & Over/Under 2.5', '1 & Over 2.5');
    assert.equal(combo?.canonical_market, 'COMBO');
    assert.equal(combo?.outcome, '1_OVER');
    assert.equal(combo?.specifier, '2.5');
  });

  it('skips LOW_CONFIDENCE, LIVE_EVENT, and MARKET_UNAVAILABLE without guessing', () => {
    const out = translateSelections(SAMPLE_TRANSLATOR_INPUT);
    assert.equal(out.summary.total_input, 5);
    assert.equal(out.summary.matched, 2);
    assert.equal(out.summary.skipped, 3);

    const reasons = out.skipped_selections.map((s) => s.reason).sort();
    assert.deepEqual(reasons, ['LIVE_EVENT', 'MARKET_UNAVAILABLE', 'NOT_FOUND']);

    for (const c of out.converted_selections) {
      assert.equal(c.status, 'MATCHED');
      assert.ok(c.confidence_score >= 0.85);
      assert.ok(c.target_event_id.length > 0);
      assert.ok(c.target_market_id.length > 0);
      assert.ok(c.target_outcome_id.length > 0);
    }

    const lowConf = translateSelections({
      source_bookmaker: 'Sportybet',
      target_bookmaker: 'Bet9ja',
      source_selections: [
        { home_team: 'Barcelona', away_team: 'Villanueva FC', kickoff: '2026-12-24T20:00:00Z', market: '1X2', outcome: '1' },
      ],
      target_catalog: [
        {
          event_id: 'E-PARTIAL',
          home_team: 'Barcelona',
          away_team: 'Valenciano',
          kickoff: '2026-12-24T20:00:00Z',
          status: 'PRE_MATCH',
          markets: [{ market_id: 'S_1X2', canonical_market: '1X2', outcome_id: '1', outcome: '1', specifier: null }],
        },
      ],
    });
    assert.equal(lowConf.summary.matched, 0);
    assert.equal(lowConf.skipped_selections[0].reason, 'LOW_CONFIDENCE');
  });
});
