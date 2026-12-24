import { BOOKMAKER_MAP, BOOKMAKERS, MATCH_POOL, resolveBookingSlip } from '../data/mockData.ts';
import { buildTargetCatalog } from '../data/targetCatalog.ts';
import type { Bookmaker, BookingSlip, Selection } from '../types.ts';
import {
  calculateImpliedProbability,
  calculateTotalOdds,
  canConvertRoute,
  classifyRiskLevel,
  generateDeterministicCode,
  hashString,
  mergeBookingCodes,
  roundOdds,
} from './betting.ts';
import {
  convertSlipWithTranslator,
  normalizeTeamName,
} from './schemaTranslator.ts';

export interface CountryInfo {
  country: string;
  code: string;
}

export const BOOKMAKER_COUNTRIES: Record<string, CountryInfo[]> = {
  sportybet: [
    { country: 'Nigeria', code: 'ng' },
    { country: 'Ghana', code: 'gh' },
    { country: 'Kenya', code: 'ke' },
    { country: 'Uganda', code: 'ug' },
    { country: 'Tanzania', code: 'tz' },
    { country: 'Zambia', code: 'zm' },
  ],
  bet9ja: [{ country: 'Nigeria', code: 'ng' }],
  msport: [
    { country: 'Nigeria', code: 'ng' },
    { country: 'Ghana', code: 'gh' },
    { country: 'Kenya', code: 'ke' },
  ],
  footballcom: [
    { country: 'Nigeria', code: 'ng' },
    { country: 'Ghana', code: 'gh' },
    { country: 'Kenya', code: 'ke' },
  ],
  bangbet: [
    { country: 'Nigeria', code: 'ng' },
    { country: 'Ghana', code: 'gh' },
    { country: 'Kenya', code: 'ke' },
    { country: 'Global', code: 'global' },
  ],
  betking: [
    { country: 'Nigeria', code: 'ng' },
    { country: 'Kenya', code: 'ke' },
  ],
  '1xbet': [
    { country: 'Nigeria', code: 'ng' },
    { country: 'Ghana', code: 'gh' },
    { country: 'Kenya', code: 'ke' },
    { country: 'Tanzania', code: 'tz' },
    { country: 'Uganda', code: 'ug' },
    { country: 'Cameroon', code: 'cm' },
    { country: 'Global', code: 'global' },
  ],
  '22bet': [
    { country: 'Nigeria', code: 'ng' },
    { country: 'Ghana', code: 'gh' },
    { country: 'Kenya', code: 'ke' },
    { country: 'Global', code: 'global' },
  ],
  paripesa: [
    { country: 'Nigeria', code: 'ng' },
    { country: 'Kenya', code: 'ke' },
    { country: 'Global', code: 'global' },
  ],
  betwinner: [
    { country: 'Nigeria', code: 'ng' },
    { country: 'Ghana', code: 'gh' },
    { country: 'Kenya', code: 'ke' },
    { country: 'Global', code: 'global' },
  ],
  helabet: [
    { country: 'Nigeria', code: 'ng' },
    { country: 'Kenya', code: 'ke' },
    { country: 'Global', code: 'global' },
  ],
  nairabet: [{ country: 'Nigeria', code: 'ng' }],
  betwgb: [{ country: 'Nigeria', code: 'ng' }],
  livescorebet: [
    { country: 'Nigeria', code: 'ng' },
    { country: 'Global', code: 'global' },
  ],
  bcgame: [{ country: 'Global', code: 'global' }],
  betpawa: [
    { country: 'Ghana', code: 'gh' },
    { country: 'Kenya', code: 'ke' },
    { country: 'Global', code: 'global' },
  ],
  betano: [
    { country: 'Nigeria', code: 'ng' },
    { country: 'Global', code: 'global' },
  ],
  gokabet: [
    { country: 'Nigeria', code: 'ng' },
    { country: 'Ghana', code: 'gh' },
  ],
  stake: [{ country: 'Global', code: 'global' }],
};

export const SHARE_URL_TEMPLATES: Record<string, (code: string, country: string) => string> = {
  sportybet: (code, c) => `https://www.sportybet.com/${c === 'global' ? 'ng' : c}/m/sport/football?shareCode=${code}`,
  bet9ja: (code) => `https://web.bet9ja.com/Sport/Default.aspx?bookBet=${code}`,
  msport: (code, c) => `https://www.msport.com/${c === 'global' ? 'ng' : c}/web/sports/Soccer?shareCode=${code}`,
  betking: (code, c) => `https://m.betking.com/en-${c === 'global' ? 'ng' : c}/sports/book-bet/${code}`,
  footballcom: (code, c) => `https://www.football.com/${c === 'global' ? 'ng' : c}/share/${code}`,
  bangbet: (code, c) => `https://www.bangbet.com/${c === 'global' ? 'ng' : c}/?booking=${code}`,
  '1xbet': (code) => `https://1xbet.ng/en/line/football?coupon=${code}`,
  '22bet': (code) => `https://22bet.ng/line/football?coupon=${code}`,
  paripesa: (code) => `https://paripesa.ng/en/line/football?coupon=${code}`,
  betwinner: (code) => `https://betwinner.ng/en/line/football?coupon=${code}`,
  helabet: (code) => `https://helabet.ng/en/line/football?coupon=${code}`,
  nairabet: (code) => `https://www.nairabet.com/?booking=${code}`,
  betwgb: (code) => `https://www.betwgb.com/?booking=${code}`,
  livescorebet: (code) => `https://www.livescorebet.com/ng/sports?shareCode=${code}`,
  bcgame: (code) => `https://bc.game/sports?shareCode=${code}`,
  betpawa: (code) => `https://www.betpawa.com/?booking=${code}`,
  betano: (code) => `https://www.betano.ng/?shareCode=${code}`,
};

export function sanitizeControlChars(raw: unknown, maxLen = 1000): string {
  if (typeof raw !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

export function normalizeBookmakerSlug(raw: unknown): string {
  const cleaned = sanitizeControlChars(raw, 40).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (cleaned === 'football') return 'footballcom';
  return cleaned;
}

export function normalizeCountryCode(raw: unknown): string {
  const cleaned = sanitizeControlChars(raw, 12).toLowerCase().replace(/[^a-z]/g, '');
  return cleaned || 'ng';
}

export function buildShareUrl(bookmakerId: string, code: string, country = 'ng'): string {
  const safeCode = encodeURIComponent(code.toUpperCase());
  const fn = SHARE_URL_TEMPLATES[bookmakerId];
  return fn ? fn(safeCode, country) : `https://swapmyslip.app/s/${bookmakerId}/${safeCode}`;
}

export interface UsageSnapshot {
  plan: string;
  mode: 'test' | 'live';
  daily_limit: number;
  daily_remaining: number;
  monthly_limit: number;
  monthly_remaining: number;
  per_minute_limit: number;
  minute_remaining: number;
  expires_at: string | null;
}

export function buildBookmakersDirectory() {
  return {
    message: 'success' as const,
    data: BOOKMAKERS.map((b, idx) => ({
      id: idx + 1,
      name: b.id,
      display_name: b.name,
      short_code: b.shortCode,
      source_only: Boolean(b.sourceOnly),
      code_length: b.codeLength,
      countries: BOOKMAKER_COUNTRIES[b.id] ?? [{ country: 'Global', code: 'global' }],
    })),
  };
}

export function buildRelayConvertPayload(
  codeRaw: unknown,
  fromRaw: unknown,
  toRaw: unknown,
  countryRaw: unknown,
  usage?: UsageSnapshot
) {
  const code = sanitizeControlChars(codeRaw, 50).toUpperCase();
  const fromId = normalizeBookmakerSlug(fromRaw);
  const toId = normalizeBookmakerSlug(toRaw);
  const country = normalizeCountryCode(countryRaw);

  if (code.length < 3) {
    return {
      ok: false as const,
      status: 422,
      body: {
        message: 'error',
        error: 'Booking code must be at least 3 characters.',
        error_code: 'validation_failed',
      },
    };
  }

  const route = canConvertRoute(fromId, toId, BOOKMAKERS);
  if (!route.valid) {
    return {
      ok: false as const,
      status: 422,
      body: {
        message: 'error',
        error: route.reason ?? 'Invalid conversion route.',
        error_code: 'invalid_route',
      },
    };
  }

  const sourceBookmaker = BOOKMAKER_MAP[fromId];
  const targetBookmaker = BOOKMAKER_MAP[toId];
  const slip = resolveBookingSlip(code, fromId);
  const catalog = buildTargetCatalog(targetBookmaker);
  const result = convertSlipWithTranslator(slip, sourceBookmaker, targetBookmaker, catalog, 120);

  return {
    ok: true as const,
    status: 200,
    result,
    body: {
      message: 'success',
      data: {
        shareCode: result.targetCode,
        shareURL: buildShareUrl(toId, result.targetCode, country),
        sourceCode: result.sourceCode,
        sourceBookmaker: fromId,
        targetBookmaker: toId,
        country,
        sourceTotalOdds: result.sourceTotalOdds,
        targetTotalOdds: result.targetTotalOdds,
        matchedCount: result.matchedSelections.length,
        skippedCount: result.skippedSelections.length,
        durationMs: result.durationMs,
        selections: result.matchedSelections.map((m) => ({
          id: m.selection.id,
          home: m.selection.homeTeam,
          away: m.selection.awayTeam,
          competition: m.selection.league,
          kickoff: m.selection.kickoff,
          market: m.selection.market,
          pick: m.selection.pick,
          sourceOdds: m.sourceOdds.toFixed(2),
          targetOdds: m.targetOdds.toFixed(2),
          deltaPercent: m.deltaPercent,
          canonicalMarket: m.entityMatch?.canonical_market ?? null,
          targetEventId: m.entityMatch?.target_event_id ?? null,
          targetMarketId: m.entityMatch?.target_market_id ?? null,
          targetOutcomeId: m.entityMatch?.target_outcome_id ?? null,
          specifier: m.entityMatch?.specifier ?? null,
          confidenceScore: m.entityMatch?.confidence_score ?? null,
        })),
        skipped: result.skippedSelections.map((s) => ({
          home: s.selection.homeTeam,
          away: s.selection.awayTeam,
          market: s.selection.market,
          pick: s.selection.pick,
          reason: s.reasonCode ?? 'MARKET_UNAVAILABLE',
          detail: s.reason,
        })),
        translation: result.translation,
      },
      ...(usage ? { usage } : {}),
    },
  };
}

export function buildRelayMergePayload(
  codesRaw: unknown,
  bookmakerRaw: unknown,
  countryRaw: unknown,
  usage?: UsageSnapshot
) {
  const country = normalizeCountryCode(countryRaw);
  let bookmaker: Bookmaker | undefined;

  if (typeof bookmakerRaw === 'number' && Number.isInteger(bookmakerRaw)) {
    bookmaker = BOOKMAKERS[bookmakerRaw - 1];
  } else {
    const slug = normalizeBookmakerSlug(bookmakerRaw);
    bookmaker = BOOKMAKER_MAP[slug];
  }

  if (!bookmaker || bookmaker.sourceOnly) {
    return {
      ok: false as const,
      status: 422,
      body: {
        message: 'error',
        error: 'Select a valid target bookmaker slug or numeric ID from GET /api/v1/bookmakers.',
        error_code: 'invalid_bookmaker',
      },
    };
  }

  if (!Array.isArray(codesRaw)) {
    return {
      ok: false as const,
      status: 422,
      body: {
        message: 'error',
        error: 'codes must be a JSON array containing 2 to 100 booking codes.',
        error_code: 'validation_failed',
      },
    };
  }

  const cleanedCodes = codesRaw
    .slice(0, 100)
    .map((c) => sanitizeControlChars(c, 50).toUpperCase())
    .filter((c) => c.length >= 3);

  if (cleanedCodes.length < 2) {
    return {
      ok: false as const,
      status: 422,
      body: {
        message: 'error',
        error: 'Provide at least 2 valid booking codes to merge.',
        error_code: 'validation_failed',
      },
    };
  }

  const slips = cleanedCodes.map((code) => resolveBookingSlip(code, bookmaker!.id));
  const merged = mergeBookingCodes(slips, bookmaker);
  const maxSelections = 40;
  const capped = merged.uniqueSelections.slice(0, maxSelections);

  return {
    ok: true as const,
    status: 200,
    merged: { ...merged, uniqueSelections: capped, totalOdds: calculateTotalOdds(capped) },
    body: {
      message: 'success',
      data: {
        shareCode: merged.mergedCode,
        shareURL: buildShareUrl(bookmaker.id, merged.mergedCode, country),
        bookmaker: bookmaker.id,
        country,
        codesUsed: cleanedCodes.length,
        inputCodes: cleanedCodes,
        maxSelections,
        totalOdds: calculateTotalOdds(capped),
        selections: capped.map((s) => ({
          id: s.id,
          matchId: s.matchId,
          home: s.homeTeam,
          away: s.awayTeam,
          competition: s.league,
          kickoff: s.kickoff,
          market: s.market,
          pick: s.pick,
          odds: s.odds,
          confidence: s.confidence,
        })),
        removedDuplicates: merged.removedDuplicates.map((s) => ({
          id: s.id,
          home: s.homeTeam,
          away: s.awayTeam,
          market: s.market,
          pick: s.pick,
          reason: s.reason ?? 'Duplicate selection removed',
        })),
      },
      ...(usage ? { usage } : {}),
    },
  };
}

export function buildLoadCodePayload(
  bookmakerRaw: unknown,
  codeRaw: unknown,
  countryRaw: unknown,
  usage?: UsageSnapshot
) {
  const bookmakerId = normalizeBookmakerSlug(bookmakerRaw);
  const code = sanitizeControlChars(codeRaw, 50).toUpperCase();
  const country = normalizeCountryCode(countryRaw);
  const bookmaker = BOOKMAKER_MAP[bookmakerId];

  if (!bookmaker) {
    return {
      ok: false as const,
      status: 422,
      body: {
        message: 'error',
        error: `Unknown bookmaker. Supported values include: ${BOOKMAKERS.map((b) => b.id).join(', ')}`,
        error_code: 'invalid_bookmaker',
      },
    };
  }

  if (code.length < 3) {
    return {
      ok: false as const,
      status: 422,
      body: {
        message: 'error',
        error: 'Booking code must be at least 3 characters.',
        error_code: 'validation_failed',
      },
    };
  }

  const slip = resolveBookingSlip(code, bookmakerId);
  const totalOdds = calculateTotalOdds(slip.selections);
  const avgConfidence = slip.selections.length
    ? Math.round(slip.selections.reduce((sum, s) => sum + s.confidence, 0) / slip.selections.length)
    : 0;

  return {
    ok: true as const,
    status: 200,
    slip,
    body: {
      message: 'success',
      data: {
        bookmaker: bookmakerId,
        country,
        code,
        count: slip.selections.length,
        totalOdds,
        impliedProbability: calculateImpliedProbability(totalOdds),
        riskLevel: classifyRiskLevel(totalOdds, slip.selections.length),
        avgConfidence,
        selections: slip.selections.map((s) => ({
          id: s.id,
          matchId: s.matchId,
          home: s.homeTeam,
          away: s.awayTeam,
          competition: s.league,
          market: s.market,
          pick: s.pick,
          odds: s.odds.toFixed(2),
          confidence: s.confidence,
          start_time: s.kickoff,
        })),
        skipped: [],
      },
      ...(usage ? { usage } : {}),
    },
  };
}

function normalizedFixtureKey(sel: Selection): string {
  const h = normalizeTeamName(sel.homeTeam);
  const a = normalizeTeamName(sel.awayTeam);
  return `${h.squad}:${h.normalized}__${a.squad}:${a.normalized}`;
}

export function buildCompareCodesPayload(
  sideARaw: { bookmaker?: unknown; code?: unknown; country?: unknown } | undefined,
  sideBRaw: { bookmaker?: unknown; code?: unknown; country?: unknown } | undefined,
  usage?: UsageSnapshot
) {
  const aBookie = normalizeBookmakerSlug(sideARaw?.bookmaker);
  const aCode = sanitizeControlChars(sideARaw?.code, 50).toUpperCase();
  const aCountry = normalizeCountryCode(sideARaw?.country);
  const bBookie = normalizeBookmakerSlug(sideBRaw?.bookmaker);
  const bCode = sanitizeControlChars(sideBRaw?.code, 50).toUpperCase();
  const bCountry = normalizeCountryCode(sideBRaw?.country);

  if (!BOOKMAKER_MAP[aBookie] || !BOOKMAKER_MAP[bBookie]) {
    return {
      ok: false as const,
      status: 422,
      body: {
        message: 'error',
        error: 'Both a.bookmaker and b.bookmaker must be supported bookmaker slugs.',
        error_code: 'invalid_bookmaker',
      },
    };
  }
  if (aCode.length < 3 || bCode.length < 3) {
    return {
      ok: false as const,
      status: 422,
      body: {
        message: 'error',
        error: 'Both a.code and b.code must be at least 3 characters.',
        error_code: 'validation_failed',
      },
    };
  }

  const slipA: BookingSlip = resolveBookingSlip(aCode, aBookie);
  const slipB: BookingSlip = resolveBookingSlip(bCode, bBookie);

  // Align fixtures by strictly normalized team names + squad isolation (just like BetRelay /code/compare)
  const mapA = new Map<string, Selection>();
  const mapB = new Map<string, Selection>();
  for (const s of slipA.selections) mapA.set(normalizedFixtureKey(s), s);
  for (const s of slipB.selections) mapB.set(normalizedFixtureKey(s), s);

  const common: Array<{
    matchId: string;
    home: string;
    away: string;
    competition: string;
    a: { market: string; pick: string; odds: string };
    b: { market: string; pick: string; odds: string };
    same_market: boolean;
    same_pick: boolean;
    same_odds: boolean;
    odds_diff: number;
  }> = [];
  const onlyA: Selection[] = [];
  const onlyB: Selection[] = [];

  for (const [key, sA] of mapA.entries()) {
    const sB = mapB.get(key);
    if (sB) {
      const sameMarket = sA.market.toLowerCase() === sB.market.toLowerCase();
      const samePick = sameMarket && sA.pick.toLowerCase() === sB.pick.toLowerCase();
      const diff = roundOdds(sB.odds - sA.odds);
      common.push({
        matchId: sA.matchId,
        home: sA.homeTeam,
        away: sA.awayTeam,
        competition: sA.league,
        a: { market: sA.market, pick: sA.pick, odds: sA.odds.toFixed(2) },
        b: { market: sB.market, pick: sB.pick, odds: sB.odds.toFixed(2) },
        same_market: sameMarket,
        same_pick: samePick,
        same_odds: Math.abs(diff) < 0.001,
        odds_diff: diff,
      });
    } else {
      onlyA.push(sA);
    }
  }
  for (const [key, sB] of mapB.entries()) {
    if (!mapA.has(key)) onlyB.push(sB);
  }

  const totalA = calculateTotalOdds(slipA.selections);
  const totalB = calculateTotalOdds(slipB.selections);

  return {
    ok: true as const,
    status: 200,
    body: {
      message: 'success',
      data: {
        a: { bookmaker: aBookie, country: aCountry, code: aCode, count: slipA.selections.length, totalOdds: totalA, riskLevel: classifyRiskLevel(totalA, slipA.selections.length) },
        b: { bookmaker: bBookie, country: bCountry, code: bCode, count: slipB.selections.length, totalOdds: totalB, riskLevel: classifyRiskLevel(totalB, slipB.selections.length) },
        summary: {
          common: common.length,
          only_a: onlyA.length,
          only_b: onlyB.length,
        },
        oddsDiff: roundOdds(totalB - totalA),
        common,
        only_a: onlyA,
        only_b: onlyB,
      },
      ...(usage ? { usage } : {}),
    },
  };
}

export function buildOcrRelayPayload(
  targetRaw: unknown,
  countryRaw: unknown,
  fileNameRaw: unknown,
  extractedSelections: Selection[],
  usage?: UsageSnapshot
) {
  const targetId = normalizeBookmakerSlug(targetRaw || 'sportybet');
  const country = normalizeCountryCode(countryRaw);
  const fileName = sanitizeControlChars(fileNameRaw || 'betslip.jpg', 120);
  const target = BOOKMAKER_MAP[targetId];

  if (!target || target.sourceOnly) {
    return {
      ok: false as const,
      status: 422,
      body: {
        message: 'error',
        error: 'Target bookmaker cannot receive OCR booking codes.',
        error_code: 'invalid_bookmaker',
      },
    };
  }

  const shareCode = fileName.includes('sample')
    ? 'OCR864'
    : generateDeterministicCode(`ocr:${targetId}:${fileName}`, target.codeLength);
  const totalOdds = calculateTotalOdds(extractedSelections);

  return {
    ok: true as const,
    status: 200,
    body: {
      message: 'success',
      data: {
        id: `ocr_${hashString(`${targetId}:${fileName}:${Date.now()}`).toString(16)}`,
        status: 'extracted',
        shareCode,
        shareURL: buildShareUrl(targetId, shareCode, country),
        targetBookmaker: targetId,
        country,
        sourceFile: fileName,
        confidence: 97.4,
        selectionsExtracted: extractedSelections.length,
        totalOdds,
        selections: extractedSelections.map((s) => ({
          id: s.id,
          matchId: s.matchId,
          home: s.homeTeam,
          away: s.awayTeam,
          competition: s.league,
          market: s.market,
          pick: s.pick,
          odds: s.odds,
          confidence: s.confidence,
          kickoff: s.kickoff,
        })),
      },
      ...(usage ? { usage } : {}),
    },
  };
}

export interface LiveOddsSnapshotMarket {
  market_id: string;
  name: string;
  outcomes: Array<{
    id: number;
    name: string;
    odds: Record<string, number>;
    best_bookie: string;
    best_odds: number;
    changes: Record<string, { prev: number; current: number; delta: number; direction: 'up' | 'down' }>;
  }>;
}

export interface LiveOddsMarketAnalysis {
  market_id: string;
  market_name: string;
  outcomes_count: number;
  arb_index: number;
  margin_pct: number;
  roi_pct: number;
  is_arb: boolean;
  best_odds: Array<{
    outcome: string;
    odds: number;
    bookie: string;
    all_odds: Record<string, number>;
  }>;
}

const COMPARE_BOOKIES = ['sportybet', 'bet9ja', 'msport', 'footballcom', 'betking', '1xbet', '22bet', 'paripesa'];

const MARKET_TEMPLATES: Array<{
  market_id: string;
  name: string;
  outcomes: Array<{ id: number; name: string; baseOdds: number }>;
}> = [
  { market_id: '1', name: '1X2', outcomes: [{ id: 1, name: 'Home', baseOdds: 1.74 }, { id: 2, name: 'Draw', baseOdds: 3.85 }, { id: 3, name: 'Away', baseOdds: 4.95 }] },
  { market_id: '18', name: 'Over/Under 2.5', outcomes: [{ id: 12, name: 'Over 2.5', baseOdds: 1.82 }, { id: 13, name: 'Under 2.5', baseOdds: 2.04 }] },
  { market_id: '29', name: 'Both Teams Score', outcomes: [{ id: 74, name: 'Yes', baseOdds: 1.78 }, { id: 76, name: 'No', baseOdds: 2.08 }] },
  { market_id: '10', name: 'Double Chance', outcomes: [{ id: 9, name: '1X', baseOdds: 1.24 }, { id: 10, name: '12', baseOdds: 1.29 }, { id: 11, name: 'X2', baseOdds: 2.15 }] },
  { market_id: '19', name: 'Home Team Total 1.5', outcomes: [{ id: 12, name: 'Over 1.5', baseOdds: 1.76 }, { id: 13, name: 'Under 1.5', baseOdds: 2.05 }] },
  { market_id: '20', name: 'Away Team Total 1.5', outcomes: [{ id: 12, name: 'Over 1.5', baseOdds: 3.15 }, { id: 13, name: 'Under 1.5', baseOdds: 1.34 }] },
  { market_id: '60', name: '1st Half 1X2', outcomes: [{ id: 1, name: 'Home', baseOdds: 2.34 }, { id: 2, name: 'Draw', baseOdds: 2.22 }, { id: 3, name: 'Away', baseOdds: 5.10 }] },
  { market_id: '68', name: '1st Half Over/Under 2.5', outcomes: [{ id: 12, name: 'Over 2.5', baseOdds: 6.20 }, { id: 13, name: 'Under 2.5', baseOdds: 1.11 }] },
];

export function buildLiveOddsSnapshot(
  homeRaw: string,
  awayRaw: string,
  competitionRaw?: string,
  prevSnapshot?: Map<string, number>,
  tickSeq = 0,
  usage?: UsageSnapshot
) {
  const home = sanitizeControlChars(homeRaw, 80);
  const away = sanitizeControlChars(awayRaw, 80);
  const competition = sanitizeControlChars(competitionRaw || '', 80);

  if (!home || !away) {
    return {
      ok: false as const,
      status: 422,
      body: {
        message: 'error',
        error: 'Both home and away query parameters are required.',
        error_code: 'validation_failed',
      },
    };
  }

  // Match fixture metadata from pool if present
  const matchedPool = MATCH_POOL.find((m) => {
    const nh = normalizeTeamName(m.homeTeam).normalized;
    const na = normalizeTeamName(m.awayTeam).normalized;
    return nh === normalizeTeamName(home).normalized && na === normalizeTeamName(away).normalized;
  });

  const eventId = matchedPool
    ? `sr:match:${hashString(matchedPool.matchId) % 90000000 + 10000000}`
    : `sr:match:${hashString(`${home}:${away}`) % 90000000 + 10000000}`;

  const nextSnapshot = new Map<string, number>();
  let anyChanged = false;
  const markets: LiveOddsSnapshotMarket[] = [];
  const marketAnalysis: LiveOddsMarketAnalysis[] = [];

  for (const mkt of MARKET_TEMPLATES) {
    const outcomes: LiveOddsSnapshotMarket['outcomes'] = [];
    const analysisBestOdds: LiveOddsMarketAnalysis['best_odds'] = [];

    for (const out of mkt.outcomes) {
      const odds: Record<string, number> = {};
      const changes: LiveOddsSnapshotMarket['outcomes'][number]['changes'] = {};
      let bestBookie = COMPARE_BOOKIES[0];
      let bestOdds = 0;

      for (const bk of COMPARE_BOOKIES) {
        const bkMeta = BOOKMAKER_MAP[bk];
        const baseSeed = hashString(`${home}:${away}:${mkt.market_id}:${out.id}:${bk}`);
        const baseVariance = ((baseSeed % 11) - 5) / 100; // -5%..+5%
        // Deterministic subtle live movement per tick
        const tickDrift =
          tickSeq > 0 && ((baseSeed + tickSeq) % 4 === 0)
            ? (((hashString(`${tickSeq}:${bk}:${mkt.market_id}:${out.id}`) % 7) - 3) * 0.01)
            : 0;
        const val = roundOdds(
          Math.max(1.04, out.baseOdds * (bkMeta?.oddsMultiplier ?? 1) * (1 + baseVariance) + tickDrift)
        );
        odds[bk] = val;

        const key = `${mkt.market_id}:${out.id}:${bk}`;
        nextSnapshot.set(key, val);

        if (prevSnapshot && prevSnapshot.has(key)) {
          const prevVal = prevSnapshot.get(key)!;
          if (Math.abs(val - prevVal) >= 0.005) {
            anyChanged = true;
            changes[bk] = {
              prev: prevVal,
              current: val,
              delta: roundOdds(val - prevVal),
              direction: val > prevVal ? 'up' : 'down',
            };
          }
        }

        if (val > bestOdds) {
          bestOdds = val;
          bestBookie = bk;
        }
      }

      outcomes.push({
        id: out.id,
        name: out.name,
        odds,
        best_bookie: bestBookie,
        best_odds: bestOdds,
        changes,
      });

      analysisBestOdds.push({
        outcome: out.name,
        odds: bestOdds,
        bookie: bestBookie,
        all_odds: odds,
      });
    }

    markets.push({ market_id: mkt.market_id, name: mkt.name, outcomes });

    const arbIndex = Number(
      analysisBestOdds.reduce((sum, o) => sum + 1 / Math.max(1.01, o.odds), 0).toFixed(6)
    );
    const marginPct = Number(((arbIndex - 1) * 100).toFixed(4));
    const isArb = arbIndex < 1.0;

    marketAnalysis.push({
      market_id: mkt.market_id,
      market_name: mkt.name,
      outcomes_count: analysisBestOdds.length,
      arb_index: arbIndex,
      margin_pct: marginPct,
      roi_pct: isArb ? Number((((1 / arbIndex) - 1) * 100).toFixed(2)) : 0,
      is_arb: isArb,
      best_odds: analysisBestOdds,
    });
  }

  marketAnalysis.sort((a, b) => a.arb_index - b.arb_index);
  const arbMarkets = marketAnalysis.filter((m) => m.is_arb);
  const closest = marketAnalysis[0];

  return {
    ok: true as const,
    status: 200,
    snapshotMap: nextSnapshot,
    body: {
      message: 'success',
      data: {
        match: {
          home: matchedPool?.homeTeam ?? home,
          away: matchedPool?.awayTeam ?? away,
          competition: matchedPool?.league ?? (competition || 'Football'),
          kickoff: matchedPool?.kickoff ?? 'Today, 19:00',
          kickoff_utc: '2026-12-26T19:00:00Z',
          event_id: eventId,
        },
        bookmakers: COMPARE_BOOKIES,
        bookmaker_access: 'full',
        markets,
        cached_at: new Date().toISOString(),
        tick: tickSeq,
        changed: anyChanged,
        arb_summary: {
          exists: arbMarkets.length > 0,
          best_profit_pct: arbMarkets.length > 0 ? arbMarkets[0].roi_pct : 0,
          count: arbMarkets.length,
          closest_to_arb: {
            market_id: closest.market_id,
            market_name: closest.market_name,
            arb_index: closest.arb_index,
            margin_pct: closest.margin_pct,
          },
        },
        market_analysis: marketAnalysis,
      },
      ...(usage ? { usage } : {}),
    },
  };
}
