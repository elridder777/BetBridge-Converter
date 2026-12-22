import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SITE_CONTENT, normalizeSiteContent } from './siteContent';

test('normalizeSiteContent falls back cleanly on null or empty input', () => {
  const result = normalizeSiteContent(null);
  assert.deepEqual(result, DEFAULT_SITE_CONTENT);
  assert.equal(result.brandPrefix, 'SwapMy');
  assert.equal(result.brandAccent, 'Slip');
});

test('normalizeSiteContent preserves valid edits and ensures @ prefix on handle', () => {
  const result = normalizeSiteContent({
    brandPrefix: 'Fast',
    brandAccent: 'Slip',
    heroTitle: 'Instant Slip Converter',
    telegramHandle: 'fastslipBot',
    telegramUrl: 't.me/fastslipBot',
    telegramEnabled: false,
    liveOddsBadgeEnabled: false,
  });
  assert.equal(result.brandPrefix, 'Fast');
  assert.equal(result.brandAccent, 'Slip');
  assert.equal(result.heroTitle, 'Instant Slip Converter');
  assert.equal(result.telegramHandle, '@fastslipBot');
  assert.equal(result.telegramUrl, 'https://t.me/fastslipBot');
  assert.equal(result.telegramEnabled, false);
  assert.equal(result.liveOddsBadgeEnabled, false);
});

test('normalizeSiteContent rejects dangerous URL schemes on telegramUrl', () => {
  const result = normalizeSiteContent({
    telegramUrl: 'javascript:alert(1)',
  });
  assert.equal(result.telegramUrl, DEFAULT_SITE_CONTENT.telegramUrl);
});

test('normalizeSiteContent truncates overly long text fields safely', () => {
  const result = normalizeSiteContent({
    heroTitle: 'A'.repeat(200),
    footerDisclaimer: 'B'.repeat(200),
  });
  assert.equal(result.heroTitle.length, 80);
  assert.equal(result.footerDisclaimer.length, 90);
});
