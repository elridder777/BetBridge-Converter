import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildBookmakersDirectory,
  buildCompareCodesPayload,
  buildLiveOddsSnapshot,
  buildLoadCodePayload,
  buildOcrRelayPayload,
  buildRelayConvertPayload,
  buildRelayMergePayload,
} from './relayApi.ts';
import { OCR_SAMPLE_SELECTIONS } from '../data/mockData.ts';

describe('relayApi (BetRelay-compatible v1 API engine)', () => {
  it('lists all 19 bookmakers with countries and source_only metadata', () => {
    const res = buildBookmakersDirectory();
    assert.equal(res.message, 'success');
    assert.equal(res.data.length, 19);
    const sporty = res.data.find((b) => b.name === 'sportybet');
    assert.ok(sporty && sporty.countries.some((c) => c.code === 'ng'));
    const stake = res.data.find((b) => b.name === 'stake');
    assert.equal(stake?.source_only, true);
  });

  it('converts booking codes via deterministic translator and returns shareCode + shareURL', () => {
    const ok = buildRelayConvertPayload('58CFLYL', 'bet9ja', 'sportybet', 'ng');
    assert.equal(ok.ok, true);
    assert.equal(ok.status, 200);
    if (ok.ok) {
      assert.equal(ok.body.message, 'success');
      assert.ok(ok.body.data.shareCode.length >= 5);
      assert.ok(ok.body.data.shareURL.includes('sportybet'));
      assert.ok(ok.body.data.selections.length >= 4);
      assert.ok(ok.body.data.translation.summary.total_input === 8);
    }

    const bad = buildRelayConvertPayload('58CFLYL', 'bet9ja', 'stake', 'ng');
    assert.equal(bad.ok, false);
    assert.equal(bad.status, 422);
  });

  it('merges same-bookmaker booking codes and removes duplicates', () => {
    const res = buildRelayMergePayload(['58CFLYL', 'MS720K'], 'sportybet', 'ng');
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.body.data.codesUsed, 2);
      assert.equal(res.body.data.maxSelections, 40);
      assert.ok(res.body.data.removedDuplicates.length >= 1);
      assert.ok(res.body.data.shareURL.includes('sportybet'));
    }

    // Also supports numeric bookmaker ID like BetRelay
    const byId = buildRelayMergePayload(['58CFLYL', 'BT9X4'], 2, 'ng');
    assert.equal(byId.ok, true);
    if (byId.ok) {
      assert.equal(byId.body.data.bookmaker, 'bet9ja');
    }
  });

  it('loads and compares two codes aligned by normalized team names', () => {
    const loaded = buildLoadCodePayload('bet9ja', '58CFLYL', 'ng');
    assert.equal(loaded.ok, true);
    if (loaded.ok) {
      assert.equal(loaded.body.data.count, 8);
      assert.ok(loaded.body.data.selections.length === 8);
    }

    const compared = buildCompareCodesPayload(
      { bookmaker: 'bet9ja', code: '58CFLYL', country: 'ng' },
      { bookmaker: 'sportybet', code: 'BT9X4', country: 'gh' }
    );
    assert.equal(compared.ok, true);
    if (compared.ok) {
      assert.ok(compared.body.data.summary.common >= 1);
      assert.equal(
        compared.body.data.summary.common + compared.body.data.summary.only_a,
        compared.body.data.a.count
      );
      assert.equal(
        compared.body.data.summary.common + compared.body.data.summary.only_b,
        compared.body.data.b.count
      );
    }
  });

  it('extracts OCR screenshot payload and tracks live odds deltas with arb_summary', () => {
    const ocr = buildOcrRelayPayload('sportybet', 'ng', 'sample-multi-bet-slip.jpg', OCR_SAMPLE_SELECTIONS);
    assert.equal(ocr.ok, true);
    if (ocr.ok) {
      assert.equal(ocr.body.data.shareCode, 'OCR864');
      assert.equal(ocr.body.data.selectionsExtracted, 4);
    }

    const snap1 = buildLiveOddsSnapshot('Arsenal', 'Chelsea', 'Premier League', undefined, 0);
    assert.equal(snap1.ok, true);
    if (snap1.ok) {
      assert.equal(snap1.body.data.markets.length, 8);
      assert.ok(snap1.body.data.arb_summary.closest_to_arb.arb_index > 0);
      const snap2 = buildLiveOddsSnapshot('Arsenal', 'Chelsea', 'Premier League', snap1.snapshotMap, 1);
      assert.equal(snap2.ok, true);
    }
  });
});
