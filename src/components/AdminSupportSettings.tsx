import { useState } from 'react';
import { Check, Coffee, ExternalLink, RotateCcw } from 'lucide-react';
import type { SupportConfig } from '../types';
import { DEFAULT_SUPPORT_CONFIG, validateSupportUrl } from '../utils/support';
import { BuyMeACoffeeButton } from './BuyMeACoffeeButton';

interface AdminSupportSettingsProps {
  config: SupportConfig;
  onSave: (next: SupportConfig) => void;
  onReset: () => void;
}

export function AdminSupportSettings({
  config,
  onSave,
  onReset,
}: AdminSupportSettingsProps) {
  const [enabled, setEnabled] = useState(config.enabled);
  const [url, setUrl] = useState(config.url);
  const [buttonLabel, setButtonLabel] = useState(config.buttonLabel);
  const [cardTitle, setCardTitle] = useState(config.cardTitle);
  const [cardDescription, setCardDescription] = useState(config.cardDescription);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const previewConfig: SupportConfig = {
    enabled,
    url,
    buttonLabel: buttonLabel.trim() || DEFAULT_SUPPORT_CONFIG.buttonLabel,
    cardTitle: cardTitle.trim() || DEFAULT_SUPPORT_CONFIG.cardTitle,
    cardDescription: cardDescription.trim() || DEFAULT_SUPPORT_CONFIG.cardDescription,
    updatedAt: config.updatedAt,
  };

  const urlCheck = validateSupportUrl(url);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlCheck.valid) {
      setError(urlCheck.error ?? 'Enter a valid support link URL.');
      return;
    }
    setError(null);
    onSave({
      enabled,
      url: urlCheck.normalizedUrl,
      buttonLabel: buttonLabel.trim().slice(0, 32) || DEFAULT_SUPPORT_CONFIG.buttonLabel,
      cardTitle: cardTitle.trim().slice(0, 60) || DEFAULT_SUPPORT_CONFIG.cardTitle,
      cardDescription:
        cardDescription.trim().slice(0, 220) || DEFAULT_SUPPORT_CONFIG.cardDescription,
      updatedAt: new Date().toISOString(),
    });
    setUrl(urlCheck.normalizedUrl);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleResetClick = () => {
    setEnabled(DEFAULT_SUPPORT_CONFIG.enabled);
    setUrl(DEFAULT_SUPPORT_CONFIG.url);
    setButtonLabel(DEFAULT_SUPPORT_CONFIG.buttonLabel);
    setCardTitle(DEFAULT_SUPPORT_CONFIG.cardTitle);
    setCardDescription(DEFAULT_SUPPORT_CONFIG.cardDescription);
    setError(null);
    onReset();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[#1B262B] bg-[#101619] p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1B262B]">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFDD00]/15 border border-[#FFDD00]/30 text-[#FFDD00] shrink-0">
              <Coffee className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[16px] font-semibold text-[#EFF4F6]">
                Buy Me a Coffee Settings
              </h2>
              <p className="text-[12px] text-[#94A6AE]">
                Configure your personal support link displayed in the header, Home sidebar, and footer.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label="Toggle Buy Me a Coffee button visibility"
            onClick={() => setEnabled((prev) => !prev)}
            className="inline-flex items-center gap-2.5 self-start sm:self-center text-[12px] font-medium text-[#EFF4F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] rounded-lg"
          >
            <span className={enabled ? 'text-[#22D3EE]' : 'text-[#667982]'}>
              {enabled ? 'Visible to users' : 'Hidden'}
            </span>
            <span
              className={`inline-flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
                enabled ? 'bg-[#06B6D4]' : 'bg-[#1B262B]'
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full bg-[#080B0D] transition-transform ${
                  enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </span>
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="bmc-url-input"
              className="block text-[12px] font-medium text-[#C7D3D8] mb-1.5"
            >
              Personal Support Link (URL)
            </label>
            <input
              id="bmc-url-input"
              type="text"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (error) setError(null);
              }}
              placeholder="https://buymeacoffee.com/yourhandle"
              className="w-full h-11 px-3.5 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] font-mono text-[#EFF4F6] placeholder:text-[#667982] focus:border-[#06B6D4] focus:outline-none"
            />
            <p className="mt-1.5 text-[11px] text-[#667982]">
              Supports Buy Me a Coffee, Ko-fi, Selar, Paystack tip pages, or any <code className="font-mono text-[#94A6AE]">https://</code> link.
            </p>
            {error && (
              <p className="mt-1.5 text-[12px] text-rose-400" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="bmc-label-input"
                className="block text-[12px] font-medium text-[#C7D3D8] mb-1.5"
              >
                Button Label
              </label>
              <input
                id="bmc-label-input"
                type="text"
                maxLength={32}
                value={buttonLabel}
                onChange={(e) => setButtonLabel(e.target.value)}
                placeholder="Buy Me a Coffee"
                className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] placeholder:text-[#667982] focus:border-[#06B6D4] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="bmc-title-input"
                className="block text-[12px] font-medium text-[#C7D3D8] mb-1.5"
              >
                Support Card Heading
              </label>
              <input
                id="bmc-title-input"
                type="text"
                maxLength={60}
                value={cardTitle}
                onChange={(e) => setCardTitle(e.target.value)}
                placeholder="Support SwapMySlip"
                className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] placeholder:text-[#667982] focus:border-[#06B6D4] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="bmc-desc-input"
              className="block text-[12px] font-medium text-[#C7D3D8] mb-1.5"
            >
              Support Message
            </label>
            <textarea
              id="bmc-desc-input"
              rows={3}
              maxLength={220}
              value={cardDescription}
              onChange={(e) => setCardDescription(e.target.value)}
              placeholder="Tell clients how their support helps keep swapmyslip fast and free."
              className="w-full p-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] placeholder:text-[#667982] focus:border-[#06B6D4] focus:outline-none resize-none"
            />
            <p className="mt-1 text-right text-[11px] font-mono text-[#667982] tabular-nums">
              {cardDescription.length}/220
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#1B262B]">
          <button
            type="submit"
            className="h-10 px-5 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[13px] font-semibold inline-flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
          >
            {savedNotice ? <Check className="h-4 w-4" /> : <Coffee className="h-4 w-4" />}
            <span>{savedNotice ? 'Saved!' : 'Save Coffee Link'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetClick}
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

      {/* Live Preview */}
      <div className="space-y-4">
        <div className="rounded-xl border border-[#1B262B] bg-[#0C1114] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[13px] font-semibold text-[#EFF4F6]">Live Client Preview</h3>
            <span className={`font-mono text-[10px] font-bold uppercase ${enabled ? 'text-[#22D3EE]' : 'text-amber-300'}`}>
              {enabled ? 'ACTIVE' : 'HIDDEN'}
            </span>
          </div>

          {/* Sidebar Card Preview */}
          <div
            className={`rounded-xl border border-[#FFDD00]/25 bg-gradient-to-b from-[#FFDD00]/[0.07] to-[#101619] p-4 space-y-3 transition-opacity ${
              enabled ? 'opacity-100' : 'opacity-45'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFDD00]/15 text-[#FFDD00] shrink-0">
                <Coffee className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="text-[14px] font-semibold text-[#EFF4F6] truncate">
                {previewConfig.cardTitle}
              </p>
            </div>
            <p className="text-[12px] text-[#94A6AE] leading-relaxed">
              {previewConfig.cardDescription}
            </p>
            {urlCheck.valid ? (
              <BuyMeACoffeeButton config={previewConfig} variant="preview" />
            ) : (
              <div className="h-10 rounded-lg border border-dashed border-rose-500/40 bg-rose-500/10 flex items-center justify-center text-[12px] text-rose-300">
                Enter a valid URL to preview
              </div>
            )}
          </div>

          {/* Navbar / Footer mini preview */}
          <div className="pt-3 border-t border-[#1B262B] space-y-2">
            <p className="text-[11px] text-[#667982]">Header & Footer Button Preview</p>
            <div className="flex flex-wrap items-center gap-2">
              {urlCheck.valid && (
                <>
                  <BuyMeACoffeeButton
                    config={{ ...previewConfig, enabled: true }}
                    variant="navbar"
                  />
                  <BuyMeACoffeeButton
                    config={{ ...previewConfig, enabled: true }}
                    variant="footer"
                  />
                </>
              )}
            </div>
            {urlCheck.valid && (
              <p className="text-[11px] font-mono text-[#667982] truncate inline-flex items-center gap-1 pt-1">
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{urlCheck.normalizedUrl}</span>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
