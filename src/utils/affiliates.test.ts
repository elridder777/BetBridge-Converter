import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_SOCIAL_CONFIG,
  normalizeAffiliateMap,
  normalizeSocialConfig,
  resolveAffiliateUrl,
  validateContactEmail,
} from './affiliates.ts';

test('resolveAffiliateUrl builds safe referral URL from affiliate code', () => {
  const url = resolveAffiliateUrl(
    {
      bookmakerId: 'sportybet',
      enabled: true,
      affiliateCode: 'SWAPMYSLIP',
      referralUrl: '',
      clicks: 3,
      updatedAt: '',
    },
    'sportybet'
  );
  assert.equal(url, 'https://www.sportybet.com/ng/?ref=SWAPMYSLIP');
});

test('resolveAffiliateUrl prefers custom referral URL and blocks unsafe schemes', () => {
  const custom = resolveAffiliateUrl(
    {
      bookmakerId: 'bet9ja',
      enabled: true,
      affiliateCode: 'IGNORE_ME',
      referralUrl: 'https://aff.bet9ja.com/partner?pid=99',
      clicks: 0,
      updatedAt: '',
    },
    'bet9ja'
  );
  assert.equal(custom, 'https://aff.bet9ja.com/partner?pid=99');

  const unsafe = resolveAffiliateUrl(
    {
      bookmakerId: 'bet9ja',
      enabled: true,
      affiliateCode: 'SWAP',
      referralUrl: 'javascript:alert(1)',
      clicks: 0,
      updatedAt: '',
    },
    'bet9ja'
  );
  assert.equal(unsafe, null);
});

test('resolveAffiliateUrl returns null when disabled', () => {
  const url = resolveAffiliateUrl(
    {
      bookmakerId: '1xbet',
      enabled: false,
      affiliateCode: 'CODE123',
      referralUrl: '',
      clicks: 0,
      updatedAt: '',
    },
    '1xbet'
  );
  assert.equal(url, null);
});

test('normalizeAffiliateMap sanitizes invalid entries safely', () => {
  const map = normalizeAffiliateMap({
    msport: {
      affiliateCode: '  MSREF  ',
      referralUrl: 'javascript:evil()',
      enabled: true,
      clicks: -5,
    },
  });
  assert.equal(map.msport.affiliateCode, 'MSREF');
  assert.equal(map.msport.referralUrl, '');
  assert.equal(map.msport.clicks, 0);
});

test('validateContactEmail and normalizeSocialConfig sanitize unsafe URLs', () => {
  assert.equal(validateContactEmail('hello@swapmyslip.app').valid, true);
  assert.equal(validateContactEmail('not-an-email').valid, false);
  assert.equal(validateContactEmail('').valid, true);

  const normalized = normalizeSocialConfig({
    email: 'invalid',
    xUrl: 'javascript:alert(1)',
    instagramUrl: 'instagram.com/custom',
    facebookUrl: '',
  });
  assert.equal(normalized.email, DEFAULT_SOCIAL_CONFIG.email);
  assert.equal(normalized.xUrl, DEFAULT_SOCIAL_CONFIG.xUrl);
  assert.equal(normalized.instagramUrl, 'https://instagram.com/custom');
  assert.equal(normalized.facebookUrl, '');
});
