import { Check } from 'lucide-react';
import type { PlanTier } from '../types';

interface PricingViewProps {
  currentPlan: PlanTier;
  onSelectPlan: (plan: PlanTier) => void;
}

const PLANS: Array<{
  tier: PlanTier;
  tagline: string;
  price: string;
  note: string;
  features: string[];
  highlight?: boolean;
}> = [
  {
    tier: 'Free',
    tagline: 'For everyday bettors converting codes',
    price: '₦0',
    note: 'Free forever — no card required',
    features: [
      'Unlimited bet code conversions across 19 bookmakers',
      'Merge & deduplicate multiple booking codes',
      'Inspect & compare two slips side-by-side',
      'Screenshot to Code OCR extraction',
      'Safe 2 Odds & Safe 5 Odds daily slips',
      'Automated match update push notifications',
    ],
  },
  {
    tier: 'Weekly',
    tagline: 'For weekend accumulators & value hunters',
    price: '₦0',
    note: 'Free Community Access (standard value ₦2,500/wk)',
    features: [
      'Everything in Free',
      'Safe 10 Odds (68%+) & Safe 20 Odds (66%+) tiers',
      'Full AI Predictions xG & form rationale',
      'Odds & Arbitrage 2-way calculator',
      'Saved custom slips in Slip Optimiser',
    ],
  },
  {
    tier: 'Pro',
    tagline: 'For disciplined syndicate & bankroll bettors',
    price: '₦0',
    note: 'Unlocked free for all users on swapmyslip',
    highlight: true,
    features: [
      'Everything in Weekly',
      'All 6 Safe Bets tiers including 50 & 100+ Odds',
      'Priority Telegram Bot alerts (@swapmyslipBot)',
      'Bankroll tracker with Half-Kelly sizing',
      'Developer REST API playground access',
      'Custom push alert routing & instant slip drops',
    ],
  },
];

export function PricingView({ currentPlan, onSelectPlan }: PricingViewProps) {
  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <p className="text-[12px] font-semibold text-[#06B6D4]">Free Community Edition</p>
        <h1 className="text-[clamp(1.75rem,3.4vw,2.5rem)] font-bold tracking-tight text-[#EFF4F6]">
          Totally Free For All Bettors
        </h1>
        <p className="text-[14px] text-[#94A6AE] leading-relaxed">
          Every swapmyslip tool — code conversion, OCR, Slip Optimiser, push alerts, and all 6 Safe Bets tiers — is free to use. Switch tiers anytime to preview how locked/unlocked Safe Bets states behave.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {PLANS.map((plan) => {
          const isCurrent = currentPlan === plan.tier;
          return (
            <div
              key={plan.tier}
              className={`rounded-xl border p-6 flex flex-col justify-between gap-6 ${
                plan.highlight
                  ? 'border-[#06B6D4]/50 bg-gradient-to-b from-[#06B6D4]/[0.08] to-[#101619]'
                  : 'border-[#1B262B] bg-[#101619]'
              }`}
            >
              <div className="space-y-4">
                <div>
                  <h2 className="text-[20px] font-bold text-[#EFF4F6]">{plan.tier}</h2>
                  <p className="text-[13px] text-[#94A6AE] mt-0.5">{plan.tagline}</p>
                </div>

                <div>
                  <p className="font-mono text-[32px] font-extrabold text-[#EFF4F6] tabular-nums">
                    {plan.price}
                    <span className="text-[13px] font-sans font-normal text-[#667982] ml-1">/ free</span>
                  </p>
                  <p className="text-[12px] text-[#22D3EE] mt-0.5">{plan.note}</p>
                </div>

                <ul className="space-y-2.5 text-[13px] text-[#C7D3D8]">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-[#06B6D4] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onSelectPlan(plan.tier)}
                className={`w-full h-11 rounded-lg text-[14px] font-semibold transition-colors ${
                  isCurrent
                    ? 'border border-[#06B6D4]/50 bg-[#06B6D4]/15 text-[#22D3EE]'
                    : plan.highlight
                    ? 'bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A]'
                    : 'border border-[#26373E] bg-[#0C1114] hover:border-[#06B6D4]/50 text-[#EFF4F6]'
                }`}
              >
                {isCurrent ? `Active: ${plan.tier}` : `Activate ${plan.tier} (Free)`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
