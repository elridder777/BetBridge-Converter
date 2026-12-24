import { useState } from 'react';
import { Bell, Menu, User, X } from 'lucide-react';
import type { PageRoute, SiteContentConfig, SupportConfig, UserProfile } from '../types';
import { BuyMeACoffeeButton } from './BuyMeACoffeeButton';

interface NavbarProps {
  activeRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  user: UserProfile;
  savedSlipsCount: number;
  supportConfig: SupportConfig;
  siteConfig: SiteContentConfig;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onOpenProfile: () => void;
}

const NAV_ITEMS: Array<{ id: PageRoute; label: string }> = [
  { id: 'converter', label: 'Converter' },
  { id: 'safe-bets', label: 'Safe Bets' },
  { id: 'predictions', label: 'Predictions' },
  { id: 'livescore', label: 'Livescore' },
  { id: 'odds-arb', label: 'Odds & Arb' },
  { id: 'optimiser', label: 'Optimiser' },
  { id: 'bankroll', label: 'Bankroll' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'api', label: 'API' },
];

export function Navbar({
  activeRoute,
  onNavigate,
  user,
  savedSlipsCount,
  supportConfig,
  siteConfig,
  onOpenAuth,
  onOpenProfile,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (route: PageRoute) => {
    onNavigate(route);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#1B262B] bg-[#080B0D]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-2 xl:gap-4 px-4 lg:px-5 xl:px-8">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => handleNavClick('converter')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] rounded-md"
          aria-label={`${siteConfig.brandPrefix}${siteConfig.brandAccent} Home`}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#06B6D4]/15 border border-[#06B6D4]/30">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 16.5C5.2 10.5 8.8 7.5 12 7.5C15.2 7.5 18.8 10.5 21 16.5"
                stroke="#06B6D4"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M6.5 16.5H17.5M9.5 11.5V16.5M14.5 11.5V16.5"
                stroke="#22D3EE"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <circle cx="12" cy="7.5" r="1.8" fill="#06B6D4" />
            </svg>
          </span>
          <span className="text-[17px] font-bold tracking-tight text-[#EFF4F6]">
            {siteConfig.brandPrefix}
            <span className="text-[#06B6D4]">{siteConfig.brandAccent}</span>
          </span>
        </button>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1.5" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative inline-flex items-center gap-1.5 h-16 px-1.5 xl:px-2 text-[12px] xl:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] ${
                  active
                    ? 'text-[#EFF4F6]'
                    : 'text-[#94A6AE] hover:text-[#EFF4F6]'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                {item.id === 'livescore' && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#22C55E] animate-pulse shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{item.label}</span>
                {active && (
                  <span
                    className="absolute inset-x-1.5 xl:inset-x-2 bottom-0 h-[2px] bg-[#06B6D4]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {supportConfig.enabled && (
            <>
              <div className="hidden xl:flex shrink-0">
                <BuyMeACoffeeButton config={supportConfig} variant="navbar" />
              </div>
              <div className="hidden sm:flex xl:hidden shrink-0">
                <BuyMeACoffeeButton config={supportConfig} variant="navbar-icon" />
              </div>
            </>
          )}
          <button
            type="button"
            onClick={onOpenProfile}
            className="hidden sm:inline-flex items-center justify-center h-9 w-9 rounded-lg border border-[#1B262B] bg-[#101619] text-[#94A6AE] hover:text-[#EFF4F6] hover:border-[#26373E] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
            aria-label={user.notifications.enabled ? 'Alerts active — open profile & notifications' : 'Open notifications & profile'}
            title="Push notifications & saved slips"
          >
            <Bell className={`h-4 w-4 ${user.notifications.enabled ? 'text-[#06B6D4]' : ''}`} />
          </button>

          {user.isLoggedIn ? (
            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-[#1B262B] bg-[#101619] hover:border-[#06B6D4]/50 text-[13px] font-medium text-[#EFF4F6] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
            >
              <User className="h-3.5 w-3.5 text-[#06B6D4]" />
              <span className="max-w-[100px] truncate">{user.name}</span>
              <span className="text-[#667982] font-mono text-[11px] tabular-nums">
                {savedSlipsCount}
              </span>
            </button>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="h-9 px-2.5 xl:px-3.5 text-[12.5px] xl:text-[13px] font-medium text-[#94A6AE] hover:text-[#EFF4F6] transition-colors whitespace-nowrap shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="h-9 px-3 xl:px-4 text-[12.5px] xl:text-[13px] font-semibold text-[#03161A] bg-[#06B6D4] hover:bg-[#22D3EE] transition-colors whitespace-nowrap shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080B0D]"
              >
                Sign Up
              </button>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex lg:hidden items-center justify-center h-9 w-9 rounded-lg border border-[#1B262B] bg-[#101619] text-[#EFF4F6] hover:border-[#26373E] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#1B262B] bg-[#0C1114] px-4 py-4">
          <nav className="grid grid-cols-2 gap-1.5" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => {
              const active = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`flex items-center justify-start px-3 py-2.5 rounded-lg text-[14px] font-medium transition-colors ${
                    active
                      ? 'bg-[#06B6D4]/15 text-[#22D3EE] border border-[#06B6D4]/30'
                      : 'text-[#94A6AE] hover:text-[#EFF4F6] hover:bg-[#101619] border border-transparent'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {supportConfig.enabled && (
            <div className="mt-4 pt-4 border-t border-[#1B262B]">
              <BuyMeACoffeeButton config={supportConfig} variant="sidebar" />
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-[#1B262B] flex items-center gap-2">
            {user.isLoggedIn ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenProfile();
                }}
                className="flex-1 h-11 rounded-lg bg-[#101619] border border-[#1B262B] text-sm font-medium text-[#EFF4F6] flex items-center justify-center gap-2"
              >
                <User className="h-4 w-4 text-[#06B6D4]" />
                {user.name} · {savedSlipsCount} Saved
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('login');
                  }}
                  className="flex-1 h-11 rounded-lg border border-[#1B262B] bg-[#101619] text-sm font-medium text-[#EFF4F6]"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('signup');
                  }}
                  className="flex-1 h-11 rounded-lg bg-[#06B6D4] text-sm font-semibold text-[#03161A]"
                >
                  Sign Up
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
