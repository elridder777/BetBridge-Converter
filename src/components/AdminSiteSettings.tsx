import { useState } from 'react';
import { Bot, Check, LayoutTemplate, RotateCcw } from 'lucide-react';
import type { SiteContentConfig } from '../types';
import { DEFAULT_SITE_CONTENT } from '../utils/siteContent';
import { validateSupportUrl } from '../utils/support';

interface AdminSiteSettingsProps {
  config: SiteContentConfig;
  onSave: (next: SiteContentConfig) => Promise<void> | void;
  onReset: () => Promise<void> | void;
}

export function AdminSiteSettings({ config, onSave, onReset }: AdminSiteSettingsProps) {
  const [brandPrefix, setBrandPrefix] = useState(config.brandPrefix);
  const [brandAccent, setBrandAccent] = useState(config.brandAccent);
  const [heroTitle, setHeroTitle] = useState(config.heroTitle);
  const [heroSubtitle, setHeroSubtitle] = useState(config.heroSubtitle);
  const [footerTagline, setFooterTagline] = useState(config.footerTagline);
  const [footerDisclaimer, setFooterDisclaimer] = useState(config.footerDisclaimer);
  const [liveOddsBadgeEnabled, setLiveOddsBadgeEnabled] = useState(config.liveOddsBadgeEnabled);

  const [telegramEnabled, setTelegramEnabled] = useState(config.telegramEnabled);
  const [telegramTitle, setTelegramTitle] = useState(config.telegramTitle);
  const [telegramHandle, setTelegramHandle] = useState(config.telegramHandle);
  const [telegramUrl, setTelegramUrl] = useState(config.telegramUrl);
  const [telegramDescription, setTelegramDescription] = useState(config.telegramDescription);
  const [telegramButtonLabel, setTelegramButtonLabel] = useState(config.telegramButtonLabel);

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const inputClass =
    'w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] placeholder:text-[#667982] focus:border-[#06B6D4] focus:outline-none';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let safeTgUrl = '';
    if (telegramUrl.trim()) {
      const check = validateSupportUrl(telegramUrl.trim());
      if (!check.valid) {
        setError(`Telegram URL: ${check.error ?? 'Enter a valid https:// URL.'}`);
        return;
      }
      safeTgUrl = check.normalizedUrl;
    }

    const cleanedHandle = telegramHandle.trim() || DEFAULT_SITE_CONTENT.telegramHandle;
    const normalizedHandle = cleanedHandle.startsWith('@') ? cleanedHandle : `@${cleanedHandle}`;

    setError(null);
    setSaving(true);
    try {
      await onSave({
        brandPrefix: brandPrefix.trim().slice(0, 24) || DEFAULT_SITE_CONTENT.brandPrefix,
        brandAccent: brandAccent.trim().slice(0, 24) || DEFAULT_SITE_CONTENT.brandAccent,
        heroTitle: heroTitle.trim().slice(0, 80) || DEFAULT_SITE_CONTENT.heroTitle,
        heroSubtitle: heroSubtitle.trim().slice(0, 280) || DEFAULT_SITE_CONTENT.heroSubtitle,
        footerTagline: footerTagline.trim().slice(0, 90) || DEFAULT_SITE_CONTENT.footerTagline,
        footerDisclaimer:
          footerDisclaimer.trim().slice(0, 90) || DEFAULT_SITE_CONTENT.footerDisclaimer,
        liveOddsBadgeEnabled,
        telegramEnabled,
        telegramTitle: telegramTitle.trim().slice(0, 40) || DEFAULT_SITE_CONTENT.telegramTitle,
        telegramHandle: normalizedHandle.slice(0, 48),
        telegramUrl: safeTgUrl,
        telegramDescription:
          telegramDescription.trim().slice(0, 240) || DEFAULT_SITE_CONTENT.telegramDescription,
        telegramButtonLabel:
          telegramButtonLabel.trim().slice(0, 40) || DEFAULT_SITE_CONTENT.telegramButtonLabel,
        updatedAt: new Date().toISOString(),
      });
      setTelegramHandle(normalizedHandle);
      setTelegramUrl(safeTgUrl);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save website content.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setBrandPrefix(DEFAULT_SITE_CONTENT.brandPrefix);
    setBrandAccent(DEFAULT_SITE_CONTENT.brandAccent);
    setHeroTitle(DEFAULT_SITE_CONTENT.heroTitle);
    setHeroSubtitle(DEFAULT_SITE_CONTENT.heroSubtitle);
    setFooterTagline(DEFAULT_SITE_CONTENT.footerTagline);
    setFooterDisclaimer(DEFAULT_SITE_CONTENT.footerDisclaimer);
    setLiveOddsBadgeEnabled(DEFAULT_SITE_CONTENT.liveOddsBadgeEnabled);
    setTelegramEnabled(DEFAULT_SITE_CONTENT.telegramEnabled);
    setTelegramTitle(DEFAULT_SITE_CONTENT.telegramTitle);
    setTelegramHandle(DEFAULT_SITE_CONTENT.telegramHandle);
    setTelegramUrl(DEFAULT_SITE_CONTENT.telegramUrl);
    setTelegramDescription(DEFAULT_SITE_CONTENT.telegramDescription);
    setTelegramButtonLabel(DEFAULT_SITE_CONTENT.telegramButtonLabel);
    setError(null);
    await onReset();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-[#1B262B] bg-[#101619] p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1B262B]">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#06B6D4]/15 border border-[#06B6D4]/30 text-[#22D3EE] shrink-0">
            <LayoutTemplate className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-[16px] font-semibold text-[#EFF4F6]">
              Branding, Hero Copy, Footer & Telegram Bot
            </h2>
            <p className="text-[12px] text-[#94A6AE]">
              Edit every public heading, two-tone brand logo text, footer tagline, live odds badge, and sidebar Telegram Bot promo card.
            </p>
          </div>
        </div>
        <div className="rounded-lg border border-[#1B262B] bg-[#080B0D] px-3 py-1.5 text-[14px] font-bold tracking-tight shrink-0">
          <span className="text-[#EFF4F6]">{brandPrefix || 'SwapMy'}</span>
          <span className="text-[#06B6D4]">{brandAccent || 'Slip'}</span>
        </div>
      </div>

      {/* Brand, Hero & Footer */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#22D3EE]">
            Brand Logo & Hero Section
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="site-brand-prefix" className="block text-[12px] font-medium text-[#C7D3D8] mb-1">
                Logo First Part (White)
              </label>
              <input
                id="site-brand-prefix"
                type="text"
                maxLength={24}
                value={brandPrefix}
                onChange={(e) => setBrandPrefix(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="site-brand-accent" className="block text-[12px] font-medium text-[#C7D3D8] mb-1">
                Logo Accent Part (Cyan)
              </label>
              <input
                id="site-brand-accent"
                type="text"
                maxLength={24}
                value={brandAccent}
                onChange={(e) => setBrandAccent(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="site-hero-title" className="block text-[12px] font-medium text-[#C7D3D8] mb-1">
              Homepage Headline
            </label>
            <input
              id="site-hero-title"
              type="text"
              maxLength={80}
              value={heroTitle}
              onChange={(e) => setHeroTitle(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="site-hero-subtitle" className="block text-[12px] font-medium text-[#C7D3D8] mb-1">
              Homepage Subtitle
            </label>
            <textarea
              id="site-hero-subtitle"
              rows={3}
              maxLength={280}
              value={heroSubtitle}
              onChange={(e) => setHeroSubtitle(e.target.value)}
              className="w-full p-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] placeholder:text-[#667982] focus:border-[#06B6D4] focus:outline-none resize-none"
            />
          </div>
        </div>

        <div className="space-y-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#22D3EE]">
            Footer & Live Odds Badge
          </p>
          <div>
            <label htmlFor="site-footer-tagline" className="block text-[12px] font-medium text-[#C7D3D8] mb-1">
              Footer Region Tagline
            </label>
            <input
              id="site-footer-tagline"
              type="text"
              maxLength={90}
              value={footerTagline}
              onChange={(e) => setFooterTagline(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="site-footer-disclaimer" className="block text-[12px] font-medium text-[#C7D3D8] mb-1">
              Footer Responsible Gambling Notice
            </label>
            <input
              id="site-footer-disclaimer"
              type="text"
              maxLength={90}
              value={footerDisclaimer}
              onChange={(e) => setFooterDisclaimer(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg border border-[#1B262B] bg-[#0C1114] px-3.5 py-3">
            <div>
              <p className="text-[13px] font-medium text-[#EFF4F6]">Live Odds Status Badge</p>
              <p className="text-[11px] text-[#667982]">
                Show the glowing LIVE indicator next to fluctuating converted odds.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={liveOddsBadgeEnabled}
              aria-label="Toggle live odds status badge"
              onClick={() => setLiveOddsBadgeEnabled((prev) => !prev)}
              className={`inline-flex h-6 w-11 items-center rounded-full p-0.5 transition-colors shrink-0 ${
                liveOddsBadgeEnabled ? 'bg-[#06B6D4]' : 'bg-[#1B262B]'
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full bg-[#080B0D] transition-transform ${
                  liveOddsBadgeEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Telegram Bot Sidebar Promo */}
      <div className="pt-5 border-t border-[#1B262B] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bot className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#22D3EE]">
              Left Sidebar Telegram Bot Card
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={telegramEnabled}
            aria-label="Toggle Telegram Bot card visibility"
            onClick={() => setTelegramEnabled((prev) => !prev)}
            className="inline-flex items-center gap-2 text-[12px] font-medium text-[#EFF4F6]"
          >
            <span className={telegramEnabled ? 'text-[#22D3EE]' : 'text-[#667982]'}>
              {telegramEnabled ? 'Visible on Home' : 'Hidden'}
            </span>
            <span
              className={`inline-flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
                telegramEnabled ? 'bg-[#06B6D4]' : 'bg-[#1B262B]'
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full bg-[#080B0D] transition-transform ${
                  telegramEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label htmlFor="tg-title" className="block text-[12px] font-medium text-[#C7D3D8] mb-1">
              Card Heading
            </label>
            <input
              id="tg-title"
              type="text"
              maxLength={40}
              value={telegramTitle}
              onChange={(e) => setTelegramTitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="tg-handle" className="block text-[12px] font-medium text-[#C7D3D8] mb-1">
              Bot Handle
            </label>
            <input
              id="tg-handle"
              type="text"
              maxLength={48}
              value={telegramHandle}
              onChange={(e) => setTelegramHandle(e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label htmlFor="tg-btn-label" className="block text-[12px] font-medium text-[#C7D3D8] mb-1">
              Button Label
            </label>
            <input
              id="tg-btn-label"
              type="text"
              maxLength={40}
              value={telegramButtonLabel}
              onChange={(e) => setTelegramButtonLabel(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="tg-url" className="block text-[12px] font-medium text-[#C7D3D8] mb-1">
              Bot Link (Optional)
            </label>
            <input
              id="tg-url"
              type="text"
              value={telegramUrl}
              onChange={(e) => {
                setTelegramUrl(e.target.value);
                if (error) setError(null);
              }}
              placeholder="https://t.me/swapmyslipBot"
              className={`${inputClass} font-mono`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="tg-desc" className="block text-[12px] font-medium text-[#C7D3D8] mb-1">
            Card Description
          </label>
          <textarea
            id="tg-desc"
            rows={2}
            maxLength={240}
            value={telegramDescription}
            onChange={(e) => setTelegramDescription(e.target.value)}
            className="w-full p-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] placeholder:text-[#667982] focus:border-[#06B6D4] focus:outline-none resize-none"
          />
        </div>
      </div>

      {error && (
        <p className="text-[12px] text-rose-400" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#1B262B]">
        <button
          type="submit"
          disabled={saving}
          className="h-10 px-5 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] disabled:opacity-60 text-[#03161A] text-[13px] font-semibold inline-flex items-center gap-2 transition-colors"
        >
          {savedNotice ? <Check className="h-4 w-4" /> : <LayoutTemplate className="h-4 w-4" />}
          <span>{saving ? 'Saving…' : savedNotice ? 'Saved!' : 'Save Website Content'}</span>
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="h-10 px-4 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[#94A6AE] hover:text-[#EFF4F6] hover:border-[#26373E] text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Default</span>
        </button>
        <span className="ml-auto text-[11px] font-mono text-[#667982]">
          Maps to MySQL <code className="text-[#67E8F9]">site_settings</code>
        </span>
      </div>
    </form>
  );
}
