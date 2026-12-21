import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SUPPORT_CONFIG,
  normalizeSupportConfig,
  validateSupportUrl,
} from './support';

test('validateSupportUrl accepts valid https links', () => {
  const result = validateSupportUrl('https://buymeacoffee.com/lawrencebet');
  assert.equal(result.valid, true);
  assert.equal(result.normalizedUrl, 'https://buymeacoffee.com/lawrencebet');
});

test('validateSupportUrl auto-prepends https:// for bare domains', () => {
  const result = validateSupportUrl('buymeacoffee.com/swapmyslip');
  assert.equal(result.valid, true);
  assert.equal(result.normalizedUrl, 'https://buymeacoffee.com/swapmyslip');
});

test('validateSupportUrl rejects empty, javascript:, and malformed URLs', () => {
  assert.equal(validateSupportUrl('   ').valid, false);
  assert.equal(validateSupportUrl('javascript:alert(1)').valid, false);
  assert.equal(validateSupportUrl('data:text/html,hi').valid, false);
  assert.equal(validateSupportUrl('not-a-domain').valid, false);
});

test('normalizeSupportConfig preserves valid values and falls back on unsafe fields', () => {
  const valid = normalizeSupportConfig({
    enabled: false,
    url: 'https://ko-fi.com/swapmyslip',
    buttonLabel: 'Tip Us',
    cardTitle: 'Keep Servers Fast',
    cardDescription: 'Thank you for supporting free betting tools.',
  });
  assert.equal(valid.enabled, false);
  assert.equal(valid.url, 'https://ko-fi.com/swapmyslip');
  assert.equal(valid.buttonLabel, 'Tip Us');
  assert.equal(valid.cardTitle, 'Keep Servers Fast');

  const unsafe = normalizeSupportConfig({
    url: 'javascript:alert(1)',
    buttonLabel: '   ',
    cardTitle: 'Support BetBridge',
  });
  assert.equal(unsafe.url, DEFAULT_SUPPORT_CONFIG.url);
  assert.equal(unsafe.buttonLabel, DEFAULT_SUPPORT_CONFIG.buttonLabel);
  assert.equal(unsafe.cardTitle, 'Support SwapMySlip');
});
