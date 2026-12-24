import type { Bookmaker, BookingSlip, ConversionResult, Selection } from '../types.ts';
import { calculateTotalOdds, generateDeterministicCode, roundOdds } from './betting.ts';
import {
  CANONICAL_MARKETS_30,
  resolveCanonicalMarket30,
  type CanonicalMarket30Key,
} from './marketDictionary.ts';

export type CanonicalMarketType =
  | '1X2'
  | 'TOTAL_GOALS'
  | 'BTTS'
  | 'DOUBLE_CHANCE'
  | 'HANDICAP'
  | 'COMBO'
  | CanonicalMarket30Key;

export type SkipReasonCode =
  | 'NOT_FOUND'
  | 'MARKET_UNAVAILABLE'
  | 'LOW_CONFIDENCE'
  | 'LIVE_EVENT';

export type SquadCategory = 'SENIOR' | 'WOMEN' | 'U23' | 'U21' | 'U19' | 'U17' | 'RESERVE';

export interface RawSourceSelection {
  id?: string;
  event?: string;
  match?: string;
  home_team?: string;
  homeTeam?: string;
  away_team?: string;
  awayTeam?: string;
  league?: string;
  kickoff?: string;
  kickoff_time?: string;
  start_time?: string;
  market?: string;
  raw_market?: string;
  market_name?: string;
  outcome?: string;
  raw_outcome?: string;
  pick?: string;
  selection?: string;
  specifier?: string | number | null;
  line?: string | number | null;
  odds?: number;
  status?: string;
  is_live?: boolean;
  confidence?: number;
}

export interface TargetCatalogFlatMarket {
  market_id: string;
  name?: string;
  canonical_market?: string;
  market_name?: string;
  outcome_id: string;
  name_outcome?: string;
  outcome?: string;
  outcome_name?: string;
  specifier?: string | number | null;
  odds?: number;
}

export interface TargetCatalogNestedOutcome {
  outcome_id: string;
  name?: string;
  outcome?: string;
  outcome_name?: string;
  specifier?: string | number | null;
  odds?: number;
}

export interface TargetCatalogNestedMarket {
  market_id: string;
  name?: string;
  canonical_market?: string;
  market_name?: string;
  specifier?: string | number | null;
  outcomes: TargetCatalogNestedOutcome[];
}

export type TargetCatalogMarketEntry = TargetCatalogFlatMarket | TargetCatalogNestedMarket;

export interface TargetCatalogEvent {
  event_id: string;
  event_name?: string;
  home_team?: string;
  away_team?: string;
  league?: string;
  kickoff?: string;
  kickoff_time?: string;
  start_time?: string;
  status?: string;
  is_live?: boolean;
  markets: TargetCatalogMarketEntry[];
}

export interface TranslationInput {
  source_bookmaker: string;
  target_bookmaker: string;
  source_selections: RawSourceSelection[];
  target_catalog: TargetCatalogEvent[];
}

export interface TranslatedConvertedSelection {
  source_event: string;
  target_event_id: string;
  target_event_name: string;
  confidence_score: number;
  canonical_market: CanonicalMarketType;
  canonical_market_key?: CanonicalMarket30Key;
  canonical_market_name?: string;
  short_form?: string;
  target_market_id: string;
  target_outcome_id: string;
  specifier: string | null;
  status: 'MATCHED';
}

export interface TranslatedSkippedSelection {
  source_event: string;
  source_market: string;
  reason: SkipReasonCode;
}

export interface TranslationOutput {
  source_bookmaker: string;
  target_bookmaker: string;
  summary: {
    total_input: number;
    matched: number;
    skipped: number;
  };
  converted_selections: TranslatedConvertedSelection[];
  skipped_selections: TranslatedSkippedSelection[];
}

export interface CanonicalMarketDescriptor {
  canonical_market: CanonicalMarketType;
  outcome: string;
  specifier: string | null;
  subtype?: 'ASIAN' | 'EUROPEAN' | 'COMBO';
  combo_outcome?: string;
  combo_side?: string;
  combo_ou?: 'OVER' | 'UNDER';
}

export const MATCH_CONFIDENCE_THRESHOLD = 0.85;
export const KICKOFF_WINDOW_MS = 15 * 60 * 1000;

const LIVE_STATUS_TOKENS = new Set([
  'LIVE',
  'IN_PLAY',
  'INPLAY',
  'STARTED',
  'FIRST_HALF',
  'SECOND_HALF',
  'HALF_TIME',
  'HT',
  '1H',
  '2H',
  'ET',
  'EXTRA_TIME',
  'PENALTIES',
]);

const CLUB_ALIAS_MAP: Record<string, string> = {
  psg: 'paris st germain',
  'paris sg': 'paris st germain',
  'paris saint germain': 'paris st germain',
  'olympique lyonnais': 'lyon',
  'olympique lyon': 'lyon',
  'olympique marseille': 'marseille',
  'olympique de marseille': 'marseille',
  'sporting lisbon': 'sporting',
  'sporting cp': 'sporting',
  'rb leipzig': 'leipzig',
  'juventus turin': 'juventus',
  bvb: 'borussia dortmund',
  dortmund: 'borussia dortmund',
  'man utd': 'manchester utd',
  'man city': 'manchester city',
  spurs: 'tottenham',
  'tottenham hotspur': 'tottenham',
  'inter milan': 'inter',
  internazionale: 'inter',
  'bayern munich': 'bayern munchen',
  'bayern': 'bayern munchen',
  'atletico madrid': 'atletico madrid',
  'bayer leverkusen': 'bayer leverkusen',
  'leverkusen': 'bayer leverkusen',
  'ac milan': 'milan',
  'as roma': 'roma',
  'rangers int': 'rangers intl',
  'rangers international': 'rangers intl',
  'enugu rangers': 'rangers intl',
  'newcastle utd': 'newcastle',
  'west ham utd': 'west ham',
  'brighton hove albion': 'brighton',
  'brighton and hove albion': 'brighton',
  'wolverhampton wanderers': 'wolves',
  'wolverhampton': 'wolves',
  'athletic bilbao': 'athletic club',
};

export interface NormalizedTeam {
  normalized: string;
  squad: SquadCategory;
}

export function detectSquadCategory(raw: string): SquadCategory {
  const ascii = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

  if (/\b(women|woman|ladies|fem|feminino|femenino|wfc|frauen)\b/.test(ascii) || /\(\s*w\s*\)$/.test(ascii) || /\s+w$/.test(ascii)) {
    return 'WOMEN';
  }
  if (/\b(u-?23|under\s*23)\b/.test(ascii)) return 'U23';
  if (/\b(u-?21|under\s*21)\b/.test(ascii)) return 'U21';
  if (/\b(u-?19|under\s*19)\b/.test(ascii)) return 'U19';
  if (/\b(u-?17|under\s*17)\b/.test(ascii)) return 'U17';
  if (
    /\b(reserves?|b\s+team|castilla|jong)\b/.test(ascii) ||
    /\(\s*(b|ii|res)\s*\)$/.test(ascii) ||
    /\s+(ii|b)$/.test(ascii)
  ) {
    return 'RESERVE';
  }
  return 'SENIOR';
}

export function normalizeTeamName(raw: string): NormalizedTeam {
  const squad = detectSquadCategory(raw);
  let text = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

  // Remove explicit trailing squad markers before punctuation stripping
  text = text
    .replace(/\(\s*(w|b|ii|res|women|u-?\d{2})\s*\)/g, ' ')
    .replace(/\b(u-?23|u-?21|u-?19|u-?17|under\s*(?:23|21|19|17))\b/g, ' ')
    .replace(/\b(women|woman|ladies|fem|feminino|femenino|wfc|frauen|reserves?|b\s+team)\b/g, ' ')
    .replace(/\s+(w|ii|b)$/g, ' ');

  // Replace punctuation with spaces
  text = text.replace(/[^a-z0-9\s]/g, ' ');

  // Standardize common club terms before stripping suffixes/prefixes
  text = text
    .replace(/\bunited\b/g, 'utd')
    .replace(/\binternational\b/g, 'intl')
    .replace(/\bint\b/g, 'intl')
    .replace(/\bsaint\b/g, 'st')
    .replace(/\bfc\b/g, ' ')
    .replace(/\bsc\b/g, ' ')
    .replace(/\bafc\b/g, ' ')
    .replace(/\bcf\b/g, ' ')
    .replace(/\bfk\b/g, ' ')
    .replace(/\bssc\b/g, ' ')
    .replace(/\bas\b/g, ' ')
    .replace(/\bac\b/g, ' ')
    .replace(/\bcd\b/g, ' ')
    .replace(/\brc\b/g, ' ')
    .replace(/\bsv\b/g, ' ')
    .replace(/\bvfb\b/g, ' ')
    .replace(/\btsg\b/g, ' ')
    .replace(/\b(de|da|do|la|el|the)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Apply deterministic alias canonicalization
  if (CLUB_ALIAS_MAP[text]) {
    text = CLUB_ALIAS_MAP[text];
  } else {
    text = text.replace(/^manchester\s+/, 'man ');
    if (CLUB_ALIAS_MAP[text]) {
      text = CLUB_ALIAS_MAP[text];
    }
  }

  // Final tidy: manchester -> man and united -> utd consistently on both sides
  text = text
    .replace(/\bmanchester\b/g, 'man')
    .replace(/\bunited\b/g, 'utd')
    .replace(/\s+/g, ' ')
    .trim();

  return { normalized: text, squad };
}

function diceCoefficient(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;

  const bigramsA = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    bigramsA.set(bg, (bigramsA.get(bg) ?? 0) + 1);
  }

  let matches = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const count = bigramsA.get(bg) ?? 0;
    if (count > 0) {
      bigramsA.set(bg, count - 1);
      matches += 1;
    }
  }

  return (2 * matches) / (a.length + b.length - 2);
}

function tokenOverlapScore(a: string, b: string): number {
  const ta = new Set(a.split(' ').filter(Boolean));
  const tb = new Set(b.split(' ').filter(Boolean));
  if (ta.size === 0 || tb.size === 0) return 0;
  let common = 0;
  ta.forEach((tok) => {
    if (tb.has(tok)) common += 1;
  });
  return (2 * common) / (ta.size + tb.size);
}

export function teamSimilarity(rawA: string, rawB: string): number {
  const a = normalizeTeamName(rawA);
  const b = normalizeTeamName(rawB);
  if (a.squad !== b.squad) return 0;
  if (!a.normalized || !b.normalized) return 0;
  if (a.normalized === b.normalized) return 1;

  const dice = diceCoefficient(a.normalized, b.normalized);
  const tok = tokenOverlapScore(a.normalized, b.normalized);

  // Substring bonus only when shorter string is a substantial word token (e.g. "inter" in "inter milano")
  const shorter = a.normalized.length <= b.normalized.length ? a.normalized : b.normalized;
  const longer = a.normalized.length > b.normalized.length ? a.normalized : b.normalized;
  const boundaryMatch =
    shorter.length >= 4 && new RegExp(`\\b${shorter.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(longer)
      ? Math.max(0.84, shorter.length / longer.length + 0.35)
      : 0;

  return Math.min(1, Math.max(dice * 0.65 + tok * 0.35, Math.min(0.95, boundaryMatch)));
}

export function parseEventTeams(
  eventStr?: string,
  homeTeam?: string,
  awayTeam?: string
): { home: string; away: string; display: string } {
  if (homeTeam && awayTeam) {
    return {
      home: homeTeam.trim(),
      away: awayTeam.trim(),
      display: `${homeTeam.trim()} vs ${awayTeam.trim()}`,
    };
  }
  const raw = (eventStr ?? '').trim();
  if (!raw) return { home: '', away: '', display: 'Unknown Event' };
  const parts = raw.split(/\s+(?:vs\.?|v\.?|-|–|—|@)\s+/i);
  if (parts.length >= 2) {
    const home = parts[0].trim();
    const away = parts.slice(1).join(' ').trim();
    return { home, away, display: `${home} vs ${away}` };
  }
  return { home: raw, away: '', display: raw };
}

export function parseKickoffTimestamp(raw?: string | null): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // ISO / RFC parse
  const parsed = Date.parse(trimmed);
  if (!Number.isNaN(parsed)) {
    return parsed;
  }

  // Fallback for UI display strings like "Today, 16:30", "Tomorrow, 19:45", "Tue, 20:00"
  const relMatch = trimmed.match(/^(today|tomorrow|mon|tue|wed|thu|fri|sat|sun)[a-z]*[,\s]+(\d{1,2}):(\d{2})$/i);
  if (relMatch) {
    const dayToken = relMatch[1].toLowerCase();
    const hh = Number(relMatch[2]);
    const mm = Number(relMatch[3]);
    const base = new Date('2026-12-24T00:00:00Z');
    const offsetDays =
      dayToken === 'today'
        ? 0
        : dayToken === 'tomorrow'
        ? 1
        : dayToken === 'fri'
        ? 1
        : dayToken === 'sat'
        ? 2
        : dayToken === 'sun'
        ? 3
        : dayToken === 'mon'
        ? 4
        : dayToken === 'tue'
        ? 5
        : dayToken === 'wed'
        ? 6
        : 7;
    base.setUTCDate(base.getUTCDate() + offsetDays);
    base.setUTCHours(hh, mm, 0, 0);
    return base.getTime();
  }

  return null;
}

export function isLiveStatus(status?: string, isLiveFlag?: boolean): boolean {
  if (isLiveFlag === true) return true;
  if (!status) return false;
  const norm = status.trim().toUpperCase().replace(/[\s-]+/g, '_');
  return LIVE_STATUS_TOKENS.has(norm);
}

export function normalizeSpecifier(raw: string | number | null | undefined): string | null {
  if (raw === null || raw === undefined) return null;
  const str = String(raw).trim();
  if (!str) return null;
  const num = Number(str.replace(/^\+/, ''));
  if (Number.isFinite(num)) {
    const signed = str.startsWith('+') ? `+${num}` : String(num);
    return signed;
  }
  return str.toUpperCase();
}

function normalizeNumericLine(raw: string | number | null | undefined, keepSign = false): string | null {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim();
  const match = s.match(/([+-]?\d+(?:\.\d+)?)/);
  if (!match) return null;
  const val = Number(match[1]);
  if (!Number.isFinite(val)) return null;
  if (keepSign && val > 0) return `+${val}`;
  return String(val);
}

export function translateMarketToCanonical(
  rawMarket: string,
  rawOutcome: string,
  explicitSpecifier?: string | number | null,
  homeTeam?: string,
  awayTeam?: string
): CanonicalMarketDescriptor | null {
  const m = rawMarket
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  const o = rawOutcome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  const combined = `${m} ${o}`;

  // Exclude unsupported non-canonical niche markets cleanly (corners, throw-ins, offsides, fouls, shots)
  if (/\b(corners?|throws?|throw[\s-]*ins?|offsides?|fouls?|red\s*cards?|player\s*shots?|shots?\s*on\s*target|\bsot\b)\b/.test(combined)) {
    return null;
  }

  // 1) COMBO (e.g. "1X2 & Over/Under 2.5" or "Match Result & BTTS")
  if (
    /&|\band\b|\+/.test(m) &&
    (/(1x2|match result|full time|win|result)/.test(m) || /\b(over|under|o\/u|u\/o|btts|gg)\b/.test(m))
  ) {
    const ouOutcomeMatch =
      o.match(/\b(over|under|ov|un)\s*(\d+(?:\.\d+)?)?\b/) ?? o.match(/\b([ou])\s*(\d+(?:\.\d+)?)\b/);
    const ouCombinedMatch =
      combined.match(/\b(over|under|ov|un)\s*(\d+(?:\.\d+)?)\b/) ?? combined.match(/\b([ou])\s*(\d+(?:\.\d+)?)\b/);
    const sideMatch = o.match(/^\s*(1|x|2|home|draw|away)\b/);
    const line =
      normalizeNumericLine(ouOutcomeMatch?.[2]) ??
      normalizeNumericLine(ouCombinedMatch?.[2]) ??
      normalizeNumericLine(explicitSpecifier ?? m);
    const side = sideMatch
      ? sideMatch[1] === 'home' || sideMatch[1] === '1'
        ? '1'
        : sideMatch[1] === 'draw' || sideMatch[1] === 'x'
        ? 'X'
        : '2'
      : '1';
    if (ouOutcomeMatch || ouCombinedMatch) {
      const token = (ouOutcomeMatch?.[1] ?? ouCombinedMatch?.[1] ?? 'over').toLowerCase();
      const ou = token.startsWith('o') ? 'OVER' : 'UNDER';
      return {
        canonical_market: 'COMBO',
        outcome: `${side}_${ou}`,
        specifier: line,
        subtype: 'COMBO',
        combo_side: side,
        combo_ou: ou,
      };
    }
    if (/\b(btts|gg|ng)\b/.test(combined)) {
      const btts = /\b(no|ng)\b/.test(o) ? 'NO' : 'YES';
      return {
        canonical_market: 'COMBO',
        outcome: `${side}_${btts}`,
        specifier: null,
        subtype: 'COMBO',
        combo_side: side,
      };
    }
    return {
      canonical_market: 'COMBO',
      outcome: o.toUpperCase().replace(/\s+/g, '_'),
      specifier: line,
      subtype: 'COMBO',
    };
  }

  // 2) BTTS (Both Teams To Score / GG / NG — guard against Goalscorer / 0-0 NG collision)
  const isGoalscorerNg =
    /\b(goal\s*scorer|goalscorer|scorer|fgs|ags|ngs|player)\b/.test(m) ||
    /\b(no\s*goal\s*scorer|no\s*goalscorer|no\s*scorer)\b/.test(o) ||
    /^\s*0\s*[-:]\s*0\s*$/.test(o);
  if (!isGoalscorerNg && (/\b(btts|both teams|gg\s*\/?\s*ng|gg|ng)\b/.test(m) || /^(gg|ng)$/.test(o))) {
    let outcome: string | null = null;
    if (/\b(yes|gg|both)\b/.test(o)) outcome = 'YES';
    else if (/\b(no|ng)\b/.test(o)) outcome = 'NO';
    if (!outcome) return null;
    return {
      canonical_market: 'BTTS',
      outcome,
      specifier: null,
    };
  }

  // 3) DOUBLE CHANCE (1X, 12, X2)
  if (/\b(double chance|dc)\b/.test(m) || /^(1x|x1|12|21|x2|2x|home\s*\/?\s*draw|draw\s*\/?\s*away|home\s*\/?\s*away)$/.test(o)) {
    const cleanO = o.replace(/[^a-z0-9]/g, '');
    let outcome: string | null = null;
    if (cleanO === '1x' || cleanO === 'x1' || cleanO.includes('homedraw') || cleanO.includes('homeordraw')) outcome = '1X';
    else if (cleanO === '12' || cleanO === '21' || cleanO.includes('homeaway') || cleanO.includes('homeoraway')) outcome = '12';
    else if (cleanO === 'x2' || cleanO === '2x' || cleanO.includes('drawaway') || cleanO.includes('draworaway')) outcome = 'X2';
    if (!outcome) return null;
    return {
      canonical_market: 'DOUBLE_CHANCE',
      outcome,
      specifier: null,
    };
  }

  // 4) HANDICAP (Asian or European)
  if (/\b(handicap|asian|ehc|ah|spread|hcp)\b/.test(m)) {
    const subtype = /\b(asian|ah)\b/.test(m) ? 'ASIAN' : 'EUROPEAN';
    const spec =
      normalizeNumericLine(explicitSpecifier, true) ??
      normalizeNumericLine(o, true) ??
      normalizeNumericLine(m, true);

    let outcome: string | null = null;
    const normHome = homeTeam ? normalizeTeamName(homeTeam).normalized : '';
    const normAway = awayTeam ? normalizeTeamName(awayTeam).normalized : '';
    const normO = normalizeTeamName(o.replace(/[+-]?\d+(?:\.\d+)?/g, '')).normalized;

    if (/^(1|home|h)\b/.test(o) || (normHome && normO && normO.includes(normHome))) outcome = 'HOME';
    else if (/^(2|away|a)\b/.test(o) || (normAway && normO && normO.includes(normAway))) outcome = 'AWAY';
    else if (/^(x|draw|tie)\b/.test(o)) outcome = 'DRAW';
    else outcome = 'HOME';

    return {
      canonical_market: 'HANDICAP',
      outcome,
      specifier: spec,
      subtype,
    };
  }

  // 5) TOTAL_GOALS (Over/Under + Line — avoid swallowing YC, BP, 1H/2H O/U)
  const isSpecializedOu = /\b(yc|yellow|cards?|bp|bookings?|fh|ht|1st|first|2nd|second|shg|1h|2h|sh|penalt|pim)\b/.test(m);
  if (
    !isSpecializedOu &&
    (/\b(over\s*\/?\s*under|under\s*\/?\s*over|total\s*goals?|totals?|o\s*\/\s*u|u\s*\/\s*o|goals?)\b/.test(m) || /^(over|under|ov|un)\s*\d/.test(o))
  ) {
    const isOver = /\b(over|ov)\b|^o\s*\d/.test(o);
    const isUnder = /\b(under|un)\b|^u\s*\d/.test(o);
    if (!isOver && !isUnder) return null;
    const spec =
      normalizeNumericLine(explicitSpecifier) ??
      normalizeNumericLine(o) ??
      normalizeNumericLine(m);
    if (!spec) return null;
    return {
      canonical_market: 'TOTAL_GOALS',
      outcome: isOver ? 'OVER' : 'UNDER',
      specifier: spec,
    };
  }

  // 6) 1X2 (Full Time Result / Match Winner)
  if (/\b(1x2|match result|full\s*time|match winner|winner|moneyline|ft result|straight win|3\s*way)\b/.test(m)) {
    const normHome = homeTeam ? normalizeTeamName(homeTeam).normalized : '';
    const normAway = awayTeam ? normalizeTeamName(awayTeam).normalized : '';
    const normO = normalizeTeamName(o.replace(/\bto win\b/g, '')).normalized;

    let outcome: string | null = null;
    if (/^(1|home|home win|w1|team 1)$/.test(o) || (normHome && normO && (normO === normHome || normO.includes(normHome)))) {
      outcome = '1';
    } else if (/^(x|draw|tie|d)$/.test(o)) {
      outcome = 'X';
    } else if (/^(2|away|away win|w2|team 2)$/.test(o) || (normAway && normO && (normO === normAway || normO.includes(normAway)))) {
      outcome = '2';
    }
    if (!outcome) return null;
    return {
      canonical_market: '1X2',
      outcome,
      specifier: null,
    };
  }

  // Fallback to the full 30-market canonical dictionary (with CS / NG disambiguation)
  const resolved30 = resolveCanonicalMarket30(rawMarket, rawOutcome, explicitSpecifier, homeTeam, awayTeam);
  if (resolved30) {
    return {
      canonical_market: resolved30.canonicalKey,
      outcome: resolved30.outcome,
      specifier: resolved30.specifier,
    };
  }

  return null;
}

interface FlattenedCatalogMarket {
  market_id: string;
  canonical_market: CanonicalMarketType | null;
  outcome_id: string;
  outcome: string;
  specifier: string | null;
  raw_specifier: string | null;
  odds?: number;
}

function flattenCatalogMarkets(event: TargetCatalogEvent): FlattenedCatalogMarket[] {
  const flat: FlattenedCatalogMarket[] = [];

  for (const entry of event.markets ?? []) {
    if ('outcomes' in entry && Array.isArray(entry.outcomes)) {
      for (const out of entry.outcomes) {
        const rawSpec = out.specifier ?? entry.specifier ?? null;
        const rawSpecStr = rawSpec === null || rawSpec === undefined || String(rawSpec).trim() === ''
          ? null
          : String(rawSpec).trim();
        const parsed = resolveCatalogMarketDescriptor(
          entry.canonical_market ?? entry.market_name ?? entry.name ?? entry.market_id,
          out.outcome ?? out.outcome_name ?? out.name ?? out.outcome_id,
          rawSpec,
          event.home_team,
          event.away_team
        );
        flat.push({
          market_id: String(entry.market_id),
          canonical_market: parsed.canonical,
          outcome_id: String(out.outcome_id),
          outcome: parsed.outcome,
          specifier: parsed.specifier,
          raw_specifier: rawSpecStr,
          odds: out.odds,
        });
      }
    } else {
      const m = entry as TargetCatalogFlatMarket;
      const rawSpec = m.specifier ?? null;
      const rawSpecStr = rawSpec === null || rawSpec === undefined || String(rawSpec).trim() === ''
        ? null
        : String(rawSpec).trim();
      const parsed = resolveCatalogMarketDescriptor(
        m.canonical_market ?? m.market_name ?? m.name ?? m.market_id,
        m.outcome ?? m.outcome_name ?? m.name_outcome ?? m.outcome_id,
        rawSpec,
        event.home_team,
        event.away_team
      );
      flat.push({
        market_id: String(m.market_id),
        canonical_market: parsed.canonical,
        outcome_id: String(m.outcome_id),
        outcome: parsed.outcome,
        specifier: parsed.specifier,
        raw_specifier: rawSpecStr,
        odds: m.odds,
      });
    }
  }

  return flat;
}

function resolveCatalogMarketDescriptor(
  marketLabel: string,
  outcomeLabel: string,
  specifier: string | number | null | undefined,
  homeTeam?: string,
  awayTeam?: string
): { canonical: CanonicalMarketType | null; outcome: string; specifier: string | null } {
  const upperMarket = String(marketLabel).trim().toUpperCase();
  const knownCanonical = new Set<string>([
    '1X2',
    'TOTAL_GOALS',
    'BTTS',
    'DOUBLE_CHANCE',
    'HANDICAP',
    'COMBO',
    ...CANONICAL_MARKETS_30.map((m) => m.key),
  ]);

  if (knownCanonical.has(upperMarket)) {
    const cleanOut = String(outcomeLabel).trim().toUpperCase();
    const mappedOut =
      upperMarket === 'BTTS'
        ? cleanOut === 'GG' || cleanOut === 'YES'
          ? 'YES'
          : cleanOut === 'NG' || cleanOut === 'NO'
          ? 'NO'
          : cleanOut
        : upperMarket === '1X2' || upperMarket === 'MATCH_RESULT' || upperMarket === 'DRAW_NO_BET' || upperMarket === 'FIRST_HALF_1X2' || upperMarket === 'SECOND_HALF_1X2'
        ? cleanOut === 'HOME' || cleanOut === 'HOME WIN' || cleanOut === '1'
          ? '1'
          : cleanOut === 'DRAW' || cleanOut === 'X'
          ? 'X'
          : cleanOut === 'AWAY' || cleanOut === 'AWAY WIN' || cleanOut === '2'
          ? '2'
          : cleanOut
        : upperMarket === 'DOUBLE_CHANCE'
        ? cleanOut.replace(/[^A-Z0-9]/g, '')
        : cleanOut;
    const normSpec =
      upperMarket === 'HANDICAP' || upperMarket === 'ASIAN_HANDICAP' || upperMarket === 'EUROPEAN_HANDICAP'
        ? normalizeNumericLine(specifier, true)
        : normalizeNumericLine(specifier);
    return {
      canonical: upperMarket as CanonicalMarketType,
      outcome: mappedOut,
      specifier: normSpec,
    };
  }

  const translated = translateMarketToCanonical(
    String(marketLabel),
    String(outcomeLabel),
    specifier,
    homeTeam,
    awayTeam
  );
  if (translated) {
    return {
      canonical: translated.canonical_market,
      outcome: translated.outcome,
      specifier: translated.specifier,
    };
  }

  return {
    canonical: null,
    outcome: String(outcomeLabel).trim().toUpperCase(),
    specifier: normalizeSpecifier(specifier),
  };
}

function compareSpecifiers(a: string | null, b: string | null): boolean {
  if (a === null && b === null) return true;
  if (a === null || b === null) return false;
  const numStrA = normalizeNumericLine(a);
  const numStrB = normalizeNumericLine(b);
  if (numStrA !== null && numStrB !== null) {
    return Math.abs(Number(numStrA) - Number(numStrB)) < 0.0001;
  }
  return a.toUpperCase() === b.toUpperCase();
}

export interface EventMatchCandidate {
  event: TargetCatalogEvent;
  confidence: number;
  homeScore: number;
  awayScore: number;
}

export function resolveEventMatch(
  sourceHome: string,
  sourceAway: string,
  sourceKickoffMs: number | null,
  sourceLeague: string | undefined,
  catalog: TargetCatalogEvent[]
): { best: EventMatchCandidate | null; matched: boolean; hadCandidate: boolean } {
  const srcHomeNorm = normalizeTeamName(sourceHome);
  const srcAwayNorm = normalizeTeamName(sourceAway);

  let best: EventMatchCandidate | null = null;

  for (const event of catalog) {
    const parsedTarget = parseEventTeams(event.event_name, event.home_team, event.away_team);
    if (!parsedTarget.home || !parsedTarget.away) continue;

    const tgtHomeNorm = normalizeTeamName(parsedTarget.home);
    const tgtAwayNorm = normalizeTeamName(parsedTarget.away);

    // Strict squad isolation — NEVER cross-match main, reserve/II/B, youth, or women's teams
    if (srcHomeNorm.squad !== tgtHomeNorm.squad || srcAwayNorm.squad !== tgtAwayNorm.squad) {
      continue;
    }

    // Strict ±15-minute kickoff window whenever both timestamps are present
    const targetKickoffMs = parseKickoffTimestamp(
      event.kickoff ?? event.kickoff_time ?? event.start_time
    );
    let kickoffBonus = 0;
    if (sourceKickoffMs !== null && targetKickoffMs !== null) {
      const diffMs = Math.abs(sourceKickoffMs - targetKickoffMs);
      if (diffMs > KICKOFF_WINDOW_MS) {
        continue;
      }
      kickoffBonus = diffMs <= 5 * 60 * 1000 ? 0.02 : 0;
    }

    const homeScore = teamSimilarity(sourceHome, parsedTarget.home);
    const awayScore = teamSimilarity(sourceAway, parsedTarget.away);

    // Weak team similarity means a completely unrelated event
    if (homeScore < 0.4 && awayScore < 0.4) {
      continue;
    }

    let leagueBonus = 0;
    if (sourceLeague && event.league) {
      const ls = teamSimilarity(sourceLeague, event.league);
      if (ls >= 0.75) leagueBonus = 0.01;
    }

    const rawScore = homeScore * 0.5 + awayScore * 0.5;
    // Penalize imbalanced matches (e.g., home exact 1.0, away weak 0.4)
    const minSide = Math.min(homeScore, awayScore);
    const confidence = Number(
      Math.min(0.99, Math.max(0, rawScore * (minSide < 0.65 ? 0.85 : 1) + kickoffBonus + leagueBonus)).toFixed(2)
    );

    if (!best || confidence > best.confidence) {
      best = { event, confidence, homeScore, awayScore };
    }
  }

  if (!best) {
    return { best: null, matched: false, hadCandidate: false };
  }

  return {
    best,
    matched: best.confidence >= MATCH_CONFIDENCE_THRESHOLD,
    hadCandidate: best.confidence >= 0.45,
  };
}

export function translateSelections(input: TranslationInput): TranslationOutput {
  const sourceBookmaker = String(input.source_bookmaker || '').trim();
  const targetBookmaker = String(input.target_bookmaker || '').trim();
  const sourceSelections = Array.isArray(input.source_selections) ? input.source_selections : [];
  const targetCatalog = Array.isArray(input.target_catalog) ? input.target_catalog : [];

  const converted: TranslatedConvertedSelection[] = [];
  const skipped: TranslatedSkippedSelection[] = [];

  for (const sel of sourceSelections) {
    const { home, away, display } = parseEventTeams(
      sel.event ?? sel.match,
      sel.home_team ?? sel.homeTeam,
      sel.away_team ?? sel.awayTeam
    );
    const rawMarket = String(sel.market ?? sel.raw_market ?? sel.market_name ?? '').trim();
    const rawOutcome = String(sel.outcome ?? sel.raw_outcome ?? sel.pick ?? sel.selection ?? '').trim();
    const sourceMarketLabel = rawOutcome ? `${rawMarket} - ${rawOutcome}` : rawMarket || 'UNKNOWN';

    // Rule 3: Skip in-play/live source events immediately — never guess
    if (isLiveStatus(sel.status, sel.is_live)) {
      skipped.push({
        source_event: display,
        source_market: sourceMarketLabel,
        reason: 'LIVE_EVENT',
      });
      continue;
    }

    const sourceKickoffMs = parseKickoffTimestamp(
      sel.kickoff ?? sel.kickoff_time ?? sel.start_time
    );

    const resolution = resolveEventMatch(home, away, sourceKickoffMs, sel.league, targetCatalog);

    if (!resolution.best) {
      skipped.push({
        source_event: display,
        source_market: sourceMarketLabel,
        reason: 'NOT_FOUND',
      });
      continue;
    }

    if (!resolution.matched) {
      skipped.push({
        source_event: display,
        source_market: sourceMarketLabel,
        reason: resolution.hadCandidate ? 'LOW_CONFIDENCE' : 'NOT_FOUND',
      });
      continue;
    }

    const targetEvent = resolution.best.event;

    // Rule 3: Skip live target events even if matched
    if (isLiveStatus(targetEvent.status, targetEvent.is_live)) {
      skipped.push({
        source_event: display,
        source_market: sourceMarketLabel,
        reason: 'LIVE_EVENT',
      });
      continue;
    }

    // Rule 2: Translate source market into canonical schema
    const canonical = translateMarketToCanonical(
      rawMarket,
      rawOutcome,
      sel.specifier ?? sel.line ?? null,
      home,
      away
    );

    if (!canonical) {
      skipped.push({
        source_event: display,
        source_market: sourceMarketLabel,
        reason: 'MARKET_UNAVAILABLE',
      });
      continue;
    }

    // Match canonical market against exact market_id, outcome_id, and specifier in target_catalog
    const catalogMarkets = flattenCatalogMarkets(targetEvent);
    const matchedMarket = catalogMarkets.find(
      (cm) =>
        cm.canonical_market === canonical.canonical_market &&
        cm.outcome.toUpperCase() === canonical.outcome.toUpperCase() &&
        compareSpecifiers(cm.specifier, canonical.specifier)
    );

    if (!matchedMarket) {
      skipped.push({
        source_event: display,
        source_market: sourceMarketLabel,
        reason: 'MARKET_UNAVAILABLE',
      });
      continue;
    }

    const targetEventName =
      targetEvent.event_name?.trim() ||
      `${targetEvent.home_team ?? ''} vs ${targetEvent.away_team ?? ''}`.trim();

    const meta30 = resolveCanonicalMarket30(rawMarket, rawOutcome, sel.specifier ?? sel.line ?? null, home, away);

    converted.push({
      source_event: display,
      target_event_id: String(targetEvent.event_id),
      target_event_name: targetEventName,
      confidence_score: resolution.best.confidence,
      canonical_market: canonical.canonical_market,
      ...(meta30
        ? {
            canonical_market_key: meta30.canonicalKey,
            canonical_market_name: meta30.fullName,
            short_form: meta30.shortBadge,
          }
        : {}),
      target_market_id: matchedMarket.market_id,
      target_outcome_id: matchedMarket.outcome_id,
      specifier: matchedMarket.raw_specifier ?? matchedMarket.specifier ?? canonical.specifier ?? null,
      status: 'MATCHED',
    });
  }

  return {
    source_bookmaker: sourceBookmaker,
    target_bookmaker: targetBookmaker,
    summary: {
      total_input: sourceSelections.length,
      matched: converted.length,
      skipped: skipped.length,
    },
    converted_selections: converted,
    skipped_selections: skipped,
  };
}

export function selectionToRawSource(sel: Selection): RawSourceSelection {
  return {
    id: sel.id,
    event: `${sel.homeTeam} vs ${sel.awayTeam}`,
    home_team: sel.homeTeam,
    away_team: sel.awayTeam,
    league: sel.league,
    kickoff: sel.kickoff,
    market: sel.market,
    outcome: sel.pick,
    odds: sel.odds,
    status: 'PRE_MATCH',
    confidence: sel.confidence,
  };
}

export const SKIP_REASON_LABELS: Record<SkipReasonCode, string> = {
  NOT_FOUND: 'Event not found in target bookmaker catalog within ±15m window',
  LOW_CONFIDENCE: 'Entity match confidence below 85% safety threshold',
  LIVE_EVENT: 'Event is already live / in-play (pre-match only)',
  MARKET_UNAVAILABLE: 'Canonical market or outcome line unavailable on target bookmaker',
};

export interface DetailedConversionResult extends ConversionResult {
  translation: TranslationOutput;
}

export function convertSlipWithTranslator(
  sourceSlip: BookingSlip,
  sourceBookmaker: Bookmaker,
  targetBookmaker: Bookmaker,
  targetCatalog: TargetCatalogEvent[],
  durationMs = 180
): DetailedConversionResult {
  const sourceSelections = sourceSlip.selections.map(selectionToRawSource);
  const translation = translateSelections({
    source_bookmaker: sourceBookmaker.name,
    target_bookmaker: targetBookmaker.name,
    source_selections: sourceSelections,
    target_catalog: targetCatalog,
  });

  const seedBase = `${sourceSlip.code}:${sourceBookmaker.id}->${targetBookmaker.id}`;
  const targetCode = generateDeterministicCode(seedBase, targetBookmaker.codeLength);

  // Track cursor per source_event to map translated rows back onto UI Selection objects deterministically
  const matchedSelections: DetailedConversionResult['matchedSelections'] = [];
  const skippedSelections: DetailedConversionResult['skippedSelections'] = [];

  let matchedIdx = 0;
  let skippedIdx = 0;

  for (const sel of sourceSlip.selections) {
    const expectedEvent = `${sel.homeTeam} vs ${sel.awayTeam}`;
    const nextConverted = translation.converted_selections[matchedIdx];
    const nextSkipped = translation.skipped_selections[skippedIdx];

    if (nextConverted && nextConverted.source_event === expectedEvent) {
      matchedIdx += 1;
      const targetEvent = targetCatalog.find(
        (ev) => String(ev.event_id) === nextConverted.target_event_id
      );
      const flat = targetEvent ? flattenCatalogMarkets(targetEvent) : [];
      const foundMarket = flat.find(
        (m) =>
          m.market_id === nextConverted.target_market_id &&
          m.outcome_id === nextConverted.target_outcome_id &&
          compareSpecifiers(m.specifier, nextConverted.specifier)
      );

      const ratio = targetBookmaker.oddsMultiplier / Math.max(0.9, sourceBookmaker.oddsMultiplier);
      const targetOdds =
        typeof foundMarket?.odds === 'number' && foundMarket.odds >= 1.01
          ? roundOdds(foundMarket.odds)
          : roundOdds(Math.max(1.05, sel.odds * ratio));
      const deltaPercent = roundOdds(((targetOdds - sel.odds) / sel.odds) * 100);

      matchedSelections.push({
        selection: {
          ...sel,
          status: 'matched',
          confidence: Math.round(nextConverted.confidence_score * 100),
          matchId: nextConverted.target_event_id,
        },
        sourceOdds: roundOdds(sel.odds),
        targetOdds,
        deltaPercent,
        entityMatch: nextConverted,
      });
    } else if (nextSkipped && nextSkipped.source_event === expectedEvent) {
      skippedIdx += 1;
      skippedSelections.push({
        selection: { ...sel, status: 'skipped', reason: nextSkipped.reason },
        reason: `${nextSkipped.reason} — ${SKIP_REASON_LABELS[nextSkipped.reason]}`,
        reasonCode: nextSkipped.reason,
      });
    }
  }

  const sourceTotalOdds = calculateTotalOdds(sourceSlip.selections);
  const targetTotalOdds = calculateTotalOdds(
    matchedSelections.map((m) => ({ ...m.selection, odds: m.targetOdds }))
  );

  return {
    id: `conv-${Date.now()}-${matchedSelections.length}`,
    sourceCode: sourceSlip.code.toUpperCase(),
    sourceBookmakerId: sourceBookmaker.id,
    targetCode,
    targetBookmakerId: targetBookmaker.id,
    timestamp: new Date().toISOString(),
    durationMs,
    sourceTotalOdds,
    targetTotalOdds,
    matchedSelections,
    skippedSelections,
    translation,
  };
}
