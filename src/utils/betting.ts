import type {
  Bookmaker,
  BookingSlip,
  ComparisonResult,
  ConversionResult,
  CurrencyCode,
  MergeResult,
  PlanTier,
  RiskLevel,
  Selection,
  BankrollEntry,
} from '../types.ts';

export const CURRENCY_CONFIG: Record<CurrencyCode, { symbol: string; rateFromNGN: number; label: string }> = {
  NGN: { symbol: '₦', rateFromNGN: 1, label: 'Nigerian Naira' },
  GHS: { symbol: 'GH₵', rateFromNGN: 0.0096, label: 'Ghanaian Cedi' },
  KES: { symbol: 'KSh', rateFromNGN: 0.082, label: 'Kenyan Shilling' },
  USD: { symbol: '$', rateFromNGN: 0.00063, label: 'US Dollar' },
};

export function formatMoney(amount: number, currency: CurrencyCode = 'NGN'): string {
  const { symbol } = CURRENCY_CONFIG[currency];
  const rounded = currency === 'USD' ? amount.toFixed(2) : Math.round(amount).toLocaleString('en-US');
  return `${symbol}${rounded}`;
}

export function roundOdds(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateTotalOdds(selections: Selection[]): number {
  if (selections.length === 0) return 0;
  const product = selections.reduce((acc, s) => acc * Math.max(1.01, s.odds), 1);
  return roundOdds(product);
}

export function calculateImpliedProbability(totalOdds: number): number {
  if (totalOdds <= 0) return 0;
  return roundOdds(Math.min(99.9, (1 / totalOdds) * 100));
}

export function classifyRiskLevel(totalOdds: number, legsCount: number): RiskLevel {
  if (totalOdds <= 3.0 && legsCount <= 3) return 'Low';
  if (totalOdds <= 12.0 && legsCount <= 6) return 'Moderate';
  if (totalOdds <= 55.0 && legsCount <= 12) return 'High';
  return 'Extreme';
}

export function getAverageConfidence(selections: Selection[]): number {
  if (selections.length === 0) return 0;
  const sum = selections.reduce((acc, s) => acc + s.confidence, 0);
  return Math.round(sum / selections.length);
}

export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateDeterministicCode(seed: string, length: number): string {
  let hash = hashString(seed);
  let code = '';
  for (let i = 0; i < length; i++) {
    code += CODE_CHARS[hash % CODE_CHARS.length];
    hash = hashString(`${seed}:${i}:${hash}`);
  }
  return code;
}

export function getTargetBookmakers(bookmakers: Bookmaker[]): Bookmaker[] {
  return bookmakers.filter((b) => !b.sourceOnly);
}

export function canConvertRoute(
  sourceId: string,
  targetId: string,
  bookmakers: Bookmaker[]
): { valid: boolean; reason?: string } {
  if (!sourceId || !targetId) {
    return { valid: false, reason: 'Select both a source and target bookmaker.' };
  }
  if (sourceId === targetId) {
    return { valid: false, reason: 'Source and target bookmakers must be different.' };
  }
  const source = bookmakers.find((b) => b.id === sourceId);
  const target = bookmakers.find((b) => b.id === targetId);
  if (!source || !target) {
    return { valid: false, reason: 'Unknown bookmaker selected.' };
  }
  if (target.sourceOnly) {
    return { valid: false, reason: `${target.name} is source-only and cannot be a target bookmaker.` };
  }
  return { valid: true };
}

export function convertBookingCode(
  sourceSlip: BookingSlip,
  targetBookmaker: Bookmaker,
  sourceBookmaker: Bookmaker
): ConversionResult {
  const seedBase = `${sourceSlip.code}:${sourceBookmaker.id}->${targetBookmaker.id}`;
  const targetCode = generateDeterministicCode(seedBase, targetBookmaker.codeLength);

  const matchedSelections: ConversionResult['matchedSelections'] = [];
  const skippedSelections: ConversionResult['skippedSelections'] = [];

  const skipReasons = [
    'Market unavailable pre-match on target bookmaker',
    'Fixture temporarily suspended by trading feed',
    'Asian handicap line not offered on target platform',
    'Special player prop not mirrored for this region',
  ];

  sourceSlip.selections.forEach((selection, idx) => {
    const legHash = hashString(`${seedBase}:${selection.id}:${idx}`);
    // Deterministic skip rule honoring target bookmaker market coverage, never skipping all legs
    const isNicheMarket =
      selection.market.includes('Corners') ||
      selection.market.includes('Bookings') ||
      selection.market.includes('Player') ||
      selection.market.includes('Asian') ||
      selection.market.includes('Special');

    const skipRoll = (legHash % 100) / 100;
    const shouldSkip =
      sourceSlip.selections.length > 2 &&
      (isNicheMarket ? skipRoll > targetBookmaker.marketCoverage - 0.12 : skipRoll > targetBookmaker.marketCoverage + 0.04) &&
      matchedSelections.length >= 1;

    if (shouldSkip) {
      skippedSelections.push({
        selection: { ...selection, status: 'skipped' },
        reason: skipReasons[legHash % skipReasons.length],
      });
    } else {
      const variance = ((legHash % 11) - 4) / 100; // -4% to +6%
      const ratio = targetBookmaker.oddsMultiplier / Math.max(0.9, sourceBookmaker.oddsMultiplier);
      const rawTargetOdds = selection.odds * ratio * (1 + variance);
      const targetOdds = roundOdds(Math.max(1.05, rawTargetOdds));
      const deltaPercent = roundOdds(((targetOdds - selection.odds) / selection.odds) * 100);

      matchedSelections.push({
        selection: { ...selection, status: 'matched' },
        sourceOdds: roundOdds(selection.odds),
        targetOdds,
        deltaPercent,
      });
    }
  });

  const sourceTotalOdds = calculateTotalOdds(sourceSlip.selections);
  const targetTotalOdds = calculateTotalOdds(
    matchedSelections.map((m) => ({ ...m.selection, odds: m.targetOdds }))
  );

  return {
    id: `conv-${hashString(seedBase)}-${Date.now()}`,
    sourceCode: sourceSlip.code.toUpperCase(),
    sourceBookmakerId: sourceBookmaker.id,
    targetCode,
    targetBookmakerId: targetBookmaker.id,
    timestamp: new Date().toISOString(),
    durationMs: 1500,
    sourceTotalOdds,
    targetTotalOdds,
    matchedSelections,
    skippedSelections,
  };
}

export function mergeBookingCodes(
  slips: BookingSlip[],
  bookmaker: Bookmaker
): MergeResult {
  const seen = new Set<string>();
  const uniqueSelections: Selection[] = [];
  const removedDuplicates: Selection[] = [];

  for (const slip of slips) {
    for (const sel of slip.selections) {
      const key = `${sel.matchId}::${sel.market.toLowerCase()}::${sel.pick.toLowerCase()}`;
      if (seen.has(key)) {
        removedDuplicates.push({
          ...sel,
          status: 'duplicate',
          reason: `Duplicate removed from ${slip.code}`,
        });
      } else {
        seen.add(key);
        uniqueSelections.push({ ...sel, status: 'matched' });
      }
    }
  }

  const inputCodes = slips.map((s) => s.code.toUpperCase());
  const mergedCode = generateDeterministicCode(
    `merge:${bookmaker.id}:${inputCodes.sort().join('+')}`,
    bookmaker.codeLength
  );

  return {
    bookmakerId: bookmaker.id,
    inputCodes,
    mergedCode,
    uniqueSelections,
    removedDuplicates,
    totalOdds: calculateTotalOdds(uniqueSelections),
  };
}

export function compareSlips(slipA: BookingSlip, slipB: BookingSlip): ComparisonResult {
  const mapA = new Map<string, Selection>();
  const mapB = new Map<string, Selection>();

  for (const sel of slipA.selections) {
    mapA.set(sel.matchId, sel);
  }
  for (const sel of slipB.selections) {
    mapB.set(sel.matchId, sel);
  }

  const overlapping: ComparisonResult['overlapping'] = [];
  const onlyInA: Selection[] = [];
  const onlyInB: Selection[] = [];

  for (const [matchId, selA] of mapA.entries()) {
    const selB = mapB.get(matchId);
    if (selB) {
      overlapping.push({
        matchId,
        homeTeam: selA.homeTeam,
        awayTeam: selA.awayTeam,
        league: selA.league,
        pickA: `${selA.market}: ${selA.pick}`,
        pickB: `${selB.market}: ${selB.pick}`,
        oddsA: selA.odds,
        oddsB: selB.odds,
        samePick:
          selA.market.toLowerCase() === selB.market.toLowerCase() &&
          selA.pick.toLowerCase() === selB.pick.toLowerCase(),
      });
    } else {
      onlyInA.push(selA);
    }
  }

  for (const [matchId, selB] of mapB.entries()) {
    if (!mapA.has(matchId)) {
      onlyInB.push(selB);
    }
  }

  const totalA = calculateTotalOdds(slipA.selections);
  const totalB = calculateTotalOdds(slipB.selections);

  return {
    slipA: { ...slipA, totalOdds: totalA },
    slipB: { ...slipB, totalOdds: totalB },
    overlapping,
    onlyInA,
    onlyInB,
    riskA: classifyRiskLevel(totalA, slipA.selections.length),
    riskB: classifyRiskLevel(totalB, slipB.selections.length),
    oddsDiff: roundOdds(totalA - totalB),
    impliedProbA: calculateImpliedProbability(totalA),
    impliedProbB: calculateImpliedProbability(totalB),
  };
}

export interface ArbitrageCalculation {
  impliedSumPercent: number;
  isArbitrage: boolean;
  edgePercent: number;
  stakeA: number;
  stakeB: number;
  payoutA: number;
  payoutB: number;
  guaranteedProfit: number;
  roiPercent: number;
}

export function calculateArbitrage(
  totalStake: number,
  oddsA: number,
  oddsB: number
): ArbitrageCalculation {
  const safeStake = Math.max(0, totalStake);
  const safeA = Math.max(1.01, oddsA);
  const safeB = Math.max(1.01, oddsB);

  const invA = 1 / safeA;
  const invB = 1 / safeB;
  const invSum = invA + invB;

  const stakeA = roundOdds((safeStake * invA) / invSum);
  const stakeB = roundOdds(safeStake - stakeA);
  const payoutA = roundOdds(stakeA * safeA);
  const payoutB = roundOdds(stakeB * safeB);
  const minPayout = Math.min(payoutA, payoutB);
  const guaranteedProfit = roundOdds(minPayout - safeStake);
  const roiPercent = safeStake > 0 ? roundOdds((guaranteedProfit / safeStake) * 100) : 0;

  return {
    impliedSumPercent: roundOdds(invSum * 100),
    isArbitrage: invSum < 1,
    edgePercent: roundOdds((1 - invSum) * 100),
    stakeA,
    stakeB,
    payoutA,
    payoutB,
    guaranteedProfit,
    roiPercent,
  };
}

export interface BankrollStats {
  currentBalance: number;
  netProfit: number;
  totalStaked: number;
  settledCount: number;
  pendingCount: number;
  winCount: number;
  lossCount: number;
  winRate: number;
  roiPercent: number;
  pendingExposure: number;
  equityCurve: Array<{ label: string; balance: number }>;
}

export function calculateBankrollStats(
  startingBankroll: number,
  entries: BankrollEntry[]
): BankrollStats {
  let runningBalance = startingBankroll;
  let totalStaked = 0;
  let settledStaked = 0;
  let netProfit = 0;
  let winCount = 0;
  let lossCount = 0;
  let pendingCount = 0;
  let pendingExposure = 0;

  const equityCurve: Array<{ label: string; balance: number }> = [
    { label: 'Start', balance: roundOdds(startingBankroll) },
  ];

  // Process oldest to newest for accurate equity curve
  const ordered = [...entries].sort((a, b) => a.date.localeCompare(b.date));

  ordered.forEach((entry, idx) => {
    totalStaked += entry.stake;
    if (entry.status === 'won') {
      const profit = entry.stake * (entry.odds - 1);
      netProfit += profit;
      runningBalance += profit;
      settledStaked += entry.stake;
      winCount++;
      equityCurve.push({ label: `#${idx + 1}`, balance: roundOdds(runningBalance) });
    } else if (entry.status === 'lost') {
      netProfit -= entry.stake;
      runningBalance -= entry.stake;
      settledStaked += entry.stake;
      lossCount++;
      equityCurve.push({ label: `#${idx + 1}`, balance: roundOdds(runningBalance) });
    } else {
      pendingCount++;
      pendingExposure += entry.stake;
    }
  });

  const settledCount = winCount + lossCount;
  const winRate = settledCount > 0 ? roundOdds((winCount / settledCount) * 100) : 0;
  const roiPercent = settledStaked > 0 ? roundOdds((netProfit / settledStaked) * 100) : 0;

  return {
    currentBalance: roundOdds(runningBalance),
    netProfit: roundOdds(netProfit),
    totalStaked: roundOdds(totalStaked),
    settledCount,
    pendingCount,
    winCount,
    lossCount,
    winRate,
    roiPercent,
    pendingExposure: roundOdds(pendingExposure),
    equityCurve,
  };
}

export function calculateKellyStake(
  bankroll: number,
  odds: number,
  winProbabilityPercent: number,
  fraction = 0.5
): { percentage: number; stake: number; edgePercent: number } {
  const b = Math.max(0.01, odds - 1);
  const p = Math.min(0.99, Math.max(0.01, winProbabilityPercent / 100));
  const q = 1 - p;
  const rawKelly = (b * p - q) / b;
  const edgePercent = roundOdds((p * odds - 1) * 100);
  if (rawKelly <= 0) {
    return { percentage: 0, stake: 0, edgePercent };
  }
  const adjusted = Math.min(0.25, rawKelly * fraction);
  return {
    percentage: roundOdds(adjusted * 100),
    stake: roundOdds(Math.max(0, bankroll) * adjusted),
    edgePercent,
  };
}

const PLAN_RANK: Record<PlanTier, number> = {
  Free: 1,
  Weekly: 2,
  Pro: 3,
};

export function isTierUnlocked(requiredPlan: PlanTier, userPlan: PlanTier): boolean {
  return PLAN_RANK[userPlan] >= PLAN_RANK[requiredPlan];
}
