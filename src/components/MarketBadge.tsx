import { getMarketBadgeInfo } from '../utils/marketDictionary';

interface MarketBadgeProps {
  market: string;
  pick: string;
  specifier?: string | number | null;
  homeTeam?: string;
  awayTeam?: string;
  compact?: boolean;
  onClickLegend?: () => void;
}

/**
 * Displays the standardized full canonical market name alongside the
 * bookmaker's short-form abbreviation badge (e.g., Both Teams To Score [GG]).
 * Gracefully renders a muted MARKET_UNAVAILABLE badge for unsupported markets.
 */
export function MarketBadge({
  market,
  pick,
  specifier,
  homeTeam,
  awayTeam,
  compact = false,
  onClickLegend,
}: MarketBadgeProps) {
  const info = getMarketBadgeInfo(market, pick, specifier, homeTeam, awayTeam);

  if (!info.supported) {
    return (
      <span
        className={`inline-flex flex-wrap items-center gap-1.5 ${compact ? 'text-[10px]' : 'text-[11px]'}`}
        title={`${market}: outside the 30 standardized football markets (MARKET_UNAVAILABLE)`}
      >
        <span className="text-[#94A6AE] truncate max-w-[160px]">{info.fullName}</span>
        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 font-mono text-[9.5px] font-semibold text-amber-300 tracking-wide whitespace-nowrap">
          MARKET_UNAVAILABLE
        </span>
      </span>
    );
  }

  const labelContent = (
    <>
      <span className={compact ? 'text-[#94A6AE] truncate max-w-[150px]' : 'text-[#94A6AE]'}>
        {info.fullName}
      </span>
      <span
        className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#06B6D4]/12 border border-[#06B6D4]/30 font-mono text-[9.5px] font-bold text-[#22D3EE] tracking-wide whitespace-nowrap"
        title={
          info.disambiguated && info.disambiguationReason
            ? info.disambiguationReason
            : `Canonical key: ${info.canonicalKey}`
        }
      >
        {info.shortBadge}
      </span>
    </>
  );

  if (onClickLegend) {
    return (
      <button
        type="button"
        onClick={onClickLegend}
        className={`inline-flex flex-wrap items-center gap-1.5 text-left hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#06B6D4] rounded ${
          compact ? 'text-[10px]' : 'text-[11px]'
        }`}
        title={
          info.disambiguated && info.disambiguationReason
            ? `${info.disambiguationReason} — Click to view all 30 supported markets`
            : `${info.canonicalKey} — Click to view all 30 supported markets`
        }
      >
        {labelContent}
      </button>
    );
  }

  return (
    <span
      className={`inline-flex flex-wrap items-center gap-1.5 ${compact ? 'text-[10px]' : 'text-[11px]'}`}
      title={
        info.disambiguated && info.disambiguationReason
          ? info.disambiguationReason
          : `Canonical key: ${info.canonicalKey}`
      }
    >
      {labelContent}
    </span>
  );
}
