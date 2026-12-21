import { Bell, LogOut, Send, Trash2, X } from 'lucide-react';
import type {
  CurrencyCode,
  NotificationPrefs,
  PlanTier,
  SavedSlip,
  UserProfile,
} from '../types';
import { CURRENCY_CONFIG } from '../utils/betting';

interface ProfileDrawerProps {
  user: UserProfile;
  savedSlips: SavedSlip[];
  onClose: () => void;
  onChangePlan: (plan: PlanTier) => void;
  onChangeCurrency: (currency: CurrencyCode) => void;
  onUpdateNotifications: (prefs: NotificationPrefs) => void;
  onTriggerTestAlert: () => void;
  onLoadSavedSlip: (slip: SavedSlip) => void;
  onDeleteSavedSlip: (id: string) => void;
  onLogout: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
}

export function ProfileDrawer({
  user,
  savedSlips,
  onClose,
  onChangePlan,
  onChangeCurrency,
  onUpdateNotifications,
  onTriggerTestAlert,
  onLoadSavedSlip,
  onDeleteSavedSlip,
  onLogout,
  onOpenAuth,
}: ProfileDrawerProps) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Account and notification preferences">
      <div className="w-full max-w-md h-full overflow-y-auto border-l border-[#1B262B] bg-[#0C1114] p-6 space-y-6">
        <div className="flex items-start justify-between gap-3 border-b border-[#1B262B] pb-4">
          <div>
            <h2 className="text-[18px] font-bold text-[#EFF4F6]">
              {user.isLoggedIn ? user.name : 'Profile & Alerts'}
            </h2>
            <p className="text-[12px] text-[#94A6AE]">
              {user.isLoggedIn ? user.email : 'Local browser profile · free access enabled'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#667982] hover:text-[#EFF4F6]"
            aria-label="Close profile drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Plan & Currency */}
        <div className="space-y-4">
          <div>
            <p className="text-[12px] font-semibold text-[#EFF4F6] mb-2">
              Safe Bets Access Tier (All Free)
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {(['Free', 'Weekly', 'Pro'] as PlanTier[]).map((plan) => (
                <button
                  key={plan}
                  type="button"
                  onClick={() => onChangePlan(plan)}
                  className={`h-9 rounded-lg border text-[12px] font-semibold transition-colors ${
                    user.plan === plan
                      ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-[#22D3EE]'
                      : 'border-[#1B262B] bg-[#101619] text-[#94A6AE] hover:text-[#EFF4F6]'
                  }`}
                >
                  {plan}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="drawer-currency" className="block text-[12px] font-semibold text-[#EFF4F6] mb-1.5">
              Display Currency
            </label>
            <select
              id="drawer-currency"
              value={user.currency}
              onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
              className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#101619] text-[13px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
            >
              {(Object.keys(CURRENCY_CONFIG) as CurrencyCode[]).map((code) => (
                <option key={code} value={code}>
                  {code} ({CURRENCY_CONFIG[code].symbol}) — {CURRENCY_CONFIG[code].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Push Notifications */}
        <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-semibold text-[#EFF4F6] flex items-center gap-1.5">
              <Bell className="h-4 w-4 text-[#06B6D4]" />
              <span>Automated Push Alerts</span>
            </h3>
            <input
              type="checkbox"
              aria-label="Toggle automated push alerts"
              checked={user.notifications.enabled}
              onChange={(e) =>
                onUpdateNotifications({ ...user.notifications, enabled: e.target.checked })
              }
              className="h-4 w-4 accent-[#06B6D4] cursor-pointer"
            />
          </div>

          <div className="space-y-2 text-[12px] text-[#94A6AE]">
            {[
              { key: 'matchUpdates' as const, label: 'Match kickoffs & goal updates' },
              { key: 'predictionAlerts' as const, label: 'AI prediction drops' },
              { key: 'oddsMovements' as const, label: 'Sharp odds movements' },
              { key: 'safeSlipDrops' as const, label: 'Daily Safe Bets alerts' },
            ].map((item) => (
              <label key={item.key} className="flex items-center justify-between cursor-pointer">
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={user.notifications[item.key]}
                  disabled={!user.notifications.enabled}
                  onChange={(e) =>
                    onUpdateNotifications({
                      ...user.notifications,
                      [item.key]: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-[#06B6D4] disabled:opacity-40"
                />
              </label>
            ))}
          </div>

          <button
            type="button"
            onClick={onTriggerTestAlert}
            className="w-full h-9 rounded-lg border border-[#1B262B] bg-[#080B0D] hover:border-[#06B6D4]/50 text-[12px] font-medium text-[#EFF4F6] inline-flex items-center justify-center gap-1.5"
          >
            <Send className="h-3.5 w-3.5 text-[#06B6D4]" />
            <span>Send Test Push Alert</span>
          </button>
        </div>

        {/* Saved Slips */}
        <div className="space-y-2.5">
          <h3 className="text-[14px] font-semibold text-[#EFF4F6]">
            Saved Custom Slips ({savedSlips.length})
          </h3>
          {savedSlips.length === 0 ? (
            <p className="text-[12px] text-[#667982] rounded-lg border border-[#1B262B] bg-[#101619] p-3.5">
              Save slips from the Slip Optimiser to access them here anytime.
            </p>
          ) : (
            <div className="space-y-2">
              {savedSlips.map((slip) => (
                <div
                  key={slip.id}
                  className="rounded-lg border border-[#1B262B] bg-[#101619] p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[#EFF4F6] truncate">{slip.name}</p>
                    <p className="text-[11px] font-mono text-[#94A6AE] tabular-nums">
                      {slip.code} · {slip.selections.length} legs · {slip.totalOdds.toFixed(2)} odds
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onLoadSavedSlip(slip)}
                      className="h-7 px-2.5 rounded border border-[#1B262B] text-[11px] font-medium text-[#06B6D4] hover:border-[#06B6D4]/50"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSavedSlip(slip.id)}
                      className="h-7 w-7 rounded border border-[#1B262B] text-[#667982] hover:text-rose-400 inline-flex items-center justify-center"
                      aria-label={`Delete ${slip.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Auth Footer */}
        <div className="pt-4 border-t border-[#1B262B]">
          {user.isLoggedIn ? (
            <button
              type="button"
              onClick={onLogout}
              className="w-full h-10 rounded-lg border border-[#1B262B] bg-[#101619] hover:border-rose-500/40 text-[13px] font-medium text-[#94A6AE] hover:text-rose-300 inline-flex items-center justify-center gap-2"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth('login');
                }}
                className="flex-1 h-10 rounded-lg border border-[#1B262B] bg-[#101619] text-[13px] font-medium text-[#EFF4F6]"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth('signup');
                }}
                className="flex-1 h-10 rounded-lg bg-[#06B6D4] text-[13px] font-semibold text-[#03161A]"
              >
                Sign Up
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
