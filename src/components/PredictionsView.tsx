import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { PREDICTIONS_DATA, PREDICTIONS_HERO_IMAGE } from '../data/mockData';
import type { AdSlotId, CustomAdPlacement, PredictionItem, Selection } from '../types';
import { AdPlacementSlot } from './AdPlacementSlot';

interface PredictionsViewProps {
  onAddToOptimiser: (selection: Selection) => void;
  adPlacement?: CustomAdPlacement;
  onBookAdSlot: (slotId: AdSlotId) => void;
  onClearAdPlacement: (slotId: AdSlotId) => void;
}

const LEAGUES = ['All', 'Premier League', 'La Liga', 'Serie A', 'Bundesliga', 'Champions League', 'NPFL', 'GPL', 'KPL'];

export function PredictionsView({
  onAddToOptimiser,
  adPlacement,
  onBookAdSlot,
  onClearAdPlacement,
}: PredictionsViewProps) {
  const [leagueFilter, setLeagueFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [minConf, setMinConf] = useState(70);
  const [heroError, setHeroError] = useState(false);

  const filtered = PREDICTIONS_DATA.filter((p) => {
    const matchesLeague = leagueFilter === 'All' || p.league === leagueFilter;
    const matchesConf = p.confidence >= minConf;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.homeTeam.toLowerCase().includes(q) ||
      p.awayTeam.toLowerCase().includes(q) ||
      p.league.toLowerCase().includes(q) ||
      p.pick.toLowerCase().includes(q);
    return matchesLeague && matchesConf && matchesQuery;
  });

  const handleAdd = (p: PredictionItem) => {
    onAddToOptimiser({
      id: p.id,
      matchId: p.matchId,
      league: p.league,
      homeTeam: p.homeTeam,
      awayTeam: p.awayTeam,
      kickoff: p.kickoff,
      market: p.market,
      pick: p.pick,
      odds: p.odds,
      confidence: p.confidence,
    });
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Hero Banner with Generated Stadium Photo */}
      <div className="relative overflow-hidden rounded-xl border border-[#1B262B] bg-[#101619] min-h-[190px] flex items-end">
        {!heroError && (
          <img
            src={PREDICTIONS_HERO_IMAGE}
            alt="Night football stadium pitch under floodlights"
            referrerPolicy="no-referrer"
            onError={() => setHeroError(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#080B0D] via-[#080B0D]/75 to-[#080B0D]/25"
          aria-hidden="true"
        />
        <div className="relative z-10 p-6 sm:p-8 max-w-2xl space-y-1.5">
          <p className="text-[12px] font-semibold text-[#22D3EE]">
            EPL · La Liga · Serie A · Bundesliga · NPFL · GPL · KPL
          </p>
          <h1 className="text-[clamp(1.6rem,3vw,2.25rem)] font-bold tracking-tight text-[#EFF4F6]">
            AI Match Predictions
          </h1>
          <p className="text-[14px] text-[#C7D3D8]">
            Expected goals (xG), recent five-match form, and confidence-weighted picks across European and African domestic leagues. Add any pick directly to the Slip Optimiser.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {LEAGUES.map((lg) => (
            <button
              key={lg}
              type="button"
              onClick={() => setLeagueFilter(lg)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors whitespace-nowrap ${
                leagueFilter === lg
                  ? 'border-[#06B6D4]/50 bg-[#06B6D4]/10 text-[#22D3EE]'
                  : 'border-[#1B262B] bg-[#101619] text-[#94A6AE] hover:text-[#EFF4F6]'
              }`}
            >
              {lg}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[#667982] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search team or league…"
              aria-label="Search predictions"
              className="h-9 pl-8 pr-3 rounded-lg border border-[#1B262B] bg-[#101619] text-[13px] text-[#EFF4F6] placeholder:text-[#667982] focus:border-[#06B6D4] focus:outline-none w-52"
            />
          </div>
          <label className="flex items-center gap-2 text-[12px] text-[#94A6AE]">
            <span>Min {minConf}%</span>
            <input
              type="range"
              min="60"
              max="84"
              value={minConf}
              onChange={(e) => setMinConf(Number(e.target.value))}
              className="w-20 accent-[#06B6D4]"
            />
          </label>
        </div>
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-10 text-center space-y-2">
          <p className="text-[15px] font-semibold text-[#EFF4F6]">No matching predictions</p>
          <p className="text-[13px] text-[#667982]">Lower the minimum confidence slider or reset league filters.</p>
          <button
            type="button"
            onClick={() => {
              setLeagueFilter('All');
              setQuery('');
              setMinConf(60);
            }}
            className="mt-2 h-9 px-4 rounded-lg border border-[#26373E] text-[13px] font-medium text-[#06B6D4]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((p) => (
            <article
              key={p.id}
              className="rounded-xl border border-[#1B262B] bg-[#101619] p-5 flex flex-col justify-between gap-4 hover:border-[#26373E] transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[#94A6AE]">{p.league} · {p.kickoff}</span>
                  <span className="font-mono font-semibold text-[#22D3EE] tabular-nums">
                    {p.confidence}% conf
                  </span>
                </div>

                <div>
                  <h2 className="text-[16px] font-bold text-[#EFF4F6]">
                    {p.homeTeam} vs {p.awayTeam}
                  </h2>
                  <p className="mt-1 text-[13px] text-[#94A6AE] leading-relaxed">{p.rationale}</p>
                </div>

                {/* xG & Form */}
                <div className="grid grid-cols-2 gap-3 rounded-lg bg-[#0C1114] border border-[#1B262B] p-3 text-[12px]">
                  <div>
                    <p className="text-[#667982]">Expected Goals (xG)</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#EFF4F6] tabular-nums">
                      {p.xGHome.toFixed(2)} – {p.xGAway.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#667982]">Home Form</p>
                    <div className="mt-1 flex gap-1">
                      {p.homeForm.map((f, i) => (
                        <span
                          key={i}
                          className={`font-mono text-[11px] font-bold ${
                            f === 'W' ? 'text-[#22D3EE]' : f === 'D' ? 'text-amber-400' : 'text-rose-400'
                          }`}
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#1B262B] flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] text-[#667982]">{p.market}</p>
                  <p className="text-[14px] font-semibold text-[#EFF4F6]">
                    {p.pick}{' '}
                    <span className="font-mono text-[#06B6D4] tabular-nums ml-1">
                      @{p.odds.toFixed(2)}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAdd(p)}
                  className="h-9 px-3 rounded-lg bg-[#06B6D4]/15 border border-[#06B6D4]/35 hover:bg-[#06B6D4] hover:text-[#03161A] text-[12px] font-semibold text-[#22D3EE] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add to Slip</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <AdPlacementSlot
        slotId="predictions-leaderboard"
        variant="leaderboard"
        dimensions="728 × 90"
        label="Advertisement"
        placement={adPlacement}
        onBookSlot={onBookAdSlot}
        onClearPlacement={onClearAdPlacement}
      />
    </div>
  );
}
