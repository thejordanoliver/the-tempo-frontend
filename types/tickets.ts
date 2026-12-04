export type TicketLink = {
  url: string;
  provider: "Ticketmaster";
  startsAt: number;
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
