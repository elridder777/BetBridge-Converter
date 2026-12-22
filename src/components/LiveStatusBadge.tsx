interface LiveStatusBadgeProps {
  label?: string;
  direction?: 'live' | 'up' | 'down';
  compact?: boolean;
  isPaused?: boolean;
}

export function LiveStatusBadge({
  label = 'LIVE',
  direction = 'live',
  compact = false,
  isPaused = false,
}: LiveStatusBadgeProps) {
  const dotColor = isPaused
    ? 'bg-[#667982]'
    : direction === 'up'
    ? 'bg-[#22C55E]'
    : direction === 'down'
    ? 'bg-[#EF4444]'
    : 'bg-[#22D3EE]';

  const glowClass = isPaused
    ? ''
    : direction === 'up'
    ? 'shadow-[0_0_8px_rgba(34,197,94,0.9)]'
    : direction === 'down'
    ? 'shadow-[0_0_8px_rgba(239,68,68,0.9)]'
    : 'shadow-[0_0_8px_rgba(34,211,238,0.9)]';

  const pingColor =
    direction === 'up'
      ? 'bg-[#22C55E]/70'
      : direction === 'down'
      ? 'bg-[#EF4444]/70'
      : 'bg-[#22D3EE]/70';

  if (compact) {
    return (
      <span
        className="relative inline-flex h-2 w-2 items-center justify-center shrink-0"
        aria-label={isPaused ? 'Live updates paused' : direction === 'up' ? 'Odds moved up' : direction === 'down' ? 'Odds moved down' : 'Live odds active'}
        title={isPaused ? 'Live feed paused' : direction === 'up' ? 'Live · Odds increasing' : direction === 'down' ? 'Live · Odds decreasing' : 'Live market feed'}
      >
        {!isPaused && (
          <span
            className={`absolute inline-flex h-full w-full rounded-full ${pingColor} animate-ping`}
            aria-hidden="true"
          />
        )}
        <span
          className={`relative inline-flex h-1.5 w-1.5 rounded-full ${dotColor} ${glowClass}`}
          aria-hidden="true"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold tracking-[0.08em] uppercase whitespace-nowrap shrink-0 transition-colors ${
        isPaused
          ? 'border-[#26373E] bg-[#151D21] text-[#667982]'
          : direction === 'up'
          ? 'border-[#22C55E]/45 bg-[#22C55E]/12 text-[#4ADE80] shadow-[0_0_12px_rgba(34,197,94,0.28)]'
          : direction === 'down'
          ? 'border-[#EF4444]/45 bg-[#EF4444]/12 text-[#F87171] shadow-[0_0_12px_rgba(239,68,68,0.28)]'
          : 'border-[#22D3EE]/45 bg-[#06B6D4]/12 text-[#67E8F9] shadow-[0_0_12px_rgba(6,182,212,0.28)]'
      }`}
    >
      <span className="relative inline-flex h-2 w-2 items-center justify-center">
        {!isPaused && (
          <span
            className={`absolute inline-flex h-full w-full rounded-full ${pingColor} animate-ping`}
            aria-hidden="true"
          />
        )}
        <span
          className={`relative inline-flex h-1.5 w-1.5 rounded-full ${dotColor} ${glowClass}`}
          aria-hidden="true"
        />
      </span>
      <span>{isPaused ? 'PAUSED' : label}</span>
    </span>
  );
}
