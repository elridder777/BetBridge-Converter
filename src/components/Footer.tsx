import { Mail } from 'lucide-react';
import type { PageRoute, SiteContentConfig, SocialContactConfig, SupportConfig } from '../types';
import { BuyMeACoffeeButton } from './BuyMeACoffeeButton';

interface FooterProps {
  onNavigate: (route: PageRoute) => void;
  supportConfig: SupportConfig;
  socialConfig: SocialContactConfig;
  siteConfig: SiteContentConfig;
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.87 9.87 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91A9.85 9.85 0 0 0 12.04 2Zm5.8 14.08c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.37-.14-.2-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1.01-2.41.26-.29.58-.36.77-.36h.55c.18 0 .42-.07.65.5.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.2-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.58.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.28 2.3 1.42.29.14.46.12.62-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.65-.14.26.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.7-.17 1.38Z" />
    </svg>
  );
}

function TelegramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M21.94 4.62a1.1 1.1 0 0 0-1.17-.22L3.2 11.18a.95.95 0 0 0 .06 1.79l4.38 1.37 1.7 5.31a.78.78 0 0 0 1.3.32l2.53-2.55 4.44 3.25a1 1 0 0 0 1.56-.59l2.9-14.54a1.1 1.1 0 0 0-.13-.92ZM9.45 14.08l8.16-5.13c.2-.13.38.12.22.28l-6.64 6.23-.26 2.86-1.48-4.24Z" />
    </svg>
  );
}

function XBrandIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231L18.244 2.25Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="url(#sms-ig-grad)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="sms-ig-grad" x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F58529" />
          <stop offset="35%" stopColor="#DD2A7B" />
          <stop offset="70%" stopColor="#8134AF" />
          <stop offset="100%" stopColor="#515BD4" />
        </linearGradient>
      </defs>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.25" />
      <circle cx="17.6" cy="6.4" r="1.05" fill="#DD2A7B" stroke="none" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.5 22v-8.25h2.77l.42-3.22H13.5V8.48c0-.93.26-1.56 1.6-1.56h1.7V4.04A22.7 22.7 0 0 0 14.32 3.9c-2.46 0-4.14 1.5-4.14 4.25v2.38H7.4v3.22h2.78V22h3.32Z" />
    </svg>
  );
}

export function Footer({ onNavigate, supportConfig, socialConfig, siteConfig }: FooterProps) {
  const iconBtnBase =
    'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#1B262B] bg-[#101619] hover:bg-[#151D21] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]';

  const hasContactLinks =
    Boolean(socialConfig.email) || Boolean(socialConfig.whatsappUrl) || Boolean(socialConfig.telegramUrl);
  const hasSocialLinks =
    Boolean(socialConfig.xUrl) || Boolean(socialConfig.instagramUrl) || Boolean(socialConfig.facebookUrl);

  return (
    <footer className="mt-6 border-t border-[#1B262B] bg-[#080B0D]">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {/* Top Row: Contact Us & Follow Us */}
        {(hasContactLinks || hasSocialLinks) && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
            {hasContactLinks && (
              <div className="flex items-center gap-3" aria-label="Contact us">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#94A6AE]">
                  Contact Us
                </span>
                <div className="flex items-center gap-2">
                  {socialConfig.email && (
                    <a
                      href={`mailto:${socialConfig.email}`}
                      className={`${iconBtnBase} text-[#EA4335] hover:border-[#EA4335]/50`}
                      aria-label={`Email us at ${socialConfig.email}`}
                      title={`Email: ${socialConfig.email}`}
                    >
                      <Mail className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                  {socialConfig.whatsappUrl && (
                    <a
                      href={socialConfig.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${iconBtnBase} text-[#25D366] hover:border-[#25D366]/50`}
                      aria-label="Contact us on WhatsApp"
                      title="WhatsApp"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                    </a>
                  )}
                  {socialConfig.telegramUrl && (
                    <a
                      href={socialConfig.telegramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${iconBtnBase} text-[#26A5E4] hover:border-[#26A5E4]/50`}
                      aria-label="Contact us on Telegram"
                      title="Telegram"
                    >
                      <TelegramIcon className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>
            )}

            {hasSocialLinks && (
              <div className="flex items-center gap-3" aria-label="Follow us">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#94A6AE]">
                  Follow Us
                </span>
                <div className="flex items-center gap-2">
                  {socialConfig.xUrl && (
                    <a
                      href={socialConfig.xUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${iconBtnBase} text-[#FFFFFF] hover:border-white/40`}
                      aria-label="Follow us on X"
                      title="X (Twitter)"
                    >
                      <XBrandIcon className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {socialConfig.instagramUrl && (
                    <a
                      href={socialConfig.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${iconBtnBase} hover:border-[#DD2A7B]/50`}
                      aria-label="Follow us on Instagram"
                      title="Instagram"
                    >
                      <InstagramIcon className="h-4 w-4" />
                    </a>
                  )}
                  {socialConfig.facebookUrl && (
                    <a
                      href={socialConfig.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${iconBtnBase} text-[#1877F2] hover:border-[#1877F2]/50`}
                      aria-label="Follow us on Facebook"
                      title="Facebook"
                    >
                      <FacebookIcon className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Bottom Row: Brand & Site Links (last footer row, no Admin link) */}
        <div
          className={`${
            hasContactLinks || hasSocialLinks ? 'pt-5 border-t border-[#1B262B] ' : ''
          }flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-[#667982]`}
        >
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="font-bold tracking-tight text-[#EFF4F6]">
              {siteConfig.brandPrefix}
              <span className="text-[#06B6D4]">{siteConfig.brandAccent}</span>
            </span>
            <span>·</span>
            <span>{siteConfig.footerTagline}</span>
            <span>·</span>
            <span>{siteConfig.footerDisclaimer}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button type="button" onClick={() => onNavigate('converter')} className="hover:text-[#EFF4F6] transition-colors">
              Converter
            </button>
            <button type="button" onClick={() => onNavigate('safe-bets')} className="hover:text-[#EFF4F6] transition-colors">
              Safe Bets
            </button>
            <button type="button" onClick={() => onNavigate('livescore')} className="hover:text-[#EFF4F6] transition-colors">
              Livescore
            </button>
            <button type="button" onClick={() => onNavigate('optimiser')} className="hover:text-[#EFF4F6] transition-colors">
              Optimiser
            </button>
            <button type="button" onClick={() => onNavigate('api')} className="hover:text-[#EFF4F6] transition-colors">
              API
            </button>
            {supportConfig.enabled && (
              <BuyMeACoffeeButton config={supportConfig} variant="footer" />
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
