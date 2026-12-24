import type {
  DailyLivescoreResponse,
  LivescoreBookmakerOddsRow,
  LivescoreEvent,
  LivescoreFixtureDetail,
  LivescoreH2HMatch,
  LivescoreLineupPlayer,
  LivescoreMatchEvent,
  LivescoreStandingRow,
  LivescoreStatItem,
  LivescoreStatus,
} from '../types.ts';
import {
  buildAvailableDates,
  buildLeagueSummaries,
  computeStatusCounts,
  getLeaguePriority,
  resolveIsoDate,
} from './sportmonks.ts';

interface FixtureSeed {
  id: string;
  fixtureId: number;
  leagueId: number;
  seasonId: number;
  league: string;
  country: string;
  round: string;
  venue: string;
  referee: string;
  dateOffset: -1 | 0 | 1;
  kickoff: string;
  homeTeamId: number;
  awayTeamId: number;
  homeTeam: string;
  awayTeam: string;
  homeShort: string;
  awayShort: string;
  homeScore: number | null;
  awayScore: number | null;
  htHome: number | null;
  htAway: number | null;
  homeRedCards?: number;
  awayRedCards?: number;
  minute: number | null;
  extraMinute?: number | null;
  status: LivescoreStatus;
  odds: {
    home: number;
    draw: number;
    away: number;
    over25: number;
    under25: number;
    bttsYes: number;
    bttsNo: number;
  };
  homeFormation: string;
  awayFormation: string;
  homeCoach: string;
  awayCoach: string;
  events: LivescoreMatchEvent[];
}

const DAILY_FIXTURE_SEEDS: FixtureSeed[] = [
  // ======================== YESTERDAY (-1) ========================
  {
    id: 'ls-y-1', fixtureId: 19401001, leagueId: 8, seasonId: 23614,
    league: 'Premier League', country: 'England', round: 'Round 18', venue: 'Old Trafford', referee: 'M. Oliver',
    dateOffset: -1, kickoff: '20:00', homeTeamId: 14, awayTeamId: 13, homeTeam: 'Manchester United', awayTeam: 'Everton',
    homeShort: 'MUN', awayShort: 'EVE', homeScore: 2, awayScore: 1, htHome: 1, htAway: 1, minute: null, status: 'FT',
    odds: { home: 1.72, draw: 3.75, away: 4.90, over25: 1.84, under25: 1.98, bttsYes: 1.76, bttsNo: 2.04 },
    homeFormation: '3-4-2-1', awayFormation: '4-2-3-1', homeCoach: 'R. Amorim', awayCoach: 'S. Dyche',
    events: [
      { minute: 18, team: 'home', type: 'GOAL', player: 'B. Fernandes', relatedPlayer: 'A. Diallo' },
      { minute: 36, team: 'away', type: 'GOAL', player: 'D. Calvert-Lewin', relatedPlayer: 'D. McNeil' },
      { minute: 59, team: 'home', type: 'YELLOW', player: 'K. Mainoo' },
      { minute: 68, team: 'home', type: 'SUBSTITUTION', player: 'A. Garnacho', relatedPlayer: 'M. Rashford' },
      { minute: 74, team: 'home', type: 'GOAL', player: 'A. Garnacho', relatedPlayer: 'B. Fernandes' },
    ],
  },
  {
    id: 'ls-y-2', fixtureId: 19401002, leagueId: 564, seasonId: 23621,
    league: 'La Liga', country: 'Spain', round: 'Round 18', venue: 'Civitas Metropolitano', referee: 'J. Manzano',
    dateOffset: -1, kickoff: '21:00', homeTeamId: 7980, awayTeamId: 214, homeTeam: 'Atletico Madrid', awayTeam: 'Valencia',
    homeShort: 'ATM', awayShort: 'VAL', homeScore: 3, awayScore: 0, htHome: 2, htAway: 0, minute: null, status: 'FT',
    odds: { home: 1.48, draw: 4.20, away: 6.80, over25: 1.88, under25: 1.94, bttsYes: 2.08, bttsNo: 1.72 },
    homeFormation: '4-4-2', awayFormation: '4-2-3-1', homeCoach: 'D. Simeone', awayCoach: 'R. Baraja',
    events: [
      { minute: 14, team: 'home', type: 'GOAL', player: 'A. Griezmann', relatedPlayer: 'S. Lino' },
      { minute: 41, team: 'home', type: 'PENALTY', player: 'J. Alvarez' },
      { minute: 68, team: 'away', type: 'YELLOW', player: 'J. Gaya' },
      { minute: 83, team: 'home', type: 'GOAL', player: 'R. De Paul' },
    ],
  },
  {
    id: 'ls-y-3', fixtureId: 19401003, leagueId: 384, seasonId: 23746,
    league: 'Serie A', country: 'Italy', round: 'Round 17', venue: 'Allianz Stadium', referee: 'D. Orsato',
    dateOffset: -1, kickoff: '19:45', homeTeamId: 625, awayTeamId: 109, homeTeam: 'Juventus', awayTeam: 'Fiorentina',
    homeShort: 'JUV', awayShort: 'FIO', homeScore: 1, awayScore: 1, htHome: 1, htAway: 0, minute: null, status: 'FT',
    odds: { home: 1.84, draw: 3.45, away: 4.40, over25: 2.06, under25: 1.76, bttsYes: 1.88, bttsNo: 1.90 },
    homeFormation: '4-2-3-1', awayFormation: '4-2-3-1', homeCoach: 'T. Motta', awayCoach: 'R. Palladino',
    events: [
      { minute: 27, team: 'home', type: 'GOAL', player: 'D. Vlahovic' },
      { minute: 79, team: 'away', type: 'GOAL', player: 'M. Kean' },
    ],
  },
  {
    id: 'ls-y-4', fixtureId: 19401004, leagueId: 82, seasonId: 23744,
    league: 'Bundesliga', country: 'Germany', round: 'Round 16', venue: 'Signal Iduna Park', referee: 'F. Zwayer',
    dateOffset: -1, kickoff: '19:30', homeTeamId: 68, awayTeamId: 510, homeTeam: 'Borussia Dortmund', awayTeam: 'Wolfsburg',
    homeShort: 'BVB', awayShort: 'WOB', homeScore: 3, awayScore: 2, htHome: 2, htAway: 1, minute: null, status: 'FT',
    odds: { home: 1.56, draw: 4.35, away: 5.40, over25: 1.62, under25: 2.28, bttsYes: 1.65, bttsNo: 2.18 },
    homeFormation: '4-2-3-1', awayFormation: '4-3-3', homeCoach: 'N. Sahin', awayCoach: 'R. Hasenhuttl',
    events: [
      { minute: 12, team: 'home', type: 'GOAL', player: 'S. Guirassy' },
      { minute: 29, team: 'away', type: 'GOAL', player: 'J. Wind' },
      { minute: 44, team: 'home', type: 'GOAL', player: 'J. Brandt' },
      { minute: 66, team: 'away', type: 'GOAL', player: 'M. Amoura' },
      { minute: 88, team: 'home', type: 'GOAL', player: 'K. Adeyemi' },
    ],
  },
  {
    id: 'ls-y-5', fixtureId: 19401005, leagueId: 72, seasonId: 23628,
    league: 'Eredivisie', country: 'Netherlands', round: 'Round 17', venue: 'Philips Stadion', referee: 'D. Makkelie',
    dateOffset: -1, kickoff: '18:45', homeTeamId: 682, awayTeamId: 629, homeTeam: 'PSV Eindhoven', awayTeam: 'Feyenoord',
    homeShort: 'PSV', awayShort: 'FEY', homeScore: 2, awayScore: 2, htHome: 1, htAway: 1, minute: null, status: 'FT',
    odds: { home: 1.68, draw: 4.05, away: 4.60, over25: 1.58, under25: 2.34, bttsYes: 1.55, bttsNo: 2.40 },
    homeFormation: '4-3-3', awayFormation: '4-2-3-1', homeCoach: 'P. Bosz', awayCoach: 'B. Priske',
    events: [
      { minute: 15, team: 'home', type: 'GOAL', player: 'L. de Jong' },
      { minute: 39, team: 'away', type: 'GOAL', player: 'S. Gimenez' },
      { minute: 54, team: 'home', type: 'GOAL', player: 'M. Tillman' },
      { minute: 81, team: 'away', type: 'GOAL', player: 'I. Paixao' },
    ],
  },
  {
    id: 'ls-y-6', fixtureId: 19401006, leagueId: 980, seasonId: 24101,
    league: 'NPFL (Nigeria)', country: 'Nigeria', round: 'Matchday 19', venue: 'Remo Stars Stadium', referee: 'A. Quadri',
    dateOffset: -1, kickoff: '16:00', homeTeamId: 9101, awayTeamId: 9102, homeTeam: 'Remo Stars', awayTeam: 'Bendel Insurance',
    homeShort: 'REM', awayShort: 'BEN', homeScore: 1, awayScore: 0, htHome: 0, htAway: 0, minute: null, status: 'FT',
    odds: { home: 1.62, draw: 3.30, away: 5.50, over25: 2.38, under25: 1.56, bttsYes: 2.25, bttsNo: 1.60 },
    homeFormation: '4-3-3', awayFormation: '4-4-2', homeCoach: 'D. Ogunmodede', awayCoach: 'M. Odigie',
    events: [
      { minute: 63, team: 'home', type: 'GOAL', player: 'S. Ismail' },
    ],
  },
  {
    id: 'ls-y-7', fixtureId: 19401007, leagueId: 2, seasonId: 23619,
    league: 'UEFA Champions League', country: 'Europe', round: 'League Phase · MD 6', venue: 'Allianz Arena', referee: 'C. Turpin',
    dateOffset: -1, kickoff: '20:00', homeTeamId: 503, awayTeamId: 591, homeTeam: 'Bayern Munich', awayTeam: 'PSG',
    homeShort: 'BAY', awayShort: 'PSG', homeScore: 1, awayScore: 0, htHome: 1, htAway: 0, awayRedCards: 1, minute: null, status: 'FT',
    odds: { home: 1.66, draw: 4.10, away: 4.75, over25: 1.60, under25: 2.32, bttsYes: 1.62, bttsNo: 2.24 },
    homeFormation: '4-2-3-1', awayFormation: '4-3-3', homeCoach: 'V. Kompany', awayCoach: 'L. Enrique',
    events: [
      { minute: 38, team: 'home', type: 'GOAL', player: 'M. Kim' },
      { minute: 56, team: 'away', type: 'YELLOW_RED', player: 'O. Dembele' },
    ],
  },

  // ======================== TODAY (0) ========================
  {
    id: 'ls-t-ucl-1', fixtureId: 19402001, leagueId: 2, seasonId: 23619,
    league: 'UEFA Champions League', country: 'Europe', round: 'League Phase · MD 6', venue: 'Estadi Olimpic Lluis Companys', referee: 'S. Marciniak',
    dateOffset: 0, kickoff: '15:00', homeTeamId: 83, awayTeamId: 40, homeTeam: 'Barcelona', awayTeam: 'Inter Milan',
    homeShort: 'BAR', awayShort: 'INT', homeScore: 2, awayScore: 1, htHome: 1, htAway: 0, minute: 71, status: 'LIVE',
    odds: { home: 1.85, draw: 3.70, away: 4.15, over25: 1.68, under25: 2.18, bttsYes: 1.60, bttsNo: 2.28 },
    homeFormation: '4-3-3', awayFormation: '3-5-2', homeCoach: 'H. Flick', awayCoach: 'S. Inzaghi',
    events: [
      { minute: 21, team: 'home', type: 'GOAL', player: 'R. Lewandowski', relatedPlayer: 'L. Yamal' },
      { minute: 49, team: 'away', type: 'GOAL', player: 'L. Martinez', relatedPlayer: 'N. Barella' },
      { minute: 54, team: 'away', type: 'YELLOW', player: 'H. Calhanoglu' },
      { minute: 66, team: 'home', type: 'GOAL', player: 'Raphinha', relatedPlayer: 'Pedri' },
    ],
  },
  {
    id: 'ls-t-ucl-2', fixtureId: 19402002, leagueId: 2, seasonId: 23619,
    league: 'UEFA Champions League', country: 'Europe', round: 'League Phase · MD 6', venue: 'Anfield', referee: 'D. Massa',
    dateOffset: 0, kickoff: '20:00', homeTeamId: 8, awayTeamId: 3468, homeTeam: 'Liverpool', awayTeam: 'Real Madrid',
    homeShort: 'LIV', awayShort: 'RMA', homeScore: null, awayScore: null, htHome: null, htAway: null, minute: null, status: 'SCHEDULED',
    odds: { home: 1.88, draw: 3.85, away: 3.75, over25: 1.56, under25: 2.40, bttsYes: 1.52, bttsNo: 2.45 },
    homeFormation: '4-2-3-1', awayFormation: '4-3-3', homeCoach: 'A. Slot', awayCoach: 'C. Ancelotti',
    events: [],
  },
  {
    id: 'ls-t-1', fixtureId: 19402003, leagueId: 8, seasonId: 23614,
    league: 'Premier League', country: 'England', round: 'Round 18', venue: 'Emirates Stadium', referee: 'A. Taylor',
    dateOffset: 0, kickoff: '15:00', homeTeamId: 19, awayTeamId: 18, homeTeam: 'Arsenal', awayTeam: 'Chelsea',
    homeShort: 'ARS', awayShort: 'CHE', homeScore: 2, awayScore: 1, htHome: 1, htAway: 1, minute: 67, status: 'LIVE',
    odds: { home: 1.62, draw: 3.90, away: 5.20, over25: 1.72, under25: 2.12, bttsYes: 1.68, bttsNo: 2.16 },
    homeFormation: '4-3-3', awayFormation: '4-2-3-1', homeCoach: 'M. Arteta', awayCoach: 'E. Maresca',
    events: [
      { minute: 19, team: 'home', type: 'GOAL', player: 'B. Saka', relatedPlayer: 'M. Odegaard' },
      { minute: 38, team: 'away', type: 'GOAL', player: 'C. Palmer', relatedPlayer: 'N. Jackson' },
      { minute: 52, team: 'away', type: 'YELLOW', player: 'M. Caicedo' },
      { minute: 61, team: 'home', type: 'GOAL', player: 'K. Havertz', relatedPlayer: 'D. Rice' },
      { minute: 64, team: 'home', type: 'SUBSTITUTION', player: 'L. Trossard', relatedPlayer: 'G. Martinelli' },
    ],
  },
  {
    id: 'ls-t-2', fixtureId: 19402004, leagueId: 8, seasonId: 23614,
    league: 'Premier League', country: 'England', round: 'Round 18', venue: 'Etihad Stadium', referee: 'P. Tierney',
    dateOffset: 0, kickoff: '15:30', homeTeamId: 9, awayTeamId: 6, homeTeam: 'Man City', awayTeam: 'Tottenham',
    homeShort: 'MCI', awayShort: 'TOT', homeScore: 1, awayScore: 1, htHome: 1, htAway: 1, minute: 45, status: 'HT',
    odds: { home: 1.54, draw: 4.40, away: 5.60, over25: 1.48, under25: 2.60, bttsYes: 1.52, bttsNo: 2.48 },
    homeFormation: '4-1-4-1', awayFormation: '4-3-3', homeCoach: 'P. Guardiola', awayCoach: 'A. Postecoglou',
    events: [
      { minute: 11, team: 'home', type: 'GOAL', player: 'E. Haaland', relatedPlayer: 'K. De Bruyne' },
      { minute: 33, team: 'away', type: 'GOAL', player: 'H. Son', relatedPlayer: 'J. Maddison' },
      { minute: 40, team: 'home', type: 'YELLOW', player: 'R. Dias' },
    ],
  },
  {
    id: 'ls-t-3', fixtureId: 19402005, leagueId: 8, seasonId: 23614,
    league: 'Premier League', country: 'England', round: 'Round 18', venue: 'St. James Park', referee: 'C. Pawson',
    dateOffset: 0, kickoff: '20:00', homeTeamId: 20, awayTeamId: 15, homeTeam: 'Newcastle', awayTeam: 'Aston Villa',
    homeShort: 'NEW', awayShort: 'AVL', homeScore: null, awayScore: null, htHome: null, htAway: null, minute: null, status: 'SCHEDULED',
    odds: { home: 2.02, draw: 3.60, away: 3.55, over25: 1.66, under25: 2.20, bttsYes: 1.58, bttsNo: 2.34 },
    homeFormation: '4-3-3', awayFormation: '4-2-3-1', homeCoach: 'E. Howe', awayCoach: 'U. Emery',
    events: [],
  },
  {
    id: 'ls-t-4', fixtureId: 19402006, leagueId: 564, seasonId: 23621,
    league: 'La Liga', country: 'Spain', round: 'Round 18', venue: 'Santiago Bernabeu', referee: 'R. De Burgos',
    dateOffset: 0, kickoff: '15:15', homeTeamId: 3468, awayTeamId: 676, homeTeam: 'Real Madrid', awayTeam: 'Sevilla',
    homeShort: 'RMA', awayShort: 'SEV', homeScore: 2, awayScore: 0, htHome: 1, htAway: 0, awayRedCards: 1, minute: 58, status: 'LIVE',
    odds: { home: 1.38, draw: 4.85, away: 7.40, over25: 1.64, under25: 2.24, bttsYes: 1.94, bttsNo: 1.84 },
    homeFormation: '4-3-3', awayFormation: '4-2-3-1', homeCoach: 'C. Ancelotti', awayCoach: 'G. Pimienta',
    events: [
      { minute: 22, team: 'home', type: 'GOAL', player: 'K. Mbappe', relatedPlayer: 'J. Bellingham' },
      { minute: 41, team: 'away', type: 'RED', player: 'L. Bade' },
      { minute: 49, team: 'home', type: 'GOAL', player: 'Vinicius Jr', relatedPlayer: 'F. Valverde' },
    ],
  },
  {
    id: 'ls-t-5', fixtureId: 19402007, leagueId: 564, seasonId: 23621,
    league: 'La Liga', country: 'Spain', round: 'Round 18', venue: 'Estadio de la Ceramica', referee: 'M. Munuera',
    dateOffset: 0, kickoff: '18:00', homeTeamId: 3477, awayTeamId: 485, homeTeam: 'Villarreal', awayTeam: 'Real Betis',
    homeShort: 'VIL', awayShort: 'BET', homeScore: null, awayScore: null, htHome: null, htAway: null, minute: null, status: 'SCHEDULED',
    odds: { home: 2.04, draw: 3.45, away: 3.60, over25: 1.78, under25: 2.04, bttsYes: 1.66, bttsNo: 2.18 },
    homeFormation: '4-4-2', awayFormation: '4-2-3-1', homeCoach: 'Marcelino', awayCoach: 'M. Pellegrini',
    events: [],
  },
  {
    id: 'ls-t-8', fixtureId: 19402008, leagueId: 384, seasonId: 23746,
    league: 'Serie A', country: 'Italy', round: 'Round 17', venue: 'San Siro', referee: 'M. Mariani',
    dateOffset: 0, kickoff: '19:45', homeTeamId: 2930, awayTeamId: 113, homeTeam: 'AC Milan', awayTeam: 'AS Roma',
    homeShort: 'MIL', awayShort: 'ROM', homeScore: null, awayScore: null, htHome: null, htAway: null, minute: null, status: 'SCHEDULED',
    odds: { home: 1.91, draw: 3.55, away: 3.95, over25: 1.82, under25: 2.00, bttsYes: 1.70, bttsNo: 2.12 },
    homeFormation: '4-2-3-1', awayFormation: '3-4-2-1', homeCoach: 'P. Fonseca', awayCoach: 'C. Ranieri',
    events: [],
  },
  {
    id: 'ls-t-6', fixtureId: 19402009, leagueId: 82, seasonId: 23744,
    league: 'Bundesliga', country: 'Germany', round: 'Round 16', venue: 'Allianz Arena', referee: 'D. Siebert',
    dateOffset: 0, kickoff: '14:30', homeTeamId: 503, awayTeamId: 3321, homeTeam: 'Bayern Munich', awayTeam: 'Bayer Leverkusen',
    homeShort: 'BAY', awayShort: 'B04', homeScore: 3, awayScore: 2, htHome: 2, htAway: 1, minute: null, status: 'FT',
    odds: { home: 1.78, draw: 3.95, away: 4.10, over25: 1.54, under25: 2.42, bttsYes: 1.52, bttsNo: 2.48 },
    homeFormation: '4-2-3-1', awayFormation: '3-4-2-1', homeCoach: 'V. Kompany', awayCoach: 'X. Alonso',
    events: [
      { minute: 9, team: 'home', type: 'GOAL', player: 'H. Kane' },
      { minute: 28, team: 'away', type: 'GOAL', player: 'F. Wirtz' },
      { minute: 43, team: 'home', type: 'GOAL', player: 'J. Musiala' },
      { minute: 64, team: 'away', type: 'GOAL', player: 'V. Boniface' },
      { minute: 81, team: 'home', type: 'GOAL', player: 'M. Olise' },
    ],
  },
  {
    id: 'ls-t-7', fixtureId: 19402010, leagueId: 301, seasonId: 23643,
    league: 'Ligue 1', country: 'France', round: 'Round 16', venue: 'Parc des Princes', referee: 'B. Bastien',
    dateOffset: 0, kickoff: '15:00', homeTeamId: 591, awayTeamId: 79, homeTeam: 'PSG', awayTeam: 'Lyon',
    homeShort: 'PSG', awayShort: 'OL', homeScore: 1, awayScore: 0, htHome: 1, htAway: 0, minute: 72, status: 'LIVE',
    odds: { home: 1.44, draw: 4.70, away: 6.50, over25: 1.56, under25: 2.38, bttsYes: 1.74, bttsNo: 2.08 },
    homeFormation: '4-3-3', awayFormation: '4-3-3', homeCoach: 'L. Enrique', awayCoach: 'P. Sage',
    events: [
      { minute: 31, team: 'home', type: 'GOAL', player: 'O. Dembele', relatedPlayer: 'B. Barcola' },
      { minute: 60, team: 'away', type: 'YELLOW', player: 'A. Lacazette' },
      { minute: 69, team: 'home', type: 'VAR', player: 'Goal Disallowed', detail: 'Offside' },
    ],
  },
  {
    id: 'ls-t-ch-1', fixtureId: 19402011, leagueId: 9, seasonId: 23615,
    league: 'Championship', country: 'England', round: 'Round 23', venue: 'Elland Road', referee: 'T. Robinson',
    dateOffset: 0, kickoff: '15:00', homeTeamId: 71, awayTeamId: 11, homeTeam: 'Leeds United', awayTeam: 'Sunderland',
    homeShort: 'LEE', awayShort: 'SUN', homeScore: 1, awayScore: 1, htHome: 0, htAway: 1, minute: 82, status: 'LIVE',
    odds: { home: 1.74, draw: 3.65, away: 4.60, over25: 1.88, under25: 1.92, bttsYes: 1.82, bttsNo: 1.98 },
    homeFormation: '4-2-3-1', awayFormation: '4-2-3-1', homeCoach: 'D. Farke', awayCoach: 'R. Le Bris',
    events: [
      { minute: 37, team: 'away', type: 'GOAL', player: 'W. Isidor' },
      { minute: 76, team: 'home', type: 'GOAL', player: 'J. Piroe' },
    ],
  },
  {
    id: 'ls-t-por-1', fixtureId: 19402012, leagueId: 462, seasonId: 23780,
    league: 'Primeira Liga', country: 'Portugal', round: 'Round 15', venue: 'Estadio da Luz', referee: 'A. Dias',
    dateOffset: 0, kickoff: '18:45', homeTeamId: 605, awayTeamId: 58, homeTeam: 'Benfica', awayTeam: 'Sporting CP',
    homeShort: 'SLB', awayShort: 'SCP', homeScore: null, awayScore: null, htHome: null, htAway: null, minute: null, status: 'SCHEDULED',
    odds: { home: 2.28, draw: 3.40, away: 3.05, over25: 1.72, under25: 2.12, bttsYes: 1.62, bttsNo: 2.24 },
    homeFormation: '4-3-3', awayFormation: '3-4-3', homeCoach: 'B. Lage', awayCoach: 'J. Pereira',
    events: [],
  },
  {
    id: 'ls-t-9', fixtureId: 19402013, leagueId: 980, seasonId: 24101,
    league: 'NPFL (Nigeria)', country: 'Nigeria', round: 'Matchday 19', venue: 'Enyimba Intl Stadium', referee: 'B. Mohammed',
    dateOffset: 0, kickoff: '15:00', homeTeamId: 9103, awayTeamId: 9104, homeTeam: 'Enyimba', awayTeam: 'Rangers Int.',
    homeShort: 'ENY', awayShort: 'RAN', homeScore: 1, awayScore: 1, htHome: 0, htAway: 1, minute: 64, status: 'LIVE',
    odds: { home: 1.95, draw: 3.10, away: 4.05, over25: 2.28, under25: 1.62, bttsYes: 2.12, bttsNo: 1.68 },
    homeFormation: '4-3-3', awayFormation: '4-4-2', homeCoach: 'Y. Olanrewaju', awayCoach: 'F. Ilechukwu',
    events: [
      { minute: 26, team: 'away', type: 'GOAL', player: 'K. Agu' },
      { minute: 55, team: 'home', type: 'GOAL', player: 'C. Mbaoma' },
    ],
  },
  {
    id: 'ls-t-gpl-1', fixtureId: 19402014, leagueId: 982, seasonId: 24105,
    league: 'GPL (Ghana)', country: 'Ghana', round: 'Week 14', venue: 'Baba Yara Stadium', referee: 'D. Laryea',
    dateOffset: 0, kickoff: '15:30', homeTeamId: 9201, awayTeamId: 9202, homeTeam: 'Asante Kotoko', awayTeam: 'Medeama SC',
    homeShort: 'KOT', awayShort: 'MED', homeScore: 2, awayScore: 0, htHome: 1, htAway: 0, minute: 78, status: 'LIVE',
    odds: { home: 1.84, draw: 3.20, away: 4.45, over25: 2.34, under25: 1.58, bttsYes: 2.20, bttsNo: 1.64 },
    homeFormation: '4-2-3-1', awayFormation: '4-3-3', homeCoach: 'P. Narteh', awayCoach: 'N. Matic',
    events: [
      { minute: 29, team: 'home', type: 'GOAL', player: 'A. Kwame' },
      { minute: 67, team: 'home', type: 'PENALTY', player: 'J. Saaka' },
    ],
  },
  {
    id: 'ls-t-10', fixtureId: 19402015, leagueId: 985, seasonId: 24112,
    league: 'KPL (Kenya)', country: 'Kenya', round: 'Round 15', venue: 'Nyayo National Stadium', referee: 'P. Waweru',
    dateOffset: 0, kickoff: '13:00', homeTeamId: 9301, awayTeamId: 9302, homeTeam: 'Gor Mahia', awayTeam: 'AFC Leopards',
    homeShort: 'GOR', awayShort: 'AFC', homeScore: 2, awayScore: 0, htHome: 1, htAway: 0, minute: null, status: 'FT',
    odds: { home: 1.71, draw: 3.40, away: 4.85, over25: 2.20, under25: 1.66, bttsYes: 2.08, bttsNo: 1.72 },
    homeFormation: '4-3-3', awayFormation: '4-4-2', homeCoach: 'L. Neiva', awayCoach: 'T. Trucha',
    events: [
      { minute: 35, team: 'home', type: 'GOAL', player: 'A. Omija' },
      { minute: 77, team: 'home', type: 'GOAL', player: 'B. Omalla' },
    ],
  },
  {
    id: 'ls-t-postp-1', fixtureId: 19402016, leagueId: 384, seasonId: 23746,
    league: 'Serie A', country: 'Italy', round: 'Round 17', venue: 'Stadio Renato DallAra', referee: 'TBD',
    dateOffset: 0, kickoff: '17:30', homeTeamId: 8513, awayTeamId: 102, homeTeam: 'Bologna', awayTeam: 'Atalanta',
    homeShort: 'BOL', awayShort: 'ATA', homeScore: null, awayScore: null, htHome: null, htAway: null, minute: null, status: 'POSTPONED',
    odds: { home: 3.15, draw: 3.35, away: 2.28, over25: 1.88, under25: 1.92, bttsYes: 1.72, bttsNo: 2.10 },
    homeFormation: '4-2-3-1', awayFormation: '3-4-2-1', homeCoach: 'V. Italiano', awayCoach: 'G. Gasperini',
    events: [],
  },

  // ======================== TOMORROW (+1) ========================
  {
    id: 'ls-tm-1', fixtureId: 19403001, leagueId: 8, seasonId: 23614,
    league: 'Premier League', country: 'England', round: 'Round 19', venue: 'Old Trafford', referee: 'M. Salisbury',
    dateOffset: 1, kickoff: '16:30', homeTeamId: 14, awayTeamId: 15, homeTeam: 'Man United', awayTeam: 'Aston Villa',
    homeShort: 'MUN', awayShort: 'AVL', homeScore: null, awayScore: null, htHome: null, htAway: null, minute: null, status: 'SCHEDULED',
    odds: { home: 2.12, draw: 3.50, away: 3.30, over25: 1.74, under25: 2.08, bttsYes: 1.62, bttsNo: 2.26 },
    homeFormation: '3-4-2-1', awayFormation: '4-2-3-1', homeCoach: 'R. Amorim', awayCoach: 'U. Emery',
    events: [],
  },
  {
    id: 'ls-tm-2', fixtureId: 19403002, leagueId: 564, seasonId: 23621,
    league: 'La Liga', country: 'Spain', round: 'Round 19', venue: 'Estadi Olimpic', referee: 'G. Cuadra',
    dateOffset: 1, kickoff: '18:30', homeTeamId: 83, awayTeamId: 594, homeTeam: 'Barcelona', awayTeam: 'Real Sociedad',
    homeShort: 'BAR', awayShort: 'RSO', homeScore: null, awayScore: null, htHome: null, htAway: null, minute: null, status: 'SCHEDULED',
    odds: { home: 1.41, draw: 4.60, away: 7.20, over25: 1.68, under25: 2.18, bttsYes: 1.94, bttsNo: 1.84 },
    homeFormation: '4-3-3', awayFormation: '4-3-3', homeCoach: 'H. Flick', awayCoach: 'I. Alguacil',
    events: [],
  },
  {
    id: 'ls-tm-3', fixtureId: 19403003, leagueId: 384, seasonId: 23746,
    league: 'Serie A', country: 'Italy', round: 'Round 18', venue: 'Stadio Diego Armando Maradona', referee: 'M. Guida',
    dateOffset: 1, kickoff: '17:00', homeTeamId: 597, awayTeamId: 113, homeTeam: 'Napoli', awayTeam: 'AS Roma',
    homeShort: 'NAP', awayShort: 'ROM', homeScore: null, awayScore: null, htHome: null, htAway: null, minute: null, status: 'SCHEDULED',
    odds: { home: 1.88, draw: 3.50, away: 4.10, over25: 1.86, under25: 1.94, bttsYes: 1.78, bttsNo: 2.02 },
    homeFormation: '4-3-3', awayFormation: '3-4-2-1', homeCoach: 'A. Conte', awayCoach: 'C. Ranieri',
    events: [],
  },
  {
    id: 'ls-tm-4', fixtureId: 19403004, leagueId: 82, seasonId: 23744,
    league: 'Bundesliga', country: 'Germany', round: 'Round 17', venue: 'Signal Iduna Park', referee: 'T. Stieler',
    dateOffset: 1, kickoff: '14:30', homeTeamId: 68, awayTeamId: 277, homeTeam: 'Dortmund', awayTeam: 'RB Leipzig',
    homeShort: 'BVB', awayShort: 'RBL', homeScore: null, awayScore: null, htHome: null, htAway: null, minute: null, status: 'SCHEDULED',
    odds: { home: 2.08, draw: 3.70, away: 3.25, over25: 1.54, under25: 2.44, bttsYes: 1.52, bttsNo: 2.48 },
    homeFormation: '4-2-3-1', awayFormation: '4-4-2', homeCoach: 'N. Sahin', awayCoach: 'M. Rose',
    events: [],
  },
  {
    id: 'ls-tm-5', fixtureId: 19403005, leagueId: 2, seasonId: 23619,
    league: 'UEFA Champions League', country: 'Europe', round: 'League Phase · MD 6', venue: 'Civitas Metropolitano', referee: 'M. Oliver',
    dateOffset: 1, kickoff: '20:00', homeTeamId: 7980, awayTeamId: 682, homeTeam: 'Atletico Madrid', awayTeam: 'PSV',
    homeShort: 'ATM', awayShort: 'PSV', homeScore: null, awayScore: null, htHome: null, htAway: null, minute: null, status: 'SCHEDULED',
    odds: { home: 1.58, draw: 4.05, away: 5.50, over25: 1.72, under25: 2.12, bttsYes: 1.78, bttsNo: 2.02 },
    homeFormation: '4-4-2', awayFormation: '4-3-3', homeCoach: 'D. Simeone', awayCoach: 'P. Bosz',
    events: [],
  },
  {
    id: 'ls-tm-6', fixtureId: 19403006, leagueId: 982, seasonId: 24105,
    league: 'GPL (Ghana)', country: 'Ghana', round: 'Week 15', venue: 'Accra Sports Stadium', referee: 'C. Bulu',
    dateOffset: 1, kickoff: '15:30', homeTeamId: 9201, awayTeamId: 9203, homeTeam: 'Asante Kotoko', awayTeam: 'Hearts of Oak',
    homeShort: 'KOT', awayShort: 'HEA', homeScore: null, awayScore: null, htHome: null, htAway: null, minute: null, status: 'SCHEDULED',
    odds: { home: 1.98, draw: 3.05, away: 3.90, over25: 2.40, under25: 1.54, bttsYes: 2.24, bttsNo: 1.62 },
    homeFormation: '4-2-3-1', awayFormation: '4-3-3', homeCoach: 'P. Narteh', awayCoach: 'A. Ouattara',
    events: [],
  },
  {
    id: 'ls-tm-7', fixtureId: 19403007, leagueId: 980, seasonId: 24101,
    league: 'NPFL (Nigeria)', country: 'Nigeria', round: 'Matchday 20', venue: 'Godswill Akpabio Stadium', referee: 'S. Madaki',
    dateOffset: 1, kickoff: '16:00', homeTeamId: 9105, awayTeamId: 9106, homeTeam: 'Akwa United', awayTeam: 'Rivers United',
    homeShort: 'AKW', awayShort: 'RIV', homeScore: null, awayScore: null, htHome: null, htAway: null, minute: null, status: 'SCHEDULED',
    odds: { home: 2.15, draw: 3.00, away: 3.55, over25: 2.32, under25: 1.58, bttsYes: 2.16, bttsNo: 1.66 },
    homeFormation: '4-3-3', awayFormation: '4-2-3-1', homeCoach: 'B. Aigbogun', awayCoach: 'F. George',
    events: [],
  },
];

export function resolveDateOffset(raw?: string | null): -1 | 0 | 1 {
  const norm = (raw || 'today').trim().toLowerCase();
  if (norm === 'yesterday' || norm === '-1') return -1;
  if (norm === 'tomorrow' || norm === '1' || norm === '+1') return 1;
  if (/^\d{4}-\d{2}-\d{2}$/.test(norm)) {
    const todayIso = new Date().toISOString().slice(0, 10);
    if (norm < todayIso) return -1;
    if (norm > todayIso) return 1;
  }
  return 0;
}

export function formatDateMeta(offset: -1 | 0 | 1, baseNow: Date = new Date()): {
  dateIso: string;
  dateLabel: string;
  displayDate: string;
} {
  const target = new Date(Date.UTC(baseNow.getUTCFullYear(), baseNow.getUTCMonth(), baseNow.getUTCDate() + offset));
  const dateIso = target.toISOString().slice(0, 10);
  const displayDate = target.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const dateLabel = offset === -1 ? 'Yesterday' : offset === 1 ? 'Tomorrow' : 'Today';
  return { dateIso, dateLabel, displayDate };
}

export function buildDailyLivescores(
  dateOffsetOrIso: -1 | 0 | 1 | string,
  tickSeq = 0,
  baseNow: Date = new Date()
): DailyLivescoreResponse {
  const todayIso = new Date(Date.UTC(baseNow.getUTCFullYear(), baseNow.getUTCMonth(), baseNow.getUTCDate())).toISOString().slice(0, 10);
  const dateIso =
    typeof dateOffsetOrIso === 'string'
      ? resolveIsoDate(dateOffsetOrIso, baseNow)
      : formatDateMeta(dateOffsetOrIso, baseNow).dateIso;

  const dateOffset: -1 | 0 | 1 =
    typeof dateOffsetOrIso === 'number'
      ? dateOffsetOrIso
      : dateIso < todayIso
      ? -1
      : dateIso > todayIso
      ? 1
      : 0;

  const displayDate = new Date(`${dateIso}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const dateLabel = dateIso === todayIso ? 'Today' : dateOffset === -1 ? 'Yesterday' : dateOffset === 1 ? 'Tomorrow' : displayDate;
  const tick = dateOffset === 0 ? Math.max(0, Math.floor(tickSeq)) : 0;

  const seeds = DAILY_FIXTURE_SEEDS.filter((f) => f.dateOffset === dateOffset);
  const matches: LivescoreEvent[] = seeds.map((fixture, idx) => {
    let minute = fixture.minute;
    let status: LivescoreStatus = fixture.status;
    let homeScore = fixture.homeScore;
    let awayScore = fixture.awayScore;
    let recentGoal: 'home' | 'away' | null = null;
    const events: LivescoreMatchEvent[] = fixture.events.map((e) => ({ ...e }));
    const odds = { ...fixture.odds };

    if (dateOffset === 0 && status === 'LIVE' && tick > 0 && minute !== null) {
      const progressed = minute + tick;
      if (progressed <= 90) {
        minute = progressed;
      } else {
        minute = null;
        status = 'FT';
      }

      const goalTick = 3 + idx * 4;
      if (tick >= goalTick && homeScore !== null && awayScore !== null) {
        const scoringTeam: 'home' | 'away' = idx % 2 === 0 ? 'home' : 'away';
        if (scoringTeam === 'home') homeScore += 1;
        else awayScore += 1;
        events.push({
          minute: Math.min(90, (fixture.minute ?? 60) + goalTick),
          team: scoringTeam,
          type: 'GOAL',
          player: scoringTeam === 'home' ? 'Late Strike' : 'Counter Finish',
        });
        if (tick === goalTick) recentGoal = scoringTeam;
      }

      const drift = (((tick + idx) % 3) - 1) * 0.02;
      odds.home = Number(Math.max(1.06, odds.home + drift).toFixed(2));
      odds.away = Number(Math.max(1.08, odds.away - drift).toFixed(2));
    }

    return {
      id: fixture.id,
      fixtureId: fixture.fixtureId,
      leagueId: fixture.leagueId,
      seasonId: fixture.seasonId,
      league: fixture.league,
      country: fixture.country,
      round: fixture.round,
      venue: fixture.venue,
      referee: fixture.referee,
      dateOffset,
      dateIso,
      startingAt: `${dateIso} ${fixture.kickoff}:00`,
      kickoff: fixture.kickoff,
      homeTeamId: fixture.homeTeamId,
      awayTeamId: fixture.awayTeamId,
      homeTeam: fixture.homeTeam,
      awayTeam: fixture.awayTeam,
      homeShort: fixture.homeShort,
      awayShort: fixture.awayShort,
      homeScore,
      awayScore,
      htHome: fixture.htHome,
      htAway: fixture.htAway,
      homeRedCards: fixture.homeRedCards ?? 0,
      awayRedCards: fixture.awayRedCards ?? 0,
      minute,
      extraMinute: fixture.extraMinute ?? null,
      stateCode: status === 'LIVE' ? 'LIVE' : status === 'HT' ? 'HT' : status === 'FT' ? 'FT' : status === 'POSTPONED' ? 'POSTP' : 'NS',
      status,
      odds,
      recentGoal,
      events,
    };
  });

  const leagueMeta = buildLeagueSummaries(matches);

  return {
    provider: 'preview',
    configured: false,
    dateOffset,
    dateIso,
    dateLabel,
    displayDate,
    timezone: 'UTC',
    totalPagesFetched: 1,
    tick,
    updatedAt: baseNow.toISOString(),
    availableDates: buildAvailableDates(baseNow),
    counts: computeStatusCounts(matches),
    leagues: leagueMeta.map((l) => l.name),
    leagueMeta,
    matches,
  };
}

function makeLineup(team: string, prefix: string, formation: string): LivescoreLineupPlayer[] {
  const short = team.split(' ')[0];
  const positions = ['GK', 'DEF', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'FWD', 'FWD', 'FWD'];
  const ratings = [7.1, 6.9, 7.2, 7.0, 6.8, 7.6, 7.4, 7.3, 7.8, 7.5, 7.2];
  return positions.map((pos, i) => ({
    id: `${prefix}-${i + 1}`,
    name: `${short} ${['Keeper', 'RB', 'CB', 'CB', 'LB', 'DM', 'CM', 'AM', 'RW', 'ST', 'LW'][i]}`,
    jerseyNumber: [1, 2, 4, 5, 3, 6, 8, 10, 7, 9, 11][i],
    position: pos,
    formationField: `${formation}:${i + 1}`,
    rating: ratings[i],
    captain: i === 5,
  }));
}

function makeBench(team: string, prefix: string): LivescoreLineupPlayer[] {
  const short = team.split(' ')[0];
  return [
    { id: `${prefix}-b1`, name: `${short} Sub GK`, jerseyNumber: 13, position: 'GK' },
    { id: `${prefix}-b2`, name: `${short} Sub DF`, jerseyNumber: 15, position: 'DEF' },
    { id: `${prefix}-b3`, name: `${short} Sub MF`, jerseyNumber: 18, position: 'MID' },
    { id: `${prefix}-b4`, name: `${short} Sub FW`, jerseyNumber: 20, position: 'FWD' },
    { id: `${prefix}-b5`, name: `${short} Sub Winger`, jerseyNumber: 22, position: 'FWD' },
  ];
}

export function buildPreviewStandings(seed: FixtureSeed): LivescoreStandingRow[] {
  const baseTeams = [
    seed.homeTeam,
    seed.awayTeam,
    `${seed.country} Utd`,
    `FC ${seed.country}`,
    `Real ${seed.country}`,
    `Athletic ${seed.country}`,
  ];
  return baseTeams.map((teamName, idx) => {
    const played = 17;
    const won = Math.max(4, 12 - idx);
    const drawn = 3 + (idx % 2);
    const lost = Math.max(0, played - won - drawn);
    const gf = 36 - idx * 4;
    const ga = 14 + idx * 3;
    return {
      position: idx + 1,
      teamId: idx === 0 ? seed.homeTeamId : idx === 1 ? seed.awayTeamId : 8000 + idx,
      teamName,
      played,
      won,
      drawn,
      lost,
      goalsFor: gf,
      goalsAgainst: ga,
      goalDiff: gf - ga,
      points: won * 3 + drawn,
      form: idx % 2 === 0 ? ['W', 'W', 'D', 'W', 'L'] : ['W', 'D', 'W', 'L', 'W'],
      qualification: idx < 2 ? 'Champions League' : idx < 4 ? 'Europa League' : null,
    };
  });
}

export function buildPreviewFixtureDetail(idOrFixtureId: string, tickSeq = 0): LivescoreFixtureDetail | null {
  const seed = DAILY_FIXTURE_SEEDS.find(
    (s) => s.id === idOrFixtureId || String(s.fixtureId) === String(idOrFixtureId) || `sm-${s.fixtureId}` === idOrFixtureId
  );
  if (!seed) return null;

  const daily = buildDailyLivescores(seed.dateOffset, seed.dateOffset === 0 ? tickSeq : 0);
  const liveMatch = daily.matches.find((m) => m.id === seed.id);
  if (!liveMatch) return null;

  const played = liveMatch.status !== 'SCHEDULED' && liveMatch.status !== 'POSTPONED';
  const possHome = 50 + ((seed.fixtureId % 13) - 4);
  const stats: LivescoreStatItem[] = played
    ? [
        { type: 'possession', label: 'Ball Possession', home: possHome, away: 100 - possHome, isPercent: true },
        { type: 'xg', label: 'Expected Goals (xG)', home: Number((1.4 + ((seed.homeScore ?? 0) * 0.35)).toFixed(2)), away: Number((0.9 + ((seed.awayScore ?? 0) * 0.32)).toFixed(2)) },
        { type: 'shots_total', label: 'Total Shots', home: 12 + (seed.fixtureId % 6), away: 8 + (seed.fixtureId % 5) },
        { type: 'shots_on_target', label: 'Shots on Target', home: 5 + (seed.homeScore ?? 0), away: 3 + (seed.awayScore ?? 0) },
        { type: 'big_chances', label: 'Big Chances', home: 2 + (seed.homeScore ?? 0), away: 1 + (seed.awayScore ?? 0) },
        { type: 'corners', label: 'Corners', home: 5 + (seed.fixtureId % 4), away: 3 + (seed.fixtureId % 3) },
        { type: 'fouls', label: 'Fouls', home: 9 + (seed.fixtureId % 5), away: 11 + (seed.fixtureId % 4) },
        { type: 'offsides', label: 'Offsides', home: 2, away: 1 },
        { type: 'yellow_cards', label: 'Yellow Cards', home: 1 + (seed.fixtureId % 2), away: 2 },
        { type: 'red_cards', label: 'Red Cards', home: seed.homeRedCards ?? 0, away: seed.awayRedCards ?? 0 },
        { type: 'passes', label: 'Total Passes', home: 465 + possHome * 2, away: 380 + (100 - possHome) * 2 },
      ]
    : [];

  const { home, draw, away, over25, under25, bttsYes, bttsNo } = liveMatch.odds;
  const bookmakerOdds: LivescoreBookmakerOddsRow[] = [
    { bookmaker: 'Sportybet', home, draw, away, over25, under25, bttsYes, bttsNo, dc1X: Number(Math.max(1.08, home * 0.72).toFixed(2)), dc12: Number(Math.max(1.12, 1.28).toFixed(2)), dcX2: Number(Math.max(1.22, away * 0.56).toFixed(2)) },
    { bookmaker: 'Bet9ja', home: Number((home + 0.02).toFixed(2)), draw: Number((draw - 0.05).toFixed(2)), away: Number((away + 0.05).toFixed(2)), over25: Number(((over25 ?? 1.8) + 0.03).toFixed(2)), under25: Number(((under25 ?? 1.95) - 0.02).toFixed(2)), bttsYes, bttsNo, dc1X: Number(Math.max(1.08, home * 0.73).toFixed(2)), dc12: 1.27, dcX2: Number(Math.max(1.22, away * 0.55).toFixed(2)) },
    { bookmaker: 'BetKing', home: Number(Math.max(1.05, home - 0.02).toFixed(2)), draw: Number((draw + 0.04).toFixed(2)), away: Number((away + 0.08).toFixed(2)), over25, under25, bttsYes: Number(((bttsYes ?? 1.75) + 0.04).toFixed(2)), bttsNo: Number(((bttsNo ?? 2.02) - 0.03).toFixed(2)), dc1X: Number(Math.max(1.08, home * 0.71).toFixed(2)), dc12: 1.29, dcX2: Number(Math.max(1.22, away * 0.57).toFixed(2)) },
    { bookmaker: '1xBet', home: Number((home + 0.04).toFixed(2)), draw: Number((draw + 0.06).toFixed(2)), away: Number((away + 0.12).toFixed(2)), over25: Number(((over25 ?? 1.8) + 0.05).toFixed(2)), under25: Number(((under25 ?? 1.95) + 0.02).toFixed(2)), bttsYes: Number(((bttsYes ?? 1.75) + 0.03).toFixed(2)), bttsNo, dc1X: Number(Math.max(1.08, home * 0.74).toFixed(2)), dc12: 1.30, dcX2: Number(Math.max(1.22, away * 0.58).toFixed(2)) },
    { bookmaker: 'Betano', home: Number((home + 0.01).toFixed(2)), draw: draw, away: Number((away - 0.04).toFixed(2)), over25: Number(((over25 ?? 1.8) + 0.02).toFixed(2)), under25, bttsYes, bttsNo, dc1X: Number(Math.max(1.08, home * 0.72).toFixed(2)), dc12: 1.28, dcX2: Number(Math.max(1.22, away * 0.56).toFixed(2)) },
  ];

  const h2hMatches: LivescoreH2HMatch[] = [
    { id: `${seed.id}-h1`, date: '2026-04-12', league: seed.league, homeTeam: seed.awayTeam, awayTeam: seed.homeTeam, homeScore: 1, awayScore: 2 },
    { id: `${seed.id}-h2`, date: '2025-11-08', league: seed.league, homeTeam: seed.homeTeam, awayTeam: seed.awayTeam, homeScore: 1, awayScore: 1 },
    { id: `${seed.id}-h3`, date: '2025-03-29', league: seed.league, homeTeam: seed.awayTeam, awayTeam: seed.homeTeam, homeScore: 2, awayScore: 0 },
    { id: `${seed.id}-h4`, date: '2024-10-19', league: seed.league, homeTeam: seed.homeTeam, awayTeam: seed.awayTeam, homeScore: 3, awayScore: 1 },
    { id: `${seed.id}-h5`, date: '2024-02-14', league: seed.league, homeTeam: seed.homeTeam, awayTeam: seed.awayTeam, homeScore: 2, awayScore: 1 },
  ];

  return {
    ...liveMatch,
    provider: 'preview',
    resultInfo: liveMatch.status === 'FT' ? `${liveMatch.homeScore}–${liveMatch.awayScore} Full Time` : null,
    attendance: 48500 + (seed.fixtureId % 19000),
    statistics: stats,
    lineups: {
      homeFormation: seed.homeFormation,
      awayFormation: seed.awayFormation,
      homeCoach: seed.homeCoach,
      awayCoach: seed.awayCoach,
      homeStarting: makeLineup(seed.homeTeam, `${seed.id}-h`, seed.homeFormation),
      homeBench: makeBench(seed.homeTeam, `${seed.id}-h`),
      awayStarting: makeLineup(seed.awayTeam, `${seed.id}-a`, seed.awayFormation),
      awayBench: makeBench(seed.awayTeam, `${seed.id}-a`),
    },
    bookmakerOdds,
    h2h: {
      homeWins: 3,
      draws: 1,
      awayWins: 1,
      matches: h2hMatches,
    },
    standings: buildPreviewStandings(seed),
  };
}

export function filterLivescores(
  matches: LivescoreEvent[],
  filters: {
    status?: 'ALL' | 'LIVE' | 'HT' | 'FT' | 'SCHEDULED' | 'POSTPONED' | 'CANCELLED';
    league?: string;
    query?: string;
    favoritesOnly?: boolean;
    favoriteIds?: Set<string>;
    favoriteLeagues?: Set<string>;
  }
): LivescoreEvent[] {
  const status = filters.status || 'ALL';
  const league = (filters.league || 'ALL').trim();
  const q = (filters.query || '').trim().toLowerCase();

  return matches.filter((m) => {
    if (filters.favoritesOnly) {
      const matchFav = filters.favoriteIds?.has(m.id) ?? false;
      const leagueFav = filters.favoriteLeagues?.has(m.league) ?? false;
      if (!matchFav && !leagueFav) return false;
    }
    if (status === 'LIVE' && m.status !== 'LIVE' && m.status !== 'HT') return false;
    if (status === 'POSTPONED' && m.status !== 'POSTPONED' && m.status !== 'CANCELLED') return false;
    if (status !== 'ALL' && status !== 'LIVE' && status !== 'POSTPONED' && m.status !== status) return false;
    if (league !== 'ALL' && m.league !== league) return false;
    if (q) {
      const hay = `${m.homeTeam} ${m.awayTeam} ${m.league} ${m.country} ${m.round ?? ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function groupLivescoresByLeague(
  matches: LivescoreEvent[],
  favoriteLeagues?: Set<string>,
  sortBy: 'league' | 'kickoff' = 'league'
): Array<[string, LivescoreEvent[]]> {
  if (sortBy === 'kickoff') {
    const sorted = [...matches].sort((a, b) => a.kickoff.localeCompare(b.kickoff) || a.homeTeam.localeCompare(b.homeTeam));
    return sorted.length ? [['All Matches · By Kickoff (UTC)', sorted]] : [];
  }

  const groups = new Map<string, LivescoreEvent[]>();
  for (const m of matches) {
    const existing = groups.get(m.league) || [];
    existing.push(m);
    groups.set(m.league, existing);
  }
  return Array.from(groups.entries()).sort(([leagueA, a], [leagueB, b]) => {
    const favA = favoriteLeagues?.has(leagueA) ? 0 : 1;
    const favB = favoriteLeagues?.has(leagueB) ? 0 : 1;
    if (favA !== favB) return favA - favB;
    const prioDiff = getLeaguePriority(leagueA) - getLeaguePriority(leagueB);
    if (prioDiff !== 0) return prioDiff;
    const liveA = a.some((x) => x.status === 'LIVE' || x.status === 'HT') ? 0 : 1;
    const liveB = b.some((x) => x.status === 'LIVE' || x.status === 'HT') ? 0 : 1;
    if (liveA !== liveB) return liveA - liveB;
    return leagueA.localeCompare(leagueB);
  });
}
