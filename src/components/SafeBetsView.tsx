import { useState } from 'react';
import {
  Check,
  Copy,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  Unlock,
  ArrowRight,
} from 'lucide-react';
import { BOOKMAKER_MAP, SAFE_BET_TIERS } from '../data/mockData';
import type { AdSlotId, CustomAdPlacement, PlanTier, Selection } from '../types';
import { isTierUnlocked } from '../utils/betting';
import { AdPlacementSlot } from './AdPlacementSlot';
import { BookmakerMark } from './BookmakerBadge';

interface SafeBetsViewProps {
  userPlan: PlanTier;
  onChangePlan: (plan: PlanTier) => void;
  onSendToConverter: (code: string, bookmakerId: string) => void;
  onSendToOptimiser: (selections: Selection[], bookmakerId: string, label: string) => void;
  onNotify: (title: string, message: string, tone?: 'emerald' | 'amber' | 'sky' | 'rose') => void;
  adPlacement?: CustomAdPlacement;
  onBookAdSlot: (slotId: AdSlotId) => void;
  onClearAdPlacement: (slotId: AdSlotId) => void;
}

export function SafeBetsView({
  userPlan,
  onChangePlan,
  onSendToConverter,
  onSendToOptimiser,
  onNotify,
  adPlacement,
  onBookAdSlot,
  onClearAdPlacement,
}: SafeBetsViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [filterPlan, setFilterPlan] = useState<'all' | PlanTier>('all');

  const tiers = filterPlan === 'all'
    ? SAFE_BET_TIERS
    : SAFE_BET_TIERS.filter((t) => t.requiredPlan === filterPlan);

  const handleCopy = (id: string, code: string, bookieName: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedId(id);
    onNotify('Safe Slip Code Copied', `${code} (${bookieName}) copied to clipboard.`, 'emerald');
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#1B262B] pb-6">
        <div className="space-y-1.5">
          <h1 className="text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight text-[#EFF4F6]">
            Safe Bets — 6 Risk Tiers
          </h1>
          <p className="text-[14px] text-[#94A6AE] max-w-2xl">
            Daily AI-curated football slips ranked by minimum model confidence floor. Switch your access tier below to preview locked/unlocked states — swapmyslip unlocks all tiers free for community members.
          </p>
        </div>

        {/* Access Tier Switcher */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[12px] text-[#667982]">Active Tier:</span>
          <div className="inline-flex rounded-lg border border-[#1B262B] bg-[#101619] p-1 gap-1">
            {(['Free', 'Weekly', 'Pro'] as PlanTier[]).map((plan) => (
              <button
                key={plan}
                type="button"
                onClick={() => {
                  onChangePlan(plan);
                  onNotify(
                    `${plan} Access Activated`,
                    plan === 'Pro'
                      ? 'All 6 Safe Bets risk tiers are now unlocked (Free Community Pass).'
                      : `Viewing Safe Bets unlocked for ${plan} plan.`,
                    'emerald'
                  );
                }}
                className={`px-3 py-1.5 rounded-md text-[12px] font-semibold transition-colors whitespace-nowrap ${
                  userPlan === plan
                    ? 'bg-[#06B6D4] text-[#03161A]'
                    : 'text-[#94A6AE] hover:text-[#EFF4F6]'
                }`}
              >
                {plan}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'Free', 'Weekly', 'Pro'] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setFilterPlan(tier)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors ${
                filterPlan === tier
                  ? 'border-[#06B6D4]/50 bg-[#06B6D4]/10 text-[#22D3EE]'
                  : 'border-[#1B262B] bg-[#101619] text-[#94A6AE] hover:text-[#EFF4F6]'
              }`}
            >
              {tier === 'all' ? 'All 6 Tiers' : `${tier} Tier`}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            onChangePlan('Pro');
            onNotify('All Tiers Unlocked Free', 'Community pass enabled — all 6 Safe Bets slips unlocked at ₦0.', 'emerald');
          }}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#06B6D4] hover:text-[#22D3EE]"
        >
          <Unlock className="h-4 w-4" />
          <span>Unlock all free</span>
        </button>
      </div>

      {/* 6 Tier Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {tiers.map((tier) => {
          const unlocked = isTierUnlocked(tier.requiredPlan, userPlan);
          const bookie = BOOKMAKER_MAP[tier.bookmakerId];
          const isCopied = copiedId === tier.id;

          return (
            <article
              key={tier.id}
              className={`relative rounded-xl border ${tier.borderTintClass} bg-gradient-to-b ${tier.surfaceTintClass} bg-[#101619] flex flex-col overflow-hidden`}
            >
              <div className="p-5 border-b border-[#1B262B]/80 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className={`text-[12px] font-semibold ${tier.tagColorClass}`}>
                      {tier.minConfidence}%+ min confidence · {tier.requiredPlan} tier
                    </p>
                    <h2 className="mt-1 text-[20px] font-bold text-[#EFF4F6]">
                      {tier.title}
                    </h2>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-[20px] font-bold text-[#EFF4F6] tabular-nums">
                      {tier.totalOdds.toFixed(2)}
                    </p>
                    <p className="text-[11px] text-[#667982]">total odds</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[12px] text-[#94A6AE]">
                  <span className="inline-flex items-center gap-1.5">
                    {bookie && <BookmakerMark bookmaker={bookie} size="sm" />}
                    <span>{bookie?.name}</span>
                  </span>
                  <span className="font-mono text-[11px] text-[#94A6AE]">{tier.winStreak}</span>
                </div>
              </div>

              {/* Selections Body (Blurred when locked) */}
              <div className="relative flex-1 p-5">
                <div className={unlocked ? 'space-y-2.5' : 'space-y-2.5 blur-[5px] select-none pointer-events-none opacity-60'}>
                  {tier.selections.slice(0, 5).map((sel) => (
                    <div key={sel.id} className="flex items-center justify-between gap-3 text-[13px]">
                      <div className="min-w-0">
                        <p className="font-medium text-[#EFF4F6] truncate">
                          {sel.homeTeam} vs {sel.awayTeam}
                        </p>
                        <p className="text-[11px] text-[#667982] truncate">
                          {sel.market}: {sel.pick} · {sel.confidence}% conf
                        </p>
                      </div>
                      <span className="font-mono font-semibold text-[#EFF4F6] tabular-nums shrink-0">
                        {sel.odds.toFixed(2)}
                      </span>
                    </div>
                  ))}
                  {tier.selections.length > 5 && (
                    <p className="text-[12px] text-[#667982] pt-1">
                      +{tier.selections.length - 5} more selections in full slip
                    </p>
                  )}
                </div>

                {!unlocked && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center bg-[#080B0D]/45">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#101619] border border-[#26373E] text-[#EFF4F6] mb-2.5">
                      <Lock className="h-4 w-4" />
                    </div>
                    <p className="text-[14px] font-semibold text-[#EFF4F6]">
                      {tier.requiredPlan} tier locked
                    </p>
                    <p className="mt-1 text-[12px] text-[#94A6AE] max-w-[210px]">
                      Activate {tier.requiredPlan} free community access to reveal picks & booking code.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onChangePlan(tier.requiredPlan);
                        onNotify(
                          `${tier.title} Unlocked`,
                          `Switched to ${tier.requiredPlan} tier free of charge.`,
                          'emerald'
                        );
                      }}
                      className="mt-3 h-9 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[12px] font-semibold transition-colors"
                    >
                      Unlock Free ({tier.requiredPlan})
                    </button>
                  </div>
                )}
              </div>

              {/* Card Footer Actions */}
              <div className="border-t border-[#1B262B]/80 px-5 py-3.5 bg-[#0C1114]/70 flex items-center justify-between gap-2">
                {unlocked ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleCopy(tier.id, tier.bookingCode, bookie?.name ?? '')}
                      className="inline-flex items-center gap-1.5 text-[12px] font-mono font-semibold text-[#06B6D4] hover:text-[#22D3EE]"
                    >
                      {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{tier.bookingCode}</span>
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onSendToOptimiser(tier.selections, tier.bookmakerId, tier.title)
                        }
                        className="h-8 px-2.5 rounded-md border border-[#1B262B] bg-[#101619] hover:border-[#06B6D4]/50 text-[12px] font-medium text-[#EFF4F6] inline-flex items-center gap-1"
                      >
                        <SlidersHorizontal className="h-3 w-3 text-[#06B6D4]" />
                        <span>Optimise</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSendToConverter(tier.bookingCode, tier.bookmakerId)}
                        className="h-8 px-2.5 rounded-md bg-[#06B6D4] hover:bg-[#22D3EE] text-[12px] font-semibold text-[#03161A] inline-flex items-center gap-1"
                      >
                        <span>Convert</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="w-full flex items-center justify-between text-[12px] text-[#667982]">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {tier.selections.length} verified legs
                    </span>
                    <span>Code hidden</span>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <AdPlacementSlot
        slotId="safebets-leaderboard"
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
