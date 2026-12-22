import { useState } from 'react';
import { Check, ExternalLink, Link2, RotateCcw } from 'lucide-react';
import { BOOKMAKERS } from '../data/mockData';
import type { BookmakerAffiliateConfig } from '../types';
import { BOOKMAKER_BASE_URLS, resolveAffiliateUrl } from '../utils/affiliates';
import { validateSupportUrl } from '../utils/support';
import { BookmakerMark } from './BookmakerBadge';

interface AdminAffiliatesPanelProps {
  affiliateMap: Record<string, BookmakerAffiliateConfig>;
  onSaveAffiliate: (config: BookmakerAffiliateConfig) => void;
  onResetAffiliate: (bookmakerId: string) => void;
}

export function AdminAffiliatesPanel({
  affiliateMap,
  onSaveAffiliate,
  onResetAffiliate,
}: AdminAffiliatesPanelProps) {
  const [selectedId, setSelectedId] = useState<string>(BOOKMAKERS[0].id);
  const current = affiliateMap[selectedId];

  const [enabled, setEnabled] = useState<boolean>(current?.enabled ?? true);
  const [affiliateCode, setAffiliateCode] = useState<string>(current?.affiliateCode ?? '');
  const [referralUrl, setReferralUrl] = useState<string>(current?.referralUrl ?? '');
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const selectBookmaker = (id: string) => {
    setSelectedId(id);
    const next = affiliateMap[id];
    setEnabled(next?.enabled ?? true);
    setAffiliateCode(next?.affiliateCode ?? '');
    setReferralUrl(next?.referralUrl ?? '');
    setError(null);
    setSavedNotice(false);
  };

  const selectedBookie = BOOKMAKERS.find((b) => b.id === selectedId) ?? BOOKMAKERS[0];
  const baseUrl = BOOKMAKER_BASE_URLS[selectedId] ?? '';

  const previewUrl = resolveAffiliateUrl(
    {
      bookmakerId: selectedId,
      enabled,
      affiliateCode,
      referralUrl,
      clicks: current?.clicks ?? 0,
      updatedAt: current?.updatedAt ?? '',
    },
    selectedId
  );

  const activeCount = BOOKMAKERS.filter((b) => Boolean(resolveAffiliateUrl(affiliateMap[b.id], b.id))).length;
  const totalClicks = Object.values(affiliateMap).reduce((sum, item) => sum + (item.clicks || 0), 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = referralUrl.trim();
    const trimmedCode = affiliateCode.trim();

    let normalizedUrl = '';
    if (trimmedUrl) {
      const check = validateSupportUrl(trimmedUrl);
      if (!check.valid) {
        setError(check.error ?? 'Enter a valid https:// referral URL.');
        return;
      }
      normalizedUrl = check.normalizedUrl;
    }

    if (enabled && !trimmedCode && !normalizedUrl) {
      setError('Enter an affiliate code or a custom referral URL before enabling.');
      return;
    }

    setError(null);
    onSaveAffiliate({
      bookmakerId: selectedId,
      enabled,
      affiliateCode: trimmedCode.slice(0, 64),
      referralUrl: normalizedUrl,
      clicks: current?.clicks ?? 0,
      updatedAt: new Date().toISOString(),
    });
    setReferralUrl(normalizedUrl);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleClear = () => {
    setAffiliateCode('');
    setReferralUrl('');
    setEnabled(false);
    setError(null);
    onResetAffiliate(selectedId);
  };

  return (
    <div className="rounded-xl border border-[#1B262B] bg-[#101619] overflow-hidden">
      <div className="p-5 border-b border-[#1B262B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#06B6D4]/15 border border-[#06B6D4]/30 text-[#22D3EE] shrink-0">
            <Link2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-[16px] font-semibold text-[#EFF4F6]">
              Bookmaker Affiliate & Referral Codes
            </h2>
            <p className="text-[12px] text-[#94A6AE]">
              Add your referral code or tracking link for any bookmaker. Clicking a configured bookmaker badge on the Home page opens your link in a new tab.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 font-mono text-[12px] shrink-0">
          <span className="text-[#22D3EE] tabular-nums">{activeCount}/{BOOKMAKERS.length} active</span>
          <span className="text-[#667982]">·</span>
          <span className="text-[#EFF4F6] tabular-nums">{totalClicks} clicks</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] divide-y lg:divide-y-0 lg:divide-x divide-[#1B262B]">
        {/* Bookmaker selector grid */}
        <div className="p-5">
          <p className="text-[11px] uppercase tracking-wider text-[#667982] mb-3">
            Select a bookmaker to configure
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {BOOKMAKERS.map((bookie) => {
              const cfg = affiliateMap[bookie.id];
              const liveUrl = resolveAffiliateUrl(cfg, bookie.id);
              const isSelected = bookie.id === selectedId;
              return (
                <button
                  key={bookie.id}
                  type="button"
                  onClick={() => selectBookmaker(bookie.id)}
                  className={`flex flex-col items-start gap-1.5 rounded-lg border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] ${
                    isSelected
                      ? 'border-[#06B6D4] bg-[#06B6D4]/10'
                      : liveUrl
                      ? 'border-[#06B6D4]/30 bg-[#0C1114] hover:border-[#06B6D4]/60'
                      : 'border-[#1B262B] bg-[#080B0D] hover:border-[#26373E]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1.5">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <BookmakerMark bookmaker={bookie} size="sm" />
                      <span className="text-[12px] font-medium text-[#EFF4F6] truncate">
                        {bookie.name}
                      </span>
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        liveUrl ? 'bg-[#22D3EE]' : 'bg-[#26373E]'
                      }`}
                      title={liveUrl ? 'Referral link active' : 'Not configured'}
                    />
                  </div>
                  <div className="flex w-full items-center justify-between text-[10px] font-mono">
                    <span className={liveUrl ? 'text-[#22D3EE] truncate' : 'text-[#667982]'}>
                      {cfg?.affiliateCode ? cfg.affiliateCode : liveUrl ? 'Custom URL' : 'No code'}
                    </span>
                    <span className="text-[#667982] tabular-nums shrink-0">
                      {cfg?.clicks ?? 0}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Editor form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 bg-[#0C1114]/60">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#1B262B]">
            <div className="flex items-center gap-2.5 min-w-0">
              <BookmakerMark bookmaker={selectedBookie} size="md" />
              <div className="min-w-0">
                <h3 className="text-[14px] font-semibold text-[#EFF4F6] truncate">
                  {selectedBookie.name}
                </h3>
                <p className="text-[11px] font-mono text-[#667982] tabular-nums">
                  {current?.clicks ?? 0} referral clicks recorded
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label={`Enable referral link for ${selectedBookie.name}`}
              onClick={() => setEnabled((prev) => !prev)}
              className={`inline-flex h-6 w-11 items-center rounded-full p-0.5 transition-colors shrink-0 ${
                enabled ? 'bg-[#06B6D4]' : 'bg-[#1B262B]'
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full bg-[#080B0D] transition-transform ${
                  enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div>
            <label
              htmlFor="aff-code-input"
              className="block text-[12px] font-medium text-[#C7D3D8] mb-1.5"
            >
              Affiliate / Referral Code
            </label>
            <input
              id="aff-code-input"
              type="text"
              maxLength={64}
              value={affiliateCode}
              onChange={(e) => {
                setAffiliateCode(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. SWAPMYSLIP"
              className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] font-mono text-[#EFF4F6] placeholder:text-[#667982] focus:border-[#06B6D4] focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-[#667982]">
              Automatically appended to <code className="font-mono text-[#94A6AE]">{baseUrl}?ref=CODE</code>
            </p>
          </div>

          <div>
            <label
              htmlFor="aff-url-input"
              className="block text-[12px] font-medium text-[#C7D3D8] mb-1.5"
            >
              Custom Referral Link <span className="text-[#667982] font-normal">(optional override)</span>
            </label>
            <input
              id="aff-url-input"
              type="text"
              value={referralUrl}
              onChange={(e) => {
                setReferralUrl(e.target.value);
                if (error) setError(null);
              }}
              placeholder={`https://partner.${selectedBookie.id}.com/?pid=YOURID`}
              className="w-full h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] font-mono text-[#EFF4F6] placeholder:text-[#667982] focus:border-[#06B6D4] focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-[#667982]">
              Overrides the code template if your affiliate program gave you a full tracking URL.
            </p>
          </div>

          {error && (
            <p className="text-[12px] text-rose-400" role="alert">
              {error}
            </p>
          )}

          {previewUrl && (
            <div className="rounded-lg border border-[#06B6D4]/25 bg-[#06B6D4]/[0.06] p-3 space-y-1">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#22D3EE]">
                Live Referral Link
              </p>
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="flex items-center gap-1.5 text-[12px] font-mono text-[#EFF4F6] hover:text-[#22D3EE] break-all"
              >
                <span className="truncate">{previewUrl}</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 h-10 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              {savedNotice ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
              <span>{savedNotice ? 'Saved!' : 'Save Referral'}</span>
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="h-10 px-3 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[#94A6AE] hover:text-[#EFF4F6] hover:border-[#26373E] text-[12px] font-medium inline-flex items-center gap-1 transition-colors"
              title="Clear referral link"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
