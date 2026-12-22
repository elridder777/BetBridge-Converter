import { useState } from 'react';
import { Check, Globe, RotateCcw } from 'lucide-react';
import type { SocialContactConfig } from '../types';
import { DEFAULT_SOCIAL_CONFIG, validateContactEmail } from '../utils/affiliates';
import { validateSupportUrl } from '../utils/support';

interface AdminSocialSettingsProps {
  config: SocialContactConfig;
  onSave: (next: SocialContactConfig) => void;
  onReset: () => void;
}

export function AdminSocialSettings({ config, onSave, onReset }: AdminSocialSettingsProps) {
  const [email, setEmail] = useState(config.email);
  const [whatsappUrl, setWhatsappUrl] = useState(config.whatsappUrl);
  const [telegramUrl, setTelegramUrl] = useState(config.telegramUrl);
  const [xUrl, setXUrl] = useState(config.xUrl);
  const [instagramUrl, setInstagramUrl] = useState(config.instagramUrl);
  const [facebookUrl, setFacebookUrl] = useState(config.facebookUrl);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const emailCheck = validateContactEmail(email);
    if (!emailCheck.valid) {
      setError(emailCheck.error ?? 'Enter a valid email address.');
      return;
    }

    const checkOptionalUrl = (label: string, raw: string): string | null => {
      const trimmed = raw.trim();
      if (!trimmed) return '';
      const res = validateSupportUrl(trimmed);
      if (!res.valid) {
        setError(`${label}: ${res.error ?? 'Enter a valid https:// URL.'}`);
        return null;
      }
      return res.normalizedUrl;
    };

    const nextWa = checkOptionalUrl('WhatsApp', whatsappUrl);
    if (nextWa === null) return;
    const nextTg = checkOptionalUrl('Telegram', telegramUrl);
    if (nextTg === null) return;
    const nextX = checkOptionalUrl('X', xUrl);
    if (nextX === null) return;
    const nextIg = checkOptionalUrl('Instagram', instagramUrl);
    if (nextIg === null) return;
    const nextFb = checkOptionalUrl('Facebook', facebookUrl);
    if (nextFb === null) return;

    setError(null);
    onSave({
      email: emailCheck.normalized,
      whatsappUrl: nextWa,
      telegramUrl: nextTg,
      xUrl: nextX,
      instagramUrl: nextIg,
      facebookUrl: nextFb,
      updatedAt: new Date().toISOString(),
    });
    setEmail(emailCheck.normalized);
    setWhatsappUrl(nextWa);
    setTelegramUrl(nextTg);
    setXUrl(nextX);
    setInstagramUrl(nextIg);
    setFacebookUrl(nextFb);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleReset = () => {
    setEmail(DEFAULT_SOCIAL_CONFIG.email);
    setWhatsappUrl(DEFAULT_SOCIAL_CONFIG.whatsappUrl);
    setTelegramUrl(DEFAULT_SOCIAL_CONFIG.telegramUrl);
    setXUrl(DEFAULT_SOCIAL_CONFIG.xUrl);
    setInstagramUrl(DEFAULT_SOCIAL_CONFIG.instagramUrl);
    setFacebookUrl(DEFAULT_SOCIAL_CONFIG.facebookUrl);
    setError(null);
    onReset();
  };

  const inputClass =
    'w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] font-mono text-[#EFF4F6] placeholder:text-[#667982] focus:border-[#06B6D4] focus:outline-none';

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-[#1B262B] bg-[#101619] p-6 space-y-5"
    >
      <div className="flex items-start gap-3 pb-4 border-b border-[#1B262B]">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#06B6D4]/15 border border-[#06B6D4]/30 text-[#22D3EE] shrink-0">
          <Globe className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-[16px] font-semibold text-[#EFF4F6]">
            Contact Us & Follow Us Links
          </h2>
          <p className="text-[12px] text-[#94A6AE]">
            Configure the footer Contact Us icons (Email, WhatsApp, Telegram) and Follow Us icons (X, Instagram, Facebook). Leave any field blank to hide that icon.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#22D3EE]">
            Contact Us
          </p>
          <div>
            <label htmlFor="soc-email" className="block text-[12px] font-medium text-[#C7D3D8] mb-1">
              Email Address
            </label>
            <input
              id="soc-email"
              type="text"
              value={email}
              onChange={(e) => { setEmail(e.target.value); if (error) setError(null); }}
              placeholder="support@swapmyslip.app"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="soc-whatsapp" className="block text-[12px] font-medium text-[#C7D3D8] mb-1">
              WhatsApp Link
            </label>
            <input
              id="soc-whatsapp"
              type="text"
              value={whatsappUrl}
              onChange={(e) => { setWhatsappUrl(e.target.value); if (error) setError(null); }}
              placeholder="https://wa.me/2348000000000"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="soc-telegram" className="block text-[12px] font-medium text-[#C7D3D8] mb-1">
              Telegram Link
            </label>
            <input
              id="soc-telegram"
              type="text"
              value={telegramUrl}
              onChange={(e) => { setTelegramUrl(e.target.value); if (error) setError(null); }}
              placeholder="https://t.me/swapmyslipBot"
              className={inputClass}
            />
          </div>
        </div>

        <div className="space-y-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#22D3EE]">
            Follow Us
          </p>
          <div>
            <label htmlFor="soc-x" className="block text-[12px] font-medium text-[#C7D3D8] mb-1">
              X (Twitter) Profile
            </label>
            <input
              id="soc-x"
              type="text"
              value={xUrl}
              onChange={(e) => { setXUrl(e.target.value); if (error) setError(null); }}
              placeholder="https://x.com/swapmyslip"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="soc-ig" className="block text-[12px] font-medium text-[#C7D3D8] mb-1">
              Instagram Profile
            </label>
            <input
              id="soc-ig"
              type="text"
              value={instagramUrl}
              onChange={(e) => { setInstagramUrl(e.target.value); if (error) setError(null); }}
              placeholder="https://instagram.com/swapmyslip"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="soc-fb" className="block text-[12px] font-medium text-[#C7D3D8] mb-1">
              Facebook Page
            </label>
            <input
              id="soc-fb"
              type="text"
              value={facebookUrl}
              onChange={(e) => { setFacebookUrl(e.target.value); if (error) setError(null); }}
              placeholder="https://facebook.com/swapmyslip"
              className={inputClass}
            />
          </div>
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
          className="h-10 px-5 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[13px] font-semibold inline-flex items-center gap-2 transition-colors"
        >
          {savedNotice ? <Check className="h-4 w-4" /> : <Globe className="h-4 w-4" />}
          <span>{savedNotice ? 'Saved!' : 'Save Contact & Social Links'}</span>
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="h-10 px-4 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[#94A6AE] hover:text-[#EFF4F6] hover:border-[#26373E] text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Default</span>
        </button>
      </div>
    </form>
  );
}
