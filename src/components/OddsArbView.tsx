import { useState } from 'react';
import { Calculator } from 'lucide-react';
import { ARB_OPPORTUNITIES, BOOKMAKER_MAP } from '../data/mockData';
import type { CurrencyCode } from '../types';
import { calculateArbitrage, formatMoney } from '../utils/betting';
import { BookmakerMark } from './BookmakerBadge';

interface OddsArbViewProps {
  currency: CurrencyCode;
}

export function OddsArbView({ currency }: OddsArbViewProps) {
  const [totalStake, setTotalStake] = useState(50000);
  const [customOddsA, setCustomOddsA] = useState(2.16);
  const [customOddsB, setCustomOddsB] = useState(1.98);
  const [selectedMatch, setSelectedMatch] = useState(ARB_OPPORTUNITIES[0].match);

  const calc = calculateArbitrage(totalStake, customOddsA, customOddsB);

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-[#1B262B] pb-6 space-y-1.5">
        <h1 className="text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight text-[#EFF4F6]">
          Odds Comparison & Arbitrage
        </h1>
        <p className="text-[14px] text-[#94A6AE] max-w-2xl">
          Spot cross-bookmaker price inefficiencies where implied probability falls below 100%, then compute exact stake splits to lock in balanced returns.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        {/* Live Opportunities Table */}
        <div className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#1B262B] flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-[#EFF4F6]">Detected 2-Way Opportunities</h2>
            <span className="text-[12px] text-[#667982] font-mono tabular-nums">
              {ARB_OPPORTUNITIES.length} active lines
            </span>
          </div>

          <div className="divide-y divide-[#1B262B]">
            {ARB_OPPORTUNITIES.map((opp) => {
              const res = calculateArbitrage(totalStake, opp.legA.odds, opp.legB.odds);
              const bookA = BOOKMAKER_MAP[opp.legA.bookmakerId];
              const bookB = BOOKMAKER_MAP[opp.legB.bookmakerId];
              const isSelected = selectedMatch === opp.match;

              return (
                <div
                  key={opp.id}
                  className={`p-5 transition-colors ${isSelected ? 'bg-[#06B6D4]/[0.05]' : 'hover:bg-[#151D21]'}`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                    <div>
                      <p className="text-[15px] font-semibold text-[#EFF4F6]">{opp.match}</p>
                      <p className="text-[12px] text-[#667982]">
                        {opp.league} · {opp.market} · {opp.kickoff} · Updated {opp.updatedLabel}
                      </p>
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      <p className="font-mono text-[16px] font-bold text-[#06B6D4] tabular-nums">
                        +{res.edgePercent.toFixed(2)}% edge
                      </p>
                      <p className="text-[11px] font-mono text-[#94A6AE] tabular-nums">
                        Est. profit {formatMoney(res.guaranteedProfit, currency)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-center">
                    <div className="rounded-lg border border-[#1B262B] bg-[#0C1114] p-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {bookA && <BookmakerMark bookmaker={bookA} size="sm" />}
                        <div className="min-w-0">
                          <p className="text-[12px] font-medium text-[#EFF4F6] truncate">{opp.legA.outcome}</p>
                          <p className="text-[11px] text-[#667982]">{bookA?.name}</p>
                        </div>
                      </div>
                      <span className="font-mono text-[15px] font-bold text-[#EFF4F6] tabular-nums">
                        {opp.legA.odds.toFixed(2)}
                      </span>
                    </div>

                    <div className="rounded-lg border border-[#1B262B] bg-[#0C1114] p-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {bookB && <BookmakerMark bookmaker={bookB} size="sm" />}
                        <div className="min-w-0">
                          <p className="text-[12px] font-medium text-[#EFF4F6] truncate">{opp.legB.outcome}</p>
                          <p className="text-[11px] text-[#667982]">{bookB?.name}</p>
                        </div>
                      </div>
                      <span className="font-mono text-[15px] font-bold text-[#EFF4F6] tabular-nums">
                        {opp.legB.odds.toFixed(2)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setCustomOddsA(opp.legA.odds);
                        setCustomOddsB(opp.legB.odds);
                        setSelectedMatch(opp.match);
                      }}
                      className="h-10 px-3.5 rounded-lg border border-[#06B6D4]/40 bg-[#06B6D4]/10 hover:bg-[#06B6D4] hover:text-[#03161A] text-[12px] font-semibold text-[#22D3EE] transition-colors whitespace-nowrap"
                    >
                      Calculate Split
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Interactive Arbitrage Calculator */}
        <aside className="rounded-xl border border-[#1B262B] bg-[#101619] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-[#06B6D4]" />
            <h2 className="text-[15px] font-semibold text-[#EFF4F6]">Arbitrage Calculator</h2>
          </div>
          <p className="text-[12px] text-[#667982]">Loaded: {selectedMatch}</p>

          <div className="space-y-3">
            <div>
              <label htmlFor="arb-stake" className="block text-[12px] font-medium text-[#94A6AE] mb-1">
                Total Bankroll to Stake ({currency})
              </label>
              <input
                id="arb-stake"
                type="number"
                min="100"
                step="500"
                value={totalStake}
                onChange={(e) => setTotalStake(Math.max(0, Number(e.target.value)))}
                className="w-full h-11 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] font-mono text-[15px] font-semibold text-[#EFF4F6] tabular-nums focus:border-[#06B6D4] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="arb-odds-a" className="block text-[12px] font-medium text-[#94A6AE] mb-1">
                  Outcome A Odds
                </label>
                <input
                  id="arb-odds-a"
                  type="number"
                  step="0.01"
                  min="1.01"
                  value={customOddsA}
                  onChange={(e) => setCustomOddsA(Math.max(1.01, Number(e.target.value)))}
                  className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] font-mono text-[14px] font-semibold text-[#EFF4F6] tabular-nums focus:border-[#06B6D4] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="arb-odds-b" className="block text-[12px] font-medium text-[#94A6AE] mb-1">
                  Outcome B Odds
                </label>
                <input
                  id="arb-odds-b"
                  type="number"
                  step="0.01"
                  min="1.01"
                  value={customOddsB}
                  onChange={(e) => setCustomOddsB(Math.max(1.01, Number(e.target.value)))}
                  className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] font-mono text-[14px] font-semibold text-[#EFF4F6] tabular-nums focus:border-[#06B6D4] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div
            className={`rounded-xl border p-4 space-y-2.5 ${
              calc.isArbitrage
                ? 'border-[#06B6D4]/35 bg-[#06B6D4]/[0.07]'
                : 'border-rose-500/30 bg-rose-500/[0.06]'
            }`}
          >
            <div className="flex justify-between items-baseline">
              <span className="text-[12px] text-[#94A6AE]">Implied Probability Sum</span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  calc.isArbitrage ? 'text-[#22D3EE]' : 'text-rose-400'
                }`}
              >
                {calc.impliedSumPercent.toFixed(2)}%
              </span>
            </div>
            <div className="flex justify-between items-baseline">
              <span className="text-[12px] text-[#94A6AE]">Guaranteed Profit</span>
              <span
                className={`font-mono text-[18px] font-bold tabular-nums ${
                  calc.isArbitrage ? 'text-[#06B6D4]' : 'text-rose-400'
                }`}
              >
                {calc.guaranteedProfit >= 0 ? '+' : ''}
                {formatMoney(calc.guaranteedProfit, currency)}
              </span>
            </div>
            <p className="text-[12px] text-[#94A6AE]">
              {calc.isArbitrage
                ? `ROI: +${calc.roiPercent.toFixed(2)}% guaranteed regardless of outcome.`
                : 'No arbitrage window at these odds (implied sum exceeds 100%).'}
            </p>
          </div>

          <dl className="divide-y divide-[#1B262B] text-[13px]">
            <div className="py-2.5 flex justify-between">
              <dt className="text-[#94A6AE]">Stake on Outcome A</dt>
              <dd className="font-mono font-semibold text-[#EFF4F6] tabular-nums">
                {formatMoney(calc.stakeA, currency)}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-[#94A6AE]">Stake on Outcome B</dt>
              <dd className="font-mono font-semibold text-[#EFF4F6] tabular-nums">
                {formatMoney(calc.stakeB, currency)}
              </dd>
            </div>
            <div className="pt-2.5 flex justify-between">
              <dt className="text-[#94A6AE]">Equalized Payout</dt>
              <dd className="font-mono font-semibold text-[#22D3EE] tabular-nums">
                {formatMoney(Math.min(calc.payoutA, calc.payoutB), currency)}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
