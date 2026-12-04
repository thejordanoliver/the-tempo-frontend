export type TicketLink = {
  url: string;
  provider: "Ticketmaster";
  startsAt: number;
};

export type GameTicketLookup = {
  startsAt?: string | null;
  home?: string | null;
  away?: string | null;
  venue?: string | null;
  city?: string | null;
  region?: string | null;
  homeShort?: string | null;
  awayShort?: string | null;
  championship?: string | null;
};

export type LeagueTicket = TicketLink & {
  id: string;
  name: string;
  venue: string | null;
  city: string | null;
};

export type LeagueTicketsResponse = {
  events: LeagueTicket[];
  partial: boolean;
};
