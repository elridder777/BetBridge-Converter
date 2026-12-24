import type {
  DailyLivescoreResponse,
  LivescoreBookmakerOddsRow,
  LivescoreDateOption,
  LivescoreEvent,
  LivescoreEventType,
  LivescoreFixtureDetail,
  LivescoreH2HMatch,
  LivescoreLeagueSummary,
  LivescoreLineupPlayer,
  LivescoreLineups,
  LivescoreMatchEvent,
  LivescoreStandingRow,
  LivescoreStatItem,
  LivescoreStatus,
} from '../types.ts';

export interface SportMonksConfig {
  token: string;
  baseUrl: string;
  timezone: string;
  maxPages: number;
  perPage: number;
}

const DEFAULT_BASE_URL = 'https://api.sportmonks.com/v3/football';

const LEAGUE_PRIORITY: Record<string, number> = {
  'uefa champions league': 1,
  'champions league': 1,
  'uefa europa league': 2,
  'europa league': 2,
  'premier league': 3,
  'la liga': 4,
  'laliga': 4,
  'serie a': 5,
  'bundesliga': 6,
  'ligue 1': 7,
  'npfl': 8,
  'npfl (nigeria)': 8,
  'caf champions league': 9,
  'championship': 10,
  'eredivisie': 11,
  'primeira liga': 12,
  'gpl': 13,
  'gpl (ghana)': 13,
  'kpl': 14,
  'kpl (kenya)': 14,
  'brasileiro serie a': 15,
  'mls': 16,
};

export function getSportMonksConfig(env: NodeJS.ProcessEnv = process.env): SportMonksConfig {
  const token = (env.SPORTMONKS_API_TOKEN || '').trim();
  const rawBase = (env.SPORTMONKS_BASE_URL || DEFAULT_BASE_URL).trim().replace(/\/+$/, '');
  // Restrict base URL to SportMonks HTTPS host unless explicitly pointing to valid https api.sportmonks.com
  let baseUrl = DEFAULT_BASE_URL;
  try {
    const parsed = new URL(rawBase);
    if (parsed.protocol === 'https:' && parsed.hostname.endsWith('sportmonks.com')) {
      baseUrl = parsed.toString().replace(/\/+$/, '');
    }
  } catch {
    baseUrl = DEFAULT_BASE_URL;
  }
  const timezone = (env.SPORTMONKS_TIMEZONE || 'UTC').trim() || 'UTC';
  return {
    token,
    baseUrl,
    timezone,
    maxPages: 15,
    perPage: 100,
  };
}

export function sanitizeHttpsUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isValidIsoDate(raw: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
  const parsed = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === raw;
}

export function isValidNumericId(raw: string | number | null | undefined): boolean {
  if (raw === null || raw === undefined) return false;
  return /^\d{1,12}$/.test(String(raw));
}

export function resolveIsoDate(raw?: string | null, baseNow: Date = new Date()): string {
  const todayUtc = new Date(Date.UTC(baseNow.getUTCFullYear(), baseNow.getUTCMonth(), baseNow.getUTCDate()));
  const norm = (raw || 'today').trim().toLowerCase();
  if (norm === 'yesterday' || norm === '-1') {
    todayUtc.setUTCDate(todayUtc.getUTCDate() - 1);
    return todayUtc.toISOString().slice(0, 10);
  }
  if (norm === 'tomorrow' || norm === '+1' || norm === '1') {
    todayUtc.setUTCDate(todayUtc.getUTCDate() + 1);
    return todayUtc.toISOString().slice(0, 10);
  }
  if (isValidIsoDate(norm)) {
    return norm;
  }
  return todayUtc.toISOString().slice(0, 10);
}

export function buildAvailableDates(baseNow: Date = new Date()): LivescoreDateOption[] {
  const todayUtc = new Date(Date.UTC(baseNow.getUTCFullYear(), baseNow.getUTCMonth(), baseNow.getUTCDate()));
  const options: LivescoreDateOption[] = [];
  for (let delta = -3; delta <= 3; delta++) {
    const d = new Date(todayUtc.getTime());
    d.setUTCDate(d.getUTCDate() + delta);
    const dateIso = d.toISOString().slice(0, 10);
    const shortDay = d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
    const displayDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    const label = delta === -1 ? 'Yesterday' : delta === 0 ? 'Today' : delta === 1 ? 'Tomorrow' : shortDay;
    options.push({
      dateIso,
      shortDay,
      displayDate,
      label,
      isToday: delta === 0,
    });
  }
  return options;
}

export function getLeaguePriority(leagueName: string): number {
  const lower = leagueName.toLowerCase().trim();
  if (LEAGUE_PRIORITY[lower] !== undefined) return LEAGUE_PRIORITY[lower];
  for (const [key, priority] of Object.entries(LEAGUE_PRIORITY)) {
    if (lower.includes(key)) return priority;
  }
  return 50;
}

export function mapSportMonksState(
  stateId?: number | null,
  stateObj?: { developer_name?: string | null; short_name?: string | null; state?: string | null } | null
): { status: LivescoreStatus; code: string } {
  const dev = (stateObj?.developer_name || stateObj?.state || '').toUpperCase().trim();
  const short = (stateObj?.short_name || '').toUpperCase().trim();

  if (dev === 'HT' || short === 'HT' || stateId === 3) {
    return { status: 'HT', code: 'HT' };
  }
  if (
    dev.startsWith('INPLAY') ||
    dev === 'EXTRA_TIME_BREAK' ||
    dev === 'PEN_BREAK' ||
    short === 'LIVE' ||
    short === '1H' ||
    short === '2H' ||
    short === 'ET' ||
    short === 'PEN' ||
    stateId === 2 ||
    stateId === 4 ||
    stateId === 6 ||
    stateId === 9 ||
    stateId === 21 ||
    stateId === 22 ||
    stateId === 23 ||
    stateId === 25
  ) {
    return { status: 'LIVE', code: short || dev || 'LIVE' };
  }
  if (
    dev === 'FT' ||
    dev === 'AET' ||
    dev === 'FT_PEN' ||
    dev === 'AWARDED' ||
    dev === 'WO' ||
    short === 'FT' ||
    short === 'AET' ||
    short === 'PEN' ||
    stateId === 5 ||
    stateId === 7 ||
    stateId === 8 ||
    stateId === 17
  ) {
    return { status: 'FT', code: short || dev || 'FT' };
  }
  if (
    dev === 'POSTPONED' ||
    dev === 'DELAYED' ||
    dev === 'SUSPENDED' ||
    dev === 'INTERRUPTED' ||
    short === 'POSTP' ||
    short === 'SUSP' ||
    stateId === 10 ||
    stateId === 14 ||
    stateId === 15 ||
    stateId === 26
  ) {
    return { status: 'POSTPONED', code: short || 'POSTP' };
  }
  if (
    dev === 'CANCELLED' ||
    dev === 'ABANDONED' ||
    dev === 'DELETED' ||
    short === 'CANCL' ||
    short === 'ABAN' ||
    stateId === 11 ||
    stateId === 12 ||
    stateId === 13 ||
    stateId === 16
  ) {
    return { status: 'CANCELLED', code: short || 'CANCL' };
  }
  return { status: 'SCHEDULED', code: short || 'NS' };
}

function mapEventType(typeId?: number | null, typeObj?: { developer_name?: string | null; code?: string | null; name?: string | null } | null): LivescoreEventType | null {
  const code = (typeObj?.developer_name || typeObj?.code || typeObj?.name || '').toUpperCase().replace(/[^A-Z0-9_]/g, '_');
  if (typeId === 14 || code === 'GOAL') return 'GOAL';
  if (typeId === 15 || code === 'OWNGOAL' || code === 'OWN_GOAL') return 'OWN_GOAL';
  if (typeId === 16 || code === 'PENALTY') return 'PENALTY';
  if (typeId === 17 || code === 'MISSED_PENALTY') return 'MISSED_PENALTY';
  if (typeId === 18 || code === 'SUBSTITUTION') return 'SUBSTITUTION';
  if (typeId === 19 || code === 'YELLOWCARD' || code === 'YELLOW_CARD') return 'YELLOW';
  if (typeId === 20 || code === 'REDCARD' || code === 'RED_CARD') return 'RED';
  if (typeId === 21 || code === 'YELLOWREDCARD' || code === 'YELLOW_RED_CARD') return 'YELLOW_RED';
  if (typeId === 10 || code.includes('VAR')) return 'VAR';
  return null;
}

const STAT_META: Record<number, { type: string; label: string; isPercent?: boolean }> = {
  45: { type: 'possession', label: 'Ball Possession', isPercent: true },
  5304: { type: 'xg', label: 'Expected Goals (xG)' },
  42: { type: 'shots_total', label: 'Total Shots' },
  86: { type: 'shots_on_target', label: 'Shots on Target' },
  41: { type: 'shots_off_target', label: 'Shots off Target' },
  580: { type: 'big_chances', label: 'Big Chances' },
  34: { type: 'corners', label: 'Corners' },
  56: { type: 'fouls', label: 'Fouls' },
  51: { type: 'offsides', label: 'Offsides' },
  84: { type: 'yellow_cards', label: 'Yellow Cards' },
  83: { type: 'red_cards', label: 'Red Cards' },
  80: { type: 'passes', label: 'Total Passes' },
  81: { type: 'accurate_passes', label: 'Accurate Passes' },
  43: { type: 'attacks', label: 'Attacks' },
  44: { type: 'dangerous_attacks', label: 'Dangerous Attacks' },
  57: { type: 'saves', label: 'Goalkeeper Saves' },
};

const STAT_ORDER = [
  'possession',
  'xg',
  'shots_total',
  'shots_on_target',
  'shots_off_target',
  'big_chances',
  'corners',
  'fouls',
  'offsides',
  'yellow_cards',
  'red_cards',
  'saves',
  'passes',
  'accurate_passes',
  'attacks',
  'dangerous_attacks',
];

function formatKickoffUtc(startingAt?: string | null): string {
  if (!startingAt) return '--:--';
  const isoCandidate = startingAt.includes('T') ? startingAt : `${startingAt.replace(' ', 'T')}Z`;
  const parsed = new Date(isoCandidate);
  if (Number.isNaN(parsed.getTime())) {
    const match = startingAt.match(/(\d{2}:\d{2})/);
    return match ? match[1] : '--:--';
  }
  return parsed.toISOString().slice(11, 16);
}

function extractParticipants(raw: Record<string, any>): {
  home: { id: number | string | null; name: string; short: string | null; logo: string | null };
  away: { id: number | string | null; name: string; short: string | null; logo: string | null };
} {
  const participants: any[] = Array.isArray(raw.participants) ? raw.participants : [];
  let homeObj = participants.find((p) => String(p?.meta?.location || '').toLowerCase() === 'home');
  let awayObj = participants.find((p) => String(p?.meta?.location || '').toLowerCase() === 'away');
  if (!homeObj && participants.length >= 1) homeObj = participants[0];
  if (!awayObj && participants.length >= 2) awayObj = participants[1];

  const fallbackName = typeof raw.name === 'string' ? raw.name.split(/\s+vs\.?\s+|\s+-\s+/i) : [];

  return {
    home: {
      id: homeObj?.id ?? null,
      name: String(homeObj?.name || fallbackName[0] || 'Home Team').trim(),
      short: homeObj?.short_code ? String(homeObj.short_code) : null,
      logo: sanitizeHttpsUrl(homeObj?.image_path),
    },
    away: {
      id: awayObj?.id ?? null,
      name: String(awayObj?.name || fallbackName[1] || 'Away Team').trim(),
      short: awayObj?.short_code ? String(awayObj.short_code) : null,
      logo: sanitizeHttpsUrl(awayObj?.image_path),
    },
  };
}

function extractScores(
  raw: Record<string, any>,
  homeId: number | string | null,
  awayId: number | string | null,
  status: LivescoreStatus
): {
  homeScore: number | null;
  awayScore: number | null;
  htHome: number | null;
  htAway: number | null;
  penHome: number | null;
  penAway: number | null;
} {
  const scores: any[] = Array.isArray(raw.scores) ? raw.scores : [];
  let homeScore: number | null = null;
  let awayScore: number | null = null;
  let htHome: number | null = null;
  let htAway: number | null = null;
  let penHome: number | null = null;
  let penAway: number | null = null;

  for (const s of scores) {
    const desc = String(s?.description || '').toUpperCase();
    const goals = typeof s?.score?.goals === 'number' ? s.score.goals : null;
    if (goals === null) continue;
    const partLoc = String(s?.score?.participant || '').toLowerCase();
    const pid = s?.participant_id;
    const isHome = partLoc === 'home' || (homeId !== null && String(pid) === String(homeId));
    const isAway = partLoc === 'away' || (awayId !== null && String(pid) === String(awayId));

    if (desc === 'CURRENT') {
      if (isHome) homeScore = goals;
      if (isAway) awayScore = goals;
    } else if (desc === '1ST_HALF') {
      if (isHome) htHome = goals;
      if (isAway) htAway = goals;
    } else if (desc === 'PENALTIES') {
      if (isHome) penHome = goals;
      if (isAway) penAway = goals;
    } else if (desc === '2ND_HALF' && homeScore === null && awayScore === null) {
      if (isHome) homeScore = goals;
      if (isAway) awayScore = goals;
    }
  }

  if (status === 'SCHEDULED' || status === 'POSTPONED' || status === 'CANCELLED') {
    homeScore = null;
    awayScore = null;
    htHome = null;
    htAway = null;
  }

  return { homeScore, awayScore, htHome, htAway, penHome, penAway };
}

function extractCurrentMinute(raw: Record<string, any>, status: LivescoreStatus): { minute: number | null; extraMinute: number | null } {
  if (status === 'HT') return { minute: 45, extraMinute: null };
  if (status !== 'LIVE') return { minute: null, extraMinute: null };

  const periods: any[] = Array.isArray(raw.periods) ? raw.periods : [];
  const ticking = periods.find((p) => p?.ticking === true) || periods[periods.length - 1];
  if (ticking && typeof ticking.minutes === 'number') {
    return {
      minute: ticking.minutes,
      extraMinute: typeof ticking.seconds === 'number' && ticking.time_added ? Number(ticking.time_added) : null,
    };
  }
  if (typeof raw.minute === 'number') {
    return { minute: raw.minute, extraMinute: null };
  }
  return { minute: 1, extraMinute: null };
}

function extractEvents(
  raw: Record<string, any>,
  homeId: number | string | null,
  awayId: number | string | null
): { events: LivescoreMatchEvent[]; homeRedCards: number; awayRedCards: number } {
  const rawEvents: any[] = Array.isArray(raw.events) ? raw.events : [];
  const events: LivescoreMatchEvent[] = [];
  let homeRedCards = 0;
  let awayRedCards = 0;

  for (const ev of rawEvents) {
    const type = mapEventType(ev?.type_id, ev?.type);
    if (!type) continue;
    const isHome = homeId !== null && String(ev?.participant_id) === String(homeId);
    const isAway = awayId !== null && String(ev?.participant_id) === String(awayId);
    const team: 'home' | 'away' = isAway && !isHome ? 'away' : 'home';
    const minute = typeof ev?.minute === 'number' ? ev.minute : 0;
    const extraMinute = typeof ev?.extra_minute === 'number' && ev.extra_minute > 0 ? ev.extra_minute : null;
    if (type === 'RED' || type === 'YELLOW_RED') {
      if (team === 'home') homeRedCards += 1;
      else awayRedCards += 1;
    }
    events.push({
      minute,
      extraMinute,
      team,
      type,
      player: String(ev?.player_name || ev?.player?.display_name || ev?.player?.name || 'Player').trim(),
      relatedPlayer: ev?.related_player_name ? String(ev.related_player_name).trim() : null,
      detail: ev?.addition ? String(ev.addition).trim() : ev?.info ? String(ev.info).trim() : null,
    });
  }

  events.sort((a, b) => a.minute - b.minute || (a.extraMinute || 0) - (b.extraMinute || 0));
  return { events, homeRedCards, awayRedCards };
}

function extractHeadlineOdds(raw: Record<string, any>): {
  odds: LivescoreEvent['odds'];
  bookmakerOdds: LivescoreBookmakerOddsRow[];
} {
  const rawOdds: any[] = Array.isArray(raw.odds) ? raw.odds : [];
  const byBookmaker = new Map<string, LivescoreBookmakerOddsRow>();

  for (const o of rawOdds) {
    const bmName = String(o?.bookmaker?.name || o?.bookmaker_name || (o?.bookmaker_id ? `Bookmaker #${o.bookmaker_id}` : 'Consensus')).trim();
    const val = Number.parseFloat(String(o?.value ?? ''));
    if (!Number.isFinite(val) || val < 1.01) continue;
    const marketId = Number(o?.market_id);
    const marketDesc = String(o?.market_description || o?.market?.name || '').toLowerCase();
    const label = String(o?.label || o?.name || '').toLowerCase().trim();
    const total = String(o?.total ?? '').trim();

    if (!byBookmaker.has(bmName)) {
      byBookmaker.set(bmName, {
        bookmaker: bmName,
        home: null,
        draw: null,
        away: null,
        over25: null,
        under25: null,
        bttsYes: null,
        bttsNo: null,
        dc1X: null,
        dc12: null,
        dcX2: null,
      });
    }
    const row = byBookmaker.get(bmName)!;

    // 1X2 / Fulltime Result (market_id = 1)
    if (marketId === 1 || marketDesc === 'fulltime result' || marketDesc === '1x2') {
      if (label === 'home' || label === '1') row.home = val;
      else if (label === 'draw' || label === 'x') row.draw = val;
      else if (label === 'away' || label === '2') row.away = val;
    } else if (marketId === 80 || marketDesc.includes('goals over/under') || marketDesc.includes('over/under')) {
      if (total === '2.5' || label.includes('2.5')) {
        if (label.includes('over')) row.over25 = val;
        if (label.includes('under')) row.under25 = val;
      }
    } else if (marketId === 14 || marketDesc.includes('both teams to score')) {
      if (label === 'yes') row.bttsYes = val;
      if (label === 'no') row.bttsNo = val;
    } else if (marketId === 2 || marketDesc.includes('double chance')) {
      if (label.includes('home/draw') || label === '1x') row.dc1X = val;
      if (label.includes('home/away') || label === '12') row.dc12 = val;
      if (label.includes('draw/away') || label === 'x2') row.dcX2 = val;
    }
  }

  const bookmakerOdds = Array.from(byBookmaker.values()).filter(
    (r) => r.home !== null || r.draw !== null || r.away !== null
  );
  const lead = bookmakerOdds[0];
  return {
    odds: {
      home: lead?.home ?? 0,
      draw: lead?.draw ?? 0,
      away: lead?.away ?? 0,
      over25: lead?.over25 ?? null,
      under25: lead?.under25 ?? null,
      bttsYes: lead?.bttsYes ?? null,
      bttsNo: lead?.bttsNo ?? null,
    },
    bookmakerOdds: bookmakerOdds.slice(0, 12),
  };
}

function extractStatistics(
  raw: Record<string, any>,
  homeId: number | string | null,
  awayId: number | string | null
): LivescoreStatItem[] {
  const statsRaw: any[] = Array.isArray(raw.statistics) ? raw.statistics : [];
  const map = new Map<string, LivescoreStatItem>();

  for (const s of statsRaw) {
    const typeId = Number(s?.type_id);
    const meta = STAT_META[typeId];
    if (!meta) continue;
    const rawVal = s?.data?.value ?? s?.value;
    const num = Number.parseFloat(String(rawVal ?? ''));
    if (!Number.isFinite(num)) continue;
    const loc = String(s?.location || '').toLowerCase();
    const isHome = loc === 'home' || (homeId !== null && String(s?.participant_id) === String(homeId));
    const isAway = loc === 'away' || (awayId !== null && String(s?.participant_id) === String(awayId));

    if (!map.has(meta.type)) {
      map.set(meta.type, {
        type: meta.type,
        label: meta.label,
        home: 0,
        away: 0,
        isPercent: meta.isPercent,
      });
    }
    const item = map.get(meta.type)!;
    if (isHome) item.home = num;
    else if (isAway) item.away = num;
  }

  return Array.from(map.values()).sort(
    (a, b) => STAT_ORDER.indexOf(a.type) - STAT_ORDER.indexOf(b.type)
  );
}

function extractLineups(
  raw: Record<string, any>,
  homeId: number | string | null,
  awayId: number | string | null
): LivescoreLineups {
  const lineupsRaw: any[] = Array.isArray(raw.lineups) ? raw.lineups : [];
  const formations: any[] = Array.isArray(raw.formations) ? raw.formations : [];
  const coaches: any[] = Array.isArray(raw.coaches) ? raw.coaches : [];

  const homeForm = formations.find((f) => String(f?.location || '').toLowerCase() === 'home' || (homeId !== null && String(f?.participant_id) === String(homeId)));
  const awayForm = formations.find((f) => String(f?.location || '').toLowerCase() === 'away' || (awayId !== null && String(f?.participant_id) === String(awayId)));
  const homeCoach = coaches.find((c) => String(c?.meta?.location || '').toLowerCase() === 'home');
  const awayCoach = coaches.find((c) => String(c?.meta?.location || '').toLowerCase() === 'away');

  const result: LivescoreLineups = {
    homeFormation: homeForm?.formation ? String(homeForm.formation) : null,
    awayFormation: awayForm?.formation ? String(awayForm.formation) : null,
    homeCoach: homeCoach?.display_name || homeCoach?.name || null,
    awayCoach: awayCoach?.display_name || awayCoach?.name || null,
    homeStarting: [],
    homeBench: [],
    awayStarting: [],
    awayBench: [],
  };

  for (const item of lineupsRaw) {
    const isHome = homeId !== null && String(item?.team_id ?? item?.participant_id) === String(homeId);
    const isAway = awayId !== null && String(item?.team_id ?? item?.participant_id) === String(awayId);
    const side: 'home' | 'away' = isAway && !isHome ? 'away' : 'home';
    const isBench = Number(item?.type_id) === 12 || String(item?.type?.developer_name || '').toUpperCase().includes('BENCH');
    const player: LivescoreLineupPlayer = {
      id: item?.player_id ?? item?.id ?? `${side}-${result.homeStarting.length + result.awayStarting.length}`,
      name: String(item?.player_name || item?.player?.display_name || item?.player?.name || 'Player').trim(),
      jerseyNumber: typeof item?.jersey_number === 'number' ? item.jersey_number : null,
      position: String(item?.position?.name || item?.detailed_position?.name || 'MID').trim(),
      formationField: item?.formation_field ? String(item.formation_field) : null,
      rating: typeof item?.rating === 'number' ? Number(item.rating.toFixed(1)) : null,
      captain: Boolean(item?.captain),
    };
    if (side === 'home') {
      if (isBench) result.homeBench.push(player);
      else result.homeStarting.push(player);
    } else {
      if (isBench) result.awayBench.push(player);
      else result.awayStarting.push(player);
    }
  }

  return result;
}

export function normalizeSportMonksFixture(raw: Record<string, any>, fallbackDateIso: string, todayIso: string): LivescoreEvent {
  const { home, away } = extractParticipants(raw);
  const { status, code } = mapSportMonksState(raw.state_id, raw.state);
  const { homeScore, awayScore, htHome, htAway, penHome, penAway } = extractScores(raw, home.id, away.id, status);
  const { minute, extraMinute } = extractCurrentMinute(raw, status);
  const { events, homeRedCards, awayRedCards } = extractEvents(raw, home.id, away.id);
  const { odds } = extractHeadlineOdds(raw);

  const startingAt = typeof raw.starting_at === 'string' ? raw.starting_at : null;
  const dateIso = startingAt ? startingAt.slice(0, 10) : fallbackDateIso;
  const dateOffset: -1 | 0 | 1 = dateIso < todayIso ? -1 : dateIso > todayIso ? 1 : 0;

  return {
    id: `sm-${raw.id}`,
    fixtureId: raw.id,
    leagueId: raw.league_id ?? raw.league?.id ?? 'unknown',
    seasonId: raw.season_id ?? null,
    league: String(raw.league?.name || 'International League').trim(),
    country: String(raw.league?.country?.name || 'World').trim(),
    leagueLogo: sanitizeHttpsUrl(raw.league?.image_path),
    round: raw.round?.name ? `Round ${raw.round.name}` : null,
    venue: raw.venue?.name ? String(raw.venue.name) : null,
    referee: Array.isArray(raw.referees) && raw.referees[0]?.referee?.common_name
      ? String(raw.referees[0].referee.common_name)
      : null,
    dateOffset,
    dateIso,
    startingAt,
    kickoff: formatKickoffUtc(startingAt),
    homeTeamId: home.id,
    awayTeamId: away.id,
    homeTeam: home.name,
    awayTeam: away.name,
    homeShort: home.short,
    awayShort: away.short,
    homeLogo: home.logo,
    awayLogo: away.logo,
    homeScore,
    awayScore,
    htHome,
    htAway,
    penHome,
    penAway,
    homeRedCards,
    awayRedCards,
    minute,
    extraMinute,
    stateCode: code,
    status,
    odds,
    recentGoal: null,
    events,
  };
}

export function normalizeSportMonksFixtureDetail(
  raw: Record<string, any>,
  todayIso: string,
  h2hRows: LivescoreH2HMatch[] = [],
  standingsRows: LivescoreStandingRow[] = []
): LivescoreFixtureDetail {
  const base = normalizeSportMonksFixture(raw, todayIso, todayIso);
  const { home, away } = extractParticipants(raw);
  const { bookmakerOdds } = extractHeadlineOdds(raw);
  const statistics = extractStatistics(raw, home.id, away.id);
  const lineups = extractLineups(raw, home.id, away.id);

  let homeWins = 0;
  let draws = 0;
  let awayWins = 0;
  for (const m of h2hRows) {
    if (m.homeScore === m.awayScore) {
      draws += 1;
    } else {
      const winner = m.homeScore > m.awayScore ? m.homeTeam : m.awayTeam;
      if (winner.toLowerCase() === base.homeTeam.toLowerCase()) homeWins += 1;
      else if (winner.toLowerCase() === base.awayTeam.toLowerCase()) awayWins += 1;
    }
  }

  return {
    ...base,
    provider: 'sportmonks',
    resultInfo: raw.result_info ? String(raw.result_info) : null,
    attendance: typeof raw.venue?.capacity === 'number' ? raw.venue.capacity : null,
    statistics,
    lineups,
    bookmakerOdds,
    h2h: {
      homeWins,
      draws,
      awayWins,
      matches: h2hRows,
    },
    standings: standingsRows,
  };
}

export function normalizeSportMonksStandings(rawRows: any[]): LivescoreStandingRow[] {
  return rawRows
    .map((r) => {
      const details: any[] = Array.isArray(r.details) ? r.details : [];
      const getVal = (typeId: number, fallback = 0) => {
        const found = details.find((d) => Number(d?.type_id) === typeId);
        return typeof found?.value === 'number' ? found.value : fallback;
      };
      const formArr = Array.isArray(r.form)
        ? r.form.slice(-5).map((f: any) => String(f?.form || '').toUpperCase().slice(0, 1)).filter(Boolean)
        : [];
      return {
        position: Number(r.position ?? 0),
        teamId: r.participant_id ?? r.participant?.id ?? '',
        teamName: String(r.participant?.name || 'Team').trim(),
        teamLogo: sanitizeHttpsUrl(r.participant?.image_path),
        played: getVal(129, Number(r.overall?.games_played ?? 0)),
        won: getVal(130, 0),
        drawn: getVal(131, 0),
        lost: getVal(132, 0),
        goalsFor: getVal(133, 0),
        goalsAgainst: getVal(134, 0),
        goalDiff: getVal(179, getVal(133, 0) - getVal(134, 0)),
        points: Number(r.points ?? getVal(187, 0)),
        form: formArr,
        qualification: r.rule?.type?.name ? String(r.rule.type.name) : null,
      };
    })
    .filter((r) => r.position > 0)
    .sort((a, b) => a.position - b.position);
}

export function buildLeagueSummaries(matches: LivescoreEvent[]): LivescoreLeagueSummary[] {
  const map = new Map<string, LivescoreLeagueSummary>();
  for (const m of matches) {
    const key = m.league;
    if (!map.has(key)) {
      map.set(key, {
        id: m.leagueId,
        name: m.league,
        country: m.country,
        logo: m.leagueLogo ?? null,
        matchCount: 0,
        liveCount: 0,
        priority: getLeaguePriority(m.league),
      });
    }
    const entry = map.get(key)!;
    entry.matchCount += 1;
    if (m.status === 'LIVE' || m.status === 'HT') entry.liveCount += 1;
  }
  return Array.from(map.values()).sort((a, b) => a.priority - b.priority || b.liveCount - a.liveCount || a.name.localeCompare(b.name));
}

export function computeStatusCounts(matches: LivescoreEvent[]): DailyLivescoreResponse['counts'] {
  let live = 0;
  let finished = 0;
  let scheduled = 0;
  let postponed = 0;
  for (const m of matches) {
    if (m.status === 'LIVE' || m.status === 'HT') live += 1;
    else if (m.status === 'FT') finished += 1;
    else if (m.status === 'POSTPONED' || m.status === 'CANCELLED') postponed += 1;
    else scheduled += 1;
  }
  return {
    all: matches.length,
    live,
    finished,
    scheduled,
    postponed,
  };
}

/**
 * Fetches ALL daily fixtures for a given ISO date by paginating SportMonks v3
 * (`per_page=100` until `pagination.has_more === false` or `maxPages` reached).
 */
export async function fetchAllDailyFixturesFromSportMonks(
  dateIso: string,
  config: SportMonksConfig,
  fetchImpl: typeof fetch = fetch
): Promise<{ matches: LivescoreEvent[]; totalPagesFetched: number }> {
  if (!config.token) {
    throw new Error('SPORTMONKS_API_TOKEN is not configured.');
  }
  if (!isValidIsoDate(dateIso)) {
    throw new Error(`Invalid date format: ${dateIso}`);
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const allMatches: LivescoreEvent[] = [];
  const seenIds = new Set<string>();
  let page = 1;
  let hasMore = true;
  let pagesFetched = 0;

  while (hasMore && page <= config.maxPages) {
    const url = new URL(`${config.baseUrl}/fixtures/date/${encodeURIComponent(dateIso)}`);
    url.searchParams.set('api_token', config.token);
    url.searchParams.set('include', 'participants;scores;state;league.country;events.type;periods;round;odds');
    url.searchParams.set('per_page', String(config.perPage));
    url.searchParams.set('page', String(page));
    url.searchParams.set('timezone', config.timezone);

    const res = await fetchImpl(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) {
      throw new Error(`SportMonks API responded with HTTP ${res.status}`);
    }
    const json = (await res.json()) as {
      data?: Record<string, any>[];
      pagination?: { has_more?: boolean };
    };
    const rows = Array.isArray(json.data) ? json.data : [];
    pagesFetched += 1;

    for (const row of rows) {
      const normalized = normalizeSportMonksFixture(row, dateIso, todayIso);
      if (!seenIds.has(normalized.id)) {
        seenIds.add(normalized.id);
        allMatches.push(normalized);
      }
    }

    hasMore = Boolean(json.pagination?.has_more);
    if (rows.length === 0) break;
    page += 1;
  }

  return { matches: allMatches, totalPagesFetched: pagesFetched };
}

export async function fetchInplayFromSportMonks(
  config: SportMonksConfig,
  fetchImpl: typeof fetch = fetch
): Promise<LivescoreEvent[]> {
  if (!config.token) throw new Error('SPORTMONKS_API_TOKEN is not configured.');
  const todayIso = new Date().toISOString().slice(0, 10);
  const url = new URL(`${config.baseUrl}/livescores/inplay`);
  url.searchParams.set('api_token', config.token);
  url.searchParams.set('include', 'participants;scores;state;league.country;events.type;periods;round;odds');
  url.searchParams.set('timezone', config.timezone);

  const res = await fetchImpl(url.toString(), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    throw new Error(`SportMonks inplay API responded with HTTP ${res.status}`);
  }
  const json = (await res.json()) as { data?: Record<string, any>[] };
  const rows = Array.isArray(json.data) ? json.data : [];
  return rows.map((r) => normalizeSportMonksFixture(r, todayIso, todayIso));
}

export async function fetchFixtureDetailFromSportMonks(
  fixtureId: string,
  config: SportMonksConfig,
  fetchImpl: typeof fetch = fetch
): Promise<LivescoreFixtureDetail> {
  if (!config.token) throw new Error('SPORTMONKS_API_TOKEN is not configured.');
  if (!isValidNumericId(fixtureId)) {
    throw new Error(`Invalid SportMonks fixture ID: ${fixtureId}`);
  }
  const todayIso = new Date().toISOString().slice(0, 10);
  const url = new URL(`${config.baseUrl}/fixtures/${encodeURIComponent(fixtureId)}`);
  url.searchParams.set('api_token', config.token);
  url.searchParams.set(
    'include',
    'participants;scores;state;league.country;round;venue;referees.referee;events.type;periods;statistics.type;lineups.position;formations;coaches;odds.bookmaker;odds.market'
  );
  url.searchParams.set('timezone', config.timezone);

  const res = await fetchImpl(url.toString(), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) {
    throw new Error(`SportMonks fixture detail responded with HTTP ${res.status}`);
  }
  const json = (await res.json()) as { data?: Record<string, any> };
  if (!json.data) {
    throw new Error('Fixture not found in SportMonks response.');
  }

  const raw = json.data;
  const { home, away } = extractParticipants(raw);

  // Fetch H2H and Standings in parallel best-effort
  const [h2hRows, standingsRows] = await Promise.all([
    isValidNumericId(home.id) && isValidNumericId(away.id)
      ? fetchH2HFromSportMonks(String(home.id), String(away.id), config, fetchImpl).catch(() => [])
      : Promise.resolve([]),
    isValidNumericId(raw.season_id)
      ? fetchStandingsFromSportMonks(String(raw.season_id), config, fetchImpl).catch(() => [])
      : Promise.resolve([]),
  ]);

  return normalizeSportMonksFixtureDetail(raw, todayIso, h2hRows, standingsRows);
}

export async function fetchStandingsFromSportMonks(
  seasonId: string,
  config: SportMonksConfig,
  fetchImpl: typeof fetch = fetch
): Promise<LivescoreStandingRow[]> {
  if (!config.token) throw new Error('SPORTMONKS_API_TOKEN is not configured.');
  if (!isValidNumericId(seasonId)) {
    throw new Error(`Invalid season ID: ${seasonId}`);
  }
  const url = new URL(`${config.baseUrl}/standings/seasons/${encodeURIComponent(seasonId)}`);
  url.searchParams.set('api_token', config.token);
  url.searchParams.set('include', 'participant;details;form;rule.type');

  const res = await fetchImpl(url.toString(), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    throw new Error(`SportMonks standings responded with HTTP ${res.status}`);
  }
  const json = (await res.json()) as { data?: any[] };
  return normalizeSportMonksStandings(Array.isArray(json.data) ? json.data : []);
}

export async function fetchH2HFromSportMonks(
  homeTeamId: string,
  awayTeamId: string,
  config: SportMonksConfig,
  fetchImpl: typeof fetch = fetch
): Promise<LivescoreH2HMatch[]> {
  if (!config.token) throw new Error('SPORTMONKS_API_TOKEN is not configured.');
  if (!isValidNumericId(homeTeamId) || !isValidNumericId(awayTeamId)) {
    throw new Error('Invalid team IDs for H2H lookup.');
  }
  const todayIso = new Date().toISOString().slice(0, 10);
  const url = new URL(`${config.baseUrl}/fixtures/head-to-head/${encodeURIComponent(homeTeamId)}/${encodeURIComponent(awayTeamId)}`);
  url.searchParams.set('api_token', config.token);
  url.searchParams.set('include', 'participants;scores;state;league');
  url.searchParams.set('per_page', '8');

  const res = await fetchImpl(url.toString(), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    throw new Error(`SportMonks H2H responded with HTTP ${res.status}`);
  }
  const json = (await res.json()) as { data?: Record<string, any>[] };
  const rows = Array.isArray(json.data) ? json.data : [];
  return rows
    .map((r) => normalizeSportMonksFixture(r, todayIso, todayIso))
    .filter((f) => f.homeScore !== null && f.awayScore !== null)
    .slice(0, 6)
    .map((f) => ({
      id: f.id,
      date: f.dateIso,
      league: f.league,
      homeTeam: f.homeTeam,
      awayTeam: f.awayTeam,
      homeScore: f.homeScore ?? 0,
      awayScore: f.awayScore ?? 0,
    }));
}

/**
 * Merges fresh inplay snapshots into a full daily slate so live minutes, scores,
 * red cards, and goal events stay synced without re-fetching every page.
 */
export function mergeInplayIntoDaily(
  dailyMatches: LivescoreEvent[],
  inplayMatches: LivescoreEvent[]
): LivescoreEvent[] {
  const byId = new Map<string, LivescoreEvent>();
  for (const m of dailyMatches) byId.set(m.id, m);

  for (const live of inplayMatches) {
    const prev = byId.get(live.id);
    const homeGoal = prev && live.homeScore !== null && prev.homeScore !== null && live.homeScore > prev.homeScore;
    const awayGoal = prev && live.awayScore !== null && prev.awayScore !== null && live.awayScore > prev.awayScore;
    byId.set(live.id, {
      ...live,
      recentGoal: homeGoal ? 'home' : awayGoal ? 'away' : null,
      odds: live.odds.home > 0 ? live.odds : (prev?.odds ?? live.odds),
    });
  }

  return Array.from(byId.values());
}
