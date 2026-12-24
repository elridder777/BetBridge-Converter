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
      home_team: 'Manchester United FC',
      away_team: 'Arsenal',
      league: 'Premier League',
      kickoff: '2026-12-24T19:00:00Z',
      market: 'Over/Under 2.5',
      outcome: 'Over 2.5 Goals',
    },
    {
      home_team: 'FC Barcelona',
      away_team: 'Sevilla CF',
      league: 'La Liga',
      kickoff: '2026-12-24T21:00:00Z',
      market: 'BTTS',
      outcome: 'GG',
    },
    {
      home_team: 'Arsenal',
      away_team: 'Chelsea',
      league: 'Premier League',
      kickoff: '2026-12-24T16:30:00Z',
      market: '1X2',
      outcome: '1',
    },
    {
      home_team: 'Bayern München',
      away_team: 'Bayer Leverkusen',
      league: 'Bundesliga',
      kickoff: '2026-12-24T17:30:00Z',
      market: '1X2',
      outcome: '1',
      status: 'LIVE',
    },
    {
      home_team: 'Real Madrid',
      away_team: 'Real Sociedad',
      league: 'La Liga',
      kickoff: '2026-12-24T20:00:00Z',
      market: 'Corners',
      outcome: 'Over 9.5 Corners',
    },
  ],
  target_catalog: [
    {
      event_id: 'B9-MUN-ARS-101',
      event_name: 'Man Utd vs Arsenal',
      home_team: 'Man Utd',
      away_team: 'Arsenal',
      league: 'Premier League',
      kickoff: '2026-12-24T19:05:00Z',
      status: 'PRE_MATCH',
      markets: [
        { market_id: 'S_OU', canonical_market: 'TOTAL_GOALS', outcome_id: '12', outcome: 'OVER', specifier: '2.5', odds: 1.72 },
        { market_id: 'S_OU', canonical_market: 'TOTAL_GOALS', outcome_id: '13', outcome: 'UNDER', specifier: '2.5', odds: 2.08 },
      ],
    },
    {
      event_id: 'B9-BAR-SEV-102',
      event_name: 'Barcelona vs Sevilla',
      home_team: 'Barcelona',
      away_team: 'Sevilla',
      league: 'La Liga',
      kickoff: '2026-12-24T21:00:00Z',
      status: 'PRE_MATCH',
      markets: [
        { market_id: 'S_GGNG', canonical_market: 'BTTS', outcome_id: '74', outcome: 'YES', specifier: null, odds: 1.66 },
        { market_id: 'S_GGNG', canonical_market: 'BTTS', outcome_id: '76', outcome: 'NO', specifier: null, odds: 2.15 },
      ],
    },
    {
      event_id: 'B9-ARS-CHE-U21',
      event_name: 'Arsenal U21 vs Chelsea U21',
      home_team: 'Arsenal U21',
      away_team: 'Chelsea U21',
      league: 'Premier League 2',
      kickoff: '2026-12-24T16:30:00Z',
      status: 'PRE_MATCH',
      markets: [
        { market_id: 'S_1X2', canonical_market: '1X2', outcome_id: '1', outcome: '1', specifier: null, odds: 1.9 },
      ],
    },
    {
      event_id: 'B9-BAY-LEV-104',
      event_name: 'Bayern Munich vs Leverkusen',
      home_team: 'Bayern Munich',
      away_team: 'Leverkusen',
      league: 'Bundesliga',
      kickoff: '2026-12-24T17:30:00Z',
      status: 'LIVE',
      markets: [
        { market_id: 'S_1X2', canonical_market: '1X2', outcome_id: '1', outcome: '1', specifier: null, odds: 1.55 },
      ],
    },
    {
      event_id: 'B9-RMA-RSO-105',
      event_name: 'Real Madrid vs Real Sociedad',
      home_team: 'Real Madrid',
      away_team: 'Real Sociedad',
      league: 'La Liga',
      kickoff: '2026-12-24T20:00:00Z',
      status: 'PRE_MATCH',
      markets: [
        { market_id: 'S_1X2', canonical_market: '1X2', outcome_id: '1', outcome: '1', specifier: null, odds: 1.42 },
      ],
    },
  ],
};
