import type { Bookmaker } from '../types.ts';
import { MATCH_POOL } from './mockData.ts';
import {
  parseKickoffTimestamp,
  translateMarketToCanonical,
  type TargetCatalogEvent,
  type TargetCatalogFlatMarket,
  type TranslationInput,
} from '../utils/schemaTranslator.ts';
import { hashString, roundOdds } from '../utils/betting.ts';

const MARKET_ID_PREFIX: Record<string, Record<string, string>> = {
  bet9ja: {
    '1X2': 'S_1X2',
    TOTAL_GOALS: 'S_OU',
    BTTS: 'S_GGNG',
    DOUBLE_CHANCE: 'S_DC',
    HANDICAP: 'S_HCP',
    COMBO: 'S_COMBO',
  },
  sportybet: {
    '1X2': '1',
    TOTAL_GOALS: '18',
    BTTS: '29',
    DOUBLE_CHANCE: '10',
    HANDICAP: '16',
    COMBO: '37',
  },
  '1xbet': {
    '1X2': '1X2_FT',
    TOTAL_GOALS: 'TOTAL',
    BTTS: 'BOTH_SCORE',
    DOUBLE_CHANCE: 'DC_FT',
    HANDICAP: 'AH_FT',
    COMBO: 'COMBO_FT',
  },
  default: {
    '1X2': 'MKT_1X2',
    TOTAL_GOALS: 'MKT_OU',
    BTTS: 'MKT_BTTS',
    DOUBLE_CHANCE: 'MKT_DC',
    HANDICAP: 'MKT_HCP',
    COMBO: 'MKT_COMBO',
  },
};

const OUTCOME_ID_MAP: Record<string, string> = {
  '1': '1',
  X: '2',
  '2': '3',
  OVER: '12',
  UNDER: '13',
  YES: '74',
  NO: '76',
  '1X': '9',
  '12': '10',
  X2: '11',
  HOME: '1714',
  AWAY: '1715',
  DRAW: '1716',
};

const BOOKMAKER_TEAM_FORMAT: Record<string, Record<string, string>> = {
  bet9ja: {
    'Man City': 'Manchester City FC',
    'Man United': 'Manchester United FC',
    'PSG': 'Paris Saint-Germain',
    'Bayern Munich': 'FC Bayern München',
    'Inter Milan': 'Internazionale',
    'AC Milan': 'AC Milan',
    'Rangers Int.': 'Rangers International FC',
    'Atletico Madrid': 'Atlético Madrid',
    'Dortmund': 'Borussia Dortmund',
  },
  sportybet: {
    'Man City': 'Man. City',
    'Man United': 'Man. Utd',
    'PSG': 'Paris SG',
    'Bayern Munich': 'Bayern München',
    'Inter Milan': 'Inter',
    'Rangers Int.': 'Enugu Rangers',
    'Atletico Madrid': 'Atletico Madrid',
    'Dortmund': 'Borussia Dortmund',
  },
  '1xbet': {
    'Man City': 'Manchester City',
    'Man United': 'Manchester United',
    'PSG': 'Paris Saint-Germain FC',
    'Bayern Munich': 'Bayern Munich',
    'Inter Milan': 'Inter Milan',
    'Rangers Int.': 'Rangers International',
    'Atletico Madrid': 'Atlético de Madrid',
    'Dortmund': 'Borussia Dortmund',
  },
};

function formatTeamForBookmaker(team: string, bookmakerId: string): string {
  return BOOKMAKER_TEAM_FORMAT[bookmakerId]?.[team] ?? team;
}

export function buildTargetCatalog(targetBookmaker: Bookmaker): TargetCatalogEvent[] {
  const prefix = targetBookmaker.id.toUpperCase().slice(0, 3);
  const idMap = MARKET_ID_PREFIX[targetBookmaker.id] ?? MARKET_ID_PREFIX.default;

  return MATCH_POOL.map((sel, idx) => {
    const baseMs = parseKickoffTimestamp(sel.kickoff) ?? Date.parse('2026-12-24T16:30:00Z');
    // Shift kickoff deterministically within ±8 minutes to exercise the ±15m entity resolution window
    const driftMinutes = ((hashString(`${targetBookmaker.id}:${sel.matchId}:drift`) % 15) - 7);
    const kickoffIso = new Date(baseMs + driftMinutes * 60 * 1000).toISOString();

    const home = formatTeamForBookmaker(sel.homeTeam, targetBookmaker.id);
    const away = formatTeamForBookmaker(sel.awayTeam, targetBookmaker.id);
    const eventId = `${prefix}-${sel.matchId.toUpperCase().replace(/[^A-Z0-9]/g, '')}-${100 + idx}`;

    const oddsSeed = hashString(`${targetBookmaker.id}:${sel.id}`);
    const variance = ((oddsSeed % 9) - 4) / 100; // -4% to +4%
    const adjOdds = (base: number) =>
      roundOdds(Math.max(1.05, base * targetBookmaker.oddsMultiplier * (1 + variance)));

    const markets: TargetCatalogFlatMarket[] = [
      // Standard 1X2 market available on all pre-match fixtures
      { market_id: idMap['1X2'], canonical_market: '1X2', outcome_id: OUTCOME_ID_MAP['1'], outcome: '1', specifier: null, odds: adjOdds(sel.market === '1X2' ? sel.odds : 1.95) },
      { market_id: idMap['1X2'], canonical_market: '1X2', outcome_id: OUTCOME_ID_MAP['X'], outcome: 'X', specifier: null, odds: adjOdds(3.35) },
      { market_id: idMap['1X2'], canonical_market: '1X2', outcome_id: OUTCOME_ID_MAP['2'], outcome: '2', specifier: null, odds: adjOdds(3.65) },
      // Standard Double Chance
      { market_id: idMap.DOUBLE_CHANCE, canonical_market: 'DOUBLE_CHANCE', outcome_id: OUTCOME_ID_MAP['1X'], outcome: '1X', specifier: null, odds: adjOdds(sel.market === 'Double Chance' ? sel.odds : 1.28) },
      { market_id: idMap.DOUBLE_CHANCE, canonical_market: 'DOUBLE_CHANCE', outcome_id: OUTCOME_ID_MAP['12'], outcome: '12', specifier: null, odds: adjOdds(1.24) },
      { market_id: idMap.DOUBLE_CHANCE, canonical_market: 'DOUBLE_CHANCE', outcome_id: OUTCOME_ID_MAP['X2'], outcome: 'X2', specifier: null, odds: adjOdds(1.78) },
      // Standard Total Goals 2.5
      { market_id: idMap.TOTAL_GOALS, canonical_market: 'TOTAL_GOALS', outcome_id: OUTCOME_ID_MAP.OVER, outcome: 'OVER', specifier: '2.5', odds: adjOdds(sel.market.includes('2.5') && sel.pick.includes('Over') ? sel.odds : 1.68) },
      { market_id: idMap.TOTAL_GOALS, canonical_market: 'TOTAL_GOALS', outcome_id: OUTCOME_ID_MAP.UNDER, outcome: 'UNDER', specifier: '2.5', odds: adjOdds(sel.market.includes('2.5') && sel.pick.includes('Under') ? sel.odds : 2.12) },
      // BTTS
      { market_id: idMap.BTTS, canonical_market: 'BTTS', outcome_id: OUTCOME_ID_MAP.YES, outcome: 'YES', specifier: null, odds: adjOdds(sel.market === 'BTTS' ? sel.odds : 1.72) },
      { market_id: idMap.BTTS, canonical_market: 'BTTS', outcome_id: OUTCOME_ID_MAP.NO, outcome: 'NO', specifier: null, odds: adjOdds(2.05) },
    ];

    // Add exact Handicap market when target bookmaker supports higher coverage
    const canonical = translateMarketToCanonical(sel.market, sel.pick, null, sel.homeTeam, sel.awayTeam);
    if (canonical?.canonical_market === 'HANDICAP') {
      const supportsHandicap =
        canonical.subtype !== 'ASIAN' || targetBookmaker.marketCoverage >= 0.9;
      if (supportsHandicap) {
        markets.push({
          market_id: idMap.HANDICAP,
          canonical_market: 'HANDICAP',
          outcome_id: OUTCOME_ID_MAP[canonical.outcome] ?? '1714',
          outcome: canonical.outcome,
          specifier: canonical.specifier,
          odds: adjOdds(sel.odds),
        });
      }
    }

    return {
      event_id: eventId,
      event_name: `${home} vs ${away}`,
      home_team: home,
      away_team: away,
      league: sel.league,
      kickoff: kickoffIso,
      status: 'PRE_MATCH',
      markets,
    };
  });
}

export const SAMPLE_TRANSLATOR_INPUT: TranslationInput = {
  source_bookmaker: 'Sportybet',
  target_bookmaker: 'Bet9ja',
  source_selections: [
    {
      event: 'Man. Utd vs Chelsea FC',
      league: 'Premier League',
      kickoff: '2026-12-26T15:00:00Z',
      raw_market: 'Over/Under',
      raw_outcome: 'Over 2.5',
    },
    {
      event: 'Arsenal vs Liverpool',
      league: 'Premier League',
      kickoff: '2026-12-26T17:30:00Z',
      raw_market: 'Both Teams To Score',
      raw_outcome: 'Yes',
    },
    {
      event: 'Barcelona U21 vs Real Madrid U21',
      league: 'Spain Youth League',
      kickoff: '2026-12-26T19:00:00Z',
      raw_market: '1X2',
      raw_outcome: 'Home',
    },
    {
      event: 'PSG vs Lyon',
      league: 'Ligue 1',
      kickoff: '2026-12-26T20:00:00Z',
      raw_market: '1st Half Asian Corner',
      raw_outcome: 'Over 4.5',
    },
  ],
  target_catalog: [
    {
      event_id: 'b9j_88412',
      event_name: 'Manchester United - Chelsea',
      kickoff: '2026-12-26T15:00:00Z',
      markets: [
        {
          market_id: '18',
          name: 'Total Goals',
          specifier: 'total=2.5',
          outcomes: [
            { outcome_id: '12', name: 'Over' },
            { outcome_id: '13', name: 'Under' },
          ],
        },
      ],
    },
    {
      event_id: 'b9j_88419',
      event_name: 'Arsenal FC - Liverpool FC',
      kickoff: '2026-12-26T17:35:00Z',
      markets: [
        {
          market_id: '29',
          name: 'GG/NG',
          specifier: null,
          outcomes: [
            { outcome_id: '74', name: 'GG' },
            { outcome_id: '76', name: 'NG' },
          ],
        },
      ],
    },
    {
      event_id: 'b9j_88450',
      event_name: 'Barcelona - Real Madrid',
      kickoff: '2026-12-26T19:00:00Z',
      markets: [
        {
          market_id: '1',
          name: '1X2',
          specifier: null,
          outcomes: [
            { outcome_id: '1', name: '1' },
            { outcome_id: '2', name: 'X' },
            { outcome_id: '3', name: '2' },
          ],
        },
      ],
    },
    {
      event_id: 'b9j_88499',
      event_name: 'Paris Saint-Germain - Olympique Lyonnais',
      kickoff: '2026-12-26T20:00:00Z',
      markets: [
        {
          market_id: '1',
          name: '1X2',
          specifier: null,
          outcomes: [{ outcome_id: '1', name: '1' }],
        },
      ],
    },
  ],
};
