import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateArbitrage,
  calculateBankrollStats,
  calculateKellyStake,
  calculateTotalOdds,
  canConvertRoute,
  classifyRiskLevel,
  compareSlips,
  convertBookingCode,
  getTargetBookmakers,
  isTierUnlocked,
  mergeBookingCodes,
} from './betting';
import { BOOKMAKERS, BOOKMAKER_MAP, PRELOADED_SLIPS } from '../data/mockData';

test('source-only bookmakers are excluded from target bookmaker list', () => {
  const targets = getTargetBookmakers(BOOKMAKERS);
  assert.equal(targets.some((b) => b.id === 'gokabet'), false);
  assert.equal(targets.some((b) => b.id === 'stake'), false);
  assert.equal(targets.some((b) => b.id === 'sportybet'), true);
  assert.equal(targets.length, BOOKMAKERS.length - 2);
});

test('canConvertRoute blocks same bookmaker and source-only targets', () => {
  assert.equal(canConvertRoute('bet9ja', 'bet9ja', BOOKMAKERS).valid, false);
  assert.equal(canConvertRoute('bet9ja', 'stake', BOOKMAKERS).valid, false);
  assert.equal(canConvertRoute('gokabet', 'sportybet', BOOKMAKERS).valid, true);
  assert.equal(canConvertRoute('stake', '1xbet', BOOKMAKERS).valid, true);
});

test('convertBookingCode produces deterministic target code and valid odds math', () => {
  const slip = PRELOADED_SLIPS['58CFLYL'];
  const src = BOOKMAKER_MAP['bet9ja'];
  const dst = BOOKMAKER_MAP['sportybet'];

  const r1 = convertBookingCode(slip, dst, src);
  const r2 = convertBookingCode(slip, dst, src);

  assert.equal(r1.targetCode, r2.targetCode);
  assert.equal(r1.targetCode.length, dst.codeLength);
  assert.ok(r1.matchedSelections.length >= 1);
  assert.equal(r1.matchedSelections.length + r1.skippedSelections.length, slip.selections.length);
  assert.ok(r1.targetTotalOdds > 1);
});

test('mergeBookingCodes deduplicates matching selections across multiple slips', () => {
  const slipA = PRELOADED_SLIPS['58CFLYL'];
  const slipB = PRELOADED_SLIPS['MS720K'];
  const merged = mergeBookingCodes([slipA, slipB], BOOKMAKER_MAP['sportybet']);

  assert.ok(merged.removedDuplicates.length > 0);
  assert.equal(
    merged.uniqueSelections.length + merged.removedDuplicates.length,
    slipA.selections.length + slipB.selections.length
  );
  assert.equal(merged.totalOdds, calculateTotalOdds(merged.uniqueSelections));
});

test('compareSlips detects overlapping matches and risk levels', () => {
  const cmp = compareSlips(PRELOADED_SLIPS['58CFLYL'], PRELOADED_SLIPS['BT9X4']);
  assert.ok(cmp.overlapping.length > 0);
  assert.equal(
    cmp.overlapping.length + cmp.onlyInA.length,
    PRELOADED_SLIPS['58CFLYL'].selections.length
  );
  assert.equal(classifyRiskLevel(2.1, 2), 'Low');
  assert.equal(classifyRiskLevel(80, 10), 'Extreme');
});

test('calculateArbitrage identifies guaranteed profit when implied probability sum < 100%', () => {
  const arb = calculateArbitrage(10000, 2.16, 1.98);
  assert.equal(arb.isArbitrage, true);
  assert.ok(arb.guaranteedProfit > 0);
  assert.equal(Math.round(arb.stakeA + arb.stakeB), 10000);

  const nonArb = calculateArbitrage(10000, 1.85, 1.85);
  assert.equal(nonArb.isArbitrage, false);
  assert.ok(nonArb.guaranteedProfit < 0);
});

test('calculateBankrollStats and calculateKellyStake return accurate metrics', () => {
  const stats = calculateBankrollStats(50000, [
    { id: '1', date: '2026-12-01', title: 'Bet A', bookmakerId: 'sportybet', odds: 2.0, stake: 5000, status: 'won' },
    { id: '2', date: '2026-12-02', title: 'Bet B', bookmakerId: 'bet9ja', odds: 3.0, stake: 2000, status: 'lost' },
    { id: '3', date: '2026-12-03', title: 'Bet C', bookmakerId: '1xbet', odds: 2.5, stake: 3000, status: 'pending' },
  ]);
  assert.equal(stats.netProfit, 3000);
  assert.equal(stats.currentBalance, 53000);
  assert.equal(stats.winRate, 50);
  assert.equal(stats.pendingCount, 1);
  assert.equal(stats.pendingExposure, 3000);

  const kellyPos = calculateKellyStake(50000, 2.2, 55, 0.5);
  assert.ok(kellyPos.stake > 0);
  assert.ok(kellyPos.edgePercent > 0);

  const kellyNeg = calculateKellyStake(50000, 1.5, 40, 0.5);
  assert.equal(kellyNeg.stake, 0);
});

test('isTierUnlocked enforces Free < Weekly < Pro ordering', () => {
  assert.equal(isTierUnlocked('Free', 'Free'), true);
  assert.equal(isTierUnlocked('Weekly', 'Free'), false);
  assert.equal(isTierUnlocked('Pro', 'Weekly'), false);
  assert.equal(isTierUnlocked('Weekly', 'Pro'), true);
  assert.equal(isTierUnlocked('Pro', 'Pro'), true);
});
