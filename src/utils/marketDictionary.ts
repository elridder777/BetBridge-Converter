/**
 * Top 30 Football Betting Markets — Collision-Free Canonical Dictionary
 * & Disambiguation Engine (CS: CORRECT_SCORE vs CLEAN_SHEET;
 * NG: BTTS [No] vs NO_GOALSCORER).
 *
 * Pure module with zero external dependencies (safe for native Node 22 server.ts & browser Vite).
 */

export type CanonicalMarket30Key =
  | 'MATCH_RESULT'
  | 'DOUBLE_CHANCE'
  | 'DRAW_NO_BET'
  | 'OVER_UNDER_GOALS'
  | 'BTTS'
  | 'ASIAN_HANDICAP'
  | 'EUROPEAN_HANDICAP'
  | 'HALF_TIME_FULL_TIME'
  | 'CORRECT_SCORE'
  | 'FIRST_HALF_1X2'
  | 'SECOND_HALF_1X2'
  | 'FIRST_HALF_OVER_UNDER'
  | 'SECOND_HALF_OVER_UNDER'
  | 'TOTAL_GOALS'
  | 'WIN_TO_NIL'
  | 'CLEAN_SHEET'
  | 'WINNING_MARGIN'
  | 'TEAM_TO_SCORE'
  | 'RESULT_AND_BTTS'
  | 'RESULT_AND_OVER_UNDER'
  | 'BTTS_AND_OVER_UNDER'
  | 'FIRST_GOALSCORER'
  | 'ANYTIME_GOALSCORER'
  | 'NEXT_GOALSCORER'
  | 'NO_GOALSCORER'
  | 'SCORECAST'
  | 'BOOKING_POINTS'
  | 'YELLOW_CARDS'
  | 'PENALTY_IN_MATCH'
  | 'ODD_EVEN_GOALS';

export type LegacyCanonicalKey =
  | '1X2'
  | 'TOTAL_GOALS'
  | 'BTTS'
  | 'DOUBLE_CHANCE'
  | 'HANDICAP'
  | 'COMBO';

export type MarketCategory =
  | 'Core'
  | 'Goals & Lines'
  | 'Handicaps'
  | 'Halves & Periods'
  | 'Combos'
  | 'Goalscorers'
  | 'Team & Props'
  | 'Discipline';

export interface CanonicalMarketDefinition {
  rank: number;
  key: CanonicalMarket30Key;
  legacyKey: LegacyCanonicalKey | CanonicalMarket30Key;
  fullName: string;
  defaultShortForm: string;
  aliases: string[];
  category: MarketCategory;
  requiresSpecifier: boolean;
  outcomeExample: string;
  description: string;
  disambiguationNote?: string;
}

export const MARKET_CATEGORIES: ReadonlyArray<'All' | MarketCategory> = [
  'All',
  'Core',
  'Goals & Lines',
  'Handicaps',
  'Halves & Periods',
  'Combos',
  'Goalscorers',
  'Team & Props',
  'Discipline',
];

export const CANONICAL_MARKETS_30: ReadonlyArray<CanonicalMarketDefinition> = [
  {
    rank: 1,
    key: 'MATCH_RESULT',
    legacyKey: '1X2',
    fullName: 'Match Result',
    defaultShortForm: '1X2',
    aliases: ['1X2', 'WDW', 'FT Result', 'Match Winner'],
    category: 'Core',
    requiresSpecifier: false,
    outcomeExample: 'Home=1, Draw=X, Away=2',
    description: 'Standard 90-minute full-time outcome.',
  },
  {
    rank: 2,
    key: 'DOUBLE_CHANCE',
    legacyKey: 'DOUBLE_CHANCE',
    fullName: 'Double Chance',
    defaultShortForm: 'DC',
    aliases: ['DC', '1X', 'X2', '12'],
    category: 'Core',
    requiresSpecifier: false,
    outcomeExample: '1X, 12, X2',
    description: 'Covers two of the three full-time match results.',
  },
  {
    rank: 3,
    key: 'DRAW_NO_BET',
    legacyKey: 'DRAW_NO_BET',
    fullName: 'Draw No Bet',
    defaultShortForm: 'DNB',
    aliases: ['DNB'],
    category: 'Core',
    requiresSpecifier: false,
    outcomeExample: 'Home (1), Away (2)',
    description: 'Stake refunded if the match ends in a draw.',
  },
  {
    rank: 4,
    key: 'OVER_UNDER_GOALS',
    legacyKey: 'TOTAL_GOALS',
    fullName: 'Over/Under Goals',
    defaultShortForm: 'O/U',
    aliases: ['O/U', 'O2.5', 'U2.5', 'U/O', 'Over/Under'],
    category: 'Goals & Lines',
    requiresSpecifier: true,
    outcomeExample: 'Over 2.5, Under 2.5',
    description: 'Total goals over or under a preserved decimal line.',
  },
  {
    rank: 5,
    key: 'BTTS',
    legacyKey: 'BTTS',
    fullName: 'Both Teams To Score',
    defaultShortForm: 'GG/NG',
    aliases: ['BTTS', 'GG/NG', 'GG', 'NG'],
    category: 'Goals & Lines',
    requiresSpecifier: false,
    outcomeExample: 'Yes=GG, No=NG',
    description: 'Whether both teams score at least one goal.',
    disambiguationNote: 'NG maps to BTTS (No) in a BTTS/GG/NG context, not NO_GOALSCORER.',
  },
  {
    rank: 6,
    key: 'ASIAN_HANDICAP',
    legacyKey: 'HANDICAP',
    fullName: 'Asian Handicap',
    defaultShortForm: 'AH',
    aliases: ['AH', 'Asian HCP'],
    category: 'Handicaps',
    requiresSpecifier: true,
    outcomeExample: 'Home -0.75, Away +1.5',
    description: 'Two-way goal spread preserving quarter/half/whole specifier line.',
  },
  {
    rank: 7,
    key: 'EUROPEAN_HANDICAP',
    legacyKey: 'HANDICAP',
    fullName: 'European Handicap',
    defaultShortForm: 'EH',
    aliases: ['EH', '1H', 'XH', '2H', 'HCP', '3-Way Handicap'],
    category: 'Handicaps',
    requiresSpecifier: true,
    outcomeExample: '1H -1, XH +1, 2H +2',
    description: 'Three-way integer goal handicap preserving specifier line.',
  },
  {
    rank: 8,
    key: 'HALF_TIME_FULL_TIME',
    legacyKey: 'HALF_TIME_FULL_TIME',
    fullName: 'Half Time / Full Time',
    defaultShortForm: 'HT/FT',
    aliases: ['HT/FT', 'HTFT'],
    category: 'Halves & Periods',
    requiresSpecifier: false,
    outcomeExample: '1/1, X/1, 2/2',
    description: 'Combined result at half-time and full-time.',
  },
  {
    rank: 9,
    key: 'CORRECT_SCORE',
    legacyKey: 'CORRECT_SCORE',
    fullName: 'Correct Score',
    defaultShortForm: 'CS',
    aliases: ['CS', 'Exact Score'],
    category: 'Goals & Lines',
    requiresSpecifier: false,
    outcomeExample: '2-1, 1:0, 0-0',
    description: 'Exact full-time final scoreline prediction.',
    disambiguationNote: 'CS maps to CORRECT_SCORE when outcome is a scoreline (e.g. 2-1, 1:0).',
  },
  {
    rank: 10,
    key: 'FIRST_HALF_1X2',
    legacyKey: 'FIRST_HALF_1X2',
    fullName: 'First Half 1X2',
    defaultShortForm: '1H 1X2',
    aliases: ['1H 1X2', 'HT 1X2', '1st Half 1X2'],
    category: 'Halves & Periods',
    requiresSpecifier: false,
    outcomeExample: '1, X, 2',
    description: 'Match result at the end of the first 45 minutes.',
  },
  {
    rank: 11,
    key: 'SECOND_HALF_1X2',
    legacyKey: 'SECOND_HALF_1X2',
    fullName: 'Second Half 1X2',
    defaultShortForm: '2H 1X2',
    aliases: ['2H 1X2', '2nd Half 1X2'],
    category: 'Halves & Periods',
    requiresSpecifier: false,
    outcomeExample: '1, X, 2',
    description: 'Result counted strictly during the second half.',
  },
  {
    rank: 12,
    key: 'FIRST_HALF_OVER_UNDER',
    legacyKey: 'FIRST_HALF_OVER_UNDER',
    fullName: 'First Half Over/Under',
    defaultShortForm: 'FH O/U',
    aliases: ['FH O/U', 'HT O/U', '1H O/U'],
    category: 'Halves & Periods',
    requiresSpecifier: true,
    outcomeExample: 'Over 0.5, Under 1.5',
    description: 'Total first-half goals over or under the specified line.',
  },
  {
    rank: 13,
    key: 'SECOND_HALF_OVER_UNDER',
    legacyKey: 'SECOND_HALF_OVER_UNDER',
    fullName: 'Second Half Over/Under',
    defaultShortForm: '2H O/U',
    aliases: ['SHG', '2H O/U', 'SH O/U'],
    category: 'Halves & Periods',
    requiresSpecifier: true,
    outcomeExample: 'Over 1.5, Under 2.5',
    description: 'Total second-half goals over or under the specified line.',
  },
  {
    rank: 14,
    key: 'TOTAL_GOALS',
    legacyKey: 'TOTAL_GOALS',
    fullName: 'Total Goals',
    defaultShortForm: 'TG',
    aliases: ['TG', 'Total Goals Range', 'Exact Goals'],
    category: 'Goals & Lines',
    requiresSpecifier: false,
    outcomeExample: '0-1, 2-3, 4+',
    description: 'Total match goals band or exact goals count.',
  },
  {
    rank: 15,
    key: 'WIN_TO_NIL',
    legacyKey: 'WIN_TO_NIL',
    fullName: 'Win To Nil',
    defaultShortForm: 'WTN',
    aliases: ['WTN'],
    category: 'Team & Props',
    requiresSpecifier: false,
    outcomeExample: 'Home Yes, Away Yes',
    description: 'Selected team wins without conceding a goal.',
  },
  {
    rank: 16,
    key: 'CLEAN_SHEET',
    legacyKey: 'CLEAN_SHEET',
    fullName: 'Clean Sheet',
    defaultShortForm: 'CS',
    aliases: ['CS', 'Home CS', 'Away CS'],
    category: 'Team & Props',
    requiresSpecifier: false,
    outcomeExample: 'Home Yes/No, Away Yes/No',
    description: 'Whether the named Home or Away team concedes zero goals.',
    disambiguationNote: 'CS maps to CLEAN_SHEET when outcome is Yes/No for a specific team.',
  },
  {
    rank: 17,
    key: 'WINNING_MARGIN',
    legacyKey: 'WINNING_MARGIN',
    fullName: 'Winning Margin',
    defaultShortForm: 'WM',
    aliases: ['WM'],
    category: 'Team & Props',
    requiresSpecifier: false,
    outcomeExample: 'Home by 1, Away by 2+',
    description: 'Exact goal difference by which a team wins.',
  },
  {
    rank: 18,
    key: 'TEAM_TO_SCORE',
    legacyKey: 'TEAM_TO_SCORE',
    fullName: 'Team To Score',
    defaultShortForm: 'TTS',
    aliases: ['TTS', 'Home to Score', 'Away to Score'],
    category: 'Team & Props',
    requiresSpecifier: false,
    outcomeExample: 'Home Yes/No, Away Yes/No',
    description: 'Whether the specified team scores at least once.',
  },
  {
    rank: 19,
    key: 'RESULT_AND_BTTS',
    legacyKey: 'COMBO',
    fullName: 'Result & BTTS',
    defaultShortForm: 'RBTTS',
    aliases: ['RBTTS', '1&GG', '2&GG', '1&NG', '2&NG', 'X&GG', 'X&NG'],
    category: 'Combos',
    requiresSpecifier: false,
    outcomeExample: '1&GG, 2&NG',
    description: 'Combines full-time match result with Both Teams To Score.',
  },
  {
    rank: 20,
    key: 'RESULT_AND_OVER_UNDER',
    legacyKey: 'COMBO',
    fullName: 'Result & Over/Under',
    defaultShortForm: '1X2&O/U',
    aliases: ['1&O2.5', 'X&U2.5', '2&O2.5', '1X2 & O/U'],
    category: 'Combos',
    requiresSpecifier: true,
    outcomeExample: '1&O2.5, X&U2.5, 2&O3.5',
    description: 'Combines match result with a dynamic goals line.',
  },
  {
    rank: 21,
    key: 'BTTS_AND_OVER_UNDER',
    legacyKey: 'COMBO',
    fullName: 'BTTS & Over/Under',
    defaultShortForm: 'GG&O/U',
    aliases: ['GG&O2.5', 'NG&U2.5', 'BTTS & O/U'],
    category: 'Combos',
    requiresSpecifier: true,
    outcomeExample: 'GG&O2.5, NG&U2.5',
    description: 'Combines Both Teams To Score with a dynamic goals line.',
  },
  {
    rank: 22,
    key: 'FIRST_GOALSCORER',
    legacyKey: 'FIRST_GOALSCORER',
    fullName: 'First Goalscorer',
    defaultShortForm: 'FGS',
    aliases: ['FGS', '1st Goalscorer'],
    category: 'Goalscorers',
    requiresSpecifier: false,
    outcomeExample: 'Player Name',
    description: 'Player who scores the opening goal of the match.',
  },
  {
    rank: 23,
    key: 'ANYTIME_GOALSCORER',
    legacyKey: 'ANYTIME_GOALSCORER',
    fullName: 'Anytime Goalscorer',
    defaultShortForm: 'AGS',
    aliases: ['AGS'],
    category: 'Goalscorers',
    requiresSpecifier: false,
    outcomeExample: 'Player Name',
    description: 'Player to score at any point in regular time.',
  },
  {
    rank: 24,
    key: 'NEXT_GOALSCORER',
    legacyKey: 'NEXT_GOALSCORER',
    fullName: 'Next Goalscorer',
    defaultShortForm: 'NGS',
    aliases: ['NGS'],
    category: 'Goalscorers',
    requiresSpecifier: false,
    outcomeExample: 'Player Name',
    description: 'Player to score the next goal in the match.',
  },
  {
    rank: 25,
    key: 'NO_GOALSCORER',
    legacyKey: 'NO_GOALSCORER',
    fullName: 'No Goalscorer',
    defaultShortForm: 'NG',
    aliases: ['NG', 'No Scorer'],
    category: 'Goalscorers',
    requiresSpecifier: false,
    outcomeExample: '0-0 / No Goalscorer',
    description: 'No player scores during regular 90 minutes (0-0).',
    disambiguationNote: 'NG maps to NO_GOALSCORER only in a Goalscorer / 0-0 player market context.',
  },
  {
    rank: 26,
    key: 'SCORECAST',
    legacyKey: 'SCORECAST',
    fullName: 'Scorecast',
    defaultShortForm: 'SC',
    aliases: ['SC'],
    category: 'Goalscorers',
    requiresSpecifier: false,
    outcomeExample: 'Player & 2-1',
    description: 'Combined first goalscorer and exact correct score.',
  },
  {
    rank: 27,
    key: 'BOOKING_POINTS',
    legacyKey: 'BOOKING_POINTS',
    fullName: 'Booking Points',
    defaultShortForm: 'BP',
    aliases: ['BP', 'Bookings'],
    category: 'Discipline',
    requiresSpecifier: true,
    outcomeExample: 'Over 35.5, Under 45.5',
    description: 'Total disciplinary booking points (yellow=10, red=25).',
  },
  {
    rank: 28,
    key: 'YELLOW_CARDS',
    legacyKey: 'YELLOW_CARDS',
    fullName: 'Yellow Cards',
    defaultShortForm: 'YC',
    aliases: ['YC', 'Total Yellow Cards', 'Cards'],
    category: 'Discipline',
    requiresSpecifier: true,
    outcomeExample: 'Over 3.5, Under 4.5',
    description: 'Total yellow cards shown during regular time.',
  },
  {
    rank: 29,
    key: 'PENALTY_IN_MATCH',
    legacyKey: 'PENALTY_IN_MATCH',
    fullName: 'Penalty In Match',
    defaultShortForm: 'PIM',
    aliases: ['PIM', 'Penalty Awarded'],
    category: 'Discipline',
    requiresSpecifier: false,
    outcomeExample: 'Yes, No',
    description: 'Whether a penalty kick is awarded in regular time.',
  },
  {
    rank: 30,
    key: 'ODD_EVEN_GOALS',
    legacyKey: 'ODD_EVEN_GOALS',
    fullName: 'Odd/Even Goals',
    defaultShortForm: 'O/E',
    aliases: ['O/E', 'OE', 'Odd/Even'],
    category: 'Goals & Lines',
    requiresSpecifier: false,
    outcomeExample: 'Odd, Even',
    description: 'Whether the total full-time goal count is odd or even.',
  },
];

export const CANONICAL_MARKET_MAP: Record<CanonicalMarket30Key, CanonicalMarketDefinition> =
  Object.fromEntries(CANONICAL_MARKETS_30.map((m) => [m.key, m])) as Record<
    CanonicalMarket30Key,
    CanonicalMarketDefinition
  >;

export interface ResolvedCanonicalMarket30 {
  canonicalKey: CanonicalMarket30Key;
  legacyKey: LegacyCanonicalKey | CanonicalMarket30Key;
  fullName: string;
  shortBadge: string;
  outcome: string;
  specifier: string | null;
  category: MarketCategory;
  disambiguated: boolean;
  disambiguationReason?: string;
}

export interface MarketBadgeInfo {
  supported: boolean;
  canonicalKey: CanonicalMarket30Key | null;
  fullName: string;
  shortBadge: string;
  specifier: string | null;
  category: MarketCategory | null;
  disambiguated: boolean;
  disambiguationReason?: string;
  reasonCode?: 'MARKET_UNAVAILABLE';
}

function cleanText(raw: string): string {
  return String(raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function extractNumericLine(raw: string | number | null | undefined, keepSign = false): string | null {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim();
  const match = s.match(/([+-]?\d+(?:\.\d+)?)/);
  if (!match) return null;
  const val = Number(match[1]);
  if (!Number.isFinite(val)) return null;
  if (keepSign && val > 0) return `+${val}`;
  return String(val);
}

function isScorelineToken(raw: string): boolean {
  return /^\s*\d{1,2}\s*[-:]\s*\d{1,2}\s*$/.test(raw);
}

function isYesNoToken(raw: string): boolean {
  return /\b(yes|no)\b/.test(raw) || /^(y|n)$/.test(raw);
}

function detectTeamSide(raw: string, homeTeam?: string, awayTeam?: string): 'HOME' | 'AWAY' | null {
  if (/\b(home|team\s*1|t1|host)\b/.test(raw)) return 'HOME';
  if (/\b(away|team\s*2|t2|visitor)\b/.test(raw)) return 'AWAY';
  const h = homeTeam ? cleanText(homeTeam).replace(/\b(fc|sc|afc|cf)\b/g, '').trim() : '';
  const a = awayTeam ? cleanText(awayTeam).replace(/\b(fc|sc|afc|cf)\b/g, '').trim() : '';
  if (h && raw.includes(h)) return 'HOME';
  if (a && raw.includes(a)) return 'AWAY';
  return null;
}

function extractExplicitShortForm(rawMarket: string, rawOutcome: string, fallback: string): string {
  const mTrim = String(rawMarket ?? '').trim();
  const oTrim = String(rawOutcome ?? '').trim();
  const mUpper = mTrim.toUpperCase();
  const oUpper = oTrim.toUpperCase();

  if (/^(GG|NG)$/.test(oUpper)) return oUpper;
  if (/^(1X|X2|12|2X|X1|21)$/.test(oUpper)) return oUpper;
  if (/^(1X2|WDW|DC|DNB|BTTS|GG\/NG|AH|EH|1H|XH|2H|HT\/FT|CS|1H 1X2|HT 1X2|2H 1X2|FH O\/U|HT O\/U|SHG|2H O\/U|TG|WTN|WM|TTS|RBTTS|FGS|AGS|NGS|SC|BP|YC|PIM|O\/E)$/.test(mUpper)) {
    return mUpper;
  }
  if (/^[1X2]&(GG|NG|[OU]\d+(?:\.\d+)?)$/.test(mUpper)) return mUpper;
  if (/^[1X2]&(GG|NG|[OU]\d+(?:\.\d+)?)$/.test(oUpper)) return oUpper;
  if (/^(GG|NG)&[OU]\d+(?:\.\d+)?$/.test(mUpper)) return mUpper;
  if (/^(GG|NG)&[OU]\d+(?:\.\d+)?$/.test(oUpper)) return oUpper;
  if (/^[OU]\d+(?:\.\d+)?$/.test(mUpper)) return mUpper;
  if (/^[OU]\d+(?:\.\d+)?$/.test(oUpper)) return oUpper;
  if (mUpper === 'OVER/UNDER' || mUpper.startsWith('OVER/UNDER') || mUpper.startsWith('UNDER/OVER')) {
    const line = extractNumericLine(oTrim) ?? extractNumericLine(mTrim);
    if (line) {
      const prefix = /\bunder\b|^u\s*\d/i.test(oTrim) ? 'U' : 'O';
      return `${prefix}${line}`;
    }
    return 'O/U';
  }
  if (/\bover\b|^o\s*\d/i.test(oTrim) && /\d/.test(oTrim) && fallback === 'O/U') {
    const line = extractNumericLine(oTrim);
    if (line) return `O${line}`;
  }
  if (/\bunder\b|^u\s*\d/i.test(oTrim) && /\d/.test(oTrim) && fallback === 'O/U') {
    const line = extractNumericLine(oTrim);
    if (line) return `U${line}`;
  }
  return fallback;
}

/**
 * Resolves any bookmaker market + outcome pair into one of the 30 collision-free
 * canonical market keys, or returns null for unsupported markets (corners, throw-ins,
 * offsides, fouls, standalone red cards, player shots).
 */
export function resolveCanonicalMarket30(
  rawMarket: string,
  rawOutcome: string,
  explicitSpecifier?: string | number | null,
  homeTeam?: string,
  awayTeam?: string
): ResolvedCanonicalMarket30 | null {
  const m = cleanText(rawMarket);
  const o = cleanText(rawOutcome);
  const combined = `${m} ${o}`.trim();

  if (!combined) return null;

  // Markets explicitly outside the 30 canonical markets -> gracefully MARKET_UNAVAILABLE
  if (/\b(corners?|throws?|throw[\s-]*ins?|offsides?|fouls?|red\s*cards?|player\s*shots?|shots?\s*on\s*target|\bsot\b)\b/.test(combined)) {
    return null;
  }

  const build = (
    key: CanonicalMarket30Key,
    outcome: string,
    specifier: string | null = null,
    shortBadge?: string,
    disambiguated = false,
    disambiguationReason?: string
  ): ResolvedCanonicalMarket30 => {
    const def = CANONICAL_MARKET_MAP[key];
    return {
      canonicalKey: key,
      legacyKey: def.legacyKey,
      fullName: def.fullName,
      shortBadge: shortBadge ?? extractExplicitShortForm(rawMarket, rawOutcome, def.defaultShortForm),
      outcome,
      specifier,
      category: def.category,
      disambiguated,
      disambiguationReason,
    };
  };

  // --- DISAMBIGUATION #1: Short form "CS" (CORRECT_SCORE vs CLEAN_SHEET) ---
  const isRawCs = /^cs$/.test(m) || /\bcs\b/.test(m);
  if (isRawCs && !/\b(correct|exact|clean\s*sheet)\b/.test(m)) {
    if (isScorelineToken(o) || /\d{1,2}\s*[-:]\s*\d{1,2}/.test(o)) {
      const normalizedScore = o.replace(/\s+/g, '').replace(':', '-');
      return build(
        'CORRECT_SCORE',
        normalizedScore,
        null,
        'CS',
        true,
        'Disambiguated CS → CORRECT_SCORE (scoreline outcome)'
      );
    }
    if (isYesNoToken(o) || /\b(home|away)\b/.test(o)) {
      const side = detectTeamSide(combined, homeTeam, awayTeam) ?? 'HOME';
      const yn = /\bno\b|^n$/.test(o) ? 'NO' : 'YES';
      return build(
        'CLEAN_SHEET',
        `${side}_${yn}`,
        null,
        'CS',
        true,
        'Disambiguated CS → CLEAN_SHEET (team Yes/No context)'
      );
    }
    return null;
  }

  // --- DISAMBIGUATION #2: Short form "NG" (BTTS [No] vs NO_GOALSCORER) ---
  const isGoalscorerContext = /\b(goal\s*scorer|goalscorer|scorer|fgs|ags|ngs|first\s*scorer|anytime\s*scorer|next\s*scorer|no\s*scorer|no\s*goalscorer|player)\b/.test(m);
  const isNoGoalscorerOutcome = /\b(no\s*goal\s*scorer|no\s*goalscorer|no\s*scorer|none)\b/.test(o) || (isGoalscorerContext && isScorelineToken(o) && /^0\s*[-:]\s*0$/.test(o));

  if (/^ng$/.test(m) || /^ng$/.test(o)) {
    if (isGoalscorerContext || isNoGoalscorerOutcome || /^0\s*[-:]\s*0$/.test(o)) {
      return build(
        'NO_GOALSCORER',
        'NO_SCORER',
        null,
        'NG',
        true,
        'Disambiguated NG → NO_GOALSCORER (0-0 / goalscorer context)'
      );
    }
    if (!/&/.test(m) && !/&/.test(o)) {
      return build(
        'BTTS',
        'NO',
        null,
        'NG',
        true,
        'Disambiguated NG → BTTS (No)'
      );
    }
  }

  // Explicit NO_GOALSCORER
  if (/\b(no\s*goal\s*scorer|no\s*goalscorer|no\s*scorer)\b/.test(m) || (isGoalscorerContext && isNoGoalscorerOutcome)) {
    return build('NO_GOALSCORER', 'NO_SCORER', null, /^ng$/i.test(rawOutcome.trim()) ? 'NG' : 'NG');
  }

  // --- COMBO MARKETS (21, 19, 20) — check before individual parts ---
  const hasComboSep = /&|\band\b|\+/.test(m) || /^(1|x|2|gg|ng)&(gg|ng|[ou]\d+(?:\.\d+)?)$/.test(o.replace(/\s+/g, ''));

  // 21) BTTS_AND_OVER_UNDER (e.g. GG&O2.5, NG&U2.5, BTTS & Over/Under 2.5)
  const bttsOuShorthand = (m.replace(/\s+/g, '') || '').match(/^(gg|ng)&([ou])(\d+(?:\.\d+)?)$/) || (o.replace(/\s+/g, '') || '').match(/^(gg|ng)&([ou])(\d+(?:\.\d+)?)$/);
  if (bttsOuShorthand) {
    const b = bttsOuShorthand[1] === 'gg' ? 'GG' : 'NG';
    const ou = bttsOuShorthand[2] === 'o' ? 'OVER' : 'UNDER';
    const line = extractNumericLine(bttsOuShorthand[3]) ?? '2.5';
    return build('BTTS_AND_OVER_UNDER', `${b}_${ou}`, line, `${b}&${bttsOuShorthand[2].toUpperCase()}${line}`);
  }
  if (hasComboSep && /\b(btts|gg|ng|both\s*teams)\b/.test(m) && /\b(over|under|o\/u|u\/o|ov|un)\b/.test(combined)) {
    const b = /\b(no|ng)\b/.test(o) ? 'NG' : 'GG';
    const ouMatch = o.match(/\b(over|under|ov|un)\s*(\d+(?:\.\d+)?)?\b/) ?? combined.match(/\b(over|under|ov|un)\s*(\d+(?:\.\d+)?)\b/);
    const ou = ouMatch?.[1]?.startsWith('u') ? 'UNDER' : 'OVER';
    const line = extractNumericLine(ouMatch?.[2]) ?? extractNumericLine(explicitSpecifier) ?? extractNumericLine(m);
    const badge = line ? `${b}&${ou === 'OVER' ? 'O' : 'U'}${line}` : 'GG&O/U';
    return build('BTTS_AND_OVER_UNDER', `${b}_${ou}`, line, badge);
  }

  // 19) RESULT_AND_BTTS (e.g. RBTTS, 1&GG, 2&GG, 1&NG, 2&NG)
  const resBttsShorthand = (m.replace(/\s+/g, '') || '').match(/^([1x2])&(gg|ng)$/) || (o.replace(/\s+/g, '') || '').match(/^([1x2])&(gg|ng)$/);
  if (resBttsShorthand) {
    const side = resBttsShorthand[1].toUpperCase();
    const b = resBttsShorthand[2] === 'gg' ? 'YES' : 'NO';
    const bShort = resBttsShorthand[2].toUpperCase();
    return build('RESULT_AND_BTTS', `${side}_${b}`, null, `${side}&${bShort}`);
  }
  if (/\brbtts\b/.test(m) || (hasComboSep && /\b(1x2|match\s*result|result|full\s*time|win)\b/.test(m) && /\b(btts|both\s*teams|gg|ng)\b/.test(combined))) {
    const sideMatch = o.match(/^\s*(1|x|2|home|draw|away)\b/);
    const side = sideMatch ? (sideMatch[1] === 'home' || sideMatch[1] === '1' ? '1' : sideMatch[1] === 'draw' || sideMatch[1] === 'x' ? 'X' : '2') : '1';
    const isNo = /\b(no|ng)\b/.test(o);
    return build('RESULT_AND_BTTS', `${side}_${isNo ? 'NO' : 'YES'}`, null, /\brbtts\b/.test(m) ? 'RBTTS' : `${side}&${isNo ? 'NG' : 'GG'}`);
  }

  // 20) RESULT_AND_OVER_UNDER (e.g. 1&O2.5, X&U2.5, 2&O2.5, 1X2 & Over/Under 2.5)
  const resOuShorthand = (m.replace(/\s+/g, '') || '').match(/^([1x2])&([ou])(\d+(?:\.\d+)?)$/) || (o.replace(/\s+/g, '') || '').match(/^([1x2])&([ou])(\d+(?:\.\d+)?)$/);
  if (resOuShorthand) {
    const side = resOuShorthand[1].toUpperCase();
    const ou = resOuShorthand[2] === 'o' ? 'OVER' : 'UNDER';
    const line = extractNumericLine(resOuShorthand[3]) ?? '2.5';
    return build('RESULT_AND_OVER_UNDER', `${side}_${ou}`, line, `${side}&${resOuShorthand[2].toUpperCase()}${line}`);
  }
  if (hasComboSep && /\b(1x2|match\s*result|result|full\s*time|win)\b/.test(m) && /\b(over|under|o\/u|u\/o|ov|un)\b/.test(combined)) {
    const sideMatch = o.match(/^\s*(1|x|2|home|draw|away)\b/);
    const side = sideMatch ? (sideMatch[1] === 'home' || sideMatch[1] === '1' ? '1' : sideMatch[1] === 'draw' || sideMatch[1] === 'x' ? 'X' : '2') : '1';
    const ouOutcomeMatch = o.match(/\b(over|under|ov|un)\s*(\d+(?:\.\d+)?)?\b/) ?? o.match(/\b([ou])\s*(\d+(?:\.\d+)?)\b/);
    const ouCombinedMatch = combined.match(/\b(over|under|ov|un)\s*(\d+(?:\.\d+)?)\b/) ?? combined.match(/\b([ou])\s*(\d+(?:\.\d+)?)\b/);
    const line = extractNumericLine(ouOutcomeMatch?.[2]) ?? extractNumericLine(ouCombinedMatch?.[2]) ?? extractNumericLine(explicitSpecifier ?? m);
    const token = (ouOutcomeMatch?.[1] ?? ouCombinedMatch?.[1] ?? 'over').toLowerCase();
    const ou = token.startsWith('o') ? 'OVER' : 'UNDER';
    const badge = line ? `${side}&${ou === 'OVER' ? 'O' : 'U'}${line}` : '1X2&O/U';
    return build('RESULT_AND_OVER_UNDER', `${side}_${ou}`, line, badge);
  }

  // --- 26) SCORECAST ---
  if (/\b(scorecast|sc)\b/.test(m) && (/\bscorecast\b/.test(m) || /^sc$/.test(m))) {
    return build('SCORECAST', rawOutcome.trim().toUpperCase(), null, 'SC');
  }

  // --- 22, 23, 24) GOALSCORERS ---
  if (/\b(first\s*goal\s*scorer|first\s*goalscorer|1st\s*goalscorer|fgs)\b/.test(m)) {
    return build('FIRST_GOALSCORER', rawOutcome.trim(), null, 'FGS');
  }
  if (/\b(anytime\s*goal\s*scorer|anytime\s*goalscorer|ags)\b/.test(m)) {
    return build('ANYTIME_GOALSCORER', rawOutcome.trim(), null, 'AGS');
  }
  if (/\b(next\s*goal\s*scorer|next\s*goalscorer|ngs)\b/.test(m)) {
    return build('NEXT_GOALSCORER', rawOutcome.trim(), null, 'NGS');
  }

  // --- 27, 28, 29) DISCIPLINE ---
  if (/\b(booking\s*points?|bookings?|bp)\b/.test(m)) {
    const isOver = /\b(over|ov)\b|^o\s*\d/.test(o);
    const isUnder = /\b(under|un)\b|^u\s*\d/.test(o);
    const spec = extractNumericLine(explicitSpecifier) ?? extractNumericLine(o) ?? extractNumericLine(m);
    const out = isOver ? 'OVER' : isUnder ? 'UNDER' : rawOutcome.trim().toUpperCase();
    return build('BOOKING_POINTS', out, spec, 'BP');
  }
  if (/\b(yellow\s*cards?|yc|total\s*cards?|cards?)\b/.test(m)) {
    const isOver = /\b(over|ov)\b|^o\s*\d/.test(o);
    const isUnder = /\b(under|un)\b|^u\s*\d/.test(o);
    const spec = extractNumericLine(explicitSpecifier) ?? extractNumericLine(o) ?? extractNumericLine(m);
    const out = isOver ? 'OVER' : isUnder ? 'UNDER' : rawOutcome.trim().toUpperCase();
    return build('YELLOW_CARDS', out, spec, 'YC');
  }
  if (/\b(penalty\s*in\s*match|penalty\s*awarded|penalties?\s*awarded|pim)\b/.test(m)) {
    const yn = /\bno\b|^n$/.test(o) ? 'NO' : /\byes\b|^y$/.test(o) ? 'YES' : null;
    if (!yn) return null;
    return build('PENALTY_IN_MATCH', yn, null, 'PIM');
  }

  // --- 8) HALF_TIME_FULL_TIME ---
  if (/\b(ht\s*\/\s*ft|htft|half\s*time\s*\/?\s*full\s*time|halftime\s*\/?\s*fulltime)\b/.test(m)) {
    const norm = o.toUpperCase().replace(/\s+/g, '').replace('HOME', '1').replace('DRAW', 'X').replace('AWAY', '2');
    return build('HALF_TIME_FULL_TIME', norm, null, 'HT/FT');
  }

  // --- 12) FIRST_HALF_OVER_UNDER ---
  if (/\b(fh\s*o\s*\/?\s*u|ht\s*o\s*\/?\s*u|1h\s*o\s*\/?\s*u|1st\s*half\s*over\s*\/?\s*under|first\s*half\s*over\s*\/?\s*under|half\s*time\s*over\s*\/?\s*under|1st\s*half\s*total)\b/.test(m)) {
    const isOver = /\b(over|ov)\b|^o\s*\d/.test(o);
    const isUnder = /\b(under|un)\b|^u\s*\d/.test(o);
    if (!isOver && !isUnder) return null;
    const spec = extractNumericLine(explicitSpecifier) ?? extractNumericLine(o) ?? extractNumericLine(m);
    if (!spec) return null;
    const badge = /\bht\b/.test(m) ? 'HT O/U' : 'FH O/U';
    return build('FIRST_HALF_OVER_UNDER', isOver ? 'OVER' : 'UNDER', spec, badge);
  }

  // --- 13) SECOND_HALF_OVER_UNDER ---
  if (/\b(shg|2h\s*o\s*\/?\s*u|sh\s*o\s*\/?\s*u|2nd\s*half\s*over\s*\/?\s*under|second\s*half\s*over\s*\/?\s*under|2nd\s*half\s*goals?|second\s*half\s*goals?|2nd\s*half\s*total)\b/.test(m)) {
    const isOver = /\b(over|ov)\b|^o\s*\d/.test(o);
    const isUnder = /\b(under|un)\b|^u\s*\d/.test(o);
    if (!isOver && !isUnder) return null;
    const spec = extractNumericLine(explicitSpecifier) ?? extractNumericLine(o) ?? extractNumericLine(m);
    if (!spec) return null;
    const badge = /\bshg\b/.test(m) ? 'SHG' : '2H O/U';
    return build('SECOND_HALF_OVER_UNDER', isOver ? 'OVER' : 'UNDER', spec, badge);
  }

  // --- 10) FIRST_HALF_1X2 ---
  if (/\b(1h\s*1x2|ht\s*1x2|1st\s*half\s*1x2|first\s*half\s*1x2|1st\s*half\s*result|first\s*half\s*result|half\s*time\s*result|ht\s*result)\b/.test(m)) {
    const outcome = /^(1|home|home win|w1)$/.test(o) ? '1' : /^(x|draw|tie|d)$/.test(o) ? 'X' : /^(2|away|away win|w2)$/.test(o) ? '2' : null;
    if (!outcome) return null;
    return build('FIRST_HALF_1X2', outcome, null, /\bht\b/.test(m) ? 'HT 1X2' : '1H 1X2');
  }

  // --- 11) SECOND_HALF_1X2 ---
  if (/\b(2h\s*1x2|2nd\s*half\s*1x2|second\s*half\s*1x2|2nd\s*half\s*result|second\s*half\s*result)\b/.test(m)) {
    const outcome = /^(1|home|home win|w1)$/.test(o) ? '1' : /^(x|draw|tie|d)$/.test(o) ? 'X' : /^(2|away|away win|w2)$/.test(o) ? '2' : null;
    if (!outcome) return null;
    return build('SECOND_HALF_1X2', outcome, null, '2H 1X2');
  }

  // --- 9) CORRECT_SCORE (explicit) ---
  if (/\b(correct\s*score|exact\s*score)\b/.test(m)) {
    const normalizedScore = o.replace(/\s+/g, '').replace(':', '-');
    return build('CORRECT_SCORE', normalizedScore, null, 'CS');
  }

  // --- 16) CLEAN_SHEET (explicit) ---
  if (/\bclean\s*sheet\b/.test(m)) {
    const side = detectTeamSide(combined, homeTeam, awayTeam) ?? 'HOME';
    const yn = /\bno\b|^n$/.test(o) ? 'NO' : 'YES';
    return build('CLEAN_SHEET', `${side}_${yn}`, null, 'CS');
  }

  // --- 15) WIN_TO_NIL ---
  if (/\b(win\s*to\s*nil|wtn)\b/.test(m)) {
    const side = detectTeamSide(combined, homeTeam, awayTeam) ?? 'HOME';
    const yn = /\bno\b|^n$/.test(o) ? 'NO' : 'YES';
    return build('WIN_TO_NIL', `${side}_${yn}`, null, 'WTN');
  }

  // --- 17) WINNING_MARGIN ---
  if (/\b(winning\s*margin|wm)\b/.test(m)) {
    return build('WINNING_MARGIN', rawOutcome.trim().toUpperCase().replace(/\s+/g, '_'), null, 'WM');
  }

  // --- 18) TEAM_TO_SCORE ---
  if (/\b(team\s*to\s*score|tts|home\s*(?:team\s*)?to\s*score|away\s*(?:team\s*)?to\s*score)\b/.test(m)) {
    const side = detectTeamSide(combined, homeTeam, awayTeam) ?? 'HOME';
    const yn = /\bno\b|^n$/.test(o) ? 'NO' : 'YES';
    return build('TEAM_TO_SCORE', `${side}_${yn}`, null, 'TTS');
  }

  // --- 30) ODD_EVEN_GOALS ---
  if (/\b(odd\s*\/?\s*even|even\s*\/?\s*odd|o\s*\/\s*e|oe)\b/.test(m) || /^(odd|even)$/.test(o)) {
    const oe = /\beven\b/.test(o) ? 'EVEN' : /\bodd\b/.test(o) ? 'ODD' : null;
    if (!oe) return null;
    return build('ODD_EVEN_GOALS', oe, null, 'O/E');
  }

  // --- 3) DRAW_NO_BET ---
  if (/\b(draw\s*no\s*bet|dnb)\b/.test(m)) {
    const side = detectTeamSide(o, homeTeam, awayTeam);
    const out = /^(1|home|w1)$/.test(o) || side === 'HOME' ? '1' : /^(2|away|w2)$/.test(o) || side === 'AWAY' ? '2' : null;
    if (!out) return null;
    return build('DRAW_NO_BET', out, null, 'DNB');
  }

  // --- 5) BTTS (explicit) ---
  if (/\b(btts|both\s*teams|gg\s*\/?\s*ng|gg)\b/.test(m) || /^(gg)$/.test(o)) {
    let outcome: string | null = null;
    if (/\b(yes|gg|both)\b/.test(o)) outcome = 'YES';
    else if (/\b(no|ng)\b/.test(o)) outcome = 'NO';
    if (!outcome) return null;
    return build('BTTS', outcome, null, /^gg$/i.test(rawOutcome.trim()) ? 'GG' : /^ng$/i.test(rawOutcome.trim()) ? 'NG' : 'GG/NG');
  }

  // --- 2) DOUBLE_CHANCE ---
  if (/\b(double\s*chance|dc)\b/.test(m) || /^(1x|x1|12|21|x2|2x|home\s*\/?\s*draw|draw\s*\/?\s*away|home\s*\/?\s*away)$/.test(o)) {
    const cleanO = o.replace(/[^a-z0-9]/g, '');
    let outcome: string | null = null;
    if (cleanO === '1x' || cleanO === 'x1' || cleanO.includes('homedraw') || cleanO.includes('homeordraw')) outcome = '1X';
    else if (cleanO === '12' || cleanO === '21' || cleanO.includes('homeaway') || cleanO.includes('homeoraway')) outcome = '12';
    else if (cleanO === 'x2' || cleanO === '2x' || cleanO.includes('drawaway') || cleanO.includes('draworaway')) outcome = 'X2';
    if (!outcome) return null;
    return build('DOUBLE_CHANCE', outcome, null, /^dc$/i.test(rawMarket.trim()) ? 'DC' : outcome);
  }

  // --- 6 & 7) ASIAN_HANDICAP & EUROPEAN_HANDICAP ---
  if (/\b(handicap|asian|ehc|eh|ah|spread|hcp|1h|xh|2h)\b/.test(m)) {
    const isAsian = /\b(asian|ah)\b/.test(m);
    const isEuroShort = /^(1h|xh|2h|eh)$/.test(m);
    const spec =
      extractNumericLine(explicitSpecifier, true) ??
      extractNumericLine(o, true) ??
      extractNumericLine(m, true);

    let outcome = 'HOME';
    const normHome = homeTeam ? cleanText(homeTeam).replace(/\b(fc|sc|afc|cf|united)\b/g, (t) => (t === 'united' ? 'utd' : '')).trim() : '';
    const normAway = awayTeam ? cleanText(awayTeam).replace(/\b(fc|sc|afc|cf|united)\b/g, (t) => (t === 'united' ? 'utd' : '')).trim() : '';
    const oNoNum = cleanText(o.replace(/[+-]?\d+(?:\.\d+)?/g, ''));

    if (/^(1h|1|home|h)\b/.test(combined) && isEuroShort) outcome = m.startsWith('1h') ? 'HOME' : m.startsWith('xh') ? 'DRAW' : m.startsWith('2h') ? 'AWAY' : 'HOME';
    else if (/^(2|away|a)\b/.test(o) || (normAway && oNoNum.includes(normAway))) outcome = 'AWAY';
    else if (/^(x|draw|tie)\b/.test(o)) outcome = 'DRAW';
    else if (/^(1|home|h)\b/.test(o) || (normHome && oNoNum.includes(normHome))) outcome = 'HOME';

    if (isAsian) {
      return build('ASIAN_HANDICAP', outcome, spec, 'AH');
    }
    const ehBadge = /^(1h|xh|2h)$/i.test(rawMarket.trim()) ? rawMarket.trim().toUpperCase() : 'EH';
    return build('EUROPEAN_HANDICAP', outcome, spec, ehBadge);
  }

  // --- 14) TOTAL_GOALS (TG / exact goals / bands — distinct from O/U) ---
  if ((/^tg$/.test(m) || /\btotal\s*goals?\b/.test(m)) && !/\b(over|under|ov|un)\b/.test(o) && !/^[ou]\s*\d/.test(o)) {
    return build('TOTAL_GOALS', rawOutcome.trim().toUpperCase(), null, 'TG');
  }

  // --- 4) OVER_UNDER_GOALS ---
  if (
    /\b(over\s*\/?\s*under|under\s*\/?\s*over|total\s*goals?|totals?|o\s*\/\s*u|u\s*\/\s*o|goals?)\b/.test(m) ||
    /^[ou]\s*\d+(?:\.\d+)?$/.test(m) ||
    /^(over|under|ov|un)\s*\d/.test(o) ||
    /^[ou]\s*\d+(?:\.\d+)?$/.test(o)
  ) {
    const mShort = m.match(/^([ou])\s*(\d+(?:\.\d+)?)$/);
    const oShort = o.match(/^([ou])\s*(\d+(?:\.\d+)?)$/);
    const isOver = /\b(over|ov)\b/.test(o) || oShort?.[1] === 'o' || (!/\b(under|un)\b/.test(o) && mShort?.[1] === 'o');
    const isUnder = /\b(under|un)\b/.test(o) || oShort?.[1] === 'u' || (!/\b(over|ov)\b/.test(o) && mShort?.[1] === 'u');
    if (!isOver && !isUnder) return null;
    const spec =
      extractNumericLine(explicitSpecifier) ??
      extractNumericLine(o) ??
      extractNumericLine(m);
    if (!spec) return null;
    const shortBadge = `${isOver ? 'O' : 'U'}${spec}`;
    return build('OVER_UNDER_GOALS', isOver ? 'OVER' : 'UNDER', spec, shortBadge);
  }

  // --- 1) MATCH_RESULT (1X2 / WDW) ---
  if (/\b(1x2|wdw|match\s*result|full\s*time|match\s*winner|winner|moneyline|ft\s*result|straight\s*win|3\s*way)\b/.test(m)) {
    const normHome = homeTeam ? cleanText(homeTeam).replace(/\b(fc|sc|afc|cf|united)\b/g, (t) => (t === 'united' ? 'utd' : '')).trim() : '';
    const normAway = awayTeam ? cleanText(awayTeam).replace(/\b(fc|sc|afc|cf|united)\b/g, (t) => (t === 'united' ? 'utd' : '')).trim() : '';
    const normO = cleanText(o.replace(/\bto win\b/g, ''));

    let outcome: string | null = null;
    if (/^(1|home|home win|w1|team 1)$/.test(o) || (normHome && normO && (normO === normHome || normO.includes(normHome)))) {
      outcome = '1';
    } else if (/^(x|draw|tie|d)$/.test(o)) {
      outcome = 'X';
    } else if (/^(2|away|away win|w2|team 2)$/.test(o) || (normAway && normO && (normO === normAway || normO.includes(normAway)))) {
      outcome = '2';
    } else if (/\bto win\b/.test(o)) {
      outcome = '1';
    }
    if (!outcome) return null;
    return build('MATCH_RESULT', outcome, null, /^wdw$/i.test(rawMarket.trim()) ? 'WDW' : '1X2');
  }

  return null;
}

/**
 * UI helper: returns full canonical name + bookmaker short-form badge
 * for ANY selection row across Convert, Merge, Inspect/Compare, and OCR.
 * Unsupported markets return supported: false with reasonCode: 'MARKET_UNAVAILABLE'.
 */
export function getMarketBadgeInfo(
  rawMarket: string,
  rawOutcome: string,
  explicitSpecifier?: string | number | null,
  homeTeam?: string,
  awayTeam?: string
): MarketBadgeInfo {
  const resolved = resolveCanonicalMarket30(rawMarket, rawOutcome, explicitSpecifier, homeTeam, awayTeam);
  if (!resolved) {
    return {
      supported: false,
      canonicalKey: null,
      fullName: rawMarket?.trim() || 'Unsupported Market',
      shortBadge: 'N/A',
      specifier: explicitSpecifier !== null && explicitSpecifier !== undefined ? String(explicitSpecifier) : null,
      category: null,
      disambiguated: false,
      reasonCode: 'MARKET_UNAVAILABLE',
    };
  }
  return {
    supported: true,
    canonicalKey: resolved.canonicalKey,
    fullName: resolved.fullName,
    shortBadge: resolved.shortBadge,
    specifier: resolved.specifier,
    category: resolved.category,
    disambiguated: resolved.disambiguated,
    disambiguationReason: resolved.disambiguationReason,
  };
}

/**
 * Searches the 30 canonical markets by key, full name, description, or alias short form.
 */
export function searchCanonicalMarkets(
  query = '',
  category: 'All' | MarketCategory = 'All'
): CanonicalMarketDefinition[] {
  const q = cleanText(query);
  return CANONICAL_MARKETS_30.filter((mkt) => {
    if (category !== 'All' && mkt.category !== category) return false;
    if (!q) return true;
    return (
      cleanText(mkt.key).includes(q) ||
      cleanText(mkt.fullName).includes(q) ||
      cleanText(mkt.defaultShortForm).includes(q) ||
      cleanText(mkt.category).includes(q) ||
      cleanText(mkt.description).includes(q) ||
      mkt.aliases.some((alias) => cleanText(alias).includes(q))
    );
  });
}

export const DISAMBIGUATION_RULES = [
  {
    shortForm: 'CS',
    title: 'CS → CORRECT_SCORE vs CLEAN_SHEET',
    rule: 'If the outcome is a scoreline (e.g. 2-1, 1:0, 0-0), map to CORRECT_SCORE. If the outcome is Yes/No for a specific Home/Away team, map to CLEAN_SHEET.',
    examples: [
      { input: 'CS · 2-1', resolved: 'CORRECT_SCORE' },
      { input: 'CS · Home Yes', resolved: 'CLEAN_SHEET' },
    ],
  },
  {
    shortForm: 'NG',
    title: 'NG → BTTS (No) vs NO_GOALSCORER',
    rule: 'If the market belongs to Both Teams To Score (BTTS / GG/NG), map to BTTS with outcome No. If it belongs to a Goalscorer or 0-0 player market, map to NO_GOALSCORER.',
    examples: [
      { input: 'GG/NG · NG', resolved: 'BTTS' },
      { input: 'First Goalscorer · NG (0-0)', resolved: 'NO_GOALSCORER' },
    ],
  },
] as const;
