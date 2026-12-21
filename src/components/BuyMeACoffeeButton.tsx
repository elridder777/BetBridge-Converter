import { Coffee } from 'lucide-react';
import type { SupportConfig } from '../types';
import { validateSupportUrl } from '../utils/support';

interface BuyMeACoffeeButtonProps {
  config: SupportConfig;
  variant?: 'navbar' | 'navbar-icon' | 'sidebar' | 'footer' | 'preview';
  className?: string;
}

export function BuyMeACoffeeButton({
  config,
  variant = 'sidebar',
  className = '',
}: BuyMeACoffeeButtonProps) {
  const check = validateSupportUrl(config.url);
  if ((!config.enabled && variant !== 'preview') || !check.valid) {
    return null;
  }

  const label = config.buttonLabel || 'Buy Me a Coffee';

  if (variant === 'navbar-icon') {
    return (
      <a
        href={check.normalizedUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        title={label}
        className={`inline-flex items-center justify-center h-9 w-9 rounded-lg border border-[#FFDD00]/40 bg-[#FFDD00]/12 text-[#FFDD00] hover:bg-[#FFDD00] hover:text-[#111008] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFDD00] ${className}`}
      >
        <Coffee className="h-4 w-4" aria-hidden="true" />
      </a>
    );
  }

  if (variant === 'navbar') {
    return (
      <a
        href={check.normalizedUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#FFDD00] hover:bg-[#FFE63A] text-[#111008] text-[12px] font-bold tracking-tight transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFDD00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080B0D] ${className}`}
      >
        <Coffee className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="max-w-[110px] truncate">{label}</span>
      </a>
    );
  }

  if (variant === 'footer') {
    return (
      <a
        href={check.normalizedUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#FFDD00]/30 bg-[#FFDD00]/10 text-[#FFDD00] hover:bg-[#FFDD00] hover:text-[#111008] text-[12px] font-semibold transition-colors whitespace-nowrap ${className}`}
      >
        <Coffee className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </a>
    );
  }

  return (
    <a
      href={check.normalizedUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`w-full h-10 px-4 rounded-lg bg-[#FFDD00] hover:bg-[#FFE63A] text-[#111008] text-[13px] font-bold tracking-tight inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFDD00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101619] ${className}`}
    >
      <Coffee className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </a>
  );
}
