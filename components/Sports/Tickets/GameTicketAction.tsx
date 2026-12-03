import { useGameTickets } from "hooks/TicketHooks/useGameTickets";
import GameTicketsLink from "./GameTicketsLink";

type GameTicketActionProps = {
  league: string;
  gameId: string | number | null | undefined;
  startsAt: string | null | undefined;
  scheduled: boolean;
  isDark: boolean;
};

export default function GameTicketAction({
  league,
  gameId,
  startsAt,
  scheduled,
  isDark,
}: GameTicketActionProps) {
  const tickets = useGameTickets(league, gameId, startsAt, scheduled);
  if (!tickets) return null;
  return (
    <GameTicketsLink
      url={tickets.url}
      provider={tickets.provider}
      isDark={isDark}
    />
  );
}
