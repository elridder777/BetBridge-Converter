import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Clock,
  Loader2,
  MapPin,
  Shield,
  Star,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  LivescoreEvent,
  LivescoreEventType,
  LivescoreFixtureDetail,
} from '../types';

type DetailTab = 'summary' | 'stats' | 'lineups' | 'odds' | 'h2h' | 'table';

interface TeamCrestProps {
  name: string;
  short?: string | null;
  logo?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export function TeamCrest({ name, short, logo, size = 'sm' }: TeamCrestProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === 'lg'
      ? 'h-12 w-12 text-[13px]'
      : size === 'md'
      ? 'h-8 w-8 text-[10px]'
      : size === 'xs'
      ? 'h-4 w-4 text-[8px]'
      : 'h-5 w-5 text-[8.5px]';

  const initials = (short || name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3) || 'FC').toUpperCase().slice(0, 3);

  if (logo && !imgFailed) {
    return (
      <img
        src={logo}
        alt={name}
        onError={() => setImgFailed(true)}
        loading="lazy"
        className={`${dims} rounded-full object-contain bg-[#101619] border border-[#1B262B] p-0.5 shrink-0`}
      />
    );
  }

  return (
    <span
      className={`${dims} inline-flex items-center justify-center rounded-full border border-[#26373E] bg-[#141D22] font-mono font-bold tracking-tight text-[#C7D3D8] shrink-0`}
      aria-hidden="true"
    >
      {initials.slice(0, size === 'xs' ? 1 : 3)}
    </span>
  );
}

function EventGlyph({ type }: { type: LivescoreEventType }) {
  if (type === 'GOAL' || type === 'PENALTY') {
    return (
      <span
        className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#22C55E]/20 border border-[#22C55E]/40 text-[9px] font-bold text-[#4ADE80] shrink-0"
        title={type === 'PENALTY' ? 'Penalty Goal' : 'Goal'}
      >
        {type === 'PENALTY' ? 'P' : 'G'}
      </span>
    );
  }
  if (type === 'OWN_GOAL') {
    return (
      <span
        className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#EF4444]/20 border border-[#EF4444]/40 text-[8.5px] font-bold text-[#F87171] shrink-0"
        title="Own Goal"
      >
        OG
      </span>
    );
  }
  if (type === 'MISSED_PENALTY') {
    return (
      <span
        className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#EF4444]/15 border border-[#EF4444]/30 text-[8.5px] font-bold text-[#F87171] shrink-0"
        title="Missed Penalty"
      >
        MP
      </span>
    );
  }
  if (type === 'YELLOW') {
    return <span className="inline-block h-4 w-2.5 rounded-[2px] bg-amber-400 shrink-0" title="Yellow Card" />;
  }
  if (type === 'RED') {
    return <span className="inline-block h-4 w-2.5 rounded-[2px] bg-[#EF4444] shrink-0" title="Red Card" />;
  }
  if (type === 'YELLOW_RED') {
    return (
      <span className="inline-flex items-center shrink-0" title="Second Yellow / Red Card">
        <span className="inline-block h-3.5 w-2 rounded-[1px] bg-amber-400 -mr-1" />
        <span className="inline-block h-3.5 w-2 rounded-[1px] bg-[#EF4444]" />
      </span>
    );
  }
  if (type === 'SUBSTITUTION') {
    return (
      <span
        className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#06B6D4]/15 text-[#22D3EE] shrink-0"
        title="Substitution"
      >
        <ArrowLeftRight className="h-3 w-3" />
      </span>
    );
  }
  return (
    <span
      className="inline-flex h-5 px-1 items-center justify-center rounded bg-[#26373E] text-[8px] font-mono font-bold text-[#C7D3D8] shrink-0"
      title="VAR Decision"
    >
      VAR
    </span>
  );
}

interface MatchDetailDrawerProps {
  match: LivescoreEvent | null;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onClose: () => void;
}

const TABS: Array<{ id: DetailTab; label: string }> = [
  { id: 'summary', label: 'Summary' },
  { id: 'stats', label: 'Stats' },
  { id: 'lineups', label: 'Lineups' },
  { id: 'odds', label: 'Odds' },
  { id: 'h2h', label: 'H2H' },
  { id: 'table', label: 'Table' },
];

export function MatchDetailDrawer({
  match,
  isFavorite,
  onToggleFavorite,
  onClose,
}: MatchDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('summary');
  const [detail, setDetail] = useState<LivescoreFixtureDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!match) {
      setDetail(null);
      return;
    }
    setActiveTab('summary');
    setError(null);
    setLoading(true);
    let cancelled = false;

    fetch(`/api/v1/livescores/fixtures/${encodeURIComponent(match.id)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as { data?: LivescoreFixtureDetail };
        if (!json.data) throw new Error('Empty fixture payload');
        if (!cancelled) setDetail(json.data);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load extended match details. Showing live summary.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [match]);

  useEffect(() => {
    if (!match) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [match, onClose]);

  if (!match) return null;

  const current = detail ?? match;
  const hasScore = current.homeScore !== null && current.awayScore !== null;
  const isLive = current.status === 'LIVE' || current.status === 'HT';

  const statusBadge = () => {
    if (current.status === 'LIVE') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/35 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#4ADE80]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E] animate-pulse" />
          {current.minute ?? 1}
          {current.extraMinute ? `+${current.extraMinute}` : ''}&apos;
        </span>
      );
    }
    if (current.status === 'HT') {
      return (
        <span className="inline-flex items-center rounded-full bg-amber-400/15 border border-amber-400/35 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-300">
          HALF TIME
        </span>
      );
    }
    if (current.status === 'FT') {
      return (
        <span className="inline-flex items-center rounded-full bg-[#1B262B] border border-[#26373E] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#C7D3D8]">
          FULL TIME
        </span>
      );
    }
    if (current.status === 'POSTPONED' || current.status === 'CANCELLED') {
      return (
        <span className="inline-flex items-center rounded-full bg-[#EF4444]/15 border border-[#EF4444]/30 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#F87171]">
          {current.status}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#06B6D4]/12 border border-[#06B6D4]/30 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#22D3EE]">
        <Clock className="h-3 w-3" />
        {current.kickoff} UTC
      </span>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${current.homeTeam} vs ${current.awayTeam} Match Center`}
    >
      <aside
        className="relative flex h-full w-full max-w-[640px] flex-col border-l border-[#1B262B] bg-[#080B0D] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Competition Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-[#1B262B] bg-[#0C1114] px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <TeamCrest name={current.league} logo={current.leagueLogo} size="sm" />
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold text-[#EFF4F6] truncate">{current.league}</p>
              <p className="text-[10.5px] text-[#667982] truncate">
                {current.country}
                {current.round ? ` · ${current.round}` : ''}
                {current.dateIso ? ` · ${current.dateIso}` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(current.id)}
              aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              className={`h-8 w-8 rounded-lg border flex items-center justify-center transition-colors ${
                isFavorite
                  ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                  : 'border-[#1B262B] bg-[#101619] text-[#667982] hover:text-[#EFF4F6]'
              }`}
            >
              <Star className={`h-4 w-4 ${isFavorite ? 'fill-amber-300' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close match center"
              className="h-8 w-8 rounded-lg border border-[#1B262B] bg-[#101619] text-[#94A6AE] hover:text-[#EFF4F6] flex items-center justify-center transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Hero Scoreboard */}
        <div className="border-b border-[#1B262B] bg-gradient-to-b from-[#0E1519] to-[#080B0D] px-5 py-5">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
            <div className="flex flex-col items-center text-center gap-2 min-w-0">
              <TeamCrest name={current.homeTeam} short={current.homeShort} logo={current.homeLogo} size="lg" />
              <p className="text-[14px] font-bold text-[#EFF4F6] leading-tight">{current.homeTeam}</p>
              {current.homeRedCards ? (
                <span className="inline-flex items-center gap-1 rounded bg-[#EF4444]/15 px-1.5 py-0.5 text-[10px] font-mono text-[#F87171]">
                  <span className="h-2.5 w-1.5 rounded-[1px] bg-[#EF4444]" />
                  {current.homeRedCards}
                </span>
              ) : null}
            </div>

            <div className="flex flex-col items-center gap-1.5 px-2">
              {statusBadge()}
              {hasScore ? (
                <div className={`font-mono text-[32px] sm:text-[36px] font-bold leading-none tracking-tight tabular-nums ${isLive ? 'text-[#EFF4F6]' : 'text-[#C7D3D8]'}`}>
                  {current.homeScore} <span className="text-[#4F5B56] mx-0.5">:</span> {current.awayScore}
                </div>
              ) : (
                <div className="font-mono text-[24px] font-bold text-[#667982] tabular-nums">
                  {current.kickoff}
                </div>
              )}
              {typeof current.htHome === 'number' && typeof current.htAway === 'number' && (
                <span className="font-mono text-[11px] text-[#667982]">
                  HT {current.htHome} – {current.htAway}
                  {typeof current.penHome === 'number' && typeof current.penAway === 'number'
                    ? ` · Pen ${current.penHome}–${current.penAway}`
                    : ''}
                </span>
              )}
            </div>

            <div className="flex flex-col items-center text-center gap-2 min-w-0">
              <TeamCrest name={current.awayTeam} short={current.awayShort} logo={current.awayLogo} size="lg" />
              <p className="text-[14px] font-bold text-[#EFF4F6] leading-tight">{current.awayTeam}</p>
              {current.awayRedCards ? (
                <span className="inline-flex items-center gap-1 rounded bg-[#EF4444]/15 px-1.5 py-0.5 text-[10px] font-mono text-[#F87171]">
                  <span className="h-2.5 w-1.5 rounded-[1px] bg-[#EF4444]" />
                  {current.awayRedCards}
                </span>
              ) : null}
            </div>
          </div>

          {(current.venue || current.referee) && (
            <div className="mt-4 pt-3 border-t border-[#1B262B]/70 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[#667982]">
              {current.venue && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-[#06B6D4]" />
                  {current.venue}
                </span>
              )}
              {current.referee && (
                <span className="inline-flex items-center gap-1">
                  <Shield className="h-3 w-3 text-[#06B6D4]" />
                  Ref: {current.referee}
                </span>
              )}
              {detail?.attendance ? (
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3 w-3 text-[#06B6D4]" />
                  {detail.attendance.toLocaleString()} cap.
                </span>
              ) : null}
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex overflow-x-auto border-b border-[#1B262B] bg-[#0C1114] px-2" role="tablist" aria-label="Match center sections">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-3.5 py-3 text-[12.5px] font-semibold whitespace-nowrap transition-colors ${
                  active ? 'text-[#22D3EE]' : 'text-[#94A6AE] hover:text-[#EFF4F6]'
                }`}
              >
                {tab.label}
                {active && <span className="absolute inset-x-2 bottom-0 h-[2px] bg-[#06B6D4]" />}
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-[12px] text-amber-200">
              {error}
            </div>
          )}

          {loading && !detail ? (
            <div className="flex items-center justify-center py-12 gap-2 text-[#94A6AE] text-[13px]">
              <Loader2 className="h-4 w-4 animate-spin text-[#06B6D4]" />
              Loading match center…
            </div>
          ) : null}

          {/* TAB 1: SUMMARY / TIMELINE */}
          {activeTab === 'summary' && (
            <div className="space-y-2.5">
              {current.events.length === 0 ? (
                <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-8 text-center space-y-1.5">
                  <p className="text-[14px] font-semibold text-[#EFF4F6]">No key events recorded yet</p>
                  <p className="text-[12.5px] text-[#667982]">
                    {current.status === 'SCHEDULED'
                      ? `Scheduled kickoff at ${current.kickoff} UTC.`
                      : 'Goals, cards, substitutions, and VAR decisions appear here live.'}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-[#1B262B] bg-[#101619] divide-y divide-[#1B262B]/70 overflow-hidden">
                  {current.events.map((ev, idx) => {
                    const isHome = ev.team === 'home';
                    return (
                      <div
                        key={`ev-${idx}-${ev.minute}`}
                        className="grid grid-cols-[1fr_52px_1fr] items-center gap-2 px-3 py-2.5 text-[12.5px]"
                      >
                        <div className={`flex items-center justify-end gap-2 text-right min-w-0 ${isHome ? '' : 'opacity-0 pointer-events-none'}`}>
                          <div className="min-w-0">
                            <p className="font-medium text-[#EFF4F6] truncate">{ev.player}</p>
                            {(ev.relatedPlayer || ev.detail) && (
                              <p className="text-[10.5px] text-[#667982] truncate">
                                {ev.type === 'SUBSTITUTION' ? `Out: ${ev.relatedPlayer}` : ev.relatedPlayer || ev.detail}
                              </p>
                            )}
                          </div>
                          <EventGlyph type={ev.type} />
                        </div>

                        <div className="text-center font-mono text-[11px] font-bold text-[#22D3EE] tabular-nums bg-[#080B0D] border border-[#1B262B] rounded-md py-1">
                          {ev.minute}
                          {ev.extraMinute ? `+${ev.extraMinute}` : ''}&apos;
                        </div>

                        <div className={`flex items-center justify-start gap-2 text-left min-w-0 ${!isHome ? '' : 'opacity-0 pointer-events-none'}`}>
                          <EventGlyph type={ev.type} />
                          <div className="min-w-0">
                            <p className="font-medium text-[#EFF4F6] truncate">{ev.player}</p>
                            {(ev.relatedPlayer || ev.detail) && (
                              <p className="text-[10.5px] text-[#667982] truncate">
                                {ev.type === 'SUBSTITUTION' ? `Out: ${ev.relatedPlayer}` : ev.relatedPlayer || ev.detail}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: STATISTICS */}
          {activeTab === 'stats' && (
            <div className="space-y-3">
              {!detail?.statistics?.length ? (
                <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-8 text-center text-[13px] text-[#667982]">
                  Live match statistics will appear once kickoff starts.
                </div>
              ) : (
                <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-4 space-y-4">
                  {detail.statistics.map((stat) => {
                    const total = Math.max(0.01, stat.home + stat.away);
                    const homePct = Math.round((stat.home / total) * 100);
                    const awayPct = 100 - homePct;
                    const homeLeads = stat.home > stat.away;
                    const awayLeads = stat.away > stat.home;
                    return (
                      <div key={stat.type} className="space-y-1.5">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className={`font-mono font-semibold tabular-nums ${homeLeads ? 'text-[#4ADE80]' : 'text-[#C7D3D8]'}`}>
                            {stat.home}
                            {stat.isPercent ? '%' : ''}
                          </span>
                          <span className="text-[#94A6AE] text-[11.5px]">{stat.label}</span>
                          <span className={`font-mono font-semibold tabular-nums ${awayLeads ? 'text-[#22D3EE]' : 'text-[#C7D3D8]'}`}>
                            {stat.away}
                            {stat.isPercent ? '%' : ''}
                          </span>
                        </div>
                        <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#080B0D] gap-1">
                          <div
                            className={`h-full rounded-l-full transition-all duration-300 ${homeLeads ? 'bg-[#22C55E]' : 'bg-[#26373E]'}`}
                            style={{ width: `${homePct}%` }}
                          />
                          <div
                            className={`h-full rounded-r-full transition-all duration-300 ${awayLeads ? 'bg-[#06B6D4]' : 'bg-[#26373E]'}`}
                            style={{ width: `${awayPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: LINEUPS */}
          {activeTab === 'lineups' && (
            <div className="space-y-4">
              {!detail?.lineups || (!detail.lineups.homeStarting.length && !detail.lineups.awayStarting.length) ? (
                <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-8 text-center text-[13px] text-[#667982]">
                  Confirmed lineups are published approximately 60 minutes before kickoff.
                </div>
              ) : (
                <>
                  {/* Formation Strip */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-[#1B262B] bg-[#101619] px-3.5 py-2.5">
                      <p className="text-[11px] text-[#667982] truncate">{current.homeTeam}</p>
                      <div className="flex items-center justify-between mt-1">
                        <span className="font-mono text-[14px] font-bold text-[#4ADE80]">
                          {detail.lineups.homeFormation || 'TBD'}
                        </span>
                        {detail.lineups.homeCoach && (
                          <span className="inline-flex items-center gap-1 text-[10.5px] text-[#94A6AE] truncate">
                            <UserCheck className="h-3 w-3" />
                            {detail.lineups.homeCoach}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#1B262B] bg-[#101619] px-3.5 py-2.5">
                      <p className="text-[11px] text-[#667982] truncate">{current.awayTeam}</p>
                      <div className="flex items-center justify-between mt-1">
                        <span className="font-mono text-[14px] font-bold text-[#22D3EE]">
                          {detail.lineups.awayFormation || 'TBD'}
                        </span>
                        {detail.lineups.awayCoach && (
                          <span className="inline-flex items-center gap-1 text-[10.5px] text-[#94A6AE] truncate">
                            <UserCheck className="h-3 w-3" />
                            {detail.lineups.awayCoach}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Starting XI */}
                  <div className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-hidden">
                    <div className="px-4 py-2 border-b border-[#1B262B] bg-[#0C1114] text-[11px] font-semibold uppercase tracking-wider text-[#94A6AE]">
                      Starting XI
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#1B262B]">
                      <div className="divide-y divide-[#1B262B]/60">
                        {detail.lineups.homeStarting.map((p) => (
                          <div key={`hs-${p.id}`} className="flex items-center gap-2 px-3 py-2 text-[12px]">
                            <span className="w-6 font-mono text-[11px] text-[#667982] tabular-nums">{p.jerseyNumber ?? '-'}</span>
                            <span className="text-[#EFF4F6] truncate flex-1">
                              {p.name}
                              {p.captain ? <span className="ml-1 text-[10px] font-bold text-amber-300">(C)</span> : null}
                            </span>
                            <span className="text-[10px] text-[#667982] font-mono">{p.position}</span>
                            {p.rating ? (
                              <span className="rounded bg-[#22C55E]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#4ADE80] tabular-nums">
                                {p.rating.toFixed(1)}
                              </span>
                            ) : null}
                          </div>
                        ))}
                      </div>
                      <div className="divide-y divide-[#1B262B]/60">
                        {detail.lineups.awayStarting.map((p) => (
                          <div key={`as-${p.id}`} className="flex items-center gap-2 px-3 py-2 text-[12px]">
                            <span className="w-6 font-mono text-[11px] text-[#667982] tabular-nums">{p.jerseyNumber ?? '-'}</span>
                            <span className="text-[#EFF4F6] truncate flex-1">
                              {p.name}
                              {p.captain ? <span className="ml-1 text-[10px] font-bold text-amber-300">(C)</span> : null}
                            </span>
                            <span className="text-[10px] text-[#667982] font-mono">{p.position}</span>
                            {p.rating ? (
                              <span className="rounded bg-[#06B6D4]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#22D3EE] tabular-nums">
                                {p.rating.toFixed(1)}
                              </span>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Substitutes */}
                  {(detail.lineups.homeBench.length > 0 || detail.lineups.awayBench.length > 0) && (
                    <div className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-hidden">
                      <div className="px-4 py-2 border-b border-[#1B262B] bg-[#0C1114] text-[11px] font-semibold uppercase tracking-wider text-[#94A6AE]">
                        Substitutes
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#1B262B]">
                        <div className="divide-y divide-[#1B262B]/60">
                          {detail.lineups.homeBench.map((p) => (
                            <div key={`hb-${p.id}`} className="flex items-center gap-2 px-3 py-2 text-[12px]">
                              <span className="w-6 font-mono text-[11px] text-[#667982] tabular-nums">{p.jerseyNumber ?? '-'}</span>
                              <span className="text-[#C7D3D8] truncate flex-1">{p.name}</span>
                              <span className="text-[10px] text-[#667982] font-mono">{p.position}</span>
                            </div>
                          ))}
                        </div>
                        <div className="divide-y divide-[#1B262B]/60">
                          {detail.lineups.awayBench.map((p) => (
                            <div key={`ab-${p.id}`} className="flex items-center gap-2 px-3 py-2 text-[12px]">
                              <span className="w-6 font-mono text-[11px] text-[#667982] tabular-nums">{p.jerseyNumber ?? '-'}</span>
                              <span className="text-[#C7D3D8] truncate flex-1">{p.name}</span>
                              <span className="text-[10px] text-[#667982] font-mono">{p.position}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB 4: ODDS COMPARISON */}
          {activeTab === 'odds' && (
            <div className="space-y-3">
              {!detail?.bookmakerOdds?.length ? (
                <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-8 text-center text-[13px] text-[#667982]">
                  No bookmaker odds available for this fixture.
                </div>
              ) : (
                <div className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-x-auto">
                  <table className="w-full text-[12px]">
                    <thead>
                      <tr className="border-b border-[#1B262B] bg-[#0C1114] text-[#667982] font-mono text-[10.5px]">
                        <th className="py-2.5 px-3 text-left font-medium">Bookmaker</th>
                        <th className="py-2.5 px-2 text-center font-medium">1</th>
                        <th className="py-2.5 px-2 text-center font-medium">X</th>
                        <th className="py-2.5 px-2 text-center font-medium">2</th>
                        <th className="py-2.5 px-2 text-center font-medium">O 2.5</th>
                        <th className="py-2.5 px-2 text-center font-medium">U 2.5</th>
                        <th className="py-2.5 px-2 text-center font-medium">GG</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1B262B]/60 font-mono tabular-nums">
                      {detail.bookmakerOdds.map((row) => (
                        <tr key={row.bookmaker} className="hover:bg-[#151D21]/60">
                          <td className="py-2.5 px-3 font-sans font-semibold text-[#EFF4F6] whitespace-nowrap">{row.bookmaker}</td>
                          <td className="py-2.5 px-2 text-center text-[#EFF4F6]">{row.home ? row.home.toFixed(2) : '-'}</td>
                          <td className="py-2.5 px-2 text-center text-[#C7D3D8]">{row.draw ? row.draw.toFixed(2) : '-'}</td>
                          <td className="py-2.5 px-2 text-center text-[#EFF4F6]">{row.away ? row.away.toFixed(2) : '-'}</td>
                          <td className="py-2.5 px-2 text-center text-[#4ADE80]">{row.over25 ? row.over25.toFixed(2) : '-'}</td>
                          <td className="py-2.5 px-2 text-center text-[#22D3EE]">{row.under25 ? row.under25.toFixed(2) : '-'}</td>
                          <td className="py-2.5 px-2 text-center text-[#C7D3D8]">{row.bttsYes ? row.bttsYes.toFixed(2) : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: HEAD-TO-HEAD */}
          {activeTab === 'h2h' && (
            <div className="space-y-4">
              {!detail?.h2h?.matches?.length ? (
                <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-8 text-center text-[13px] text-[#667982]">
                  No recent head-to-head meetings found.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#1B262B] bg-[#101619] p-3 text-center">
                    <div>
                      <p className="font-mono text-[20px] font-bold text-[#4ADE80] tabular-nums">{detail.h2h.homeWins}</p>
                      <p className="text-[11px] text-[#667982] truncate">{current.homeTeam}</p>
                    </div>
                    <div className="border-x border-[#1B262B]">
                      <p className="font-mono text-[20px] font-bold text-[#94A6AE] tabular-nums">{detail.h2h.draws}</p>
                      <p className="text-[11px] text-[#667982]">Draws</p>
                    </div>
                    <div>
                      <p className="font-mono text-[20px] font-bold text-[#22D3EE] tabular-nums">{detail.h2h.awayWins}</p>
                      <p className="text-[11px] text-[#667982] truncate">{current.awayTeam}</p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#1B262B] bg-[#101619] divide-y divide-[#1B262B]/70 overflow-hidden">
                    {detail.h2h.matches.map((m) => (
                      <div key={m.id} className="grid grid-cols-[78px_1fr_54px_1fr] items-center gap-2 px-3 py-2.5 text-[12px]">
                        <span className="font-mono text-[10.5px] text-[#667982] tabular-nums">{m.date}</span>
                        <span className="text-right text-[#EFF4F6] truncate">{m.homeTeam}</span>
                        <span className="text-center font-mono font-bold text-[#22D3EE] bg-[#080B0D] border border-[#1B262B] rounded py-0.5 tabular-nums">
                          {m.homeScore} – {m.awayScore}
                        </span>
                        <span className="text-left text-[#EFF4F6] truncate">{m.awayTeam}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 6: STANDINGS TABLE */}
          {activeTab === 'table' && (
            <div className="space-y-3">
              {!detail?.standings?.length ? (
                <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-8 text-center text-[13px] text-[#667982]">
                  Standings are unavailable for this competition round.
                </div>
              ) : (
                <div className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-x-auto">
                  <table className="w-full text-[12px]">
                    <thead>
                      <tr className="border-b border-[#1B262B] bg-[#0C1114] text-[#667982] font-mono text-[10.5px]">
                        <th className="py-2.5 px-2.5 text-center">#</th>
                        <th className="py-2.5 px-2 text-left">Team</th>
                        <th className="py-2.5 px-1.5 text-center">MP</th>
                        <th className="py-2.5 px-1.5 text-center">W</th>
                        <th className="py-2.5 px-1.5 text-center">D</th>
                        <th className="py-2.5 px-1.5 text-center">L</th>
                        <th className="py-2.5 px-1.5 text-center">GD</th>
                        <th className="py-2.5 px-2 text-center">Pts</th>
                        <th className="py-2.5 px-2.5 text-center hidden sm:table-cell">Form</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1B262B]/60 tabular-nums">
                      {detail.standings.map((row) => {
                        const isPlaying =
                          row.teamName.toLowerCase() === current.homeTeam.toLowerCase() ||
                          row.teamName.toLowerCase() === current.awayTeam.toLowerCase();
                        return (
                          <tr
                            key={`${row.position}-${row.teamName}`}
                            className={isPlaying ? 'bg-[#06B6D4]/10' : 'hover:bg-[#151D21]/60'}
                          >
                            <td className="py-2 px-2.5 text-center font-mono font-bold text-[#94A6AE]">{row.position}</td>
                            <td className="py-2 px-2 text-[#EFF4F6] font-medium truncate max-w-[150px]">{row.teamName}</td>
                            <td className="py-2 px-1.5 text-center font-mono text-[#94A6AE]">{row.played}</td>
                            <td className="py-2 px-1.5 text-center font-mono text-[#C7D3D8]">{row.won}</td>
                            <td className="py-2 px-1.5 text-center font-mono text-[#C7D3D8]">{row.drawn}</td>
                            <td className="py-2 px-1.5 text-center font-mono text-[#C7D3D8]">{row.lost}</td>
                            <td className="py-2 px-1.5 text-center font-mono text-[#94A6AE]">
                              {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                            </td>
                            <td className="py-2 px-2 text-center font-mono font-bold text-[#EFF4F6]">{row.points}</td>
                            <td className="py-2 px-2.5 hidden sm:table-cell">
                              <div className="flex items-center justify-center gap-0.5">
                                {row.form.slice(-5).map((f, fi) => (
                                  <span
                                    key={fi}
                                    className={`inline-flex h-4 w-4 items-center justify-center rounded-[3px] text-[9px] font-bold ${
                                      f === 'W'
                                        ? 'bg-[#22C55E]/20 text-[#4ADE80]'
                                        : f === 'D'
                                        ? 'bg-[#26373E] text-[#C7D3D8]'
                                        : 'bg-[#EF4444]/20 text-[#F87171]'
                                    }`}
                                  >
                                    {f}
                                  </span>
                                ))}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
