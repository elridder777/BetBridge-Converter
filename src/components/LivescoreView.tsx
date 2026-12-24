import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Search,
  Star,
} from 'lucide-react';
import type { DailyLivescoreResponse, LivescoreEvent, LivescoreStatus } from '../types';
import {
  buildDailyLivescores,
  filterLivescores,
  groupLivescoresByLeague,
} from '../utils/livescores';
import { MatchDetailDrawer, TeamCrest } from './MatchDetailDrawer';

const FAV_MATCHES_KEY = 'swapmyslip:fav_matches';
const FAV_LEAGUES_KEY = 'swapmyslip:fav_leagues';

function loadSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((v) => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function persistSet(key: string, set: Set<string>): void {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(set)));
  } catch {
    // ignore storage quota errors
  }
}

export function LivescoreView() {
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [selectedDateIso, setSelectedDateIso] = useState<string>(todayIso);
  const [statusFilter, setStatusFilter] = useState<'ALL' | LivescoreStatus>('ALL');
  const [leagueFilter, setLeagueFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [showOdds, setShowOdds] = useState(true);
  const [sortBy, setSortBy] = useState<'league' | 'kickoff'>('league');
  const [collapsedLeagues, setCollapsedLeagues] = useState<Set<string>>(new Set());
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => loadSet(FAV_MATCHES_KEY));
  const [favoriteLeagues, setFavoriteLeagues] = useState<Set<string>>(() => loadSet(FAV_LEAGUES_KEY));
  const [selectedMatch, setSelectedMatch] = useState<LivescoreEvent | null>(null);
  const [livePaused, setLivePaused] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [streamMode, setStreamMode] = useState<'sse' | 'polling' | 'idle'>('idle');
  const [data, setData] = useState<DailyLivescoreResponse>(() => buildDailyLivescores(todayIso, 0));

  const isToday = selectedDateIso === todayIso;

  const fetchSnapshot = useCallback(async (dateIso: string, showSpinner = false) => {
    if (showSpinner) setIsRefreshing(true);
    try {
      const res = await fetch(`/api/v1/livescores?date=${encodeURIComponent(dateIso)}`);
      if (res.ok) {
        const json = (await res.json()) as { data?: DailyLivescoreResponse };
        if (json?.data && Array.isArray(json.data.matches)) {
          setData(json.data);
          if (showSpinner) setIsRefreshing(false);
          return;
        }
      }
    } catch {
      // Offline / static preview fallback
    }
    setData(buildDailyLivescores(dateIso, 0));
    if (showSpinner) setIsRefreshing(false);
  }, []);

  useEffect(() => {
    setLeagueFilter('ALL');
    setCollapsedLeagues(new Set());
    void fetchSnapshot(selectedDateIso);
  }, [selectedDateIso, fetchSnapshot]);

  // Real-time SSE stream for Today's full match slate
  useEffect(() => {
    if (!isToday || livePaused) {
      setStreamMode('idle');
      return;
    }

    let closed = false;
    let source: EventSource | null = null;
    let fallbackTimer: number | null = null;
    let fallbackTick = 0;

    const startFallback = () => {
      if (closed || fallbackTimer !== null) return;
      setStreamMode('polling');
      fallbackTimer = window.setInterval(() => {
        fallbackTick = (fallbackTick + 1) % 24;
        setData(buildDailyLivescores(todayIso, fallbackTick));
      }, 4500);
    };

    try {
      source = new EventSource(`/api/v1/livescores/stream?date=${encodeURIComponent(todayIso)}`);
      source.addEventListener('open', () => {
        if (!closed) setStreamMode('sse');
      });
      source.addEventListener('scores', (ev: Event) => {
        if (closed) return;
        setStreamMode('sse');
        try {
          const payload = JSON.parse((ev as MessageEvent<string>).data) as DailyLivescoreResponse;
          if (payload && Array.isArray(payload.matches)) {
            setData(payload);
            setSelectedMatch((prev) =>
              prev ? payload.matches.find((m) => m.id === prev.id) ?? prev : null
            );
          }
        } catch {
          // Ignore malformed event
        }
      });
      source.addEventListener('error', () => {
        if (closed) return;
        source?.close();
        source = null;
        startFallback();
      });
    } catch {
      startFallback();
    }

    return () => {
      closed = true;
      source?.close();
      if (fallbackTimer !== null) window.clearInterval(fallbackTimer);
    };
  }, [isToday, livePaused, todayIso]);

  const toggleFavoriteMatch = useCallback((id: string) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      persistSet(FAV_MATCHES_KEY, next);
      return next;
    });
  }, []);

  const toggleFavoriteLeague = useCallback((league: string) => {
    setFavoriteLeagues((prev) => {
      const next = new Set(prev);
      if (next.has(league)) next.delete(league);
      else next.add(league);
      persistSet(FAV_LEAGUES_KEY, next);
      return next;
    });
  }, []);

  const toggleCollapseLeague = useCallback((league: string) => {
    setCollapsedLeagues((prev) => {
      const next = new Set(prev);
      if (next.has(league)) next.delete(league);
      else next.add(league);
      return next;
    });
  }, []);

  const filteredMatches = useMemo(
    () =>
      filterLivescores(data.matches, {
        status: statusFilter,
        league: leagueFilter,
        query: searchQuery,
        favoritesOnly,
        favoriteIds,
        favoriteLeagues,
      }),
    [data.matches, statusFilter, leagueFilter, searchQuery, favoritesOnly, favoriteIds, favoriteLeagues]
  );

  const groupedLeagues = useMemo(
    () => groupLivescoresByLeague(filteredMatches, favoriteLeagues, sortBy),
    [filteredMatches, favoriteLeagues, sortBy]
  );

  const allCollapsed =
    groupedLeagues.length > 0 && groupedLeagues.every(([league]) => collapsedLeagues.has(league));

  const toggleCollapseAll = () => {
    if (allCollapsed) {
      setCollapsedLeagues(new Set());
    } else {
      setCollapsedLeagues(new Set(groupedLeagues.map(([league]) => league)));
    }
  };

  const formattedUpdated = useMemo(() => {
    try {
      return new Date(data.updatedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return '';
    }
  }, [data.updatedAt]);

  const favoriteCount = useMemo(
    () =>
      data.matches.filter((m) => favoriteIds.has(m.id) || favoriteLeagues.has(m.league)).length,
    [data.matches, favoriteIds, favoriteLeagues]
  );

  const renderStatusCell = (match: LivescoreEvent) => {
    if (match.status === 'LIVE') {
      return (
        <div className="flex items-center gap-1.5 text-[#4ADE80] font-mono text-[12px] font-semibold tabular-nums">
          <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E] animate-pulse shrink-0" aria-hidden="true" />
          <span>
            {match.minute ?? 1}
            {match.extraMinute ? `+${match.extraMinute}` : ''}&apos;
          </span>
        </div>
      );
    }
    if (match.status === 'HT') {
      return <span className="font-mono text-[11px] font-bold text-amber-400">HT</span>;
    }
    if (match.status === 'FT') {
      return <span className="font-mono text-[11px] font-medium text-[#94A6AE]">{match.stateCode || 'FT'}</span>;
    }
    if (match.status === 'POSTPONED' || match.status === 'CANCELLED') {
      return <span className="font-mono text-[10px] font-semibold text-[#F87171]">POSTP</span>;
    }
    return (
      <span className="font-mono text-[12px] text-[#94A6AE] tabular-nums">{match.kickoff}</span>
    );
  };

  const leagueMetaMap = useMemo(() => {
    const map = new Map<string, { country: string; logo?: string | null }>();
    for (const l of data.leagueMeta || []) {
      map.set(l.name, { country: l.country, logo: l.logo });
    }
    return map;
  }, [data.leagueMeta]);

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5">
      {/* Page Header */}
      <div className="border-b border-[#1B262B] pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[clamp(1.6rem,3vw,2.15rem)] font-bold tracking-tight text-[#EFF4F6]">
              Daily Livescores
            </h1>
            {isToday && !livePaused && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#22C55E]/30 bg-[#22C55E]/10 px-2.5 py-1 text-[11px] font-mono font-semibold text-[#4ADE80]">
                <Radio className="h-3 w-3 animate-pulse" aria-hidden="true" />
                {streamMode === 'sse' ? 'LIVE STREAM' : 'LIVE'}
              </span>
            )}
            <span className="inline-flex items-center rounded-md border border-[#06B6D4]/25 bg-[#06B6D4]/10 px-2 py-0.5 text-[10.5px] font-mono font-medium text-[#22D3EE]">
              {data.provider === 'sportmonks' ? 'SportMonks v3 Live' : 'SportMonks v3 Schema'}
            </span>
          </div>
          <p className="text-[13.5px] text-[#94A6AE] max-w-2xl">
            Full daily football schedule with live minutes, key events, team stats, lineups, head-to-head, league tables, and bookmaker 1X2 &amp; O/U 2.5 odds.
            {data.provider !== 'sportmonks' && (
              <span className="text-[#667982]">
                {' '}Configure <span className="font-mono text-[#94A6AE]">SPORTMONKS_API_TOKEN</span> in server secrets to pull all live global fixtures automatically.
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          {formattedUpdated && (
            <span className="text-[11px] font-mono text-[#667982] tabular-nums whitespace-nowrap mr-1">
              Updated {formattedUpdated}
            </span>
          )}
          {isToday && (
            <button
              type="button"
              onClick={() => setLivePaused((prev) => !prev)}
              className="h-9 px-3 rounded-lg border border-[#1B262B] bg-[#101619] hover:border-[#26373E] text-[12px] font-medium text-[#EFF4F6] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              {livePaused ? (
                <Play className="h-3.5 w-3.5 text-[#4ADE80]" />
              ) : (
                <Pause className="h-3.5 w-3.5 text-[#94A6AE]" />
              )}
              <span>{livePaused ? 'Resume Live' : 'Pause Live'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void fetchSnapshot(selectedDateIso, true)}
            className="h-9 px-3 rounded-lg border border-[#1B262B] bg-[#101619] hover:border-[#06B6D4]/50 text-[12px] font-medium text-[#EFF4F6] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#06B6D4] ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 7-Day Horizontal Calendar Strip + Date Picker */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 xl:pb-0">
          <div
            className="inline-flex rounded-xl border border-[#1B262B] bg-[#0C1114] p-1 gap-1 shrink-0"
            role="tablist"
            aria-label="Livescore date"
          >
            {(data.availableDates || []).map((day) => {
              const active = selectedDateIso === day.dateIso;
              return (
                <button
                  key={day.dateIso}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedDateIso(day.dateIso)}
                  className={`px-3 py-1.5 rounded-lg text-center transition-colors min-w-[74px] ${
                    active
                      ? 'bg-[#06B6D4] text-[#03161A]'
                      : 'text-[#94A6AE] hover:text-[#EFF4F6] hover:bg-[#101619]'
                  }`}
                >
                  <span className="block text-[12px] font-semibold leading-tight whitespace-nowrap">
                    {day.label}
                  </span>
                  <span
                    className={`block font-mono text-[10px] leading-tight mt-0.5 ${
                      active ? 'text-[#03161A]/80' : 'text-[#667982]'
                    }`}
                  >
                    {day.displayDate}
                  </span>
                </button>
              );
            })}
          </div>

          <label className="relative inline-flex items-center h-[50px] px-3 rounded-xl border border-[#1B262B] bg-[#0C1114] hover:border-[#26373E] text-[#94A6AE] cursor-pointer shrink-0 transition-colors">
            <Calendar className="h-4 w-4 text-[#06B6D4] mr-2 shrink-0" />
            <input
              type="date"
              value={selectedDateIso}
              onChange={(e) => {
                if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) {
                  setSelectedDateIso(e.target.value);
                }
              }}
              aria-label="Pick any date for daily matches"
              className="bg-transparent font-mono text-[12px] text-[#EFF4F6] focus:outline-none [color-scheme:dark]"
            />
          </label>
        </div>

        {/* Clickable Summary Counters */}
        <div className="grid grid-cols-5 divide-x divide-[#1B262B] rounded-xl border border-[#1B262B] bg-[#101619] shrink-0">
          {[
            { id: 'ALL' as const, label: 'All', val: data.counts.all, color: 'text-[#EFF4F6]' },
            { id: 'LIVE' as const, label: 'Live', val: data.counts.live, color: 'text-[#4ADE80]' },
            { id: 'FT' as const, label: 'FT', val: data.counts.finished, color: 'text-[#C7D3D8]' },
            { id: 'SCHEDULED' as const, label: 'Soon', val: data.counts.scheduled, color: 'text-[#22D3EE]' },
            { id: 'POSTPONED' as const, label: 'Postp', val: data.counts.postponed, color: 'text-[#F87171]' },
          ].map((c) => {
            const active = statusFilter === c.id && !favoritesOnly;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setFavoritesOnly(false);
                  setStatusFilter(c.id);
                }}
                className={`px-3 sm:px-4 py-2 text-center transition-colors ${
                  active ? 'bg-[#172126]' : 'hover:bg-[#141C20]'
                }`}
              >
                <p className={`font-mono text-[15px] font-bold tabular-nums leading-tight ${c.color}`}>
                  {c.val}
                </p>
                <p className="text-[10.5px] text-[#667982] mt-0.5">{c.label}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters & View Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFavoritesOnly((prev) => !prev)}
            className={`h-9 px-3 rounded-lg border text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              favoritesOnly
                ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                : 'border-[#1B262B] bg-[#0C1114] text-[#94A6AE] hover:text-[#EFF4F6]'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${favoritesOnly ? 'fill-amber-300' : ''}`} />
            <span>Favorites</span>
            <span className="font-mono text-[10.5px] opacity-80">{favoriteCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowOdds((prev) => !prev)}
            className={`h-9 px-3 rounded-lg border text-[12px] font-medium transition-colors whitespace-nowrap hidden md:inline-flex items-center ${
              showOdds
                ? 'border-[#06B6D4]/40 bg-[#06B6D4]/10 text-[#22D3EE]'
                : 'border-[#1B262B] bg-[#0C1114] text-[#94A6AE] hover:text-[#EFF4F6]'
            }`}
          >
            Odds 1X2
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value === 'kickoff' ? 'kickoff' : 'league')}
            aria-label="Sort matches"
            className="h-9 px-2.5 rounded-lg border border-[#1B262B] bg-[#0C1114] text-[12px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
          >
            <option value="league">Sort: League</option>
            <option value="kickoff">Sort: Kickoff</option>
          </select>

          <button
            type="button"
            onClick={toggleCollapseAll}
            className="h-9 px-2.5 rounded-lg border border-[#1B262B] bg-[#0C1114] hover:border-[#26373E] text-[12px] text-[#94A6AE] hover:text-[#EFF4F6] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
            title={allCollapsed ? 'Expand all leagues' : 'Collapse all leagues'}
          >
            {allCollapsed ? <ChevronsUpDown className="h-3.5 w-3.5" /> : <ChevronsDownUp className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{allCollapsed ? 'Expand' : 'Collapse'}</span>
          </button>
        </div>

        <div className="flex flex-1 flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none h-4 w-4 text-[#667982] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search team, league, country, or round…"
              aria-label="Search livescores by team or league"
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#1B262B] bg-[#0C1114] text-[12.5px] text-[#EFF4F6] placeholder:text-[#4F5B56] focus:border-[#06B6D4] focus:outline-none"
            />
          </div>

          <select
            value={leagueFilter}
            onChange={(e) => setLeagueFilter(e.target.value)}
            aria-label="Filter livescores by league"
            className="h-9 px-3 rounded-lg border border-[#1B262B] bg-[#0C1114] text-[12.5px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none sm:w-60"
          >
            <option value="ALL">All Leagues ({data.leagues.length})</option>
            {data.leagues.map((league) => (
              <option key={league} value={league}>
                {league}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Matches List Grouped by League */}
      {groupedLeagues.length === 0 ? (
        <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-10 text-center space-y-2">
          <p className="text-[15px] font-semibold text-[#EFF4F6]">No matches match your filter</p>
          <p className="text-[13px] text-[#94A6AE]">
            {favoritesOnly
              ? 'Star a team match or league to track it here.'
              : 'Try clearing your search query, choosing All statuses, or picking another date.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {groupedLeagues.map(([league, matches]) => {
            const meta = leagueMetaMap.get(league);
            const isCollapsed = collapsedLeagues.has(league);
            const isLeagueFav = favoriteLeagues.has(league);
            const liveInLeague = matches.filter((m) => m.status === 'LIVE' || m.status === 'HT').length;
            const showFavBtn = sortBy === 'league';

            return (
              <section
                key={league}
                className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-hidden"
              >
                {/* League Header */}
                <div className="px-3.5 py-2.5 border-b border-[#1B262B] bg-[#0C1114] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {showFavBtn && (
                      <button
                        type="button"
                        onClick={() => toggleFavoriteLeague(league)}
                        aria-label={isLeagueFav ? `Unpin ${league}` : `Pin ${league}`}
                        className={`shrink-0 transition-colors ${
                          isLeagueFav ? 'text-amber-300' : 'text-[#4F5B56] hover:text-[#94A6AE]'
                        }`}
                      >
                        <Star className={`h-3.5 w-3.5 ${isLeagueFav ? 'fill-amber-300' : ''}`} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleCollapseLeague(league)}
                      className="flex items-center gap-2 min-w-0 text-left group"
                    >
                      {meta?.logo ? (
                        <TeamCrest name={league} logo={meta.logo} size="xs" />
                      ) : null}
                      <h2 className="text-[12.5px] font-bold text-[#EFF4F6] group-hover:text-[#22D3EE] transition-colors truncate">
                        {league}
                      </h2>
                      {sortBy === 'league' && (
                        <span className="text-[11px] text-[#667982] hidden sm:inline truncate">
                          {meta?.country || matches[0]?.country}
                        </span>
                      )}
                      {liveInLeague > 0 && (
                        <span className="rounded bg-[#22C55E]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#4ADE80] tabular-nums">
                          {liveInLeague} LIVE
                        </span>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleCollapseLeague(league)}
                    className="flex items-center gap-1.5 text-[11px] font-mono text-[#667982] hover:text-[#EFF4F6] shrink-0"
                    aria-expanded={!isCollapsed}
                  >
                    <span className="tabular-nums">
                      {matches.length} {matches.length === 1 ? 'match' : 'matches'}
                    </span>
                    {isCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                {/* League Match Rows */}
                {!isCollapsed && (
                  <div className="divide-y divide-[#1B262B]/70">
                    {matches.map((match) => {
                      const isLive = match.status === 'LIVE' || match.status === 'HT';
                      const isFav = favoriteIds.has(match.id);
                      const hasScore = match.homeScore !== null && match.awayScore !== null;
                      const homeWins = hasScore && (match.homeScore ?? 0) > (match.awayScore ?? 0);
                      const awayWins = hasScore && (match.awayScore ?? 0) > (match.homeScore ?? 0);

                      return (
                        <div
                          key={match.id}
                          className={`group flex items-center gap-2 px-3 py-2.5 transition-colors hover:bg-[#151E23] ${
                            match.recentGoal ? 'bg-[#22C55E]/8' : ''
                          }`}
                        >
                          {/* Star Match */}
                          <button
                            type="button"
                            onClick={() => toggleFavoriteMatch(match.id)}
                            aria-label={
                              isFav
                                ? `Remove ${match.homeTeam} vs ${match.awayTeam} from favorites`
                                : `Add ${match.homeTeam} vs ${match.awayTeam} to favorites`
                            }
                            className={`shrink-0 p-1 rounded transition-colors ${
                              isFav
                                ? 'text-amber-300'
                                : 'text-[#4F5B56] hover:text-[#94A6AE]'
                            }`}
                          >
                            <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-amber-300' : ''}`} />
                          </button>

                          {/* Clickable Match Area → Opens Match Center */}
                          <button
                            type="button"
                            onClick={() => setSelectedMatch(match)}
                            className={`flex-1 min-w-0 grid items-center gap-3 text-left ${
                              showOdds
                                ? 'grid-cols-[54px_minmax(0,1fr)_auto] md:grid-cols-[62px_minmax(0,1fr)_64px_156px_20px] xl:grid-cols-[62px_minmax(0,1fr)_68px_248px_20px]'
                                : 'grid-cols-[54px_minmax(0,1fr)_auto] md:grid-cols-[62px_minmax(0,1fr)_68px_20px]'
                            }`}
                          >
                            {/* Status / Minute */}
                            <div>{renderStatusCell(match)}</div>

                            {/* Teams with Crests + Red Cards */}
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2 min-w-0">
                                <TeamCrest name={match.homeTeam} short={match.homeShort} logo={match.homeLogo} size="sm" />
                                <span
                                  className={`text-[13px] truncate ${
                                    match.recentGoal === 'home'
                                      ? 'font-bold text-[#4ADE80]'
                                      : homeWins || isLive
                                      ? 'font-semibold text-[#EFF4F6]'
                                      : 'font-medium text-[#C7D3D8]'
                                  }`}
                                >
                                  {match.homeTeam}
                                </span>
                                {match.homeRedCards ? (
                                  <span
                                    className="inline-block h-3 w-2 rounded-[1px] bg-[#EF4444] shrink-0"
                                    title={`${match.homeRedCards} red card(s)`}
                                  />
                                ) : null}
                                {sortBy === 'kickoff' && (
                                  <span className="ml-auto hidden sm:inline text-[10.5px] text-[#667982] truncate max-w-[140px]">
                                    {match.league}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 min-w-0">
                                <TeamCrest name={match.awayTeam} short={match.awayShort} logo={match.awayLogo} size="sm" />
                                <span
                                  className={`text-[13px] truncate ${
                                    match.recentGoal === 'away'
                                      ? 'font-bold text-[#4ADE80]'
                                      : awayWins || isLive
                                      ? 'font-semibold text-[#EFF4F6]'
                                      : 'font-medium text-[#C7D3D8]'
                                  }`}
                                >
                                  {match.awayTeam}
                                </span>
                                {match.awayRedCards ? (
                                  <span
                                    className="inline-block h-3 w-2 rounded-[1px] bg-[#EF4444] shrink-0"
                                    title={`${match.awayRedCards} red card(s)`}
                                  />
                                ) : null}
                              </div>
                            </div>

                            {/* Score + HT Subline */}
                            <div className="flex flex-col items-end md:items-center font-mono tabular-nums">
                              {hasScore ? (
                                <>
                                  <span
                                    className={`text-[13.5px] font-bold leading-snug ${
                                      match.recentGoal === 'home'
                                        ? 'text-[#4ADE80]'
                                        : isLive
                                        ? 'text-[#EFF4F6]'
                                        : homeWins
                                        ? 'text-[#EFF4F6]'
                                        : 'text-[#94A6AE]'
                                    }`}
                                  >
                                    {match.homeScore}
                                  </span>
                                  <span
                                    className={`text-[13.5px] font-bold leading-snug ${
                                      match.recentGoal === 'away'
                                        ? 'text-[#4ADE80]'
                                        : isLive
                                        ? 'text-[#EFF4F6]'
                                        : awayWins
                                        ? 'text-[#EFF4F6]'
                                        : 'text-[#94A6AE]'
                                    }`}
                                  >
                                    {match.awayScore}
                                  </span>
                                  {match.htHome !== null && match.htAway !== null && (
                                    <span className="hidden md:inline text-[9.5px] text-[#667982] -mt-0.5">
                                      ({match.htHome}-{match.htAway})
                                    </span>
                                  )}
                                </>
                              ) : (
                                <span className="text-[11.5px] text-[#667982]">-</span>
                              )}
                            </div>

                            {/* Compact 1X2 & O/U 2.5 Odds */}
                            {showOdds && (
                              <div className="hidden md:grid grid-cols-3 xl:grid-cols-5 gap-1 text-center font-mono text-[11px] tabular-nums">
                                <div className="rounded border border-[#1B262B] bg-[#080B0D] px-1.5 py-1">
                                  <span className="block text-[8.5px] text-[#667982]">1</span>
                                  <span className="text-[#EFF4F6]">{match.odds.home > 0 ? match.odds.home.toFixed(2) : '-'}</span>
                                </div>
                                <div className="rounded border border-[#1B262B] bg-[#080B0D] px-1.5 py-1">
                                  <span className="block text-[8.5px] text-[#667982]">X</span>
                                  <span className="text-[#C7D3D8]">{match.odds.draw > 0 ? match.odds.draw.toFixed(2) : '-'}</span>
                                </div>
                                <div className="rounded border border-[#1B262B] bg-[#080B0D] px-1.5 py-1">
                                  <span className="block text-[8.5px] text-[#667982]">2</span>
                                  <span className="text-[#EFF4F6]">{match.odds.away > 0 ? match.odds.away.toFixed(2) : '-'}</span>
                                </div>
                                <div className="hidden xl:block rounded border border-[#1B262B] bg-[#080B0D] px-1.5 py-1">
                                  <span className="block text-[8.5px] text-[#667982]">O2.5</span>
                                  <span className="text-[#4ADE80]">{match.odds.over25 ? match.odds.over25.toFixed(2) : '-'}</span>
                                </div>
                                <div className="hidden xl:block rounded border border-[#1B262B] bg-[#080B0D] px-1.5 py-1">
                                  <span className="block text-[8.5px] text-[#667982]">U2.5</span>
                                  <span className="text-[#22D3EE]">{match.odds.under25 ? match.odds.under25.toFixed(2) : '-'}</span>
                                </div>
                              </div>
                            )}

                            {/* Chevron Hint */}
                            <div className="hidden md:flex justify-end text-[#4F5B56] group-hover:text-[#06B6D4] transition-colors">
                              <ChevronRight className="h-4 w-4" />
                            </div>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Professional Match Center Slide-Over Drawer */}
      <MatchDetailDrawer
        match={selectedMatch}
        isFavorite={selectedMatch ? favoriteIds.has(selectedMatch.id) : false}
        onToggleFavorite={toggleFavoriteMatch}
        onClose={() => setSelectedMatch(null)}
      />
    </div>
  );
}
