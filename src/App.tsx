import { useCallback, useEffect, useState } from 'react';
import {
  INITIAL_BANKROLL_ENTRIES,
  INITIAL_LIVE_FEED,
  SAFE_BET_TIERS,
} from './data/mockData';
import type {
  AdminAuthStatus,
  AdSlotId,
  AppToast,
  BankrollEntry,
  BookmakerAffiliateConfig,
  ConversionResult,
  CurrencyCode,
  CustomAdPlacement,
  LiveConversionEntry,
  NotificationPrefs,
  PageRoute,
  PlanTier,
  SavedSlip,
  Selection,
  SiteContentConfig,
  SocialContactConfig,
  StoredConvertedCode,
  SupportConfig,
  ToolTab,
  UserProfile,
} from './types';
import { DEFAULT_SUPPORT_CONFIG, normalizeSupportConfig } from './utils/support';
import {
  DEFAULT_SOCIAL_CONFIG,
  normalizeAffiliateMap,
  normalizeSocialConfig,
} from './utils/affiliates';
import { DEFAULT_SITE_CONTENT, normalizeSiteContent } from './utils/siteContent';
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
import { AdminAuthGate } from './components/AdminAuthGate';
import { AuthModal } from './components/AuthModal';
import { ProfileDrawer } from './components/ProfileDrawer';
import { ToastStack } from './components/ToastStack';
import { AdBookingModal } from './components/AdBookingModal';
import { AdPlacementSlot } from './components/AdPlacementSlot';
import { Footer } from './components/Footer';

const STORAGE_KEYS = {
  user: 'betbridge_user_v1',
  savedSlips: 'betbridge_saved_slips_v1',
  bankroll: 'betbridge_bankroll_v1',
  adPlacements: 'betbridge_ad_placements_v1',
  convertedCodes: 'betbridge_converted_codes_v1',
  supportConfig: 'betbridge_support_config_v1',
  affiliates: 'betbridge_affiliates_v1',
  socialConfig: 'betbridge_social_config_v1',
};

function isAdminLocation(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  const hash = window.location.hash.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return path === '/admin' || hash === '#admin' || hash === '#/admin' || params.get('page') === 'admin';
}

const SEEDED_CONVERTED_CODES: StoredConvertedCode[] = [
  { id: 'conv_seed_001', sourceBookmakerId: '1xbet', sourceCode: '8EDK2', targetBookmakerId: 'sportybet', targetCode: 'QGF38Q', matchedCount: 20, skippedCount: 0, sourceTotalOdds: 84.5, targetTotalOdds: 82.9, durationMs: 1420, status: 'COMPLETED', channel: 'WEB', createdAt: new Date(Date.now() - 60000).toISOString() },
  { id: 'conv_seed_002', sourceBookmakerId: 'bet9ja', sourceCode: '58CFLYL', targetBookmakerId: 'msport', targetCode: 'MS720K', matchedCount: 7, skippedCount: 1, sourceTotalOdds: 40.97, targetTotalOdds: 28.7, durationMs: 1510, status: 'PARTIAL', channel: 'WEB', createdAt: new Date(Date.now() - 240000).toISOString() },
  { id: 'conv_seed_003', sourceBookmakerId: 'sportybet', sourceCode: 'K9R4M2', targetBookmakerId: 'betking', targetCode: 'BK419P', matchedCount: 6, skippedCount: 0, sourceTotalOdds: 14.2, targetTotalOdds: 13.85, durationMs: 1180, status: 'COMPLETED', channel: 'API', createdAt: new Date(Date.now() - 540000).toISOString() },
  { id: 'conv_seed_004', sourceBookmakerId: 'stake', sourceCode: 'ST88492A', targetBookmakerId: '1xbet', targetCode: 'X9P2K', matchedCount: 5, skippedCount: 0, sourceTotalOdds: 9.45, targetTotalOdds: 9.72, durationMs: 1340, status: 'COMPLETED', channel: 'TELEGRAM', createdAt: new Date(Date.now() - 900000).toISOString() },
  { id: 'conv_seed_005', sourceBookmakerId: 'gokabet', sourceCode: 'GK219M', targetBookmakerId: 'bet9ja', targetCode: 'Z7T4P9M', matchedCount: 11, skippedCount: 2, sourceTotalOdds: 31.1, targetTotalOdds: 26.4, durationMs: 1690, status: 'PARTIAL', channel: 'WEB', createdAt: new Date(Date.now() - 1320000).toISOString() },
];

const BASE_CONVERSION_COUNTERS = {
  totalConvertedCodes: 20100,
  convertedToday: 142,
  totalMatchedLegs: 148740,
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
  const [activeRoute, setActiveRoute] = useState<PageRoute>(() =>
    isAdminLocation() ? 'admin' : 'converter'
  );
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
  const [convertedCodes, setConvertedCodes] = useState<StoredConvertedCode[]>(() =>
    readStorage<StoredConvertedCode[]>(STORAGE_KEYS.convertedCodes, SEEDED_CONVERTED_CODES)
  );
  const [supportConfig, setSupportConfig] = useState<SupportConfig>(() =>
    normalizeSupportConfig(
      readStorage<Partial<SupportConfig>>(STORAGE_KEYS.supportConfig, DEFAULT_SUPPORT_CONFIG)
    )
  );
  const [affiliateMap, setAffiliateMap] = useState<Record<string, BookmakerAffiliateConfig>>(() =>
    normalizeAffiliateMap(
      readStorage<Record<string, Partial<BookmakerAffiliateConfig>>>(STORAGE_KEYS.affiliates, {})
    )
  );
  const [socialConfig, setSocialConfig] = useState<SocialContactConfig>(() =>
    normalizeSocialConfig(
      readStorage<Partial<SocialContactConfig>>(STORAGE_KEYS.socialConfig, DEFAULT_SOCIAL_CONFIG)
    )
  );
  const [siteConfig, setSiteConfig] = useState<SiteContentConfig>(DEFAULT_SITE_CONTENT);

  // In-memory web admin session (never persisted to localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [adminAuthMode, setAdminAuthMode] = useState<AdminAuthStatus['mode']>('unclaimed');
  const [adminAuthLoading, setAdminAuthLoading] = useState<boolean>(false);

  // Hydrate public read-only website config from the server
  useEffect(() => {
    let active = true;
    fetch('/api/public-config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.siteConfig) setSiteConfig(normalizeSiteContent(data.siteConfig));
        if (data.socialConfig) setSocialConfig(normalizeSocialConfig(data.socialConfig));
        if (data.supportConfig) setSupportConfig(normalizeSupportConfig(data.supportConfig));
        if (data.affiliateMap && typeof data.affiliateMap === 'object') {
          setAffiliateMap(normalizeAffiliateMap(data.affiliateMap));
        }
        if (data.adPlacements && typeof data.adPlacements === 'object') {
          setAdPlacements(data.adPlacements);
        }
      })
      .catch(() => {
        // Keep bundled/default config when server endpoint is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  // Check web admin auth state whenever entering the Admin route
  useEffect(() => {
    if (activeRoute !== 'admin') return;
    let active = true;
    setAdminAuthLoading(true);
    const headers: Record<string, string> = {};
    if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
    fetch('/api/admin/status', { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AdminAuthStatus | null) => {
        if (!active || !data) return;
        setAdminAuthMode(data.mode);
        if (!data.authenticated && adminToken) {
          setAdminToken(null);
          setAdminEmail('');
        } else if (data.authenticated && data.email) {
          setAdminEmail(data.email);
        }
      })
      .catch(() => {
        // leave current state
      })
      .finally(() => {
        if (active) setAdminAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeRoute, adminToken]);

  useEffect(() => {
    const syncAdminFromUrl = () => {
      if (isAdminLocation()) {
        setActiveRoute('admin');
      }
    };
    window.addEventListener('hashchange', syncAdminFromUrl);
    window.addEventListener('popstate', syncAdminFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncAdminFromUrl);
      window.removeEventListener('popstate', syncAdminFromUrl);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.affiliates, JSON.stringify(affiliateMap));
    } catch {
      // ignore
    }
  }, [affiliateMap]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.socialConfig, JSON.stringify(socialConfig));
    } catch {
      // ignore
    }
  }, [socialConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.supportConfig, JSON.stringify(supportConfig));
    } catch {
      // ignore
    }
  }, [supportConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.convertedCodes, JSON.stringify(convertedCodes));
    } catch {
      // ignore
    }
  }, [convertedCodes]);

  const userAddedConversions = convertedCodes.filter((c) => !c.id.startsWith('conv_seed_'));
  const conversionStats = {
    totalConvertedCodes: BASE_CONVERSION_COUNTERS.totalConvertedCodes + userAddedConversions.length,
    convertedToday: BASE_CONVERSION_COUNTERS.convertedToday + userAddedConversions.length,
    totalMatchedLegs:
      BASE_CONVERSION_COUNTERS.totalMatchedLegs +
      userAddedConversions.reduce((sum, c) => sum + c.matchedCount, 0),
    activeBookmakers: 19,
  };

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
    const storedRecord: StoredConvertedCode = {
      id: result.id,
      sourceCode: result.sourceCode,
      sourceBookmakerId: result.sourceBookmakerId,
      targetCode: result.targetCode,
      targetBookmakerId: result.targetBookmakerId,
      matchedCount: result.matchedSelections.length,
      skippedCount: result.skippedSelections.length,
      sourceTotalOdds: Number(result.sourceTotalOdds.toFixed(2)),
      targetTotalOdds: Number(result.targetTotalOdds.toFixed(2)),
      durationMs: result.durationMs,
      status: result.skippedSelections.length > 0 ? 'PARTIAL' : 'COMPLETED',
      channel: 'WEB',
      createdAt: new Date().toISOString(),
    };
    setConvertedCodes((prev) => [storedRecord, ...prev.slice(0, 99)]);
    setLiveFeed((prev) => [newEntry, ...prev.slice(0, 4)]);
    notify(
      'Code Converted & Saved',
      `${result.sourceCode} → ${result.targetCode} stored (${result.matchedSelections.length} matched, ${result.skippedSelections.length} skipped).`,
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
    const title = 'swapmyslip Match Alert';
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

  const adminHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (adminToken) h.Authorization = `Bearer ${adminToken}`;
    return h;
  }, [adminToken]);

  const adminRequest = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const res = await fetch(url, {
        ...options,
        headers: { ...adminHeaders(), ...(options.headers || {}) },
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setAdminToken(null);
        setAdminEmail('');
        notify('Session Expired', 'Please sign in again to save admin changes.', 'amber');
        throw new Error(data?.error || 'Web admin sign-in is required.');
      }
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to save changes.');
      }
      return data;
    },
    [adminHeaders, notify]
  );

  const handleSaveAdPlacement = async (placement: CustomAdPlacement) => {
    try {
      const data = await adminRequest(`/api/admin/ads/${encodeURIComponent(placement.slotId)}`, {
        method: 'PUT',
        body: JSON.stringify(placement),
      });
      const saved = (data?.placement || placement) as CustomAdPlacement;
      setAdPlacements((prev) => ({ ...prev, [saved.slotId]: saved }));
      setAdModalSlot(null);
      notify(
        'Ad Placement Live',
        `"${saved.brandName}" is now live in the ${saved.slotId} slot.`,
        'emerald'
      );
    } catch (err) {
      notify('Could Not Publish Ad', err instanceof Error ? err.message : 'Save failed.', 'rose');
    }
  };

  const handleClearAdPlacement = async (slotId: AdSlotId) => {
    try {
      await adminRequest(`/api/admin/ads/${encodeURIComponent(slotId)}`, { method: 'DELETE' });
      setAdPlacements((prev) => {
        const next = { ...prev };
        delete next[slotId];
        return next;
      });
      setAdModalSlot(null);
      notify('Ad Slot Cleared', 'Slot is open again inside the Admin Dashboard.', 'sky');
    } catch (err) {
      notify('Could Not Clear Ad', err instanceof Error ? err.message : 'Delete failed.', 'rose');
    }
  };

  const handleSaveSupportConfig = async (next: SupportConfig) => {
    const normalized = normalizeSupportConfig(next);
    try {
      const data = await adminRequest('/api/admin/settings/support', {
        method: 'PUT',
        body: JSON.stringify(normalized),
      });
      setSupportConfig(normalizeSupportConfig(data?.supportConfig || normalized));
      notify(
        'Buy Me a Coffee Updated',
        normalized.enabled
          ? 'Your personal support link is now live across SwapMySlip.'
          : 'Support button hidden from users.',
        'emerald'
      );
    } catch (err) {
      notify('Save Failed', err instanceof Error ? err.message : 'Could not update support link.', 'rose');
    }
  };

  const handleResetSupportConfig = async () => {
    await handleSaveSupportConfig({ ...DEFAULT_SUPPORT_CONFIG });
  };

  const handleSaveAffiliate = async (config: BookmakerAffiliateConfig) => {
    try {
      const data = await adminRequest(`/api/admin/affiliates/${encodeURIComponent(config.bookmakerId)}`, {
        method: 'PUT',
        body: JSON.stringify(config),
      });
      const saved = (data?.affiliate || config) as BookmakerAffiliateConfig;
      setAffiliateMap((prev) => ({
        ...prev,
        [saved.bookmakerId]: saved,
      }));
      notify(
        'Affiliate Link Saved',
        saved.enabled
          ? `Referral link active for ${saved.bookmakerId}.`
          : `Referral link paused for ${saved.bookmakerId}.`,
        'emerald'
      );
    } catch (err) {
      notify('Affiliate Save Failed', err instanceof Error ? err.message : 'Could not save link.', 'rose');
    }
  };

  const handleResetAffiliate = async (bookmakerId: string) => {
    try {
      await adminRequest(`/api/admin/affiliates/${encodeURIComponent(bookmakerId)}`, {
        method: 'DELETE',
      });
      setAffiliateMap((prev) => {
        const next = { ...prev };
        delete next[bookmakerId];
        return next;
      });
      notify('Affiliate Link Cleared', `Removed referral link for ${bookmakerId}.`, 'sky');
    } catch (err) {
      notify('Clear Failed', err instanceof Error ? err.message : 'Could not clear referral link.', 'rose');
    }
  };

  const handleAffiliateClick = (bookmakerId: string) => {
    setAffiliateMap((prev) => {
      const existing = prev[bookmakerId];
      if (!existing) return prev;
      return {
        ...prev,
        [bookmakerId]: {
          ...existing,
          clicks: (existing.clicks || 0) + 1,
        },
      };
    });
    fetch(`/api/bookmakers/${encodeURIComponent(bookmakerId)}/affiliate-click`, {
      method: 'POST',
    }).catch(() => {
      // non-blocking click tracking
    });
  };

  const handleSaveSocialConfig = async (next: SocialContactConfig) => {
    const normalized = normalizeSocialConfig(next);
    const data = await adminRequest('/api/admin/settings/social', {
      method: 'PUT',
      body: JSON.stringify(normalized),
    });
    setSocialConfig(normalizeSocialConfig(data?.socialConfig || normalized));
    notify('Contact & Social Links Updated', 'Footer Contact Us and Follow Us icons are now live.', 'emerald');
  };

  const handleResetSocialConfig = async () => {
    await handleSaveSocialConfig({ ...DEFAULT_SOCIAL_CONFIG });
  };

  const handleSaveSiteConfig = async (next: SiteContentConfig) => {
    const normalized = normalizeSiteContent(next);
    const data = await adminRequest('/api/admin/settings/site', {
      method: 'PUT',
      body: JSON.stringify(normalized),
    });
    setSiteConfig(normalizeSiteContent(data?.siteConfig || normalized));
    notify('Website Content Saved', 'Brand, hero, footer, and Telegram Bot updates are now live.', 'emerald');
  };

  const handleResetSiteConfig = async () => {
    await handleSaveSiteConfig({ ...DEFAULT_SITE_CONTENT });
  };

  const handleAdminLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST', headers: adminHeaders() });
    } catch {
      // ignore network failure during logout
    }
    setAdminToken(null);
    setAdminEmail('');
    setAdModalSlot(null);
    notify('Admin Signed Out', 'Web admin controls are locked.', 'sky');
  };

  const handleNavigate = (route: PageRoute) => {
    setActiveRoute(route);
    if (route !== 'admin' && isAdminLocation()) {
      window.history.replaceState(null, '', '/');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#080B0D] text-[#EFF4F6]">
      <Navbar
        activeRoute={activeRoute}
        onNavigate={handleNavigate}
        user={user}
        savedSlipsCount={savedSlips.length}
        supportConfig={supportConfig}
        siteConfig={siteConfig}
        onOpenAuth={(mode) => setAuthModalMode(mode)}
        onOpenProfile={() => setProfileOpen(true)}
      />

      <main className="flex-1">
        {activeRoute !== 'converter' && activeRoute !== 'admin' && (
          <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 pt-5">
            <AdPlacementSlot
              slotId="page-header-leaderboard"
              variant="leaderboard"
              dimensions="728 × 90"
              label="Header Ad"
              placement={adPlacements['page-header-leaderboard']}
            />
          </div>
        )}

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
            conversionStats={conversionStats}
            supportConfig={supportConfig}
            siteConfig={siteConfig}
            affiliateMap={affiliateMap}
            onAffiliateClick={handleAffiliateClick}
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
          />
        )}

        {activeRoute === 'predictions' && (
          <PredictionsView
            onAddToOptimiser={handleAddPredictionToOptimiser}
            adPlacement={adPlacements['predictions-leaderboard']}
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

        {activeRoute === 'admin' &&
          (adminToken ? (
            <AdminDashboardView
              adPlacements={adPlacements}
              onBookAdSlot={(slotId) => setAdModalSlot(slotId)}
              onClearAdPlacement={handleClearAdPlacement}
              onNotify={notify}
              convertedCodes={convertedCodes}
              conversionStats={conversionStats}
              supportConfig={supportConfig}
              onSaveSupportConfig={handleSaveSupportConfig}
              onResetSupportConfig={handleResetSupportConfig}
              affiliateMap={affiliateMap}
              onSaveAffiliate={handleSaveAffiliate}
              onResetAffiliate={handleResetAffiliate}
              socialConfig={socialConfig}
              onSaveSocialConfig={handleSaveSocialConfig}
              onResetSocialConfig={handleResetSocialConfig}
              siteConfig={siteConfig}
              onSaveSiteConfig={handleSaveSiteConfig}
              onResetSiteConfig={handleResetSiteConfig}
              adminEmail={adminEmail}
              onLogout={handleAdminLogout}
            />
          ) : (
            <AdminAuthGate
              mode={adminAuthMode}
              loading={adminAuthLoading}
              onAuthenticated={(token, email, nextMode) => {
                setAdminToken(token);
                setAdminEmail(email);
                setAdminAuthMode(nextMode);
                notify('Admin Signed In', `Welcome back, ${email}. Website editing unlocked.`, 'emerald');
              }}
              onBackHome={() => handleNavigate('converter')}
            />
          ))}

        {activeRoute !== 'converter' && activeRoute !== 'admin' && (
          <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 pt-2 pb-6">
            <AdPlacementSlot
              slotId="page-footer-leaderboard"
              variant="leaderboard"
              dimensions="728 × 90"
              label="Footer Ad"
              placement={adPlacements['page-footer-leaderboard']}
            />
          </div>
        )}
      </main>

      <Footer
        onNavigate={handleNavigate}
        supportConfig={supportConfig}
        socialConfig={socialConfig}
        siteConfig={siteConfig}
      />

      {authModalMode && (
        <AuthModal
          mode={authModalMode}
          onClose={() => setAuthModalMode(null)}
          onSwitchMode={(m) => setAuthModalMode(m)}
          conversionStats={conversionStats}
          recentConversions={convertedCodes.slice(0, 3)}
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

      {adModalSlot && activeRoute === 'admin' && adminToken && (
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
