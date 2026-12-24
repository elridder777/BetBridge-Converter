import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CANONICAL_MARKETS_30,
  getMarketBadgeInfo,
  resolveCanonicalMarket30,
  searchCanonicalMarkets,
} from './marketDictionary.ts';
import { translateMarketToCanonical, translateSelections } from './schemaTranslator.ts';

describe('marketDictionary — Top 30 Football Betting Markets', () => {
  it('defines exactly 30 unique collision-free canonical market keys', () => {
    assert.equal(CANONICAL_MARKETS_30.length, 30);
    const keys = new Set(CANONICAL_MARKETS_30.map((m) => m.key));
    assert.equal(keys.size, 30);
  });

  it('resolves all 30 canonical markets from standard short forms and preserves specifiers', () => {
    const cases: Array<[string, string, string, string | null]> = [
      ['WDW', 'Home', 'MATCH_RESULT', null],
      ['DC', '1X', 'DOUBLE_CHANCE', null],
      ['DNB', 'Away', 'DRAW_NO_BET', null],
      ['O/U', 'Over 2.5', 'OVER_UNDER_GOALS', '2.5'],
      ['GG/NG', 'GG', 'BTTS', null],
      ['AH', 'Home -0.75', 'ASIAN_HANDICAP', '-0.75'],
      ['1H', '+1', 'EUROPEAN_HANDICAP', '+1'],
      ['HT/FT', '1/1', 'HALF_TIME_FULL_TIME', null],
      ['CS', '2-1', 'CORRECT_SCORE', null],
      ['1H 1X2', '1', 'FIRST_HALF_1X2', null],
      ['2H 1X2', '2', 'SECOND_HALF_1X2', null],
      ['FH O/U', 'Over 0.5', 'FIRST_HALF_OVER_UNDER', '0.5'],
      ['SHG', 'Under 1.5', 'SECOND_HALF_OVER_UNDER', '1.5'],
      ['TG', '2-3', 'TOTAL_GOALS', null],
      ['WTN', 'Home Yes', 'WIN_TO_NIL', null],
      ['CS', 'Home Yes', 'CLEAN_SHEET', null],
      ['WM', 'Home by 1', 'WINNING_MARGIN', null],
      ['TTS', 'Away Yes', 'TEAM_TO_SCORE', null],
      ['RBTTS', '1&GG', 'RESULT_AND_BTTS', null],
      ['1&O2.5', '1&O2.5', 'RESULT_AND_OVER_UNDER', '2.5'],
      ['GG&O3.5', 'GG&O3.5', 'BTTS_AND_OVER_UNDER', '3.5'],
      ['FGS', 'Saka', 'FIRST_GOALSCORER', null],
      ['AGS', 'Haaland', 'ANYTIME_GOALSCORER', null],
      ['NGS', 'Salah', 'NEXT_GOALSCORER', null],
      ['First Goalscorer', 'NG', 'NO_GOALSCORER', null],
      ['SC', 'Haaland & 2-1', 'SCORECAST', null],
      ['BP', 'Over 35.5', 'BOOKING_POINTS', '35.5'],
      ['YC', 'Over 3.5', 'YELLOW_CARDS', '3.5'],
      ['PIM', 'Yes', 'PENALTY_IN_MATCH', null],
      ['O/E', 'Odd', 'ODD_EVEN_GOALS', null],
    ];

    const seenKeys = new Set<string>();
    for (const [market, outcome, expectedKey, expectedSpec] of cases) {
      const resolved = resolveCanonicalMarket30(market, outcome);
      assert.ok(resolved, `Expected ${market} / ${outcome} to resolve to ${expectedKey}`);
      assert.equal(resolved.canonicalKey, expectedKey, `Wrong key for ${market} / ${outcome}`);
      assert.equal(resolved.specifier, expectedSpec, `Wrong specifier for ${market} / ${outcome}`);
      seenKeys.add(resolved.canonicalKey);
    }
    assert.equal(seenKeys.size, 30);
  });

  it('disambiguates CS collision strictly between CORRECT_SCORE and CLEAN_SHEET', () => {
    const score1 = resolveCanonicalMarket30('CS', '2-1');
    assert.equal(score1?.canonicalKey, 'CORRECT_SCORE');
    assert.equal(score1?.outcome, '2-1');
    assert.equal(score1?.disambiguated, true);

    const score2 = resolveCanonicalMarket30('CS', '1:0');
    assert.equal(score2?.canonicalKey, 'CORRECT_SCORE');
    assert.equal(score2?.outcome, '1-0');

    const csHome = resolveCanonicalMarket30('CS', 'Home Yes');
    assert.equal(csHome?.canonicalKey, 'CLEAN_SHEET');
    assert.equal(csHome?.outcome, 'HOME_YES');
    assert.equal(csHome?.disambiguated, true);

    const csAway = resolveCanonicalMarket30('CS', 'Away No');
    assert.equal(csAway?.canonicalKey, 'CLEAN_SHEET');
    assert.equal(csAway?.outcome, 'AWAY_NO');
  });

  it('disambiguates NG collision strictly between BTTS (No) and NO_GOALSCORER', () => {
    const bttsNo = resolveCanonicalMarket30('GG/NG', 'NG');
    assert.equal(bttsNo?.canonicalKey, 'BTTS');
    assert.equal(bttsNo?.outcome, 'NO');
    assert.equal(bttsNo?.shortBadge, 'NG');

    const noScorer = resolveCanonicalMarket30('First Goalscorer', 'NG');
    assert.equal(noScorer?.canonicalKey, 'NO_GOALSCORER');
    assert.equal(noScorer?.outcome, 'NO_SCORER');
    assert.equal(noScorer?.disambiguated, true);

    const noScorerZero = resolveCanonicalMarket30('Anytime Goalscorer', '0-0');
    assert.equal(noScorerZero?.canonicalKey, 'NO_GOALSCORER');
  });

  it('gracefully marks unsupported markets outside the 30 dictionary as MARKET_UNAVAILABLE', () => {
    assert.equal(resolveCanonicalMarket30('Corners', 'Over 9.5 Corners'), null);
    assert.equal(resolveCanonicalMarket30('Player Shots', 'Mitoma 1+ SoT'), null);
    assert.equal(resolveCanonicalMarket30('Throw Ins', 'Over 34.5'), null);

    const badge = getMarketBadgeInfo('Corners', 'Over 9.5 Corners');
    assert.equal(badge.supported, false);
    assert.equal(badge.reasonCode, 'MARKET_UNAVAILABLE');
  });

  it('supports schemaTranslator conversion of newly unlocked markets (DNB, CS, YC, PIM)', () => {
    assert.equal(translateMarketToCanonical('CS', '2-1')?.canonical_market, 'CORRECT_SCORE');
    assert.equal(translateMarketToCanonical('CS', 'Home Yes')?.canonical_market, 'CLEAN_SHEET');
    assert.equal(translateMarketToCanonical('DNB', 'Home')?.canonical_market, 'DRAW_NO_BET');
    assert.equal(translateMarketToCanonical('YC', 'Over 3.5')?.canonical_market, 'YELLOW_CARDS');
    assert.equal(translateMarketToCanonical('PIM', 'Yes')?.canonical_market, 'PENALTY_IN_MATCH');

    const out = translateSelections({
      source_bookmaker: 'Sportybet',
      target_bookmaker: 'Bet9ja',
      source_selections: [
        {
          event: 'Arsenal vs Chelsea',
          kickoff: '2026-12-26T15:00:00Z',
          raw_market: 'CS',
          raw_outcome: '2-1',
        },
        {
          event: 'Arsenal vs Chelsea',
          kickoff: '2026-12-26T15:00:00Z',
          raw_market: 'CS',
          raw_outcome: 'Home Yes',
        },
        {
          event: 'Arsenal vs Chelsea',
          kickoff: '2026-12-26T15:00:00Z',
          raw_market: 'First Goalscorer',
          raw_outcome: 'NG',
        },
      ],
      target_catalog: [
        {
          event_id: 'E1',
          event_name: 'Arsenal FC - Chelsea FC',
          kickoff: '2026-12-26T15:00:00Z',
          markets: [
            { market_id: '45', name: 'Correct Score', outcomes: [{ outcome_id: '2-1', name: '2-1' }] },
            { market_id: '31', name: 'Clean Sheet', outcomes: [{ outcome_id: 'HY', name: 'Home Yes' }] },
            { market_id: '89', name: 'No Goalscorer', outcomes: [{ outcome_id: 'NG', name: 'No Goalscorer' }] },
          ],
        },
      ],
    });
    assert.equal(out.summary.matched, 3);
    assert.equal(out.converted_selections[0].canonical_market, 'CORRECT_SCORE');
    assert.equal(out.converted_selections[0].short_form, 'CS');
    assert.equal(out.converted_selections[1].canonical_market, 'CLEAN_SHEET');
    assert.equal(out.converted_selections[1].short_form, 'CS');
    assert.equal(out.converted_selections[2].canonical_market, 'NO_GOALSCORER');
    assert.equal(out.converted_selections[2].short_form, 'NG');
  });

  it('searches canonical markets by alias, full name, and category', () => {
    assert.ok(searchCanonicalMarkets('shg').some((m) => m.key === 'SECOND_HALF_OVER_UNDER'));
    assert.ok(searchCanonicalMarkets('bp').some((m) => m.key === 'BOOKING_POINTS'));
    assert.equal(searchCanonicalMarkets('', 'Discipline').length, 3);
  });
});
