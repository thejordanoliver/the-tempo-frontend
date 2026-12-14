import type { StandingsTeamInfo } from "types/standings";

export type League = "cfb" | "mcbb" | "wcbb" | "cb" | "sb" | "mch" | "wch" | "mcvb" | "wcvb";
export type CollegePollType =
  | "ap"
  | "coaches"
  | "cfp"
  | "fcs"
  | "uscho"
  | "d1baseball"
  | "d1softball"
  | "tournament";

export type CollegeRankingTeam = StandingsTeamInfo & {
  groups?: {
    id: string;
    shortName: string;
    parent?: {
      id: string;
      shortName: string;
      isConference: boolean;
    };
    isConference: boolean;
  };
};

export type CollegeTeamRank = {
  current: number;
  previous: number;
  points: number;
  firstPlaceVotes: number;
  trend: string;
  recordSummary: string;
  team: CollegeRankingTeam | null;
  date: string;
  lastUpdated: string;
};

export type RankPoll = {
  type: CollegePollType;
  shortName: string;
  name?: string;
  ranks: CollegeTeamRank[];
  outsideTop25?: CollegeTeamRank[];
  droppedOut: CollegeTeamRank[];
};
