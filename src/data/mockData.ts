import type {
  ArbOpportunity,
  BankrollEntry,
  Bookmaker,
  BookingSlip,
  LiveConversionEntry,
  PredictionItem,
  SafeBetTier,
  Selection,
} from '../types';
import { calculateTotalOdds, generateDeterministicCode, hashString } from '../utils/betting';

export const SAMPLE_BETSLIP_IMAGE = '/src/assets/images/sample_betslip_ocr_1797843836039.jpg';
export const PREDICTIONS_HERO_IMAGE = '/src/assets/images/predictions_stadium_hero_1797843838712.jpg';

export const BOOKMAKERS: Bookmaker[] = [
  { id: 'sportybet', name: 'Sportybet', shortCode: 'SB', regions: ['NG', 'GH', 'KE'], accentColor: '#E11D48', oddsMultiplier: 1.02, codeLength: 6, marketCoverage: 0.94 },
  { id: 'bet9ja', name: 'Bet9ja', shortCode: 'B9', regions: ['NG'], accentColor: '#16A34A', oddsMultiplier: 1.00, codeLength: 7, marketCoverage: 0.90 },
  { id: 'msport', name: 'MSport', shortCode: 'MS', regions: ['NG', 'GH', 'KE'], accentColor: '#F59E0B', oddsMultiplier: 1.01, codeLength: 7, marketCoverage: 0.89 },
  { id: 'footballcom', name: 'Football.com', shortCode: 'FC', regions: ['NG', 'KE'], accentColor: '#22C55E', oddsMultiplier: 1.01, codeLength: 6, marketCoverage: 0.87 },
  { id: 'bangbet', name: 'Bangbet', shortCode: 'BB', regions: ['NG', 'GH', 'KE'], accentColor: '#EAB308', oddsMultiplier: 0.99, codeLength: 6, marketCoverage: 0.84 },
  { id: 'betking', name: 'BetKing', shortCode: 'BK', regions: ['NG', 'KE'], accentColor: '#3B82F6', oddsMultiplier: 1.00, codeLength: 6, marketCoverage: 0.91 },
  { id: '1xbet', name: '1xBet', shortCode: '1X', regions: ['NG', 'GH', 'KE', 'INT'], accentColor: '#0EA5E9', oddsMultiplier: 1.04, codeLength: 5, marketCoverage: 0.98 },
  { id: '22bet', name: '22Bet', shortCode: '22', regions: ['NG', 'GH', 'KE', 'INT'], accentColor: '#14B8A6', oddsMultiplier: 1.03, codeLength: 5, marketCoverage: 0.96 },
  { id: 'paripesa', name: 'Paripesa', shortCode: 'PP', regions: ['NG', 'KE', 'INT'], accentColor: '#38BDF8', oddsMultiplier: 1.03, codeLength: 5, marketCoverage: 0.95 },
  { id: 'betwinner', name: 'BetWinner', shortCode: 'BW', regions: ['NG', 'GH', 'KE', 'INT'], accentColor: '#06B6D4', oddsMultiplier: 1.03, codeLength: 5, marketCoverage: 0.96 },
  { id: 'helabet', name: 'Helabet', shortCode: 'HB', regions: ['NG', 'KE', 'INT'], accentColor: '#A855F7', oddsMultiplier: 1.02, codeLength: 5, marketCoverage: 0.93 },
  { id: 'nairabet', name: 'NairaBet', shortCode: 'NB', regions: ['NG'], accentColor: '#2563EB', oddsMultiplier: 0.98, codeLength: 6, marketCoverage: 0.82 },
  { id: 'betwgb', name: 'BetWGB', shortCode: 'WG', regions: ['NG'], accentColor: '#F97316', oddsMultiplier: 0.99, codeLength: 6, marketCoverage: 0.80 },
  { id: 'livescorebet', name: 'LiveScore Bet', shortCode: 'LS', regions: ['NG', 'INT'], accentColor: '#F43F5E', oddsMultiplier: 1.00, codeLength: 6, marketCoverage: 0.88 },
  { id: 'bcgame', name: 'BC.Game', shortCode: 'BC', regions: ['INT'], accentColor: '#22D3EE', oddsMultiplier: 1.02, codeLength: 7, marketCoverage: 0.91 },
  { id: 'betpawa', name: 'BetPawa', shortCode: 'BP', regions: ['GH', 'KE', 'INT'], accentColor: '#84CC16', oddsMultiplier: 1.00, codeLength: 7, marketCoverage: 0.85 },
  { id: 'betano', name: 'Betano', shortCode: 'BN', regions: ['NG', 'INT'], accentColor: '#EA580C', oddsMultiplier: 1.02, codeLength: 7, marketCoverage: 0.93 },
  { id: 'gokabet', name: 'Gokabet', shortCode: 'GK', regions: ['NG', 'GH'], accentColor: '#64748B', oddsMultiplier: 1.00, sourceOnly: true, codeLength: 6, marketCoverage: 0.86 },
  { id: 'stake', name: 'Stake', shortCode: 'ST', regions: ['INT'], accentColor: '#94A3B8', oddsMultiplier: 1.03, sourceOnly: true, codeLength: 8, marketCoverage: 0.95 },
];

export const BOOKMAKER_MAP: Record<string, Bookmaker> = Object.fromEntries(
  BOOKMAKERS.map((b) => [b.id, b])
);

export const MATCH_POOL: Selection[] = [
  { id: 'sel-1', matchId: 'epl-ars-che', league: 'Premier League', homeTeam: 'Arsenal', awayTeam: 'Chelsea', kickoff: 'Today, 16:30', market: '1X2', pick: 'Home Win', odds: 1.62, confidence: 78 },
  { id: 'sel-2', matchId: 'epl-mci-tot', league: 'Premier League', homeTeam: 'Man City', awayTeam: 'Tottenham', kickoff: 'Today, 19:00', market: 'Over/Under 2.5', pick: 'Over 2.5 Goals', odds: 1.48, confidence: 81 },
  { id: 'sel-3', matchId: 'epl-liv-new', league: 'Premier League', homeTeam: 'Liverpool', awayTeam: 'Newcastle', kickoff: 'Today, 20:00', market: 'BTTS', pick: 'Yes', odds: 1.65, confidence: 74 },
  { id: 'sel-4', matchId: 'lal-rma-sev', league: 'La Liga', homeTeam: 'Real Madrid', awayTeam: 'Sevilla', kickoff: 'Today, 21:00', market: '1X2', pick: 'Home Win', odds: 1.38, confidence: 85 },
  { id: 'sel-5', matchId: 'lal-bar-soc', league: 'La Liga', homeTeam: 'Barcelona', awayTeam: 'Real Sociedad', kickoff: 'Tomorrow, 18:30', market: 'Handicap', pick: 'Barcelona -1.5', odds: 1.92, confidence: 69 },
  { id: 'sel-6', matchId: 'ser-int-mil', league: 'Serie A', homeTeam: 'Inter Milan', awayTeam: 'AC Milan', kickoff: 'Tomorrow, 19:45', market: 'Double Chance', pick: '1X', odds: 1.29, confidence: 83 },
  { id: 'sel-7', matchId: 'ser-nap-rom', league: 'Serie A', homeTeam: 'Napoli', awayTeam: 'AS Roma', kickoff: 'Tomorrow, 17:00', market: 'Asian Handicap', pick: 'Napoli -0.75', odds: 1.88, confidence: 71 },
  { id: 'sel-8', matchId: 'bun-bay-b04', league: 'Bundesliga', homeTeam: 'Bayern Munich', awayTeam: 'Bayer Leverkusen', kickoff: 'Today, 17:30', market: 'BTTS', pick: 'Yes', odds: 1.56, confidence: 77 },
  { id: 'sel-9', matchId: 'bun-bvb-rbl', league: 'Bundesliga', homeTeam: 'Dortmund', awayTeam: 'RB Leipzig', kickoff: 'Tomorrow, 14:30', market: 'Corners', pick: 'Over 9.5 Corners', odds: 1.74, confidence: 67 },
  { id: 'sel-10', matchId: 'lig-psg-lyo', league: 'Ligue 1', homeTeam: 'PSG', awayTeam: 'Lyon', kickoff: 'Today, 20:45', market: 'Over/Under 2.5', pick: 'Over 2.5 Goals', odds: 1.44, confidence: 80 },
  { id: 'sel-11', matchId: 'ucl-atm-psv', league: 'Champions League', homeTeam: 'Atletico Madrid', awayTeam: 'PSV', kickoff: 'Tue, 20:00', market: '1X2', pick: 'Home Win', odds: 1.58, confidence: 75 },
  { id: 'sel-12', matchId: 'npfl-eny-ran', league: 'NPFL (Nigeria)', homeTeam: 'Enyimba', awayTeam: 'Rangers Int.', kickoff: 'Today, 15:00', market: 'Double Chance', pick: '1X', odds: 1.24, confidence: 84 },
  { id: 'sel-13', matchId: 'npfl-rem-riv', league: 'NPFL (Nigeria)', homeTeam: 'Remo Stars', awayTeam: 'Rivers United', kickoff: 'Tomorrow, 16:00', market: 'Under/Over 2.5', pick: 'Under 2.5 Goals', odds: 1.52, confidence: 73 },
  { id: 'sel-14', matchId: 'gpl-kot-hea', league: 'GPL (Ghana)', homeTeam: 'Asante Kotoko', awayTeam: 'Hearts of Oak', kickoff: 'Tomorrow, 15:30', market: 'Double Chance', pick: '1X', odds: 1.31, confidence: 76 },
  { id: 'sel-15', matchId: 'kpl-gor-afc', league: 'KPL (Kenya)', homeTeam: 'Gor Mahia', awayTeam: 'AFC Leopards', kickoff: 'Today, 14:00', market: '1X2', pick: 'Home Win', odds: 1.71, confidence: 72 },
  { id: 'sel-16', matchId: 'epl-mun-avl', league: 'Premier League', homeTeam: 'Man United', awayTeam: 'Aston Villa', kickoff: 'Tomorrow, 16:30', market: 'Bookings', pick: 'Over 4.5 Cards', odds: 1.85, confidence: 66 },
  { id: 'sel-17', matchId: 'lal-vil-bet', league: 'La Liga', homeTeam: 'Villarreal', awayTeam: 'Real Betis', kickoff: 'Today, 18:00', market: 'BTTS', pick: 'Yes', odds: 1.69, confidence: 72 },
  { id: 'sel-18', matchId: 'ser-juv-laz', league: 'Serie A', homeTeam: 'Juventus', awayTeam: 'Lazio', kickoff: 'Tomorrow, 20:00', market: '1X2', pick: 'Home Win', odds: 1.84, confidence: 68 },
  { id: 'sel-19', matchId: 'epl-bri-whu', league: 'Premier League', homeTeam: 'Brighton', awayTeam: 'West Ham', kickoff: 'Today, 15:00', market: 'Player Shots', pick: 'Mitoma 1+ SoT', odds: 1.55, confidence: 71 },
  { id: 'sel-20', matchId: 'bun-stu-fra', league: 'Bundesliga', homeTeam: 'Stuttgart', awayTeam: 'Eintracht Frankfurt', kickoff: 'Today, 15:30', market: 'Over/Under 2.5', pick: 'Over 2.5 Goals', odds: 1.59, confidence: 74 },
];

export const OCR_SAMPLE_SELECTIONS: Selection[] = [
  { id: 'ocr-1', matchId: 'epl-mci-ars', league: 'Premier League', homeTeam: 'Man City', awayTeam: 'Arsenal', kickoff: '16:30 (Aug 18)', market: '1X2', pick: 'Man City to Win', odds: 1.75, confidence: 76 },
  { id: 'ocr-2', matchId: 'lal-rma-atm', league: 'La Liga', homeTeam: 'Real Madrid', awayTeam: 'Atletico Madrid', kickoff: '20:00 (Aug 18)', market: '1X2', pick: 'Real Madrid to Win', odds: 1.90, confidence: 72 },
  { id: 'ocr-3', matchId: 'bun-bay-bvb', league: 'Bundesliga', homeTeam: 'Bayern Munich', awayTeam: 'Dortmund', kickoff: '18:30 (Aug 18)', market: '1X2', pick: 'Bayern to Win', odds: 1.65, confidence: 79 },
  { id: 'ocr-4', matchId: 'ser-int-juv', league: 'Serie A', homeTeam: 'Inter Milan', awayTeam: 'Juventus', kickoff: '19:45 (Aug 18)', market: '1X2', pick: 'Draw', odds: 3.40, confidence: 58 },
];

function buildSlip(code: string, bookmakerId: string, indices: number[], label?: string): BookingSlip {
  const selections = indices.map((i) => MATCH_POOL[i % MATCH_POOL.length]);
  return {
    code,
    bookmakerId,
    createdAt: new Date().toISOString(),
    selections,
    totalOdds: calculateTotalOdds(selections),
    label,
  };
}

export const PRELOADED_SLIPS: Record<string, BookingSlip> = {
  '58CFLYL': buildSlip('58CFLYL', 'bet9ja', [0, 1, 2, 3, 6, 8, 11, 15], 'Weekend EPL & European Acca'),
  '8EDK2': buildSlip('8EDK2', '1xbet', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19], '20-Leg Mega Slip'),
  'QGF38Q': buildSlip('QGF38Q', 'sportybet', [0, 1, 3, 5, 7, 9, 10, 11], 'Converted Popular Slip'),
  'BT9X4': buildSlip('BT9X4', 'bet9ja', [0, 1, 4, 5, 9, 12], 'Sunday Mixed Value'),
  'MS720K': buildSlip('MS720K', 'msport', [0, 2, 3, 7, 10, 14], 'Afternoon Banker 6-Fold'),
  'BK419P': buildSlip('BK419P', 'betking', [1, 3, 5, 8, 11, 13], 'African + Euro Combo'),
  '22B88R': buildSlip('22B88R', '22bet', [2, 4, 6, 9, 16, 17], 'Goals & BTTS Special'),
  'PR110V': buildSlip('PR110V', 'paripesa', [0, 3, 5, 11, 12, 14], 'Low-Risk Double Chance'),
  'OCR864': {
    code: 'OCR864',
    bookmakerId: 'sportybet',
    createdAt: new Date().toISOString(),
    selections: OCR_SAMPLE_SELECTIONS,
    totalOdds: calculateTotalOdds(OCR_SAMPLE_SELECTIONS),
    label: 'OCR Extracted Multi Bet Slip',
  },
};

export function resolveBookingSlip(rawCode: string, bookmakerId: string): BookingSlip {
  const code = rawCode.trim().toUpperCase();
  if (PRELOADED_SLIPS[code]) {
    return {
      ...PRELOADED_SLIPS[code],
      bookmakerId: bookmakerId || PRELOADED_SLIPS[code].bookmakerId,
    };
  }
  // Generate a realistic deterministic slip for any arbitrary user-entered booking code
  const h = hashString(`${code}:${bookmakerId}`);
  const count = 4 + (h % 5); // 4..8 legs
  const indices: number[] = [];
  for (let i = 0; i < count; i++) {
    const pickIdx = hashString(`${code}:pick:${i}`) % MATCH_POOL.length;
    if (!indices.includes(pickIdx)) {
      indices.push(pickIdx);
    }
  }
  const selections = indices.map((idx) => MATCH_POOL[idx]);
  return {
    code,
    bookmakerId,
    createdAt: new Date().toISOString(),
    selections,
    totalOdds: calculateTotalOdds(selections),
    label: `${BOOKMAKER_MAP[bookmakerId]?.name ?? 'Custom'} Loaded Slip`,
  };
}

export const INITIAL_LIVE_FEED: LiveConversionEntry[] = [
  { id: 'lf-1', sourceBookmakerId: '1xbet', sourceCode: '8EDK2', targetBookmakerId: 'sportybet', targetCode: 'QGF38Q', selectionsCount: 20, secondsAgo: 4 },
  { id: 'lf-2', sourceBookmakerId: 'bet9ja', sourceCode: '58CFLYL', targetBookmakerId: 'msport', targetCode: 'MS720K', selectionsCount: 8, secondsAgo: 12 },
  { id: 'lf-3', sourceBookmakerId: 'sportybet', sourceCode: 'K9R4M2', targetBookmakerId: 'betking', targetCode: 'BK419P', selectionsCount: 6, secondsAgo: 21 },
  { id: 'lf-4', sourceBookmakerId: 'stake', sourceCode: 'ST88492A', targetBookmakerId: '1xbet', targetCode: 'X9P2K', selectionsCount: 5, secondsAgo: 35 },
  { id: 'lf-5', sourceBookmakerId: 'gokabet', sourceCode: 'GK219M', targetBookmakerId: 'bet9ja', targetCode: 'Z7T4P9M', selectionsCount: 11, secondsAgo: 48 },
  { id: 'lf-6', sourceBookmakerId: 'betwinner', sourceCode: 'BW41C', targetBookmakerId: 'footballcom', targetCode: 'FC92PL', selectionsCount: 7, secondsAgo: 63 },
  { id: 'lf-7', sourceBookmakerId: '22bet', sourceCode: '22B88R', targetBookmakerId: 'betpawa', targetCode: 'BP6182L', selectionsCount: 6, secondsAgo: 84 },
  { id: 'lf-8', sourceBookmakerId: 'msport', sourceCode: 'MS402J', targetBookmakerId: 'betano', targetCode: 'BN7710Q', selectionsCount: 9, secondsAgo: 109 },
];

export const SAFE_BET_TIERS: SafeBetTier[] = [
  {
    id: 'safe-2',
    title: 'Safe 2 Odds',
    targetOddsLabel: '2.00+ Odds',
    minConfidence: 72,
    requiredPlan: 'Free',
    accentHex: '#06B6D4',
    tagColorClass: 'text-cyan-400',
    borderTintClass: 'border-cyan-500/30',
    surfaceTintClass: 'from-cyan-500/10 to-transparent',
    bookingCode: 'SF2X91',
    bookmakerId: 'sportybet',
    winStreak: '9 of last 11 won',
    selections: [
      { ...MATCH_POOL[11], odds: 1.24, confidence: 84 },
      { ...MATCH_POOL[5], odds: 1.29, confidence: 83 },
      { ...MATCH_POOL[3], odds: 1.38, confidence: 85 },
    ],
    totalOdds: calculateTotalOdds([MATCH_POOL[11], MATCH_POOL[5], MATCH_POOL[3]]),
  },
  {
    id: 'safe-5',
    title: 'Safe 5 Odds',
    targetOddsLabel: '5.00+ Odds',
    minConfidence: 70,
    requiredPlan: 'Free',
    accentHex: '#14B8A6',
    tagColorClass: 'text-teal-400',
    borderTintClass: 'border-teal-500/30',
    surfaceTintClass: 'from-teal-500/10 to-transparent',
    bookingCode: 'SF5M42',
    bookmakerId: 'bet9ja',
    winStreak: '7 of last 10 won',
    selections: [
      MATCH_POOL[0],
      MATCH_POOL[1],
      MATCH_POOL[3],
      MATCH_POOL[7],
    ],
    totalOdds: calculateTotalOdds([MATCH_POOL[0], MATCH_POOL[1], MATCH_POOL[3], MATCH_POOL[7]]),
  },
  {
    id: 'safe-10',
    title: 'Safe 10 Odds',
    targetOddsLabel: '10.00+ Odds',
    minConfidence: 68,
    requiredPlan: 'Weekly',
    accentHex: '#38BDF8',
    tagColorClass: 'text-sky-400',
    borderTintClass: 'border-sky-500/30',
    surfaceTintClass: 'from-sky-500/10 to-transparent',
    bookingCode: 'SF10K8',
    bookmakerId: 'msport',
    winStreak: '5 of last 9 won',
    selections: [
      MATCH_POOL[0],
      MATCH_POOL[2],
      MATCH_POOL[3],
      MATCH_POOL[9],
      MATCH_POOL[10],
      MATCH_POOL[11],
    ],
    totalOdds: calculateTotalOdds([MATCH_POOL[0], MATCH_POOL[2], MATCH_POOL[3], MATCH_POOL[9], MATCH_POOL[10], MATCH_POOL[11]]),
  },
  {
    id: 'safe-20',
    title: 'Safe 20 Odds',
    targetOddsLabel: '20.00+ Odds',
    minConfidence: 66,
    requiredPlan: 'Weekly',
    accentHex: '#F59E0B',
    tagColorClass: 'text-amber-400',
    borderTintClass: 'border-amber-500/30',
    surfaceTintClass: 'from-amber-500/10 to-transparent',
    bookingCode: 'SF20B4',
    bookmakerId: '1xbet',
    winStreak: '4 of last 10 won',
    selections: [
      MATCH_POOL[0],
      MATCH_POOL[1],
      MATCH_POOL[2],
      MATCH_POOL[4],
      MATCH_POOL[7],
      MATCH_POOL[14],
    ],
    totalOdds: calculateTotalOdds([MATCH_POOL[0], MATCH_POOL[1], MATCH_POOL[2], MATCH_POOL[4], MATCH_POOL[7], MATCH_POOL[14]]),
  },
  {
    id: 'safe-50',
    title: 'Safe 50 Odds',
    targetOddsLabel: '50.00+ Odds',
    minConfidence: 64,
    requiredPlan: 'Pro',
    accentHex: '#F97316',
    tagColorClass: 'text-orange-400',
    borderTintClass: 'border-orange-500/30',
    surfaceTintClass: 'from-orange-500/10 to-transparent',
    bookingCode: 'SF50P7',
    bookmakerId: 'betking',
    winStreak: '2 of last 8 won',
    selections: [
      MATCH_POOL[0],
      MATCH_POOL[2],
      MATCH_POOL[4],
      MATCH_POOL[7],
      MATCH_POOL[10],
      MATCH_POOL[14],
      MATCH_POOL[17],
      MATCH_POOL[19],
    ],
    totalOdds: calculateTotalOdds([MATCH_POOL[0], MATCH_POOL[2], MATCH_POOL[4], MATCH_POOL[7], MATCH_POOL[10], MATCH_POOL[14], MATCH_POOL[17], MATCH_POOL[19]]),
  },
  {
    id: 'safe-100',
    title: 'Safe 100+ Odds',
    targetOddsLabel: '100.00+ Odds',
    minConfidence: 62,
    requiredPlan: 'Pro',
    accentHex: '#F43F5E',
    tagColorClass: 'text-rose-400',
    borderTintClass: 'border-rose-500/30',
    surfaceTintClass: 'from-rose-500/10 to-transparent',
    bookingCode: 'SF100Q',
    bookmakerId: '22bet',
    winStreak: 'High-upside weekend roll',
    selections: [
      MATCH_POOL[0],
      MATCH_POOL[1],
      MATCH_POOL[2],
      MATCH_POOL[4],
      MATCH_POOL[6],
      MATCH_POOL[8],
      MATCH_POOL[10],
      MATCH_POOL[16],
      MATCH_POOL[17],
      MATCH_POOL[19],
    ],
    totalOdds: calculateTotalOdds([MATCH_POOL[0], MATCH_POOL[1], MATCH_POOL[2], MATCH_POOL[4], MATCH_POOL[6], MATCH_POOL[8], MATCH_POOL[10], MATCH_POOL[16], MATCH_POOL[17], MATCH_POOL[19]]),
  },
];

export const PREDICTIONS_DATA: PredictionItem[] = [
  { id: 'pr-1', matchId: 'epl-ars-che', league: 'Premier League', region: 'England', homeTeam: 'Arsenal', awayTeam: 'Chelsea', kickoff: 'Today, 16:30', market: '1X2', pick: 'Home Win', odds: 1.62, confidence: 78, xGHome: 2.18, xGAway: 0.94, homeForm: ['W', 'W', 'D', 'W', 'W'], awayForm: ['L', 'W', 'D', 'L', 'W'], rationale: 'Arsenal average 2.3 xG at home this season and allow under 0.9 xGA across their last six league games.' },
  { id: 'pr-2', matchId: 'epl-mci-tot', league: 'Premier League', region: 'England', homeTeam: 'Man City', awayTeam: 'Tottenham', kickoff: 'Today, 19:00', market: 'Over/Under 2.5', pick: 'Over 2.5 Goals', odds: 1.48, confidence: 81, xGHome: 2.41, xGAway: 1.35, homeForm: ['W', 'W', 'W', 'D', 'W'], awayForm: ['W', 'L', 'W', 'W', 'D'], rationale: 'Seven of the last eight meetings produced at least three goals with high defensive line transitions.' },
  { id: 'pr-3', matchId: 'lal-rma-sev', league: 'La Liga', region: 'Spain', homeTeam: 'Real Madrid', awayTeam: 'Sevilla', kickoff: 'Today, 21:00', market: '1X2', pick: 'Home Win', odds: 1.38, confidence: 85, xGHome: 2.34, xGAway: 0.72, homeForm: ['W', 'W', 'W', 'W', 'D'], awayForm: ['L', 'D', 'L', 'W', 'L'], rationale: 'Strong Bernabéu home record paired with Sevilla missing two starting center backs.' },
  { id: 'pr-4', matchId: 'ser-int-mil', league: 'Serie A', region: 'Italy', homeTeam: 'Inter Milan', awayTeam: 'AC Milan', kickoff: 'Tomorrow, 19:45', market: 'Double Chance', pick: '1X', odds: 1.29, confidence: 83, xGHome: 1.86, xGAway: 1.05, homeForm: ['W', 'W', 'D', 'W', 'W'], awayForm: ['W', 'D', 'L', 'W', 'D'], rationale: 'Inter control midfield possession at 58% and have kept clean sheets in 4 of their last 6 home fixtures.' },
  { id: 'pr-5', matchId: 'bun-bay-b04', league: 'Bundesliga', region: 'Germany', homeTeam: 'Bayern Munich', awayTeam: 'Bayer Leverkusen', kickoff: 'Today, 17:30', market: 'BTTS', pick: 'Yes', odds: 1.56, confidence: 77, xGHome: 2.12, xGAway: 1.58, homeForm: ['W', 'W', 'D', 'W', 'L'], awayForm: ['W', 'W', 'W', 'D', 'W'], rationale: 'Both sides rank top-2 in open-play shot creation across the Bundesliga.' },
  { id: 'pr-6', matchId: 'npfl-eny-ran', league: 'NPFL', region: 'Nigeria', homeTeam: 'Enyimba', awayTeam: 'Rangers Int.', kickoff: 'Today, 15:00', market: 'Double Chance', pick: '1X', odds: 1.24, confidence: 84, xGHome: 1.62, xGAway: 0.74, homeForm: ['W', 'D', 'W', 'W', 'W'], awayForm: ['D', 'W', 'L', 'D', 'W'], rationale: 'Enyimba are unbeaten in 13 consecutive home NPFL matches in Aba.' },
  { id: 'pr-7', matchId: 'gpl-kot-hea', league: 'GPL', region: 'Ghana', homeTeam: 'Asante Kotoko', awayTeam: 'Hearts of Oak', kickoff: 'Tomorrow, 15:30', market: 'Double Chance', pick: '1X', odds: 1.31, confidence: 76, xGHome: 1.48, xGAway: 0.89, homeForm: ['W', 'W', 'D', 'W', 'D'], awayForm: ['D', 'L', 'W', 'D', 'L'], rationale: 'Super Clash trends heavily low-scoring with home protection offering strong implied value.' },
  { id: 'pr-8', matchId: 'kpl-gor-afc', league: 'KPL', region: 'Kenya', homeTeam: 'Gor Mahia', awayTeam: 'AFC Leopards', kickoff: 'Today, 14:00', market: '1X2', pick: 'Home Win', odds: 1.71, confidence: 72, xGHome: 1.75, xGAway: 0.79, homeForm: ['W', 'W', 'W', 'D', 'W'], awayForm: ['L', 'D', 'W', 'L', 'D'], rationale: 'Gor Mahia lead the Mashemeji Derby metrics in both shots on target and set-piece conversion.' },
  { id: 'pr-9', matchId: 'ucl-atm-psv', league: 'Champions League', region: 'Europe', homeTeam: 'Atletico Madrid', awayTeam: 'PSV', kickoff: 'Tue, 20:00', market: '1X2', pick: 'Home Win', odds: 1.58, confidence: 75, xGHome: 1.94, xGAway: 0.88, homeForm: ['W', 'W', 'W', 'L', 'W'], awayForm: ['W', 'D', 'W', 'L', 'W'], rationale: 'Atletico have won 11 of their last 14 Champions League nights at the Metropolitano.' },
];

export const ARB_OPPORTUNITIES: ArbOpportunity[] = [
  {
    id: 'arb-1',
    match: 'Arsenal vs Chelsea',
    league: 'Premier League',
    kickoff: 'Today, 16:30',
    market: 'Over / Under 2.5 Goals',
    legA: { outcome: 'Over 2.5 Goals', bookmakerId: '1xbet', odds: 2.16 },
    legB: { outcome: 'Under 2.5 Goals', bookmakerId: 'bet9ja', odds: 1.98 },
    updatedLabel: '18s ago',
  },
  {
    id: 'arb-2',
    match: 'Liverpool vs Newcastle',
    league: 'Premier League',
    kickoff: 'Today, 20:00',
    market: 'Both Teams To Score',
    legA: { outcome: 'BTTS — Yes', bookmakerId: 'sportybet', odds: 1.95 },
    legB: { outcome: 'BTTS — No', bookmakerId: 'betwinner', odds: 2.18 },
    updatedLabel: '42s ago',
  },
  {
    id: 'arb-3',
    match: 'Inter Milan vs AC Milan',
    league: 'Serie A',
    kickoff: 'Tomorrow, 19:45',
    market: 'Draw No Bet',
    legA: { outcome: 'Inter (DNB)', bookmakerId: '22bet', odds: 1.66 },
    legB: { outcome: 'Milan (DNB)', bookmakerId: 'msport', odds: 2.75 },
    updatedLabel: '1m ago',
  },
  {
    id: 'arb-4',
    match: 'Enyimba vs Rangers Int.',
    league: 'NPFL',
    kickoff: 'Today, 15:00',
    market: 'Over / Under 1.5 Goals',
    legA: { outcome: 'Over 1.5 Goals', bookmakerId: 'betking', odds: 2.10 },
    legB: { outcome: 'Under 1.5 Goals', bookmakerId: 'paripesa', odds: 2.04 },
    updatedLabel: '2m ago',
  },
];

export const INITIAL_BANKROLL_ENTRIES: BankrollEntry[] = [
  { id: 'br-1', date: '2026-12-12', title: 'Safe 2 Odds — Friday', bookmakerId: 'sportybet', odds: 2.14, stake: 10000, status: 'won', notes: 'EPL & Ligue 1 double' },
  { id: 'br-2', date: '2026-12-14', title: 'Weekend Value 4-Fold', bookmakerId: 'bet9ja', odds: 4.25, stake: 5000, status: 'lost', notes: 'Missed late equalizer in Serie A' },
  { id: 'br-3', date: '2026-12-15', title: 'EPL Over 2.5 Singles', bookmakerId: '1xbet', odds: 1.88, stake: 15000, status: 'won', notes: 'High xG matchup' },
  { id: 'br-4', date: '2026-12-17', title: 'NPFL Home Banker', bookmakerId: 'betking', odds: 1.72, stake: 12000, status: 'won', notes: 'Enyimba 2-0' },
  { id: 'br-5', date: '2026-12-19', title: 'UCL Midweek Acca', bookmakerId: 'msport', odds: 3.12, stake: 8000, status: 'won', notes: 'Converted from 1xBet 8EDK2' },
  { id: 'br-6', date: '2026-12-20', title: 'Sunday Safe 5 Odds', bookmakerId: 'sportybet', odds: 5.10, stake: 5000, status: 'pending', notes: 'Awaiting late kickoffs' },
];

export const INITIAL_OPTIMISER_CODE = generateDeterministicCode('opt-default', 6);
