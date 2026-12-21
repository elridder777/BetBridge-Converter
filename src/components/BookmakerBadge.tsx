import type { Bookmaker } from '../types';

interface BookmakerBadgeProps {
  bookmaker: Bookmaker;
  size?: 'sm' | 'md';
}

export function BookmakerMark({ bookmaker, size = 'sm' }: BookmakerBadgeProps) {
  const dims = size === 'sm' ? 'w-5 h-5 text-[9px]' : 'w-6 h-6 text-[10px]';
  return (
    <span
      className={`${dims} inline-flex items-center justify-center rounded font-mono font-bold text-white shrink-0 select-none`}
      style={{ backgroundColor: bookmaker.accentColor }}
      aria-hidden="true"
    >
      {bookmaker.shortCode}
    </span>
  );
}
