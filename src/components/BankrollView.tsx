import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { BOOKMAKERS, BOOKMAKER_MAP } from '../data/mockData';
import type { BankrollEntry, CurrencyCode } from '../types';
import {
  calculateBankrollStats,
  calculateKellyStake,
  formatMoney,
  getTargetBookmakers,
} from '../utils/betting';

interface BankrollViewProps {
  startingBankroll: number;
  entries: BankrollEntry[];
  currency: CurrencyCode;
  onAddEntry: (entry: BankrollEntry) => void;
  onUpdateStatus: (id: string, status: BankrollEntry['status']) => void;
  onDeleteEntry: (id: string) => void;
  onNotify: (title: string, message: string, tone?: 'emerald' | 'amber' | 'sky' | 'rose') => void;
}

export function BankrollView({
  startingBankroll,
  entries,
  currency,
  onAddEntry,
  onUpdateStatus,
  onDeleteEntry,
  onNotify,
}: BankrollViewProps) {
  const convertible = getTargetBookmakers(BOOKMAKERS);
  const stats = calculateBankrollStats(startingBankroll, entries);

  const [title, setTitle] = useState('');
  const [bookmakerId, setBookmakerId] = useState('sportybet');
  const [odds, setOdds] = useState('2.15');
  const [stake, setStake] = useState('5000');

  // Kelly calculator
  const [kellyOdds, setKellyOdds] = useState(2.15);
  const [kellyProb, setKellyProb] = useState(52);
  const kelly = calculateKellyStake(stats.currentBalance, kellyOdds, kellyProb, 0.5);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onNotify('Enter Slip Title', 'Add a short label to track this bet.', 'amber');
      return;
    }
    const parsedOdds = Math.max(1.01, parseFloat(odds) || 1.5);
    const parsedStake = Math.max(100, parseFloat(stake) || 1000);
    onAddEntry({
      id: `br-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      title: title.trim(),
      bookmakerId,
      odds: parsedOdds,
      stake: parsedStake,
      status: 'pending',
    });
    setTitle('');
    onNotify('Bet Logged', `Added "${title.trim()}" to your bankroll tracker.`, 'emerald');
  };

  // Build SVG equity curve path
  const balances = stats.equityCurve.map((pt) => pt.balance);
  const minVal = Math.min(...balances, startingBankroll * 0.9);
  const maxVal = Math.max(...balances, startingBankroll * 1.1);
  const range = Math.max(1, maxVal - minVal);
  const svgW = 640;
  const svgH = 160;
  const points = stats.equityCurve.map((pt, i) => {
    const x = stats.equityCurve.length === 1 ? svgW / 2 : (i / (stats.equityCurve.length - 1)) * (svgW - 24) + 12;
    const y = svgH - 18 - ((pt.balance - minVal) / range) * (svgH - 36);
    return { x, y, ...pt };
  });
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${svgH - 12} L ${points[0].x.toFixed(1)} ${svgH - 12} Z`;

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-[#1B262B] pb-6 space-y-1.5">
        <h1 className="text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight text-[#EFF4F6]">
          Bankroll Tracker
        </h1>
        <p className="text-[14px] text-[#94A6AE] max-w-2xl">
          Track settled and pending slips locally in your browser, monitor ROI and win rate, and size stakes with the Half-Kelly calculator.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#1B262B] rounded-xl border border-[#1B262B] bg-[#101619]">
        <div className="p-5">
          <p className="text-[12px] text-[#667982]">Current Balance</p>
          <p className="mt-1 font-mono text-[22px] font-bold text-[#EFF4F6] tabular-nums">
            {formatMoney(stats.currentBalance, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-[12px] text-[#667982]">Net Profit / Loss</p>
          <p
            className={`mt-1 font-mono text-[22px] font-bold tabular-nums ${
              stats.netProfit >= 0 ? 'text-[#06B6D4]' : 'text-rose-400'
            }`}
          >
            {stats.netProfit >= 0 ? '+' : ''}
            {formatMoney(stats.netProfit, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-[12px] text-[#667982]">ROI %</p>
          <p
            className={`mt-1 font-mono text-[22px] font-bold tabular-nums ${
              stats.roiPercent >= 0 ? 'text-[#22D3EE]' : 'text-rose-400'
            }`}
          >
            {stats.roiPercent >= 0 ? '+' : ''}
            {stats.roiPercent.toFixed(1)}%
          </p>
        </div>
        <div className="p-5">
          <p className="text-[12px] text-[#667982]">Win Rate ({stats.winCount}W–{stats.lossCount}L)</p>
          <p className="mt-1 font-mono text-[22px] font-bold text-[#EFF4F6] tabular-nums">
            {stats.winRate.toFixed(1)}%
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
        <div className="space-y-6">
          {/* Equity Curve Chart */}
          <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[14px] font-semibold text-[#EFF4F6]">Equity Curve</h2>
              <span className="text-[12px] font-mono text-[#667982] tabular-nums">
                Pending exposure: {formatMoney(stats.pendingExposure, currency)}
              </span>
            </div>
            <div className="w-full overflow-x-auto">
              <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-40 min-w-[360px]" role="img" aria-label="Bankroll equity curve chart">
                <defs>
                  <linearGradient id="eqGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <path d={areaPath} fill="url(#eqGrad)" />
                <path d={linePath} fill="none" stroke="#06B6D4" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                {points.map((p, idx) => (
                  <circle key={idx} cx={p.x} cy={p.y} r="3.5" fill="#080B0D" stroke="#06B6D4" strokeWidth="2" />
                ))}
              </svg>
            </div>
          </div>

          {/* Bet Ledger Table */}
          <div className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#1B262B] flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#EFF4F6]">Logged Bets ({entries.length})</h2>
              <span className="text-[12px] text-[#667982]">Click status to settle</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-[#0C1114] text-[11px] text-[#667982] border-b border-[#1B262B]">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Date</th>
                    <th className="py-2.5 px-4 font-medium">Bet / Bookmaker</th>
                    <th className="py-2.5 px-3 font-medium text-right">Odds</th>
                    <th className="py-2.5 px-3 font-medium text-right">Stake</th>
                    <th className="py-2.5 px-4 font-medium">Status</th>
                    <th className="py-2.5 px-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B262B]">
                  {entries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#151D21]">
                      <td className="py-3 px-4 font-mono text-[12px] text-[#94A6AE] whitespace-nowrap tabular-nums">
                        {entry.date}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#EFF4F6]">{entry.title}</p>
                        <p className="text-[11px] text-[#667982]">
                          {BOOKMAKER_MAP[entry.bookmakerId]?.name ?? entry.bookmakerId}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-[#EFF4F6] tabular-nums">
                        {entry.odds.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-[#94A6AE] tabular-nums">
                        {formatMoney(entry.stake, currency)}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={`Set status for ${entry.title}`}
                          value={entry.status}
                          onChange={(e) => onUpdateStatus(entry.id, e.target.value as BankrollEntry['status'])}
                          className={`h-8 px-2 rounded-md border text-[12px] font-medium bg-[#080B0D] focus:outline-none ${
                            entry.status === 'won'
                              ? 'border-[#06B6D4]/40 text-[#22D3EE]'
                              : entry.status === 'lost'
                              ? 'border-rose-500/40 text-rose-400'
                              : 'border-amber-500/40 text-amber-300'
                          }`}
                        >
                          <option value="pending">Pending</option>
                          <option value="won">Won</option>
                          <option value="lost">Lost</option>
                        </select>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          className="p-1.5 text-[#667982] hover:text-rose-400 rounded"
                          aria-label={`Delete bet ${entry.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Log Bet + Half-Kelly Stake Sizing */}
        <aside className="space-y-5">
          <form onSubmit={handleSubmit} className="rounded-xl border border-[#1B262B] bg-[#101619] p-5 space-y-3.5">
            <h2 className="text-[15px] font-semibold text-[#EFF4F6]">Log New Bet</h2>
            <div>
              <label htmlFor="br-title" className="block text-[12px] text-[#94A6AE] mb-1">
                Slip Label
              </label>
              <input
                id="br-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Safe 2 Odds — EPL"
                className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="br-bookie" className="block text-[12px] text-[#94A6AE] mb-1">
                Bookmaker
              </label>
              <select
                id="br-bookie"
                value={bookmakerId}
                onChange={(e) => setBookmakerId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
              >
                {convertible.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="br-odds" className="block text-[12px] text-[#94A6AE] mb-1">
                  Odds
                </label>
                <input
                  id="br-odds"
                  type="number"
                  step="0.01"
                  min="1.01"
                  value={odds}
                  onChange={(e) => setOdds(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] font-mono text-[13px] text-[#EFF4F6] tabular-nums focus:border-[#06B6D4] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="br-stake" className="block text-[12px] text-[#94A6AE] mb-1">
                  Stake ({currency})
                </label>
                <input
                  id="br-stake"
                  type="number"
                  min="100"
                  step="100"
                  value={stake}
                  onChange={(e) => setStake(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] font-mono text-[13px] text-[#EFF4F6] tabular-nums focus:border-[#06B6D4] focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>Add Bet Entry</span>
            </button>
          </form>

          <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-5 space-y-3">
            <h2 className="text-[14px] font-semibold text-[#EFF4F6]">Half-Kelly Stake Sizer</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="kelly-odds" className="block text-[11px] text-[#94A6AE] mb-1">
                  Decimal Odds
                </label>
                <input
                  id="kelly-odds"
                  type="number"
                  step="0.05"
                  min="1.05"
                  value={kellyOdds}
                  onChange={(e) => setKellyOdds(Math.max(1.05, Number(e.target.value)))}
                  className="w-full h-9 px-2.5 rounded-md border border-[#1B262B] bg-[#080B0D] font-mono text-[13px] text-[#EFF4F6] tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="kelly-prob" className="block text-[11px] text-[#94A6AE] mb-1">
                  Est. Win Prob %
                </label>
                <input
                  id="kelly-prob"
                  type="number"
                  min="5"
                  max="95"
                  value={kellyProb}
                  onChange={(e) => setKellyProb(Math.min(95, Math.max(5, Number(e.target.value))))}
                  className="w-full h-9 px-2.5 rounded-md border border-[#1B262B] bg-[#080B0D] font-mono text-[13px] text-[#EFF4F6] tabular-nums"
                />
              </div>
            </div>
            <div className="rounded-lg border border-[#1B262B] bg-[#0C1114] p-3 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-[#667982]">Recommended Stake</p>
                <p className="font-mono text-[16px] font-bold text-[#06B6D4] tabular-nums">
                  {formatMoney(kelly.stake, currency)}
                </p>
              </div>
              <span className="font-mono text-[12px] text-[#94A6AE] tabular-nums">
                {kelly.percentage.toFixed(1)}% bankroll
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
