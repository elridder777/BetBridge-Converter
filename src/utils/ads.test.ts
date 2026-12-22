import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildAdSrcDoc,
  describeAdSnippet,
  getAdIframeHeight,
  getAdSandboxAttr,
  MAX_AD_CODE_LENGTH,
  normalizeAdFormat,
  validateAdPlacementInput,
} from './ads.ts';

describe('ads utilities', () => {
  it('normalizes unknown formats to link', () => {
    assert.equal(normalizeAdFormat('link'), 'link');
    assert.equal(normalizeAdFormat('html'), 'html');
    assert.equal(normalizeAdFormat('javascript'), 'javascript');
    assert.equal(normalizeAdFormat('iframe'), 'link');
    assert.equal(normalizeAdFormat(undefined), 'link');
  });

  it('never includes allow-same-origin or allow-top-navigation in iframe sandbox', () => {
    const htmlSandbox = getAdSandboxAttr('html');
    const jsSandbox = getAdSandboxAttr('javascript');
    assert.equal(htmlSandbox.includes('allow-scripts'), false);
    assert.equal(htmlSandbox.includes('allow-same-origin'), false);
    assert.equal(jsSandbox.includes('allow-scripts'), true);
    assert.equal(jsSandbox.includes('allow-same-origin'), false);
    assert.equal(jsSandbox.includes('allow-top-navigation'), false);
  });

  it('returns standard heights per slot variant', () => {
    assert.equal(getAdIframeHeight('leaderboard'), 90);
    assert.equal(getAdIframeHeight('rectangle'), 250);
    assert.equal(getAdIframeHeight('inline'), 56);
  });

  it('wraps raw JavaScript in a <script> tag and leaves <script> tags untouched', () => {
    const rawDoc = buildAdSrcDoc('javascript', 'console.log("ad loaded");');
    assert.match(rawDoc, /<script>console\.log\("ad loaded"\);<\/script>/);
    assert.match(rawDoc, /<base target="_blank" rel="noopener noreferrer sponsored" \/>/);

    const tagDoc = buildAdSrcDoc('javascript', '<script async src="https://ads.example.com/tag.js"></script>');
    assert.match(tagDoc, /<script async src="https:\/\/ads\.example\.com\/tag\.js"><\/script>/);
    assert.equal((tagDoc.match(/<script/gi) || []).length, 1);
  });

  it('validates link ads strictly', () => {
    const badUrl = validateAdPlacementInput({
      slotId: 'left-sidebar',
      adFormat: 'link',
      brandName: 'DemoAd',
      headline: 'Huge Weekend Bonus',
      targetUrl: 'javascript:alert(1)',
    });
    assert.equal(badUrl.valid, false);

    const ok = validateAdPlacementInput({
      slotId: 'left-sidebar',
      adFormat: 'link',
      brandName: 'DemoAd',
      headline: 'Huge Weekend Bonus',
      ctaText: 'Claim',
      targetUrl: 'example.com/offer',
    });
    assert.equal(ok.valid, true);
    assert.equal(ok.normalized?.adFormat, 'link');
    assert.equal(ok.normalized?.targetUrl, 'https://example.com/offer');
  });

  it('validates HTML and JavaScript ads without requiring headline or URL', () => {
    const htmlOk = validateAdPlacementInput({
      slotId: 'right-sidebar',
      adFormat: 'html',
      brandName: 'BannerNet',
      customCode: '<a href="https://example.com"><img src="https://example.com/b.png" alt="Ad" /></a>',
    });
    assert.equal(htmlOk.valid, true);
    assert.equal(htmlOk.normalized?.adFormat, 'html');
    assert.equal(htmlOk.normalized?.targetUrl, '');

    const jsEmpty = validateAdPlacementInput({
      slotId: 'feed-native',
      adFormat: 'javascript',
      brandName: 'AdTag',
      customCode: '   ',
    });
    assert.equal(jsEmpty.valid, false);

    const jsTooLong = validateAdPlacementInput({
      slotId: 'feed-native',
      adFormat: 'javascript',
      brandName: 'AdTag',
      customCode: 'a'.repeat(MAX_AD_CODE_LENGTH + 1),
    });
    assert.equal(jsTooLong.valid, false);
  });

  it('describes snippet types clearly', () => {
    assert.equal(describeAdSnippet('javascript', '<script src="https://x.com/a.js"></script>'), 'External JS tag');
    assert.equal(describeAdSnippet('javascript', '<script>window.x=1</script>'), 'Inline <script> tag');
    assert.equal(describeAdSnippet('javascript', 'console.log(1)'), 'Raw JavaScript snippet');
    assert.equal(describeAdSnippet('html', '<a href="https://x.com"><img src="x.png"/></a>'), 'HTML image banner');
    assert.equal(describeAdSnippet('html', '<a href="https://x.com">Go</a>'), 'HTML link unit');
  });
});
