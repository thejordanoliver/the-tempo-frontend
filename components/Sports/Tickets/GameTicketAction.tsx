import { useGameTickets } from "hooks/TicketHooks/useGameTickets";
import type { GameTicketLookup } from "types/tickets";
import GameTicketsLink from "./GameTicketsLink";

type GameTicketActionProps = {
  league: string;
  gameId: string | number | null | undefined;
  matchup: GameTicketLookup;
  scheduled: boolean;
  isDark: boolean;
};

export default function GameTicketAction({
  league,
  gameId,
  matchup,
  scheduled,
  isDark,
}: GameTicketActionProps) {
  const tickets = useGameTickets(league, gameId, matchup, scheduled);
  if (!tickets) return null;
  return <GameTicketsLink url={tickets.url} isDark={isDark} />;
}
