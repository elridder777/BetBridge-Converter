import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDailyLivescores,
  filterLivescores,
  formatDateMeta,
  groupLivescoresByLeague,
  resolveDateOffset,
} from './livescores.ts';

describe('livescores utilities', () => {
  it('resolves yesterday, today, tomorrow offsets cleanly', () => {
    assert.equal(resolveDateOffset('yesterday'), -1);
    assert.equal(resolveDateOffset('today'), 0);
    assert.equal(resolveDateOffset('tomorrow'), 1);
    assert.equal(resolveDateOffset(undefined), 0);
  });

  it('formats UTC date metadata for each day offset', () => {
    const ref = new Date('2026-12-24T12:00:00Z');
    const y = formatDateMeta(-1, ref);
    const t = formatDateMeta(0, ref);
    const tm = formatDateMeta(1, ref);
    assert.equal(y.dateIso, '2026-12-23');
    assert.equal(y.dateLabel, 'Yesterday');
    assert.equal(t.dateIso, '2026-12-24');
    assert.equal(t.dateLabel, 'Today');
    assert.equal(tm.dateIso, '2026-12-25');
    assert.equal(tm.dateLabel, 'Tomorrow');
  });

  it('builds consistent daily livescores counts across days', () => {
    for (const offset of [-1, 0, 1] as const) {
      const data = buildDailyLivescores(offset, 0);
      assert.ok(data.matches.length > 0);
      assert.equal(data.counts.all, data.counts.live + data.counts.finished + data.counts.scheduled + data.counts.postponed);
    }
    const today = buildDailyLivescores(0, 0);
    assert.ok(today.counts.live > 0);
    assert.ok(today.counts.finished > 0);
    assert.ok(today.counts.scheduled > 0);
    assert.ok(today.counts.postponed > 0);
  });

  it('progresses live match minutes and triggers goal updates on ticks', () => {
    const base = buildDailyLivescores(0, 0);
    const ticked = buildDailyLivescores(0, 3);
    const baseLead = base.matches[0];
    const tickLead = ticked.matches[0];
    assert.equal(tickLead.minute, (baseLead.minute ?? 0) + 3);
    assert.equal(tickLead.homeScore, (baseLead.homeScore ?? 0) + 1);
    assert.equal(tickLead.recentGoal, 'home');
  });

  it('filters by status, league, and search query and groups by league', () => {
    const today = buildDailyLivescores(0, 0);
    const liveOnly = filterLivescores(today.matches, { status: 'LIVE' });
    assert.ok(liveOnly.every((m) => m.status === 'LIVE' || m.status === 'HT'));

    const eplOnly = filterLivescores(today.matches, { league: 'Premier League' });
    assert.ok(eplOnly.length > 0);
    assert.ok(eplOnly.every((m) => m.league === 'Premier League'));

    const search = filterLivescores(today.matches, { query: 'enyimba' });
    assert.equal(search.length, 1);
    assert.equal(search[0].homeTeam, 'Enyimba');

    const grouped = groupLivescoresByLeague(today.matches);
    assert.equal(grouped.length, today.leagues.length);
  });
});
