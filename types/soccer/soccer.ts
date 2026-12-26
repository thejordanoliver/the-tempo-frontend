import type { ScoreboardOdds } from "types/odds";

type Team = {
  id: number;
  uid: string;
  name: string;
  shortName: string;
  fullName: string;
  code: string;
  location: string;
  logo: string;
  logoDark: string;
  primaryColor: string | null;
  secondaryColor: string | null;
  record: string;
  rank: number;
  score: number;
  winner: boolean;
};

export type SoccerGame = {
  odds?: ScoreboardOdds | null;
  league: {
    id: number;
    uid: string;
    code: string;
    name: string;
    slug: string;
  };
  id: number;
  uid: string;
  name: string;
  shortName: string;
  headline: string;
  date: string;
  startDate: string;
  timestamp: string;
  season: {
    year: number;
    type: number;
    slug: string;
  };
  status: {
    state: string;
    description: string;
    detail: string;
    shortDetail: string;
    period: number | string;
    clock: string;
    displayClock: string;
    completed: boolean;
  };
  venueName: {
    id: number;
    name: string;
    city: string;
    state: string;
    country: string;
    indoor: string;
  };
  broadcasts: string[];
  geoBroadcasts: [
    {
      type: string;
      market: string;
      media: string;
      region: string;
    },
  ];
  home: Team;
  away: Team;
  isConferenceGame: boolean;
  isNeutralSite: boolean;
  attendance: number;
  playByPlayAvailable: boolean;
  recent: boolean;
  wasSuspended: boolean;
  raw: {
    eventId: string;
    competitionId: string;
  };
};

export type SoccerGameCardProps = {
  game: SoccerGame;
};

export type SoccerTeam = {
  id: number;
  name: string;
  code: string;
  fullName: string;
  shortName: string;
  city: string;
  location: string;
  address?: string;
  coach?: string;
  conference?: string;
  conferenceShortName?: string;
  owner?: string;
  venueName: string;
  established: number;
  logo: any;
  logoLight?: any;
  color: string;
  secondaryColor: string;
  latitude: number;
  longitude: number;
  venueImage: any;
  venueCapacity: string;
  championships?: number[];
  isAllStar: boolean;
  isActive: boolean;
  isNational: boolean;
};
