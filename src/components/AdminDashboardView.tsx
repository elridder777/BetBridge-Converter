import { useMemo, useState } from 'react';
import {
  Activity,
  Check,
  ChevronDown,
  ChevronRight,
  Coffee,
  Copy,
  Database,
  Download,
  ExternalLink,
  LogOut,
  Megaphone,
  RefreshCw,
  ScanText,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Users,
} from 'lucide-react';
import {
  HOURLY_CONVERSION_VOLUME,
  INITIAL_ADMIN_BOOKMAKERS,
  INITIAL_ADMIN_JOBS,
  INITIAL_ADMIN_USERS,
  INITIAL_AUDIT_LOGS,
  INITIAL_OCR_RECORDS,
  INITIAL_RATE_LIMIT_EVENTS,
  INITIAL_WEBHOOK_DELIVERIES,
  SCHEMA_DDL_PREVIEW,
  V1_API_ENDPOINTS,
  type AdminBookmakerConfig,
  type AdminConversionJob,
  type AdminOcrRecord,
  type AdminUserRecord,
  type AdminWebhookDelivery,
  type JobStatus,
} from '../data/adminData';
import { AD_SLOT_META } from './AdBookingModal';
import { AdminAffiliatesPanel } from './AdminAffiliatesPanel';
import { AdminSiteSettings } from './AdminSiteSettings';
import { AdminSocialSettings } from './AdminSocialSettings';
import { AdminSupportSettings } from './AdminSupportSettings';
import { BOOKMAKER_MAP } from '../data/mockData';
import { BookmakerMark } from './BookmakerBadge';
import { describeAdSnippet, normalizeAdFormat } from '../utils/ads';
import type {
  AdSlotId,
  BookmakerAffiliateConfig,
  ConversionStats,
  CustomAdPlacement,
  PlanTier,
  SiteContentConfig,
  SocialContactConfig,
  StoredConvertedCode,
  SupportConfig,
} from '../types';

type AdminTab =
  | 'overview'
  | 'bookmakers'
  | 'users'
  | 'ads'
  | 'support'
  | 'jobs'
  | 'ocr'
  | 'security'
  | 'schema';

interface AdminDashboardViewProps {
  adPlacements: Partial<Record<AdSlotId, CustomAdPlacement>>;
  onBookAdSlot: (slotId: AdSlotId) => void;
  onClearAdPlacement: (slotId: AdSlotId) => void;
  onNotify: (title: string, message: string, tone?: 'emerald' | 'amber' | 'sky' | 'rose') => void;
  convertedCodes: StoredConvertedCode[];
  conversionStats: ConversionStats;
  supportConfig: SupportConfig;
  onSaveSupportConfig: (next: SupportConfig) => void;
  onResetSupportConfig: () => void;
  affiliateMap: Record<string, BookmakerAffiliateConfig>;
  onSaveAffiliate: (config: BookmakerAffiliateConfig) => void;
  onResetAffiliate: (bookmakerId: string) => void;
  socialConfig: SocialContactConfig;
  onSaveSocialConfig: (next: SocialContactConfig) => Promise<void> | void;
  onResetSocialConfig: () => Promise<void> | void;
  siteConfig: SiteContentConfig;
  onSaveSiteConfig: (next: SiteContentConfig) => Promise<void> | void;
  onResetSiteConfig: () => Promise<void> | void;
  adminEmail: string;
  onLogout: () => void;
}

const ADMIN_TABS: Array<{ id: AdminTab; label: string; icon: typeof Activity }> = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'support', label: 'Site & Socials', icon: Coffee },
  { id: 'bookmakers', label: 'Bookmakers', icon: SlidersHorizontal },
  { id: 'ads', label: 'Ads & Sponsors', icon: Megaphone },
  { id: 'users', label: 'Users & Quotas', icon: Users },
  { id: 'jobs', label: 'Jobs & Queues', icon: RefreshCw },
  { id: 'ocr', label: 'OCR Review', icon: ScanText },
  { id: 'security', label: 'Audit & Security', icon: ShieldCheck },
  { id: 'schema', label: 'Schema & API', icon: Database },
];

export function AdminDashboardView({
  adPlacements,
  onBookAdSlot,
  onClearAdPlacement,
  onNotify,
  convertedCodes,
  conversionStats,
  supportConfig,
  onSaveSupportConfig,
  onResetSupportConfig,
  affiliateMap,
  onSaveAffiliate,
  onResetAffiliate,
  socialConfig,
  onSaveSocialConfig,
  onResetSocialConfig,
  siteConfig,
  onSaveSiteConfig,
  onResetSiteConfig,
  adminEmail,
  onLogout,
}: AdminDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [bookmakers, setBookmakers] = useState<AdminBookmakerConfig[]>(INITIAL_ADMIN_BOOKMAKERS);
  const [users, setUsers] = useState<AdminUserRecord[]>(INITIAL_ADMIN_USERS);
  const [jobs, setJobs] = useState<AdminConversionJob[]>(INITIAL_ADMIN_JOBS);
  const [ocrRecords, setOcrRecords] = useState<AdminOcrRecord[]>(INITIAL_OCR_RECORDS);
  const [webhooks, setWebhooks] = useState<AdminWebhookDelivery[]>(INITIAL_WEBHOOK_DELIVERIES);

  // Filters & interactive UI state
  const [userSearch, setUserSearch] = useState('');
  const [userPlanFilter, setUserPlanFilter] = useState<'ALL' | PlanTier>('ALL');
  const [jobStatusFilter, setJobStatusFilter] = useState<'ALL' | JobStatus>('ALL');
  const [expandedJobId, setExpandedJobId] = useState<string | null>(INITIAL_ADMIN_JOBS[0].id);
  const [securitySubTab, setSecuritySubTab] = useState<'audit' | 'webhooks' | 'ratelimits'>('audit');
  const [copiedSchema, setCopiedSchema] = useState(false);

  const stats = useMemo(() => {
    const total24h = HOURLY_CONVERSION_VOLUME.reduce((acc, h) => acc + h.count, 0);
    const activeBookmakers = bookmakers.filter((b) => b.isActive).length;
    const openCircuits = bookmakers.filter((b) => b.circuitState === 'OPEN').length;
    const totalQueueDepth = bookmakers.reduce((acc, b) => acc + b.queueDepth, 0);
    const pendingOcr = ocrRecords.filter((o) => o.status === 'PENDING_REVIEW').length;
    const validSlotIds = Object.keys(AD_SLOT_META) as AdSlotId[];
    const bookedSlots = validSlotIds.filter((id) => Boolean(adPlacements[id])).length;
    const totalSlots = validSlotIds.length;
    const avgLatency = Math.round(
      bookmakers.reduce((acc, b) => acc + b.p95LatencyMs, 0) / Math.max(bookmakers.length, 1)
    );
    return {
      total24h,
      activeBookmakers,
      openCircuits,
      totalQueueDepth,
      pendingOcr,
      bookedSlots,
      totalSlots,
      avgLatency,
    };
  }, [bookmakers, ocrRecords, adPlacements]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const matchesPlan = userPlanFilter === 'ALL' || u.plan === userPlanFilter;
      const matchesQuery =
        !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.region.toLowerCase().includes(q);
      return matchesPlan && matchesQuery;
    });
  }, [users, userSearch, userPlanFilter]);

  const filteredJobs = useMemo(() => {
    if (jobStatusFilter === 'ALL') return jobs;
    return jobs.filter((j) => j.status === jobStatusFilter);
  }, [jobs, jobStatusFilter]);

  const toggleBookmakerField = (
    id: string,
    field: 'isActive' | 'supportsSource' | 'supportsTarget' | 'supportsMerge'
  ) => {
    setBookmakers((prev) =>
      prev.map((bm) => {
        if (bm.id !== id) return bm;
        const nextVal = !bm[field];
        const updated: AdminBookmakerConfig = { ...bm, [field]: nextVal };
        if (field === 'supportsTarget' && !nextVal) {
          updated.supportsMerge = false;
        }
        if (field === 'supportsMerge' && nextVal && !bm.supportsTarget) {
          onNotify(
            'Source-Only Rule Enforced',
            `${bm.name} cannot enable merge while supports_target is disabled.`,
            'amber'
          );
          return bm;
        }
        onNotify('Capability Updated', `${bm.name} ${field} set to ${nextVal ? 'ON' : 'OFF'}.`, 'emerald');
        return updated;
      })
    );
  };

  const resetCircuitBreaker = (id: string) => {
    const target = bookmakers.find((b) => b.id === id);
    setBookmakers((prev) =>
      prev.map((bm) =>
        bm.id === id ? { ...bm, circuitState: 'CLOSED', errorRatePct: 0.6, queueDepth: 2 } : bm
      )
    );
    if (target) {
      onNotify('Circuit Reset', `${target.name} breaker closed and worker resumed.`, 'emerald');
    }
  };

  const updateUserPlan = (id: string, plan: PlanTier) => {
    const limits: Record<PlanTier, { daily: number; monthly: number }> = {
      Free: { daily: 10, monthly: 150 },
      Weekly: { daily: 50, monthly: 1000 },
      Pro: { daily: 500, monthly: 10000 },
    };
    setUsers((prev) =>
      prev.map((u) =>
        u.id === id ? { ...u, plan, dailyLimit: limits[plan].daily, monthlyLimit: limits[plan].monthly } : u
      )
    );
    onNotify('Plan Updated', `Account moved to ${plan} tier with synced quota limits.`, 'emerald');
  };

  const resetUserQuota = (id: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, dailyUsed: 0 } : u))
    );
    onNotify('Daily Quota Reset', 'Daily conversion counter reset to zero.', 'sky');
  };

  const retryFailedJob = (jobId: string) => {
    setJobs((prev) =>
      prev.map((j) =>
        j.id === jobId
          ? {
              ...j,
              status: 'COMPLETED',
              outputCode: `RT${j.id.slice(-4)}`,
              matchedCount: Math.max(j.skippedCount, 4),
              skippedCount: 0,
              latencyMs: 1180,
            }
          : j
      )
    );
    onNotify('Job Re-queued & Completed', `${jobId} replayed cleanly with idempotency lock.`, 'emerald');
  };

  const updateOcrStatus = (id: string, status: 'APPROVED' | 'REJECTED') => {
    setOcrRecords((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              status,
              generatedCode: status === 'APPROVED' ? r.generatedCode ?? `OCR${id.slice(-3)}` : null,
            }
          : r
      )
    );
    onNotify(
      status === 'APPROVED' ? 'OCR Extraction Approved' : 'OCR Extraction Rejected',
      `${id} marked as ${status}.`,
      status === 'APPROVED' ? 'emerald' : 'amber'
    );
  };

  const retryWebhook = (id: string) => {
    setWebhooks((prev) =>
      prev.map((w) =>
        w.id === id ? { ...w, status: 'DELIVERED', httpStatus: 200, attempts: w.attempts + 1, hmacValid: true, latencyMs: 196 } : w
      )
    );
    onNotify('Webhook Delivered', `${id} signed with HMAC-SHA256 and accepted (200 OK).`, 'emerald');
  };

  const handleCopySchema = () => {
    navigator.clipboard?.writeText(SCHEMA_DDL_PREVIEW).catch(() => {});
    setCopiedSchema(true);
    onNotify('DDL Copied', 'MySQL 8.0 schema excerpt copied to clipboard.', 'emerald');
    window.setTimeout(() => setCopiedSchema(false), 1600);
  };

  const handleDownloadSchema = () => {
    const a = document.createElement('a');
    a.href = '/betbridge_phpmyadmin.sql';
    a.download = 'betbridge_phpmyadmin.sql';
    a.click();
    onNotify('phpMyAdmin SQL Downloaded', 'Ready to import directly via phpMyAdmin → Import.', 'emerald');
  };

  const maxVol = Math.max(...HOURLY_CONVERSION_VOLUME.map((h) => h.count), 1);

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1B262B] pb-6">
        <div className="space-y-1.5">
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#22D3EE]">
            Operations Console
          </p>
          <h1 className="text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight text-[#EFF4F6]">
            Admin Dashboard
          </h1>
          <p className="text-[14px] text-[#94A6AE] max-w-2xl">
            Manage bookmaker routing capabilities, circuit breakers, user quotas, ad sponsor slots, OCR reviews, audit logs, and the Laravel 11 / MySQL backend package.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-[12px] font-mono text-[#94A6AE]">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1B262B] bg-[#101619]">
            <span className={`h-2 w-2 rounded-full ${stats.openCircuits > 0 ? 'bg-amber-400' : 'bg-[#06B6D4]'}`} />
            <span className="tabular-nums text-[#EFF4F6]">{stats.activeBookmakers}/19</span>
            <span>Active Books</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1B262B] bg-[#101619]">
            <span className="tabular-nums text-[#22D3EE]">{stats.bookedSlots}/{stats.totalSlots}</span>
            <span>Ad Slots Live</span>
          </span>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#1B262B] bg-[#101619] hover:border-rose-500/40 hover:text-rose-300 text-[#C7D3D8] font-sans text-[12px] font-medium transition-colors"
            title={`Signed in as ${adminEmail}`}
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Admin Dashboard Sections"
        className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-[#1B262B]"
      >
        {ADMIN_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          const showBadge =
            (tab.id === 'ocr' && stats.pendingOcr > 0) ||
            (tab.id === 'bookmakers' && stats.openCircuits > 0);
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`relative inline-flex items-center gap-1.5 px-3 py-2.5 text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors rounded-t-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] ${
                active
                  ? 'text-[#EFF4F6] bg-[#101619] border border-b-0 border-[#1B262B]'
                  : 'text-[#94A6AE] hover:text-[#EFF4F6] border border-transparent'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#06B6D4]' : 'text-[#667982]'}`} />
              <span>{tab.label}</span>
              {showBadge && (
                <span className="font-mono text-[10px] font-bold text-amber-300 tabular-nums">
                  {tab.id === 'ocr' ? stats.pendingOcr : stats.openCircuits}
                </span>
              )}
              {active && <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#06B6D4]" />}
            </button>
          );
        })}
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Codes Converted', value: conversionStats.totalConvertedCodes.toLocaleString(), meta: `+${conversionStats.convertedToday.toLocaleString()} today`, accent: 'text-[#22D3EE]' },
              { label: 'Total Matched Legs', value: conversionStats.totalMatchedLegs.toLocaleString(), meta: `${convertedCodes.length} stored in recent log`, accent: 'text-[#EFF4F6]' },
              { label: 'Queue Backlog', value: `${stats.totalQueueDepth} jobs`, meta: `${stats.openCircuits} open breaker`, accent: stats.openCircuits > 0 ? 'text-amber-300' : 'text-[#EFF4F6]' },
              { label: 'Pending OCR Review', value: `${stats.pendingOcr}`, meta: 'Signed S3 URLs (15m TTL)', accent: stats.pendingOcr > 0 ? 'text-[#22D3EE]' : 'text-[#EFF4F6]' },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-xl border border-[#1B262B] bg-[#101619] p-5 space-y-1.5"
              >
                <p className="text-[12px] text-[#94A6AE]">{kpi.label}</p>
                <p className={`text-[26px] font-bold font-mono tabular-nums tracking-tight ${kpi.accent}`}>
                  {kpi.value}
                </p>
                <p className="text-[11px] text-[#667982]">{kpi.meta}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6">
            {/* SVG Volume Chart */}
            <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[16px] font-semibold text-[#EFF4F6]">24-Hour Conversion Throughput</h2>
                  <p className="text-[12px] text-[#94A6AE]">Hourly completed jobs across Web, API, Telegram & OCR</p>
                </div>
                <span className="font-mono text-[11px] text-[#22D3EE]">Peak: 3,420 / hr</span>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox="0 0 720 220"
                  className="w-full min-w-[520px] h-[220px]"
                  role="img"
                  aria-label="Hourly conversion throughput chart"
                >
                  {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const y = 20 + t * 165;
                    return (
                      <line
                        key={t}
                        x1="28"
                        y1={y}
                        x2="704"
                        y2={y}
                        stroke="#1B262B"
                        strokeWidth="1"
                        strokeDasharray={t === 1 ? undefined : '4 4'}
                      />
                    );
                  })}
                  {HOURLY_CONVERSION_VOLUME.map((pt, i) => {
                    const barW = 36;
                    const gap = 19;
                    const x = 42 + i * (barW + gap);
                    const barH = Math.max(6, (pt.count / maxVol) * 158);
                    const y = 185 - barH;
                    const isPeak = pt.count === maxVol;
                    return (
                      <g key={pt.label}>
                        <rect
                          x={x}
                          y={y}
                          width={barW}
                          height={barH}
                          rx="4"
                          fill={isPeak ? '#22D3EE' : '#0891B2'}
                          opacity={isPeak ? 1 : 0.78}
                        />
                        <text
                          x={x + barW / 2}
                          y="206"
                          textAnchor="middle"
                          fill="#667982"
                          fontSize="11"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {pt.label}
                        </text>
                        <text
                          x={x + barW / 2}
                          y={y - 6}
                          textAnchor="middle"
                          fill={isPeak ? '#67E8F9' : '#94A6AE'}
                          fontSize="10"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {pt.count >= 1000 ? `${(pt.count / 1000).toFixed(1)}k` : pt.count}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Operational Attention Card */}
            <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-5 space-y-4">
              <h2 className="text-[16px] font-semibold text-[#EFF4F6]">Action Queue</h2>
              <div className="divide-y divide-[#1B262B] text-[13px]">
                <div className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-[#EFF4F6]">Circuit Breaker Open</p>
                    <p className="text-[12px] text-[#94A6AE]">
                      {stats.openCircuits > 0 ? 'NairaBet exceeding error threshold' : 'All breakers healthy'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('bookmakers')}
                    className="text-[12px] font-medium text-[#22D3EE] hover:underline whitespace-nowrap shrink-0"
                  >
                    Inspect
                  </button>
                </div>

                <div className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-[#EFF4F6]">OCR Low-Confidence Slips</p>
                    <p className="text-[12px] text-[#94A6AE]">{stats.pendingOcr} waiting for human review</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('ocr')}
                    className="text-[12px] font-medium text-[#22D3EE] hover:underline whitespace-nowrap shrink-0"
                  >
                    Review
                  </button>
                </div>

                <div className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-[#EFF4F6]">Ad Inventory Fill Rate</p>
                    <p className="text-[12px] text-[#94A6AE]">
                      {stats.bookedSlots} booked / {stats.totalSlots - stats.bookedSlots} open spots
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('ads')}
                    className="text-[12px] font-medium text-[#22D3EE] hover:underline whitespace-nowrap shrink-0"
                  >
                    Manage
                  </button>
                </div>

                <div className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-[#EFF4F6]">Affiliate Referral Codes</p>
                    <p className="text-[12px] text-[#94A6AE]">
                      {Object.values(affiliateMap).filter((a) => a.enabled && (a.affiliateCode || a.referralUrl)).length} of 19 bookmakers linked
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('bookmakers')}
                    className="text-[12px] font-medium text-[#22D3EE] hover:underline whitespace-nowrap shrink-0"
                  >
                    Edit Codes
                  </button>
                </div>

                <div className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-[#EFF4F6]">Buy Me a Coffee & Socials</p>
                    <p className="text-[12px] text-[#94A6AE]">
                      {supportConfig.enabled ? 'Active on Header, Home & Footer' : 'Coffee button hidden'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('support')}
                    className="text-[12px] font-medium text-[#FFDD00] hover:underline whitespace-nowrap shrink-0"
                  >
                    Configure
                  </button>
                </div>

                <div className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-[#EFF4F6]">Laravel 11 Backend Package</p>
                    <p className="text-[12px] text-[#94A6AE]">Ready in /Betbrige with DDL & Docker</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('schema')}
                    className="text-[12px] font-medium text-[#22D3EE] hover:underline whitespace-nowrap shrink-0"
                  >
                    View DDL
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Live Stored Converted Codes Table */}
          <div className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-hidden">
            <div className="p-5 border-b border-[#1B262B] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold text-[#EFF4F6]">Stored Converted Codes Log</h2>
                <p className="text-[12px] text-[#94A6AE]">
                  Synced live with the converter and persisted across reloads (maps to MySQL <code className="font-mono text-[#67E8F9]">converted_codes</code>).
                </p>
              </div>
              <span className="font-mono text-[12px] text-[#22D3EE] tabular-nums">
                {convertedCodes.length} records shown
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] min-w-[700px]">
                <thead className="bg-[#0C1114] text-[11px] uppercase tracking-wider text-[#667982] border-b border-[#1B262B]">
                  <tr>
                    <th className="py-3 px-4">Route</th>
                    <th className="py-3 px-3">Channel</th>
                    <th className="py-3 px-3 text-right">Matched / Skipped</th>
                    <th className="py-3 px-3 text-right">Odds (Src → Tgt)</th>
                    <th className="py-3 px-3 text-right">Status</th>
                    <th className="py-3 px-4 text-right">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B262B]">
                  {convertedCodes.slice(0, 10).map((cc) => (
                    <tr key={cc.id} className="hover:bg-[#151D21]/60">
                      <td className="py-3 px-4 font-mono text-[12px] text-[#EFF4F6]">
                        {BOOKMAKER_MAP[cc.sourceBookmakerId]?.name ?? cc.sourceBookmakerId}{' '}
                        <span className="text-[#94A6AE]">{cc.sourceCode}</span> →{' '}
                        {BOOKMAKER_MAP[cc.targetBookmakerId]?.name ?? cc.targetBookmakerId}{' '}
                        <strong className="text-[#22D3EE]">{cc.targetCode}</strong>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-[#94A6AE]">{cc.channel}</td>
                      <td className="py-3 px-3 text-right font-mono text-[12px] tabular-nums text-[#C7D3D8]">
                        {cc.matchedCount} / {cc.skippedCount}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-[12px] tabular-nums text-[#C7D3D8]">
                        {cc.sourceTotalOdds.toFixed(2)} → <span className="text-[#EFF4F6]">{cc.targetTotalOdds.toFixed(2)}</span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-[11px] font-semibold">
                        <span className={cc.status === 'COMPLETED' ? 'text-[#22D3EE]' : cc.status === 'PARTIAL' ? 'text-amber-300' : 'text-rose-400'}>
                          {cc.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[12px] tabular-nums text-[#667982]">
                        {cc.durationMs}ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: BOOKMAKERS & CAPABILITIES */}
      {activeTab === 'bookmakers' && (
        <div className="space-y-6">
          <AdminAffiliatesPanel
            affiliateMap={affiliateMap}
            onSaveAffiliate={onSaveAffiliate}
            onResetAffiliate={onResetAffiliate}
          />
          <div className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-hidden">
          <div className="p-5 border-b border-[#1B262B] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold text-[#EFF4F6]">Bookmaker Routing & Circuit Breakers</h2>
              <p className="text-[12px] text-[#94A6AE]">
                Source-only platforms (Gokabet, Stake) enforce <code className="font-mono text-[#67E8F9]">supports_target = false</code> and block merge writes.
              </p>
            </div>
            <span className="font-mono text-[12px] text-[#94A6AE] tabular-nums">
              {bookmakers.length} providers
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] min-w-[820px]">
              <thead className="bg-[#0C1114] text-[11px] uppercase tracking-wider text-[#667982] border-b border-[#1B262B]">
                <tr>
                  <th className="py-3 px-4">Bookmaker</th>
                  <th className="py-3 px-3">Regions</th>
                  <th className="py-3 px-3 text-center">Active</th>
                  <th className="py-3 px-3 text-center">Source</th>
                  <th className="py-3 px-3 text-center">Target</th>
                  <th className="py-3 px-3 text-center">Merge</th>
                  <th className="py-3 px-3">Breaker</th>
                  <th className="py-3 px-3 text-right">P95 / Err</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B262B]">
                {bookmakers.map((bm) => (
                  <tr key={bm.id} className="hover:bg-[#151D21]/60 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        {BOOKMAKER_MAP[bm.id] && <BookmakerMark bookmaker={BOOKMAKER_MAP[bm.id]} size="sm" />}
                        <span className="font-medium text-[#EFF4F6] whitespace-nowrap">{bm.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-[#94A6AE]">
                      {bm.regions.join(', ')}
                    </td>
                    {(['isActive', 'supportsSource', 'supportsTarget', 'supportsMerge'] as const).map((field) => {
                      const on = bm[field];
                      return (
                        <td key={field} className="py-3 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => toggleBookmakerField(bm.id, field)}
                            aria-label={`Toggle ${field} for ${bm.name}`}
                            className={`inline-flex h-6 w-11 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] ${
                              on ? 'bg-[#06B6D4]' : 'bg-[#1B262B]'
                            }`}
                          >
                            <span
                              className={`h-5 w-5 rounded-full bg-[#080B0D] transition-transform ${
                                on ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </td>
                      );
                    })}
                    <td className="py-3 px-3">
                      <span
                        className={`font-mono text-[11px] font-semibold ${
                          bm.circuitState === 'CLOSED'
                            ? 'text-[#22D3EE]'
                            : bm.circuitState === 'HALF_OPEN'
                            ? 'text-amber-300'
                            : 'text-rose-400'
                        }`}
                      >
                        {bm.circuitState}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-[12px] tabular-nums text-[#C7D3D8]">
                      {bm.p95LatencyMs}ms ·{' '}
                      <span className={bm.errorRatePct > 5 ? 'text-rose-400' : 'text-[#94A6AE]'}>
                        {bm.errorRatePct}%
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {bm.circuitState !== 'CLOSED' ? (
                        <button
                          type="button"
                          onClick={() => resetCircuitBreaker(bm.id)}
                          className="h-7 px-2.5 rounded border border-[#06B6D4]/40 bg-[#06B6D4]/10 text-[#22D3EE] text-[11px] font-medium hover:bg-[#06B6D4]/20"
                        >
                          Reset
                        </button>
                      ) : (
                        <span className="font-mono text-[11px] text-[#667982] tabular-nums">
                          q:{bm.queueDepth}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}

      {/* TAB: USERS & QUOTAS */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-[#667982] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name, email or region (NG, GH, KE)..."
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#1B262B] bg-[#101619] text-[13px] text-[#EFF4F6] placeholder:text-[#667982] focus:border-[#06B6D4] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5">
              {(['ALL', 'Free', 'Weekly', 'Pro'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setUserPlanFilter(tier)}
                  className={`h-9 px-3 rounded-lg text-[12px] font-medium border transition-colors ${
                    userPlanFilter === tier
                      ? 'border-[#06B6D4]/50 bg-[#06B6D4]/15 text-[#22D3EE]'
                      : 'border-[#1B262B] bg-[#101619] text-[#94A6AE] hover:text-[#EFF4F6]'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] min-w-[780px]">
                <thead className="bg-[#0C1114] text-[11px] uppercase tracking-wider text-[#667982] border-b border-[#1B262B]">
                  <tr>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-3">Plan</th>
                    <th className="py-3 px-3">Daily Quota</th>
                    <th className="py-3 px-3">Monthly Quota</th>
                    <th className="py-3 px-3 text-center">API Keys</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B262B]">
                  {filteredUsers.map((u) => {
                    const dailyPct = Math.min(100, Math.round((u.dailyUsed / u.dailyLimit) * 100));
                    const monthlyPct = Math.min(100, Math.round((u.monthlyUsed / u.monthlyLimit) * 100));
                    return (
                      <tr key={u.id} className="hover:bg-[#151D21]/60">
                        <td className="py-3 px-4">
                          <p className="font-medium text-[#EFF4F6]">{u.name}</p>
                          <p className="text-[11px] text-[#667982] font-mono">
                            {u.email} · {u.region}
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <div className="relative inline-block">
                            <select
                              aria-label={`Change plan for ${u.name}`}
                              value={u.plan}
                              onChange={(e) => updateUserPlan(u.id, e.target.value as PlanTier)}
                              className="appearance-none h-8 pl-2.5 pr-7 rounded border border-[#1B262B] bg-[#080B0D] text-[12px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
                            >
                              <option value="Free">Free</option>
                              <option value="Weekly">Weekly</option>
                              <option value="Pro">Pro</option>
                            </select>
                            <ChevronDown className="h-3.5 w-3.5 text-[#667982] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </td>
                        <td className="py-3 px-3 w-40">
                          <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#C7D3D8] mb-1">
                            <span>{u.dailyUsed}/{u.dailyLimit}</span>
                            <span>{dailyPct}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#1B262B] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${dailyPct >= 90 ? 'bg-rose-400' : 'bg-[#06B6D4]'}`}
                              style={{ width: `${dailyPct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-3 w-44">
                          <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#C7D3D8] mb-1">
                            <span>{u.monthlyUsed.toLocaleString()}/{u.monthlyLimit.toLocaleString()}</span>
                            <span>{monthlyPct}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#1B262B] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#0891B2]"
                              style={{ width: `${monthlyPct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center font-mono text-[12px] tabular-nums text-[#94A6AE]">
                          {u.apiKeysCount}
                        </td>
                        <td className="py-3 px-3">
                          <span className={`font-mono text-[11px] uppercase ${u.status === 'active' ? 'text-[#22D3EE]' : 'text-rose-400'}`}>
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => resetUserQuota(u.id)}
                            className="h-7 px-2.5 rounded border border-[#1B262B] bg-[#080B0D] text-[11px] text-[#C7D3D8] hover:border-[#06B6D4]/50 hover:text-[#EFF4F6]"
                          >
                            Reset Quota
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: ADS & SPONSORS */}
      {activeTab === 'ads' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-[13px] text-[#94A6AE]">
              Enforced cap: <strong className="text-[#EFF4F6]">3 ads max per page</strong> — <strong className="text-[#EFF4F6]">After Header &amp; Before Footer</strong> appear on all pages except Home/Converter. Supports <strong className="text-[#EFF4F6]">Link Banners</strong>, <strong className="text-[#EFF4F6]">HTML Code</strong> &amp; <strong className="text-[#EFF4F6]">JavaScript Tags</strong>.
            </p>
            <span className="font-mono text-[12px] text-[#22D3EE] tabular-nums shrink-0">
              {stats.bookedSlots} of {stats.totalSlots} slots active
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {(Object.keys(AD_SLOT_META) as AdSlotId[]).map((slotId) => {
              const meta = AD_SLOT_META[slotId];
              const live = adPlacements[slotId];
              const liveFormat = live ? normalizeAdFormat(live.adFormat) : null;
              return (
                <div
                  key={slotId}
                  className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                    live ? 'border-[#06B6D4]/40 bg-[#101619]' : 'border-[#1B262B] bg-[#0C1114]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-[14px] font-semibold text-[#EFF4F6]">{meta.name}</h3>
                        <p className="text-[11px] font-mono text-[#667982]">
                          {meta.dimensions} · {meta.estImpressions}
                        </p>
                      </div>
                      <span
                        className={`font-mono text-[10px] font-bold uppercase ${
                          live ? 'text-[#22D3EE]' : 'text-[#667982]'
                        }`}
                      >
                        {live ? `LIVE · ${liveFormat === 'javascript' ? 'JS' : liveFormat === 'html' ? 'HTML' : 'LINK'}` : 'OPEN'}
                      </span>
                    </div>

                    {live ? (
                      <div className="rounded-lg border border-[#1B262B] bg-[#080B0D] p-3 space-y-1">
                        <p className="text-[11px] text-[#22D3EE] font-medium">
                          Sponsored · {live.brandName}
                        </p>
                        {liveFormat === 'link' ? (
                          <>
                            <p className="text-[12px] text-[#EFF4F6] leading-snug">{live.headline}</p>
                            {live.targetUrl && (
                              <p className="text-[11px] text-[#667982] truncate inline-flex items-center gap-1 max-w-full">
                                <ExternalLink className="h-3 w-3 shrink-0" />
                                <span className="truncate">{live.targetUrl}</span>
                              </p>
                            )}
                          </>
                        ) : (
                          <>
                            <p className="text-[12px] text-[#EFF4F6] leading-snug">
                              {describeAdSnippet(liveFormat || 'html', live.customCode || '')}
                              <span className="text-[#667982] font-mono text-[11px] ml-2">
                                {(live.customCode || '').length.toLocaleString()} chars
                              </span>
                            </p>
                            <p className="font-mono text-[10px] text-[#667982] truncate">
                              {(live.customCode || '').replace(/\s+/g, ' ').slice(0, 72)}
                            </p>
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed border-[#1B262B] bg-[#080B0D]/60 p-3 text-[12px] text-[#667982]">
                        No active sponsor assigned. Supports Link, HTML, or JavaScript creatives.
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onBookAdSlot(slotId)}
                      className="flex-1 h-9 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[12px] font-semibold transition-colors"
                    >
                      {live ? 'Edit Sponsor' : 'Place Ad'}
                    </button>
                    {live && (
                      <button
                        type="button"
                        onClick={() => onClearAdPlacement(slotId)}
                        className="h-9 px-3 rounded-lg border border-rose-500/35 bg-rose-500/10 text-rose-300 text-[12px] hover:bg-rose-500/20 inline-flex items-center gap-1"
                        aria-label={`Clear ${meta.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: SITE CONTENT, SOCIAL LINKS & BUY ME A COFFEE */}
      {activeTab === 'support' && (
        <div className="space-y-6">
          <AdminSiteSettings
            config={siteConfig}
            onSave={onSaveSiteConfig}
            onReset={onResetSiteConfig}
          />
          <AdminSocialSettings
            config={socialConfig}
            onSave={onSaveSocialConfig}
            onReset={onResetSocialConfig}
          />
          <AdminSupportSettings
            config={supportConfig}
            onSave={onSaveSupportConfig}
            onReset={onResetSupportConfig}
          />
        </div>
      )}

      {/* TAB: CONVERSION JOBS & QUEUES */}
      {activeTab === 'jobs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'COMPLETED', 'PARTIAL', 'FAILED'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setJobStatusFilter(status)}
                className={`h-8 px-3 rounded-lg text-[12px] font-medium border transition-colors ${
                  jobStatusFilter === status
                    ? 'border-[#06B6D4]/50 bg-[#06B6D4]/15 text-[#22D3EE]'
                    : 'border-[#1B262B] bg-[#101619] text-[#94A6AE] hover:text-[#EFF4F6]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[#1B262B] bg-[#101619] divide-y divide-[#1B262B] overflow-hidden">
            {filteredJobs.map((job) => {
              const expanded = expandedJobId === job.id;
              return (
                <div key={job.id}>
                  <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-[#151D21]/60 transition-colors">
                    <button
                      type="button"
                      onClick={() => setExpandedJobId(expanded ? null : job.id)}
                      className="flex items-center gap-3 text-left flex-1 min-w-0"
                    >
                      {expanded ? (
                        <ChevronDown className="h-4 w-4 text-[#06B6D4] shrink-0" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-[#667982] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[13px]">
                          <span className="font-semibold text-[#EFF4F6]">{job.id}</span>
                          <span className="text-[#667982]">{job.channel}</span>
                          <span className="text-[#C7D3D8]">
                            {BOOKMAKER_MAP[job.sourceBookmakerId]?.name ?? job.sourceBookmakerId}{' '}
                            <strong>{job.inputCode}</strong> →{' '}
                            {BOOKMAKER_MAP[job.targetBookmakerId]?.name ?? job.targetBookmakerId}{' '}
                            <strong>{job.outputCode ?? '—'}</strong>
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-[#667982] mt-0.5">
                          idem: {job.idempotencyKey} · {job.matchedCount} matched / {job.skippedCount} skipped · {job.latencyMs}ms · {job.createdAt}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-3 shrink-0 pl-7 lg:pl-0">
                      <span
                        className={`font-mono text-[11px] font-semibold ${
                          job.status === 'COMPLETED'
                            ? 'text-[#22D3EE]'
                            : job.status === 'PARTIAL'
                            ? 'text-amber-300'
                            : 'text-rose-400'
                        }`}
                      >
                        {job.status}
                      </span>
                      {job.status === 'FAILED' && (
                        <button
                          type="button"
                          onClick={() => retryFailedJob(job.id)}
                          className="h-7 px-2.5 rounded border border-[#06B6D4]/40 bg-[#06B6D4]/10 text-[#22D3EE] text-[11px] font-medium hover:bg-[#06B6D4]/20"
                        >
                          Retry Job
                        </button>
                      )}
                    </div>
                  </div>

                  {expanded && (
                    <div className="border-t border-[#1B262B] bg-[#080B0D] px-5 py-3 overflow-x-auto">
                      <table className="w-full text-left text-[12px] min-w-[600px]">
                        <thead className="text-[10px] uppercase tracking-wider text-[#667982]">
                          <tr>
                            <th className="py-2 pr-3">Event</th>
                            <th className="py-2 px-3">Canonical Market</th>
                            <th className="py-2 px-3 text-right">Src Odds</th>
                            <th className="py-2 px-3 text-right">Tgt Odds</th>
                            <th className="py-2 px-3 text-right">Match Conf</th>
                            <th className="py-2 pl-3 text-right">Disposition</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1B262B]/60">
                          {job.items.map((item, idx) => (
                            <tr key={`${job.id}-item-${idx}`}>
                              <td className="py-2 pr-3 text-[#EFF4F6]">{item.event}</td>
                              <td className="py-2 px-3 font-mono text-[#94A6AE]">{item.market}</td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums text-[#C7D3D8]">{item.sourceOdds.toFixed(2)}</td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums text-[#EFF4F6]">{item.targetOdds ? item.targetOdds.toFixed(2) : '—'}</td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums text-[#94A6AE]">{Math.round(item.confidence * 100)}%</td>
                              <td className="py-2 pl-3 text-right font-mono text-[11px]">
                                <span
                                  className={
                                    item.disposition === 'MATCHED'
                                      ? 'text-[#22D3EE]'
                                      : item.disposition === 'SKIPPED_LIVE'
                                      ? 'text-amber-300'
                                      : 'text-rose-400'
                                  }
                                >
                                  {item.disposition}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: OCR REVIEW */}
      {activeTab === 'ocr' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {ocrRecords.map((rec) => (
            <div
              key={rec.id}
              className="rounded-xl border border-[#1B262B] bg-[#101619] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[13px] font-semibold text-[#EFF4F6]">{rec.id}</p>
                    <p className="text-[11px] font-mono text-[#667982]">
                      {rec.userEmail} · {rec.createdAt}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      rec.status === 'APPROVED'
                        ? 'text-[#22D3EE]'
                        : rec.status === 'REJECTED'
                        ? 'text-rose-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {rec.status}
                  </span>
                </div>

                <div className="rounded-lg border border-[#1B262B] bg-[#080B0D] p-3 font-mono text-[12px] text-[#C7D3D8] leading-relaxed">
                  {rec.rawText}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-[#94A6AE]">
                  <span>Target: {BOOKMAKER_MAP[rec.targetBookmakerId]?.name ?? rec.targetBookmakerId}</span>
                  <span>Confidence: <strong className={rec.confidence >= 0.85 ? 'text-[#22D3EE]' : 'text-amber-300'}>{(rec.confidence * 100).toFixed(1)}%</strong></span>
                  <span>Parsed: {rec.parsedCount} legs</span>
                  {rec.generatedCode && <span>Code: <strong className="text-[#EFF4F6]">{rec.generatedCode}</strong></span>}
                </div>
                <p className="text-[11px] font-mono text-[#667982] truncate">
                  S3 Key (signed 15m TTL): {rec.storageKey}
                </p>
              </div>

              {rec.status === 'PENDING_REVIEW' && (
                <div className="flex items-center gap-2 pt-2 border-t border-[#1B262B]">
                  <button
                    type="button"
                    onClick={() => updateOcrStatus(rec.id, 'APPROVED')}
                    className="flex-1 h-9 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[12px] font-semibold"
                  >
                    Approve & Convert
                  </button>
                  <button
                    type="button"
                    onClick={() => updateOcrStatus(rec.id, 'REJECTED')}
                    className="h-9 px-4 rounded-lg border border-rose-500/35 bg-rose-500/10 text-rose-300 text-[12px] font-medium hover:bg-rose-500/20"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB: AUDIT, WEBHOOKS & RATE LIMITS */}
      {activeTab === 'security' && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5">
            {([
              { id: 'audit', label: 'Audit Logs' },
              { id: 'webhooks', label: 'Webhook Deliveries' },
              { id: 'ratelimits', label: 'Rate Limit Events' },
            ] as const).map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSecuritySubTab(sub.id)}
                className={`h-9 px-3.5 rounded-lg text-[12px] font-medium border transition-colors ${
                  securitySubTab === sub.id
                    ? 'border-[#06B6D4]/50 bg-[#06B6D4]/15 text-[#22D3EE]'
                    : 'border-[#1B262B] bg-[#101619] text-[#94A6AE] hover:text-[#EFF4F6]'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-x-auto">
            {securitySubTab === 'audit' && (
              <table className="w-full text-left text-[13px] min-w-[680px]">
                <thead className="bg-[#0C1114] text-[11px] uppercase tracking-wider text-[#667982] border-b border-[#1B262B]">
                  <tr>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-3">Actor</th>
                    <th className="py-3 px-3">Action</th>
                    <th className="py-3 px-3">Resource</th>
                    <th className="py-3 px-3">IP</th>
                    <th className="py-3 px-4 text-right">Severity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B262B]">
                  {INITIAL_AUDIT_LOGS.map((log) => (
                    <tr key={log.id} className="hover:bg-[#151D21]/60">
                      <td className="py-3 px-4 font-mono text-[12px] text-[#667982]">{log.timestamp}</td>
                      <td className="py-3 px-3 font-mono text-[12px] text-[#C7D3D8]">{log.actor}</td>
                      <td className="py-3 px-3 font-mono text-[12px] text-[#EFF4F6] font-semibold">{log.action}</td>
                      <td className="py-3 px-3 font-mono text-[12px] text-[#94A6AE]">{log.resource}</td>
                      <td className="py-3 px-3 font-mono text-[12px] text-[#667982]">{log.ipAddress}</td>
                      <td className="py-3 px-4 text-right font-mono text-[11px] uppercase">
                        <span className={log.severity === 'critical' ? 'text-rose-400' : log.severity === 'warning' ? 'text-amber-300' : 'text-[#22D3EE]'}>
                          {log.severity}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {securitySubTab === 'webhooks' && (
              <table className="w-full text-left text-[13px] min-w-[740px]">
                <thead className="bg-[#0C1114] text-[11px] uppercase tracking-wider text-[#667982] border-b border-[#1B262B]">
                  <tr>
                    <th className="py-3 px-4">Endpoint</th>
                    <th className="py-3 px-3">Event</th>
                    <th className="py-3 px-3 text-center">HTTP</th>
                    <th className="py-3 px-3 text-center">HMAC</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B262B]">
                  {webhooks.map((wh) => (
                    <tr key={wh.id} className="hover:bg-[#151D21]/60">
                      <td className="py-3 px-4 font-mono text-[12px] text-[#C7D3D8]">{wh.endpoint}</td>
                      <td className="py-3 px-3 font-mono text-[12px] text-[#94A6AE]">{wh.eventType}</td>
                      <td className="py-3 px-3 text-center font-mono text-[12px] tabular-nums text-[#EFF4F6]">{wh.httpStatus}</td>
                      <td className="py-3 px-3 text-center font-mono text-[11px]">
                        <span className={wh.hmacValid ? 'text-[#22D3EE]' : 'text-rose-400'}>
                          {wh.hmacValid ? 'VALID' : 'INVALID'}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px]">
                        <span className={wh.status === 'DELIVERED' ? 'text-[#22D3EE]' : wh.status === 'RETRYING' ? 'text-amber-300' : 'text-rose-400'}>
                          {wh.status} ({wh.attempts}x)
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {wh.status !== 'DELIVERED' ? (
                          <button
                            type="button"
                            onClick={() => retryWebhook(wh.id)}
                            className="h-7 px-2.5 rounded border border-[#06B6D4]/40 bg-[#06B6D4]/10 text-[#22D3EE] text-[11px] font-medium hover:bg-[#06B6D4]/20"
                          >
                            Retry
                          </button>
                        ) : (
                          <span className="font-mono text-[11px] text-[#667982]">{wh.latencyMs}ms</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {securitySubTab === 'ratelimits' && (
              <table className="w-full text-left text-[13px] min-w-[680px]">
                <thead className="bg-[#0C1114] text-[11px] uppercase tracking-wider text-[#667982] border-b border-[#1B262B]">
                  <tr>
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-3">Scope</th>
                    <th className="py-3 px-3">Window</th>
                    <th className="py-3 px-3 text-right">Observed / Limit</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B262B]">
                  {INITIAL_RATE_LIMIT_EVENTS.map((ev) => (
                    <tr key={ev.id} className="hover:bg-[#151D21]/60">
                      <td className="py-3 px-4 font-mono text-[12px] text-[#EFF4F6]">{ev.subject}</td>
                      <td className="py-3 px-3 font-mono text-[12px] text-[#94A6AE]">{ev.scope}</td>
                      <td className="py-3 px-3 font-mono text-[12px] text-[#667982]">{ev.windowKey} · {ev.timestamp}</td>
                      <td className="py-3 px-3 text-right font-mono text-[12px] tabular-nums text-amber-300">
                        {ev.observed} / {ev.limit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[11px] text-rose-400">
                        {ev.action}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB: SCHEMA & API BLUEPRINT */}
      {activeTab === 'schema' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-hidden">
            <div className="p-5 border-b border-[#1B262B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold text-[#EFF4F6]">
                  phpMyAdmin MySQL Import (<code className="font-mono text-[#22D3EE]">betbridge_phpmyadmin.sql</code>)
                </h2>
                <p className="text-[12px] text-[#94A6AE]">
                  Import directly into phpMyAdmin (MySQL 8.0+ / MariaDB 10.4+). Includes <code className="font-mono text-[#67E8F9]">converted_codes</code>, <code className="font-mono text-[#67E8F9]">conversion_counters</code>, 19 seeded bookmakers & dashboard view.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopySchema}
                  className="h-9 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[12px] text-[#EFF4F6] hover:border-[#06B6D4]/50 inline-flex items-center gap-1.5"
                >
                  {copiedSchema ? <Check className="h-3.5 w-3.5 text-[#06B6D4]" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedSchema ? 'Copied' : 'Copy Excerpt'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSchema}
                  className="h-9 px-3 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[12px] font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download phpMyAdmin .SQL</span>
                </button>
              </div>
            </div>
            <pre className="p-5 bg-[#080B0D] overflow-x-auto font-mono text-[12px] leading-relaxed text-[#67E8F9]">
              <code>{SCHEMA_DDL_PREVIEW}</code>
            </pre>
          </div>

          <div className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-hidden">
            <div className="p-5 border-b border-[#1B262B]">
              <h3 className="text-[15px] font-semibold text-[#EFF4F6]">REST /v1 Endpoint Contract</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] min-w-[680px]">
                <thead className="bg-[#0C1114] text-[11px] uppercase tracking-wider text-[#667982] border-b border-[#1B262B]">
                  <tr>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-3">Path</th>
                    <th className="py-3 px-3">Auth</th>
                    <th className="py-3 px-4">Behavior</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B262B]">
                  {V1_API_ENDPOINTS.map((ep) => (
                    <tr key={`${ep.method}-${ep.path}`} className="hover:bg-[#151D21]/60">
                      <td className="py-2.5 px-4 font-mono text-[11px] font-bold text-[#22D3EE]">{ep.method}</td>
                      <td className="py-2.5 px-3 font-mono text-[12px] text-[#EFF4F6]">{ep.path}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-[#94A6AE]">{ep.auth}</td>
                      <td className="py-2.5 px-4 text-[12px] text-[#94A6AE]">{ep.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
