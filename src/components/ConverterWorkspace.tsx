import {
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  Bot,
  CreditCard,
  Layers,
  ScanText,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { BOOKMAKERS } from '../data/mockData';
import type {
  AdSlotId,
  ConversionResult,
  CustomAdPlacement,
  LiveConversionEntry,
  PageRoute,
  Selection,
  ToolTab,
} from '../types';
import { AdPlacementSlot } from './AdPlacementSlot';
import { BookmakerMark } from './BookmakerBadge';
import { LiveConversionsFeed } from './LiveConversionsFeed';
import { ConvertTab } from './tools/ConvertTab';
import { MergeTab } from './tools/MergeTab';
import { InspectCompareTab } from './tools/InspectCompareTab';
import { OcrTab } from './tools/OcrTab';

interface ConverterWorkspaceProps {
  activeTab: ToolTab;
  onChangeTab: (tab: ToolTab) => void;
  sourceBookmakerId: string;
  targetBookmakerId: string;
  bookingCode: string;
  onChangeSource: (id: string) => void;
  onChangeTarget: (id: string) => void;
  onChangeCode: (code: string) => void;
  inspectSeed?: { code: string; bookmakerId: string; key: number };
  liveFeed: LiveConversionEntry[];
  onConversionComplete: (result: ConversionResult) => void;
  onLoadFromFeed: (code: string, bookmakerId: string, mode: 'convert' | 'inspect') => void;
  onSendToOptimiser: (selections: Selection[], bookmakerId: string, label: string) => void;
  onNavigate: (route: PageRoute) => void;
  onOpenProfile: () => void;
  onNotify: (title: string, message: string, tone?: 'emerald' | 'amber' | 'sky' | 'rose') => void;
  autoTriggerKey: number;
  adPlacements: Partial<Record<AdSlotId, CustomAdPlacement>>;
  onBookAdSlot: (slotId: AdSlotId) => void;
  onClearAdPlacement: (slotId: AdSlotId) => void;
}

const TOOL_TABS: Array<{ id: ToolTab; label: string; badge?: string; icon: React.ReactNode }> = [
  { id: 'convert', label: 'Convert', icon: <ArrowLeftRight className="h-3.5 w-3.5" /> },
  { id: 'merge', label: 'Merge Codes', icon: <Layers className="h-3.5 w-3.5" /> },
  { id: 'inspect', label: 'Inspect / Compare', icon: <Search className="h-3.5 w-3.5" /> },
  { id: 'ocr', label: 'Screenshot to Code', badge: 'NEW', icon: <ScanText className="h-3.5 w-3.5" /> },
];

export function ConverterWorkspace({
  activeTab,
  onChangeTab,
  sourceBookmakerId,
  targetBookmakerId,
  bookingCode,
  onChangeSource,
  onChangeTarget,
  onChangeCode,
  inspectSeed,
  liveFeed,
  onConversionComplete,
  onLoadFromFeed,
  onSendToOptimiser,
  onNavigate,
  onOpenProfile,
  onNotify,
  autoTriggerKey,
  adPlacements,
  onBookAdSlot,
  onClearAdPlacement,
}: ConverterWorkspaceProps) {
  const handleBookmakerBadgeClick = (id: string) => {
    const clicked = BOOKMAKERS.find((b) => b.id === id);
    if (!clicked) return;
    if (clicked.sourceOnly) {
      onChangeSource(id);
      onNotify(
        `${clicked.name} selected as source`,
        `${clicked.name} is source-only. Choose any convertible target bookmaker.`,
        'sky'
      );
    } else if (sourceBookmakerId === id) {
      onNotify(`${clicked.name} already set`, 'Already selected as your source bookmaker.', 'sky');
    } else {
      onChangeTarget(id);
    }
    onChangeTab('convert');
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
      {/* 3-Column Hero Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)_264px] gap-6 items-start">
        {/* LEFT SIDEBAR: Platform Stats + Sponsor Slots */}
        <aside className="order-2 lg:order-1 space-y-5" aria-label="Platform statistics and sponsors">
          <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-5">
            <h2 className="text-[14px] font-semibold text-[#EFF4F6]">Platform Stats</h2>
            <p className="mt-0.5 text-[12px] text-[#667982]">Updated across NG, GH, KE & global</p>

            <dl className="mt-4 divide-y divide-[#1B262B]">
              <div className="py-2.5 flex items-baseline justify-between gap-2">
                <dt className="text-[12px] text-[#94A6AE]">Daily Active Users</dt>
                <dd className="font-mono text-[15px] font-bold tracking-tight text-[#EFF4F6] tabular-nums">48,290</dd>
              </div>
              <div className="py-2.5 flex items-baseline justify-between gap-2">
                <dt className="text-[12px] text-[#94A6AE]">Conversion Routes</dt>
                <dd className="font-mono text-[15px] font-bold text-[#06B6D4] tabular-nums">306</dd>
              </div>
              <div className="py-2.5 flex items-baseline justify-between gap-2">
                <dt className="text-[12px] text-[#94A6AE]">Supported Bookies</dt>
                <dd className="font-mono text-[15px] font-bold text-[#EFF4F6] tabular-nums">
                  {BOOKMAKERS.length}
                </dd>
              </div>
              <div className="pt-2.5 flex items-baseline justify-between gap-2">
                <dt className="text-[12px] text-[#94A6AE]">Avg Speed</dt>
                <dd className="font-mono text-[15px] font-bold text-[#22D3EE] tabular-nums">~2s</dd>
              </div>
            </dl>
          </div>

          {/* Subtle Sponsor / Partner Placement Slots */}
          <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] text-[#667982]">
              <span>Featured Partner</span>
              <span>Sponsor</span>
            </div>
            <p className="text-[13px] font-semibold text-[#EFF4F6]">
              Compare weekend boosted accumulator odds
            </p>
            <p className="text-[12px] text-[#94A6AE] leading-relaxed">
              Check cross-bookmaker price spreads before staking your final slip.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('odds-arb')}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[#06B6D4] hover:text-[#22D3EE] transition-colors"
            >
              <span>Open Odds & Arb</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <AdPlacementSlot
            slotId="left-sidebar"
            variant="rectangle"
            dimensions="300 × 250"
            label="Ad Slot"
            placement={adPlacements['left-sidebar']}
            onBookSlot={onBookAdSlot}
            onClearPlacement={onClearAdPlacement}
          />
        </aside>

        {/* CENTRE COLUMN: Headline, Bookmaker Grid & Interactive Tabbed Tool Card */}
        <div className="order-1 lg:order-2 space-y-5 min-w-0">
          <div className="text-center lg:text-left space-y-2">
            <h1 className="text-[clamp(1.9rem,3.6vw,2.75rem)] font-extrabold tracking-tight text-[#EFF4F6] leading-[1.12] [text-wrap:balance]">
              Free Bet Code Converter
            </h1>
            <p className="text-[15px] text-[#94A6AE] max-w-2xl mx-auto lg:mx-0 leading-relaxed">
              Instantly convert, merge, inspect, and extract booking codes across 19 bookmakers in Nigeria, Ghana, Kenya, and international markets. Totally free for everyone.
            </p>
          </div>

          {/* Supported Bookmaker Badge Grid (All 19 requested bookmakers) */}
          <div
            className="rounded-xl border border-[#1B262B] bg-[#101619] p-4"
            aria-label="Supported bookmakers"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-[12px] font-medium text-[#94A6AE]">
                Supported Bookmakers ({BOOKMAKERS.length})
              </span>
              <span className="text-[11px] text-[#667982]">
                Click to set target · Gokabet & Stake are source-only
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {BOOKMAKERS.map((bookie) => {
                const isSource = bookie.id === sourceBookmakerId;
                const isTarget = bookie.id === targetBookmakerId;
                return (
                  <button
                    key={bookie.id}
                    type="button"
                    onClick={() => handleBookmakerBadgeClick(bookie.id)}
                    className={`inline-flex items-center gap-1.5 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg border text-[11px] sm:text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] ${
                      isSource || isTarget
                        ? 'border-[#06B6D4]/60 bg-[#06B6D4]/10 text-[#EFF4F6]'
                        : 'border-[#1B262B] bg-[#080B0D] text-[#94A6AE] hover:text-[#EFF4F6] hover:border-[#26373E]'
                    }`}
                    title={
                      bookie.sourceOnly
                        ? `${bookie.name} (source-only)`
                        : `Select ${bookie.name}`
                    }
                  >
                    <BookmakerMark bookmaker={bookie} size="sm" />
                    <span>{bookie.name}</span>
                    {bookie.sourceOnly && (
                      <span className="text-[10px] text-[#667982] font-normal">src</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Core Interactive Tabbed Tool Card */}
          <div className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-hidden">
            {/* Tabs Header */}
            <div
              role="tablist"
              aria-label="Booking code tools"
              className="grid grid-cols-2 sm:flex border-b border-[#1B262B] bg-[#0C1114] p-2 sm:px-2 sm:pt-2 sm:pb-0 gap-1.5 sm:gap-1"
            >
              {TOOL_TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => onChangeTab(tab.id)}
                    className={`inline-flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 sm:py-2.5 text-[12px] sm:text-[13px] font-medium rounded-lg sm:rounded-b-none sm:rounded-t-lg border sm:border-x-0 sm:border-t-0 sm:border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] ${
                      active
                        ? 'border-[#06B6D4] bg-[#101619] text-[#EFF4F6]'
                        : 'border-[#1B262B] sm:border-transparent text-[#94A6AE] hover:text-[#EFF4F6]'
                    }`}
                  >
                    <span className={active ? 'text-[#06B6D4]' : 'text-[#667982]'}>{tab.icon}</span>
                    <span className="truncate">{tab.label}</span>
                    {tab.badge && (
                      <span className="hidden sm:inline text-[10px] font-semibold text-[#06B6D4] font-mono">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Tab Content */}
            <div className="p-5 sm:p-6">
              {activeTab === 'convert' && (
                <ConvertTab
                  sourceBookmakerId={sourceBookmakerId}
                  targetBookmakerId={targetBookmakerId}
                  bookingCode={bookingCode}
                  onChangeSource={onChangeSource}
                  onChangeTarget={onChangeTarget}
                  onChangeCode={onChangeCode}
                  onConversionComplete={onConversionComplete}
                  onSendToOptimiser={onSendToOptimiser}
                  onNotify={onNotify}
                  autoTriggerKey={autoTriggerKey}
                />
              )}

              {activeTab === 'merge' && (
                <MergeTab
                  onSendToOptimiser={onSendToOptimiser}
                  onNotify={onNotify}
                />
              )}

              {activeTab === 'inspect' && (
                <InspectCompareTab
                  key={inspectSeed?.key ?? 0}
                  initialCode={inspectSeed?.code}
                  initialBookmakerId={inspectSeed?.bookmakerId}
                  onSendToOptimiser={onSendToOptimiser}
                />
              )}

              {activeTab === 'ocr' && (
                <OcrTab
                  onSendToConverter={(code, srcId) => {
                    onChangeCode(code);
                    onChangeSource(srcId);
                    if (targetBookmakerId === srcId) {
                      onChangeTarget(srcId === 'bet9ja' ? 'sportybet' : 'bet9ja');
                    }
                    onChangeTab('convert');
                    onNotify('Sent to Converter', `Code ${code} loaded and ready to convert.`, 'emerald');
                  }}
                  onSendToOptimiser={onSendToOptimiser}
                  onNotify={onNotify}
                />
              )}
            </div>
          </div>
        </div>

        {/* RIGHT SIDEBAR: Quick Links + Telegram Bot Promo */}
        <aside className="order-3 space-y-5" aria-label="Quick links and Telegram bot">
          <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-5">
            <h2 className="text-[14px] font-semibold text-[#EFF4F6]">Quick Links</h2>
            <div className="mt-3 divide-y divide-[#1B262B]">
              {[
                { route: 'safe-bets' as PageRoute, label: 'Safe Bets', desc: '6 risk tiers daily', icon: <ShieldCheck className="h-4 w-4 text-[#06B6D4]" /> },
                { route: 'optimiser' as PageRoute, label: 'Slip Optimiser', desc: 'Swap legs & edit odds', icon: <SlidersHorizontal className="h-4 w-4 text-teal-400" /> },
                { route: 'predictions' as PageRoute, label: 'AI Predict', desc: 'Confidence & xG picks', icon: <Sparkles className="h-4 w-4 text-sky-400" /> },
                { route: 'pricing' as PageRoute, label: 'Plans', desc: 'Free community access', icon: <CreditCard className="h-4 w-4 text-amber-400" /> },
              ].map((link) => (
                <button
                  key={link.route}
                  type="button"
                  onClick={() => onNavigate(link.route)}
                  className="w-full py-3 first:pt-2 last:pb-1 flex items-center justify-between gap-3 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] rounded"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {link.icon}
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#EFF4F6] group-hover:text-[#22D3EE] transition-colors">
                        {link.label}
                      </p>
                      <p className="text-[11px] text-[#667982] truncate">{link.desc}</p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#667982] group-hover:text-[#06B6D4] shrink-0 transition-colors" />
                </button>
              ))}
            </div>
          </div>

          {/* Telegram Bot Integration Promo */}
          <div className="rounded-xl border border-[#06B6D4]/30 bg-gradient-to-b from-[#06B6D4]/[0.08] to-[#101619] p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#06B6D4]/15 text-[#06B6D4] shrink-0">
                <Bot className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-[14px] font-semibold text-[#EFF4F6]">Telegram Bot</h2>
                <p className="text-[11px] font-mono text-[#22D3EE]">@BetBridgeBot</p>
              </div>
            </div>
            <p className="text-[13px] text-[#94A6AE] leading-relaxed">
              Forward any booking code or bet slip screenshot in Telegram to convert instantly and receive live match score & prediction alerts.
            </p>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText('@BetBridgeBot').catch(() => {});
                  onNotify(
                    'Telegram Bot Copied',
                    'Open Telegram and message @BetBridgeBot to convert slips directly in chat.',
                    'emerald'
                  );
                }}
                className="w-full h-10 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Copy @BetBridgeBot</span>
              </button>
              <button
                type="button"
                onClick={onOpenProfile}
                className="w-full h-9 rounded-lg border border-[#1B262B] bg-[#0C1114] hover:border-[#26373E] text-[12px] font-medium text-[#94A6AE] hover:text-[#EFF4F6] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>Push Alert Settings</span>
              </button>
            </div>
          </div>
          <AdPlacementSlot
            slotId="right-sidebar"
            variant="rectangle"
            dimensions="300 × 250"
            label="Ad Slot"
            placement={adPlacements['right-sidebar']}
            onBookSlot={onBookAdSlot}
            onClearPlacement={onClearAdPlacement}
          />
        </aside>
      </div>

      {/* Horizontal Leaderboard Ad Spot (728x90) */}
      <div className="mt-8">
        <AdPlacementSlot
          slotId="hero-leaderboard"
          variant="leaderboard"
          dimensions="728 × 90"
          label="Advertisement"
          placement={adPlacements['hero-leaderboard']}
          onBookSlot={onBookAdSlot}
          onClearPlacement={onClearAdPlacement}
        />
      </div>

      {/* Live Conversions Feed below Hero Workspace */}
      <LiveConversionsFeed
        entries={liveFeed}
        onLoadCode={onLoadFromFeed}
        feedAdPlacement={adPlacements['feed-native']}
        onBookAdSlot={onBookAdSlot}
        onClearAdPlacement={onClearAdPlacement}
      />
    </div>
  );
}
