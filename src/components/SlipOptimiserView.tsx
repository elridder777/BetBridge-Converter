import { useState } from 'react';
import {
  Bell,
  BookmarkCheck,
  Plus,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react';
import { BOOKMAKERS, MATCH_POOL, SAFE_BET_TIERS } from '../data/mockData';
import type {
  CurrencyCode,
  NotificationPrefs,
  SavedSlip,
  Selection,
} from '../types';
import {
  calculateImpliedProbability,
  calculateTotalOdds,
  classifyRiskLevel,
  formatMoney,
  generateDeterministicCode,
  getAverageConfidence,
  getTargetBookmakers,
} from '../utils/betting';

interface SlipOptimiserViewProps {
  selections: Selection[];
  bookmakerId: string;
  slipName: string;
  onChangeSelections: (next: Selection[]) => void;
  onChangeBookmakerId: (id: string) => void;
  onChangeSlipName: (name: string) => void;
  currency: CurrencyCode;
  savedSlips: SavedSlip[];
  onSaveSlip: (slip: SavedSlip) => void;
  onDeleteSavedSlip: (id: string) => void;
  notifications: NotificationPrefs;
  onUpdateNotifications: (next: NotificationPrefs) => void;
  onTriggerTestNotification: () => void;
  onNotify: (title: string, message: string, tone?: 'emerald' | 'amber' | 'sky' | 'rose') => void;
}

export function SlipOptimiserView({
  selections,
  bookmakerId,
  slipName,
  onChangeSelections,
  onChangeBookmakerId,
  onChangeSlipName,
  currency,
  savedSlips,
  onSaveSlip,
  onDeleteSavedSlip,
  notifications,
  onUpdateNotifications,
  onTriggerTestNotification,
  onNotify,
}: SlipOptimiserViewProps) {
  const convertible = getTargetBookmakers(BOOKMAKERS);
  const [stake, setStake] = useState<number>(2000);
  const [swapIndex, setSwapIndex] = useState<number | null>(null);
  const [showAddPicker, setShowAddPicker] = useState(false);

  const totalOdds = calculateTotalOdds(selections);
  const impliedProb = calculateImpliedProbability(totalOdds);
  const risk = classifyRiskLevel(totalOdds, selections.length);
  const avgConfidence = getAverageConfidence(selections);
  const potentialReturn = stake * totalOdds;

  const existingIds = new Set(selections.map((s) => s.matchId));
  const availablePool = MATCH_POOL.filter((m) => !existingIds.has(m.matchId));

  const handleUpdateOdds = (idx: number, raw: string) => {
    const parsed = parseFloat(raw);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.min(25, Math.max(1.01, parsed));
    onChangeSelections(
      selections.map((sel, i) => (i === idx ? { ...sel, odds: clamped, status: 'adjusted' } : sel))
    );
  };

  const handleSwapLeg = (idx: number, replacement: Selection) => {
    onChangeSelections(
      selections.map((sel, i) => (i === idx ? { ...replacement } : sel))
    );
    setSwapIndex(null);
    onNotify('Leg Swapped', `Replaced with ${replacement.homeTeam} vs ${replacement.awayTeam} (${replacement.pick}).`, 'emerald');
  };

  const handleRemoveLeg = (idx: number) => {
    if (selections.length <= 1) {
      onNotify('Minimum 1 Selection', 'A slip needs at least one selection.', 'amber');
      return;
    }
    onChangeSelections(selections.filter((_, i) => i !== idx));
  };

  const handleAddLeg = (leg: Selection) => {
    onChangeSelections([...selections, leg]);
    setShowAddPicker(false);
    onNotify('Leg Added', `Added ${leg.homeTeam} vs ${leg.awayTeam} to slip.`, 'emerald');
  };

  const handleSave = () => {
    if (selections.length === 0) return;
    const cleanName = slipName.trim() || `Custom Slip (${selections.length} legs)`;
    const code = generateDeterministicCode(
      `opt:${cleanName}:${selections.map((s) => `${s.matchId}:${s.odds}`).join(',')}`,
      6
    );
    const saved: SavedSlip = {
      id: `saved-${Date.now()}`,
      name: cleanName,
      bookmakerId,
      code,
      savedAt: new Date().toISOString(),
      stake,
      totalOdds,
      riskLevel: risk,
      selections,
    };
    onSaveSlip(saved);
    onNotify(
      'Slip Saved to Profile',
      `"${cleanName}" (${code}) saved locally at ${totalOdds.toFixed(2)} odds.`,
      'emerald'
    );
  };

  const handleLoadPreset = (tierId: string) => {
    const preset = SAFE_BET_TIERS.find((t) => t.id === tierId);
    if (!preset) return;
    onChangeSelections(preset.selections.map((s) => ({ ...s })));
    onChangeBookmakerId(preset.bookmakerId);
    onChangeSlipName(`${preset.title} — Custom`);
    onNotify('AI Slip Loaded', `Loaded ${preset.title} into the Slip Optimiser.`, 'sky');
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#1B262B] pb-6">
        <div className="space-y-1.5">
          <h1 className="text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight text-[#EFF4F6]">
            Slip Optimiser
          </h1>
          <p className="text-[14px] text-[#94A6AE] max-w-2xl">
            Edit AI-generated slips, swap weak legs, fine-tune target odds, and save custom slips directly to your profile — totally free with automated push alerts for match updates.
          </p>
        </div>

        {/* AI Preset Loader */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-[#667982]">Load AI Slip:</span>
          {SAFE_BET_TIERS.slice(0, 4).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleLoadPreset(t.id)}
              className="px-3 py-1.5 rounded-lg border border-[#1B262B] bg-[#101619] hover:border-[#06B6D4]/50 text-[12px] font-medium text-[#94A6AE] hover:text-[#EFF4F6] transition-colors"
            >
              {t.title}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
        {/* Left: Editable Selections List */}
        <div className="space-y-4">
          <div className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#1B262B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <label htmlFor="optimiser-slip-name" className="sr-only">
                  Custom Slip Name
                </label>
                <input
                  id="optimiser-slip-name"
                  type="text"
                  value={slipName}
                  onChange={(e) => onChangeSlipName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[14px] font-semibold text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
                  placeholder="Custom Slip Name"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <select
                  aria-label="Target bookmaker for saved slip"
                  value={bookmakerId}
                  onChange={(e) => onChangeBookmakerId(e.target.value)}
                  className="h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
                >
                  {convertible.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowAddPicker((prev) => !prev)}
                  className="h-10 px-3 rounded-lg border border-[#06B6D4]/40 bg-[#06B6D4]/10 hover:bg-[#06B6D4]/20 text-[13px] font-semibold text-[#22D3EE] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Leg</span>
                </button>
              </div>
            </div>

            {showAddPicker && (
              <div className="p-4 border-b border-[#1B262B] bg-[#0C1114] space-y-2.5">
                <p className="text-[12px] font-semibold text-[#EFF4F6]">
                  Add a match from today&apos;s AI pool
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                  {availablePool.slice(0, 10).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleAddLeg(item)}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#1B262B] bg-[#101619] hover:border-[#06B6D4]/50 p-2.5 text-left transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-[12px] font-medium text-[#EFF4F6] truncate">
                          {item.homeTeam} vs {item.awayTeam}
                        </p>
                        <p className="text-[11px] text-[#667982] truncate">
                          {item.market}: {item.pick} · {item.confidence}%
                        </p>
                      </div>
                      <span className="font-mono text-[12px] font-semibold text-[#06B6D4] tabular-nums shrink-0">
                        {item.odds.toFixed(2)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="divide-y divide-[#1B262B]">
              {selections.map((sel, idx) => (
                <div key={`${sel.id}-${idx}`} className="p-4 sm:px-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[#EFF4F6]">
                        {sel.homeTeam} vs {sel.awayTeam}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#94A6AE]">
                        {sel.league} · {sel.market}: <span className="text-[#EFF4F6]">{sel.pick}</span> ·{' '}
                        <span className="font-mono text-[#22D3EE]">{sel.confidence}% conf</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <label htmlFor={`odds-input-${idx}`} className="text-[11px] text-[#667982]">
                        Odds
                      </label>
                      <input
                        id={`odds-input-${idx}`}
                        type="number"
                        step="0.01"
                        min="1.01"
                        max="25"
                        value={sel.odds}
                        onChange={(e) => handleUpdateOdds(idx, e.target.value)}
                        className="w-20 h-9 px-2 rounded-md border border-[#1B262B] bg-[#080B0D] font-mono text-[13px] font-semibold text-[#06B6D4] text-right tabular-nums focus:border-[#06B6D4] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setSwapIndex(swapIndex === idx ? null : idx)}
                        className="h-9 px-2.5 rounded-md border border-[#1B262B] bg-[#0C1114] hover:border-[#06B6D4]/50 text-[12px] font-medium text-[#94A6AE] hover:text-[#EFF4F6] inline-flex items-center gap-1"
                        aria-label={`Swap leg ${sel.homeTeam} vs ${sel.awayTeam}`}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Swap</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveLeg(idx)}
                        className="h-9 w-9 rounded-md border border-[#1B262B] bg-[#0C1114] hover:border-rose-500/40 text-[#667982] hover:text-rose-400 inline-flex items-center justify-center"
                        aria-label={`Remove ${sel.homeTeam} vs ${sel.awayTeam}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {swapIndex === idx && (
                    <div className="rounded-lg border border-[#1B262B] bg-[#0C1114] p-3 space-y-2">
                      <p className="text-[12px] font-medium text-[#94A6AE]">
                        Choose replacement fixture for {sel.homeTeam} vs {sel.awayTeam}:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {availablePool.slice(0, 6).map((alt) => (
                          <button
                            key={alt.id}
                            type="button"
                            onClick={() => handleSwapLeg(idx, alt)}
                            className="flex items-center justify-between gap-2 rounded-md border border-[#1B262B] bg-[#101619] hover:border-[#06B6D4]/50 px-3 py-2 text-left text-[12px]"
                          >
                            <span className="text-[#EFF4F6] truncate">
                              {alt.homeTeam} v {alt.awayTeam} ({alt.pick})
                            </span>
                            <span className="font-mono text-[#06B6D4] tabular-nums">{alt.odds.toFixed(2)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Saved Custom Slips */}
          <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#EFF4F6]">
                Saved Custom Slips ({savedSlips.length})
              </h2>
              <span className="text-[12px] text-[#667982]">Synced to your browser profile</span>
            </div>

            {savedSlips.length === 0 ? (
              <p className="text-[13px] text-[#667982] py-3">
                No custom slips saved yet. Adjust legs above and click &ldquo;Save Slip to Profile&rdquo;.
              </p>
            ) : (
              <div className="divide-y divide-[#1B262B]">
                {savedSlips.map((slip) => (
                  <div key={slip.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-[13px] font-semibold text-[#EFF4F6]">{slip.name}</p>
                      <p className="text-[12px] font-mono text-[#94A6AE] tabular-nums">
                        {slip.code} · {slip.selections.length} legs · {slip.totalOdds.toFixed(2)} odds · {slip.riskLevel} Risk
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onChangeSelections(slip.selections);
                          onChangeBookmakerId(slip.bookmakerId);
                          onChangeSlipName(slip.name);
                          setStake(slip.stake);
                        }}
                        className="h-8 px-3 rounded-md border border-[#1B262B] text-[12px] font-medium text-[#94A6AE] hover:text-[#EFF4F6]"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSavedSlip(slip.id)}
                        className="h-8 w-8 rounded-md border border-[#1B262B] text-[#667982] hover:text-rose-400 inline-flex items-center justify-center"
                        aria-label={`Delete saved slip ${slip.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Slip Summary + Push Notifications */}
        <aside className="space-y-5">
          <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-5 space-y-4">
            <h2 className="text-[15px] font-semibold text-[#EFF4F6]">Slip Summary</h2>

            <dl className="space-y-2.5 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-[#94A6AE]">Selections</dt>
                <dd className="font-mono font-semibold text-[#EFF4F6] tabular-nums">{selections.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#94A6AE]">Total Odds</dt>
                <dd className="font-mono text-[18px] font-bold text-[#06B6D4] tabular-nums">
                  {totalOdds.toFixed(2)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#94A6AE]">Implied Probability</dt>
                <dd className="font-mono text-[#EFF4F6] tabular-nums">{impliedProb.toFixed(2)}%</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#94A6AE]">Avg Confidence</dt>
                <dd className="font-mono text-[#22D3EE] tabular-nums">{avgConfidence}%</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#94A6AE]">Risk Rating</dt>
                <dd className="font-semibold text-[#EFF4F6]">{risk}</dd>
              </div>
            </dl>

            <div className="pt-3 border-t border-[#1B262B] space-y-2">
              <label htmlFor="optimiser-stake" className="block text-[12px] font-medium text-[#94A6AE]">
                Stake ({currency})
              </label>
              <input
                id="optimiser-stake"
                type="number"
                min="100"
                step="100"
                value={stake}
                onChange={(e) => setStake(Math.max(0, Number(e.target.value)))}
                className="w-full h-11 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] font-mono text-[15px] font-semibold text-[#EFF4F6] tabular-nums focus:border-[#06B6D4] focus:outline-none"
              />
              <div className="flex justify-between items-baseline pt-1">
                <span className="text-[12px] text-[#667982]">Potential Return</span>
                <span className="font-mono text-[17px] font-bold text-[#22D3EE] tabular-nums">
                  {formatMoney(potentialReturn, currency)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="w-full h-11 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <BookmarkCheck className="h-4 w-4" />
              <span>Save Slip to Profile</span>
            </button>
          </div>

          {/* Automated Push Notifications Card */}
          <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[14px] font-semibold text-[#EFF4F6] flex items-center gap-1.5">
                  <Bell className="h-4 w-4 text-[#06B6D4]" />
                  <span>Push Alerts (Free)</span>
                </h2>
                <p className="mt-0.5 text-[12px] text-[#667982]">
                  Automated match updates & prediction drops
                </p>
              </div>
              <input
                type="checkbox"
                aria-label="Enable push notifications"
                checked={notifications.enabled}
                onChange={(e) => {
                  const enabled = e.target.checked;
                  onUpdateNotifications({ ...notifications, enabled });
                  if (enabled && typeof Notification !== 'undefined' && Notification.permission === 'default') {
                    Notification.requestPermission().catch(() => {});
                  }
                  onNotify(
                    enabled ? 'Push Alerts Enabled' : 'Push Alerts Paused',
                    enabled
                      ? 'You will receive automated match updates and AI prediction alerts.'
                      : 'Notifications have been muted.',
                    enabled ? 'emerald' : 'amber'
                  );
                }}
                className="h-4 w-4 accent-[#06B6D4] mt-1 cursor-pointer"
              />
            </div>

            <div className="space-y-2.5 text-[13px]">
              {[
                { key: 'matchUpdates' as const, label: 'Match kickoffs & score updates' },
                { key: 'predictionAlerts' as const, label: 'New high-confidence AI predictions' },
                { key: 'oddsMovements' as const, label: 'Significant odds drop alerts' },
                { key: 'safeSlipDrops' as const, label: 'Daily Safe Bets slip drops' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-2 cursor-pointer text-[#94A6AE] hover:text-[#EFF4F6]"
                >
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={notifications[item.key]}
                    disabled={!notifications.enabled}
                    onChange={(e) =>
                      onUpdateNotifications({
                        ...notifications,
                        [item.key]: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#06B6D4] cursor-pointer disabled:opacity-40"
                  />
                </label>
              ))}
            </div>

            <button
              type="button"
              onClick={onTriggerTestNotification}
              className="w-full h-9 rounded-lg border border-[#1B262B] bg-[#0C1114] hover:border-[#06B6D4]/50 text-[12px] font-medium text-[#EFF4F6] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Send className="h-3.5 w-3.5 text-[#06B6D4]" />
              <span>Send Test Match Alert</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
