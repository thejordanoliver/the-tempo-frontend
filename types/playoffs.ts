import type { BaseballGame } from "types/baseball/baseball";
import type { BasketballGame } from "types/basketball/basketball";
import type { FootballGame } from "types/football/football";
import type { HockeyGame } from "types/hockey/hockey";
import type {
  VolleyballGame,
  VolleyballLeagueKey,
} from "types/volleyball/volleyball";

export type PlayoffLeague =
  | "cfb"
  | "mlb"
  | "nba"
  | "wnba"
  | "nfl"
  | "nhl"
  | VolleyballLeagueKey;
export type PlayoffTeamId = number | string;

export interface PlayoffTeam {
  score?: number | null;
  record?: string | null;
  id: number | null;
  alt_id: PlayoffTeamId | null;
  name: string | null;
  fullName: string | null;
  shortName: string | null;
  code: string | null;
  logo: string | null;
  logoDark: string | null;
  seed?: number | null;
  wins: number;
  isWinner: boolean;
}
export interface PlayoffGame {
  headline?: string | null;
  id: number | string | null;
  number: number | null;
  date: string | null;
  status: string | null;
  home: { teamAltId: PlayoffTeamId | null; score: number | null };
  away: { teamAltId: PlayoffTeamId | null; score: number | null };
}
export interface PlayoffCurrentGame {
  league?: PlayoffLeague | null;
  period?: number | null;
  clock?: string | null;
  description?: string | null;
  situation?: {
    outs: number | null;
    onFirst: boolean;
    onSecond: boolean;
    onThird: boolean;
    downDistance: string | null;
  } | null;
  id: number | string | null;
  number: number | null;
  date: string | null;
  state: "pre" | "in" | "post";
  detail: string | null;
  broadcasts: string[];
  home: { code: string | null; score: number | null };
  away: { code: string | null; score: number | null };
}
export interface PlayoffMatchup {
  currentGame?: PlayoffCurrentGame | null;
  headline?: string | null;
  id: string | null;
  name: string;
  league: string | null;
  bestOf: number;
  status: "scheduled" | "in_progress" | "complete";
  winnerId: number | null;
  winnerAltId: PlayoffTeamId | null;
  nextSeriesId: string | null;
  teams: (PlayoffTeam | null)[];
  games: (
    | FootballGame
    | BaseballGame
    | BasketballGame
    | HockeyGame
    | VolleyballGame
  )[];
}
export interface PlayoffByeTeam extends PlayoffTeam {
  league?: string | null;
  nextSeriesId: string | null;
}
export interface PlayoffRound {
  id: string;
  name: string;
  order: number;
  matchups: PlayoffMatchup[];
  byeTeams?: (PlayoffByeTeam | null)[];
}
export interface PlayoffBracketData {
  defaultSeason?: number;
  isPlaceholderAllowed?: boolean;
  seasons?: { value: string; label: string }[];
  season: number;
  rounds: PlayoffRound[];
}
