export type PageRoute =
  | 'converter'
  | 'safe-bets'
  | 'predictions'
  | 'odds-arb'
  | 'optimiser'
  | 'bankroll'
  | 'pricing'
  | 'api'
  | 'admin';

export type ToolTab = 'convert' | 'merge' | 'inspect' | 'ocr';

export type PlanTier = 'Free' | 'Weekly' | 'Pro';

export type CurrencyCode = 'NGN' | 'GHS' | 'KES' | 'USD';

export type RiskLevel = 'Low' | 'Moderate' | 'High' | 'Extreme';

export interface Bookmaker {
  id: string;
  name: string;
  shortCode: string;
  regions: string[];
  accentColor: string;
  oddsMultiplier: number;
  sourceOnly?: boolean;
  codeLength: number;
  marketCoverage: number; // 0..1
}

export interface Selection {
  id: string;
  matchId: string;
  league: string;
  homeTeam: string;
  awayTeam: string;
  kickoff: string;
  market: string;
  pick: string;
  odds: number;
  confidence: number; // percentage 1..99
  status?: 'matched' | 'skipped' | 'duplicate' | 'adjusted';
  reason?: string;
}

export interface BookingSlip {
  code: string;
  bookmakerId: string;
  createdAt: string;
  selections: Selection[];
  totalOdds: number;
  label?: string;
}

export interface ConversionResult {
  id: string;
  sourceCode: string;
  sourceBookmakerId: string;
  targetCode: string;
  targetBookmakerId: string;
  timestamp: string;
  durationMs: number;
  sourceTotalOdds: number;
  targetTotalOdds: number;
  matchedSelections: Array<{
    selection: Selection;
    sourceOdds: number;
    targetOdds: number;
    deltaPercent: number;
    entityMatch?: {
      source_event: string;
      target_event_id: string;
      target_event_name: string;
      confidence_score: number;
      canonical_market: '1X2' | 'TOTAL_GOALS' | 'BTTS' | 'DOUBLE_CHANCE' | 'HANDICAP' | 'COMBO';
      target_market_id: string;
      target_outcome_id: string;
      specifier: string | null;
      status: 'MATCHED';
    };
  }>;
  skippedSelections: Array<{
    selection: Selection;
    reason: string;
    reasonCode?: 'NOT_FOUND' | 'MARKET_UNAVAILABLE' | 'LOW_CONFIDENCE' | 'LIVE_EVENT';
  }>;
  translation?: {
    source_bookmaker: string;
    target_bookmaker: string;
    summary: {
      total_input: number;
      matched: number;
      skipped: number;
    };
    converted_selections: Array<{
      source_event: string;
      target_event_id: string;
      target_event_name: string;
      confidence_score: number;
      canonical_market: '1X2' | 'TOTAL_GOALS' | 'BTTS' | 'DOUBLE_CHANCE' | 'HANDICAP' | 'COMBO';
      target_market_id: string;
      target_outcome_id: string;
      specifier: string | null;
      status: 'MATCHED';
    }>;
    skipped_selections: Array<{
      source_event: string;
      source_market: string;
      reason: 'NOT_FOUND' | 'MARKET_UNAVAILABLE' | 'LOW_CONFIDENCE' | 'LIVE_EVENT';
    }>;
  };
}

export interface MergeResult {
  bookmakerId: string;
  inputCodes: string[];
  mergedCode: string;
  uniqueSelections: Selection[];
  removedDuplicates: Selection[];
  totalOdds: number;
}

export interface ComparisonResult {
  slipA: BookingSlip;
  slipB: BookingSlip;
  overlapping: Array<{
    matchId: string;
    homeTeam: string;
    awayTeam: string;
    league: string;
    pickA: string;
    pickB: string;
    oddsA: number;
    oddsB: number;
    samePick: boolean;
  }>;
  onlyInA: Selection[];
  onlyInB: Selection[];
  riskA: RiskLevel;
  riskB: RiskLevel;
  oddsDiff: number;
  impliedProbA: number;
  impliedProbB: number;
}

export interface LiveConversionEntry {
  id: string;
  sourceBookmakerId: string;
  sourceCode: string;
  targetBookmakerId: string;
  targetCode: string;
  selectionsCount: number;
  secondsAgo: number;
}

export interface SafeBetTier {
  id: string;
  title: string;
  targetOddsLabel: string;
  minConfidence: number;
  requiredPlan: PlanTier;
  accentHex: string;
  tagColorClass: string;
  borderTintClass: string;
  surfaceTintClass: string;
  bookingCode: string;
  bookmakerId: string;
  winStreak: string;
  selections: Selection[];
  totalOdds: number;
}

export interface PredictionItem {
  id: string;
  matchId: string;
  league: string;
  region: string;
  homeTeam: string;
  awayTeam: string;
  kickoff: string;
  market: string;
  pick: string;
  odds: number;
  confidence: number;
  xGHome: number;
  xGAway: number;
  homeForm: string[];
  awayForm: string[];
  rationale: string;
}

export interface ArbOpportunity {
  id: string;
  match: string;
  league: string;
  kickoff: string;
  market: string;
  legA: {
    outcome: string;
    bookmakerId: string;
    odds: number;
  };
  legB: {
    outcome: string;
    bookmakerId: string;
    odds: number;
  };
  updatedLabel: string;
}

export interface BankrollEntry {
  id: string;
  date: string;
  title: string;
  bookmakerId: string;
  odds: number;
  stake: number;
  status: 'won' | 'lost' | 'pending';
  notes?: string;
}

export interface SavedSlip {
  id: string;
  name: string;
  bookmakerId: string;
  code: string;
  savedAt: string;
  stake: number;
  totalOdds: number;
  riskLevel: RiskLevel;
  selections: Selection[];
}

export interface NotificationPrefs {
  enabled: boolean;
  matchUpdates: boolean;
  predictionAlerts: boolean;
  oddsMovements: boolean;
  safeSlipDrops: boolean;
}

export interface UserProfile {
  isLoggedIn: boolean;
  name: string;
  email: string;
  plan: PlanTier;
  currency: CurrencyCode;
  startingBankroll: number;
  notifications: NotificationPrefs;
}

export interface AppToast {
  id: string;
  title: string;
  message: string;
  tone: 'emerald' | 'amber' | 'sky' | 'rose';
}

export type AdSlotId =
  | 'left-sidebar'
  | 'right-sidebar'
  | 'feed-native'
  | 'page-header-leaderboard'
  | 'page-footer-leaderboard';

export type AdFormat = 'link' | 'html' | 'javascript';

export interface CustomAdPlacement {
  slotId: AdSlotId;
  adFormat?: AdFormat;
  brandName: string;
  headline: string;
  ctaText: string;
  targetUrl: string;
  customCode?: string;
  updatedAt: string;
}

export interface StoredConvertedCode {
  id: string;
  sourceCode: string;
  sourceBookmakerId: string;
  targetCode: string;
  targetBookmakerId: string;
  matchedCount: number;
  skippedCount: number;
  sourceTotalOdds: number;
  targetTotalOdds: number;
  durationMs: number;
  status: 'COMPLETED' | 'PARTIAL' | 'FAILED';
  channel: 'WEB' | 'API' | 'TELEGRAM' | 'OCR';
  createdAt: string;
}

export interface ConversionStats {
  totalConvertedCodes: number;
  convertedToday: number;
  totalMatchedLegs: number;
  activeBookmakers: number;
}

export interface SupportConfig {
  enabled: boolean;
  url: string;
  buttonLabel: string;
  cardTitle: string;
  cardDescription: string;
  updatedAt: string;
}

export interface BookmakerAffiliateConfig {
  bookmakerId: string;
  enabled: boolean;
  affiliateCode: string;
  referralUrl: string;
  clicks: number;
  updatedAt: string;
}

export interface SocialContactConfig {
  email: string;
  whatsappUrl: string;
  telegramUrl: string;
  xUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  updatedAt: string;
}

export interface SiteContentConfig {
  brandPrefix: string;
  brandAccent: string;
  heroTitle: string;
  heroSubtitle: string;
  footerTagline: string;
  footerDisclaimer: string;
  liveOddsBadgeEnabled: boolean;
  telegramEnabled: boolean;
  telegramTitle: string;
  telegramHandle: string;
  telegramUrl: string;
  telegramDescription: string;
  telegramButtonLabel: string;
  updatedAt: string;
}

export interface AdminAuthStatus {
  mode: 'env' | 'claimed' | 'unclaimed';
  authenticated: boolean;
  email?: string;
}

export interface PublicSitePayload {
  siteConfig: SiteContentConfig;
  socialConfig: SocialContactConfig;
  supportConfig: SupportConfig;
  affiliateMap: Record<string, BookmakerAffiliateConfig>;
  adPlacements: Partial<Record<AdSlotId, CustomAdPlacement>>;
}

