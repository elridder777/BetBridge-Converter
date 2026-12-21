import { useCallback, useEffect, useState } from 'react';
import {
  INITIAL_BANKROLL_ENTRIES,
  INITIAL_LIVE_FEED,
  SAFE_BET_TIERS,
} from './data/mockData';
import type {
  AdSlotId,
  AppToast,
  BankrollEntry,
  ConversionResult,
  CurrencyCode,
  CustomAdPlacement,
  LiveConversionEntry,
  NotificationPrefs,
  PageRoute,
  PlanTier,
  SavedSlip,
  Selection,
  ToolTab,
  UserProfile,
} from './types';
import { Navbar } from './components/Navbar';
import { ConverterWorkspace } from './components/ConverterWorkspace';
import { SafeBetsView } from './components/SafeBetsView';
import { SlipOptimiserView } from './components/SlipOptimiserView';
import { PredictionsView } from './components/PredictionsView';
import { OddsArbView } from './components/OddsArbView';
import { BankrollView } from './components/BankrollView';
import { PricingView } from './components/PricingView';
import { ApiDocsView } from './components/ApiDocsView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AuthModal } from './components/AuthModal';
import { ProfileDrawer } from './components/ProfileDrawer';
import { ToastStack } from './components/ToastStack';
import { AdBookingModal } from './components/AdBookingModal';
import { AdPlacementSlot } from './components/AdPlacementSlot';

const STORAGE_KEYS = {
  user: 'betbridge_user_v1',
  savedSlips: 'betbridge_saved_slips_v1',
  bankroll: 'betbridge_bankroll_v1',
  adPlacements: 'betbridge_ad_placements_v1',
};

const DEFAULT_USER: UserProfile = {
  isLoggedIn: false,
  name: 'Guest Bettor',
  email: '',
  plan: 'Free',
  currency: 'NGN',
  startingBankroll: 50000,
  notifications: {
    enabled: true,
    matchUpdates: true,
    predictionAlerts: true,
    oddsMovements: true,
    safeSlipDrops: true,
  },
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeRoute, setActiveRoute] = useState<PageRoute>('converter');
  const [activeToolTab, setActiveToolTab] = useState<ToolTab>('convert');

  // Shared Converter state
  const [bookingCode, setBookingCode] = useState('58CFLYL');
  const [sourceBookmakerId, setSourceBookmakerId] = useState('bet9ja');
  const [targetBookmakerId, setTargetBookmakerId] = useState('sportybet');
  const [inspectSeed, setInspectSeed] = useState<{ code: string; bookmakerId: string; key: number }>({
    code: '58CFLYL',
    bookmakerId: 'bet9ja',
    key: 0,
  });
  const [autoTriggerKey, setAutoTriggerKey] = useState(0);

  // Live Conversions Feed
  const [liveFeed, setLiveFeed] = useState<LiveConversionEntry[]>(INITIAL_LIVE_FEED);

  // Optimiser working slip
  const [optSelections, setOptSelections] = useState<Selection[]>(() =>
    SAFE_BET_TIERS[1].selections.map((s) => ({ ...s }))
  );
  const [optBookmakerId, setOptBookmakerId] = useState('sportybet');
  const [optSlipName, setOptSlipName] = useState('Daily Safe 5 — Customised');

  // Persisted user profile, saved slips & bankroll
  const [user, setUser] = useState<UserProfile>(() =>
    readStorage<UserProfile>(STORAGE_KEYS.user, DEFAULT_USER)
  );
  const [savedSlips, setSavedSlips] = useState<SavedSlip[]>(() =>
    readStorage<SavedSlip[]>(STORAGE_KEYS.savedSlips, [])
  );
  const [bankrollEntries, setBankrollEntries] = useState<BankrollEntry[]>(() =>
    readStorage<BankrollEntry[]>(STORAGE_KEYS.bankroll, INITIAL_BANKROLL_ENTRIES)
  );

  // Modals / Drawers / Toasts
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup' | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [toasts, setToasts] = useState<AppToast[]>([]);
  const [adModalSlot, setAdModalSlot] = useState<AdSlotId | null>(null);
  const [adPlacements, setAdPlacements] = useState<Partial<Record<AdSlotId, CustomAdPlacement>>>(() =>
    readStorage<Partial<Record<AdSlotId, CustomAdPlacement>>>(STORAGE_KEYS.adPlacements, {})
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.adPlacements, JSON.stringify(adPlacements));
    } catch {
      // ignore
    }
  }, [adPlacements]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
    } catch {
      // ignore storage quota errors
    }
  }, [user]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.savedSlips, JSON.stringify(savedSlips));
    } catch {
      // ignore
    }
  }, [savedSlips]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.bankroll, JSON.stringify(bankrollEntries));
    } catch {
      // ignore
    }
  }, [bankrollEntries]);

  const notify = useCallback(
    (title: string, message: string, tone: AppToast['tone'] = 'emerald') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleConversionComplete = (result: ConversionResult) => {
    const newEntry: LiveConversionEntry = {
      id: result.id,
      sourceBookmakerId: result.sourceBookmakerId,
      sourceCode: result.sourceCode,
      targetBookmakerId: result.targetBookmakerId,
      targetCode: result.targetCode,
      selectionsCount: result.matchedSelections.length,
      secondsAgo: 1,
    };
    setLiveFeed((prev) => [newEntry, ...prev.slice(0, 9)]);
    notify(
      'Code Converted',
      `${result.sourceCode} → ${result.targetCode} (${result.matchedSelections.length} matched, ${result.skippedSelections.length} skipped).`,
      'emerald'
    );
  };

  const handleLoadFromFeed = (code: string, bookmakerId: string, mode: 'convert' | 'inspect') => {
    setActiveRoute('converter');
    if (mode === 'convert') {
      setBookingCode(code);
      setSourceBookmakerId(bookmakerId);
      if (targetBookmakerId === bookmakerId) {
        setTargetBookmakerId(bookmakerId === 'sportybet' ? 'bet9ja' : 'sportybet');
      }
      setActiveToolTab('convert');
      setAutoTriggerKey((k) => k + 1);
    } else {
      setInspectSeed({ code, bookmakerId, key: Date.now() });
      setActiveToolTab('inspect');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSendToConverter = (code: string, srcBookmakerId: string) => {
    setBookingCode(code);
    setSourceBookmakerId(srcBookmakerId);
    if (targetBookmakerId === srcBookmakerId) {
      setTargetBookmakerId(srcBookmakerId === 'sportybet' ? 'bet9ja' : 'sportybet');
    }
    setActiveToolTab('convert');
    setActiveRoute('converter');
    setAutoTriggerKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSendToOptimiser = (selections: Selection[], bookmakerId: string, label: string) => {
    setOptSelections(selections.map((s) => ({ ...s })));
    setOptBookmakerId(bookmakerId === 'gokabet' || bookmakerId === 'stake' ? 'sportybet' : bookmakerId);
    setOptSlipName(label);
    setActiveRoute('optimiser');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    notify('Loaded in Slip Optimiser', `${selections.length} legs ready to swap, adjust odds, and save.`, 'sky');
  };

  const handleAddPredictionToOptimiser = (selection: Selection) => {
    const exists = optSelections.some((s) => s.matchId === selection.matchId);
    if (exists) {
      notify('Already in Slip', `${selection.homeTeam} vs ${selection.awayTeam} is already in your optimiser slip.`, 'amber');
      return;
    }
    setOptSelections((prev) => [...prev, selection]);
    notify('Added to Optimiser', `${selection.homeTeam} vs ${selection.awayTeam} (${selection.pick}) added.`, 'emerald');
  };

  const handleSaveSlip = (slip: SavedSlip) => {
    setSavedSlips((prev) => [slip, ...prev]);
  };

  const handleDeleteSavedSlip = (id: string) => {
    setSavedSlips((prev) => prev.filter((s) => s.id !== id));
    notify('Slip Removed', 'Deleted saved slip from your profile.', 'amber');
  };

  const handleChangePlan = (plan: PlanTier) => {
    setUser((prev) => ({ ...prev, plan }));
  };

  const handleChangeCurrency = (currency: CurrencyCode) => {
    setUser((prev) => ({ ...prev, currency }));
  };

  const handleUpdateNotifications = (notifications: NotificationPrefs) => {
    setUser((prev) => ({ ...prev, notifications }));
  };

  const handleTriggerTestNotification = () => {
    const title = 'BetBridge Match Alert';
    const message = 'Kickoff in 15m: Arsenal vs Chelsea — AI confidence 78% (Home Win @ 1.62).';
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification(title, { body: message });
      } catch {
        // graceful fallback inside sandboxed iframe
      }
    }
    notify(title, message, 'sky');
  };

  const handleSaveAdPlacement = (placement: CustomAdPlacement) => {
    setAdPlacements((prev) => ({ ...prev, [placement.slotId]: placement }));
    setAdModalSlot(null);
    notify(
      'Ad Placement Live',
      `"${placement.brandName}" is now previewing in the ${placement.slotId} slot.`,
      'emerald'
    );
  };

  const handleClearAdPlacement = (slotId: AdSlotId) => {
    setAdPlacements((prev) => {
      const next = { ...prev };
      delete next[slotId];
      return next;
    });
    setAdModalSlot(null);
    notify('Ad Slot Cleared', 'Slot is open again for placement.', 'sky');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#080B0D] text-[#EFF4F6]">
      <Navbar
        activeRoute={activeRoute}
        onNavigate={setActiveRoute}
        user={user}
        savedSlipsCount={savedSlips.length}
        onOpenAuth={(mode) => setAuthModalMode(mode)}
        onOpenProfile={() => setProfileOpen(true)}
      />

      {/* Header Top Ad Placeholder */}
      <div className="w-full border-b border-[#1B262B] bg-[#0C1114]/60">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-3">
          <AdPlacementSlot
            slotId="header-leaderboard"
            variant="leaderboard"
            dimensions="970 × 90"
            label="Header Ad Slot"
            placement={adPlacements['header-leaderboard']}
            onBookSlot={(slotId) => setAdModalSlot(slotId)}
            onClearPlacement={handleClearAdPlacement}
          />
        </div>
      </div>

      <main className="flex-1">
        {activeRoute === 'converter' && (
          <ConverterWorkspace
            activeTab={activeToolTab}
            onChangeTab={setActiveToolTab}
            sourceBookmakerId={sourceBookmakerId}
            targetBookmakerId={targetBookmakerId}
            bookingCode={bookingCode}
            onChangeSource={setSourceBookmakerId}
            onChangeTarget={setTargetBookmakerId}
            onChangeCode={setBookingCode}
            inspectSeed={inspectSeed}
            liveFeed={liveFeed}
            onConversionComplete={handleConversionComplete}
            onLoadFromFeed={handleLoadFromFeed}
            onSendToOptimiser={handleSendToOptimiser}
            onNavigate={setActiveRoute}
            onOpenProfile={() => setProfileOpen(true)}
            onNotify={notify}
            autoTriggerKey={autoTriggerKey}
            adPlacements={adPlacements}
            onBookAdSlot={(slotId) => setAdModalSlot(slotId)}
            onClearAdPlacement={handleClearAdPlacement}
          />
        )}

        {activeRoute === 'safe-bets' && (
          <SafeBetsView
            userPlan={user.plan}
            onChangePlan={handleChangePlan}
            onSendToConverter={handleSendToConverter}
            onSendToOptimiser={handleSendToOptimiser}
            onNotify={notify}
            adPlacement={adPlacements['safebets-leaderboard']}
            onBookAdSlot={(slotId) => setAdModalSlot(slotId)}
            onClearAdPlacement={handleClearAdPlacement}
          />
        )}

        {activeRoute === 'predictions' && (
          <PredictionsView
            onAddToOptimiser={handleAddPredictionToOptimiser}
            adPlacement={adPlacements['predictions-leaderboard']}
            onBookAdSlot={(slotId) => setAdModalSlot(slotId)}
            onClearAdPlacement={handleClearAdPlacement}
          />
        )}

        {activeRoute === 'odds-arb' && <OddsArbView currency={user.currency} />}

        {activeRoute === 'optimiser' && (
          <SlipOptimiserView
            selections={optSelections}
            bookmakerId={optBookmakerId}
            slipName={optSlipName}
            onChangeSelections={setOptSelections}
            onChangeBookmakerId={setOptBookmakerId}
            onChangeSlipName={setOptSlipName}
            currency={user.currency}
            savedSlips={savedSlips}
            onSaveSlip={handleSaveSlip}
            onDeleteSavedSlip={handleDeleteSavedSlip}
            notifications={user.notifications}
            onUpdateNotifications={handleUpdateNotifications}
            onTriggerTestNotification={handleTriggerTestNotification}
            onNotify={notify}
          />
        )}

        {activeRoute === 'bankroll' && (
          <BankrollView
            startingBankroll={user.startingBankroll}
            entries={bankrollEntries}
            currency={user.currency}
            onAddEntry={(entry) => setBankrollEntries((prev) => [entry, ...prev])}
            onUpdateStatus={(id, status) =>
              setBankrollEntries((prev) =>
                prev.map((e) => (e.id === id ? { ...e, status } : e))
              )
            }
            onDeleteEntry={(id) => {
              setBankrollEntries((prev) => prev.filter((e) => e.id !== id));
              notify('Entry Deleted', 'Removed bet from bankroll log.', 'amber');
            }}
            onNotify={notify}
          />
        )}

        {activeRoute === 'pricing' && (
          <PricingView
            currentPlan={user.plan}
            onSelectPlan={(plan) => {
              handleChangePlan(plan);
              notify(`${plan} Plan Active`, 'All features unlocked free for community access.', 'emerald');
            }}
          />
        )}

        {activeRoute === 'api' && <ApiDocsView onNotify={notify} />}

        {activeRoute === 'admin' && (
          <AdminDashboardView
            adPlacements={adPlacements}
            onBookAdSlot={(slotId) => setAdModalSlot(slotId)}
            onClearAdPlacement={handleClearAdPlacement}
            onNotify={notify}
          />
        )}
      </main>

      <footer className="mt-16 border-t border-[#1B262B] bg-[#080B0D]">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-[#667982]">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="font-semibold text-[#EFF4F6]">BetBridge</span>
            <span>·</span>
            <span>Nigeria, Ghana, Kenya & International</span>
            <span>·</span>
            <span>18+ Please bet responsibly</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button type="button" onClick={() => setActiveRoute('converter')} className="hover:text-[#EFF4F6]">
              Converter
            </button>
            <button type="button" onClick={() => setActiveRoute('safe-bets')} className="hover:text-[#EFF4F6]">
              Safe Bets
            </button>
            <button type="button" onClick={() => setActiveRoute('optimiser')} className="hover:text-[#EFF4F6]">
              Optimiser
            </button>
            <button type="button" onClick={() => setActiveRoute('api')} className="hover:text-[#EFF4F6]">
              API
            </button>
            <button type="button" onClick={() => setActiveRoute('admin')} className="hover:text-[#22D3EE]">
              Admin
            </button>
          </div>
        </div>
      </footer>

      {authModalMode && (
        <AuthModal
          mode={authModalMode}
          onClose={() => setAuthModalMode(null)}
          onSwitchMode={(m) => setAuthModalMode(m)}
          onSuccess={(name, email) => {
            setUser((prev) => ({ ...prev, isLoggedIn: true, name, email }));
            setAuthModalMode(null);
            notify(
              authModalMode === 'login' ? 'Welcome Back' : 'Account Created',
              `Signed in as ${name}. Saved slips and push alerts are ready.`,
              'emerald'
            );
          }}
        />
      )}

      {profileOpen && (
        <ProfileDrawer
          user={user}
          savedSlips={savedSlips}
          onClose={() => setProfileOpen(false)}
          onChangePlan={handleChangePlan}
          onChangeCurrency={handleChangeCurrency}
          onUpdateNotifications={handleUpdateNotifications}
          onTriggerTestAlert={handleTriggerTestNotification}
          onLoadSavedSlip={(slip) => {
            setOptSelections(slip.selections);
            setOptBookmakerId(slip.bookmakerId);
            setOptSlipName(slip.name);
            setProfileOpen(false);
            setActiveRoute('optimiser');
          }}
          onDeleteSavedSlip={handleDeleteSavedSlip}
          onLogout={() => {
            setUser((prev) => ({ ...prev, isLoggedIn: false, name: 'Guest Bettor', email: '' }));
            setProfileOpen(false);
            notify('Signed Out', 'You are now browsing as a guest.', 'sky');
          }}
          onOpenAuth={(mode) => setAuthModalMode(mode)}
        />
      )}

      {adModalSlot && (
        <AdBookingModal
          initialSlotId={adModalSlot}
          existingPlacement={adPlacements[adModalSlot]}
          onClose={() => setAdModalSlot(null)}
          onSavePlacement={handleSaveAdPlacement}
          onRemovePlacement={handleClearAdPlacement}
        />
      )}

      <ToastStack toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}
