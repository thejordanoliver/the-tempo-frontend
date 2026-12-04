import { useScreenActivity } from "hooks/useScreenActivity";
import { useEffect, useState } from "react";
import type { GameTicketLookup, TicketLink } from "types/tickets";
import { apiClient } from "utils/apiClient";

type GameTicketsResponse = { tickets: TicketLink | null };

export function useGameTickets(
  league: string,
  gameId: string | number | null | undefined,
  matchup: GameTicketLookup,
  enabled: boolean,
) {
  const { active, activeRef } = useScreenActivity();
  const [result, setResult] = useState<{
    key: string;
    tickets: GameTicketsResponse["tickets"];
  } | null>(null);
  const {
    startsAt: start,
    home,
    away,
    venue,
    city,
    region,
    homeShort,
    awayShort,
    championship,
  } = matchup;
  const startsAt = Date.parse(start ?? "");
  const leagueId = league.trim().toLowerCase();
  const key = JSON.stringify([
    leagueId,
    gameId,
    startsAt,
    home,
    away,
    venue,
    city,
    region,
    homeShort,
    awayShort,
    championship,
  ]);

  useEffect(() => {
    if (
      !enabled ||
      !active ||
      !leagueId ||
      !gameId ||
      !home?.trim() ||
      !away?.trim() ||
      !venue?.trim() ||
      !Number.isFinite(startsAt)
    )
      return;

    const controller = new AbortController();
    const updateTickets = (tickets: GameTicketsResponse["tickets"]) => {
      if (!controller.signal.aborted && activeRef.current) {
        setResult({ key, tickets: startsAt > Date.now() ? tickets : null });
      }
    };

    let timer: ReturnType<typeof setTimeout>;
    const scheduleExpiry = () => {
      const remainingMs = startsAt - Date.now();
      timer = setTimeout(
        () => {
          if (startsAt > Date.now()) scheduleExpiry();
          else updateTickets(null);
        },
        Math.max(0, Math.min(remainingMs, 2_147_483_647)),
      );
    };
    scheduleExpiry();

    if (startsAt > Date.now()) {
      void apiClient
        .get<GameTicketsResponse>(
          `api/tickets/${encodeURIComponent(leagueId)}/games/${encodeURIComponent(gameId)}`,
          {
            signal: controller.signal,
            params: {
              startsAt: new Date(startsAt).toISOString(),
              home,
              away,
              venue,
              city,
              region,
              homeShort,
              awayShort,
              championship,
            },
          },
        )
        .then(({ data }) =>
          updateTickets(
            data?.tickets?.provider === "Ticketmaster" ? data.tickets : null,
          ),
        )
        .catch(() => updateTickets(null));
    }

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [
    active,
    activeRef,
    enabled,
    leagueId,
    gameId,
    key,
    startsAt,
    home,
    away,
    venue,
    city,
    region,
    homeShort,
    awayShort,
    championship,
  ]);

  return enabled &&
    active &&
    result?.key === key &&
    result.tickets?.startsAt === startsAt
    ? result.tickets
    : null;
}
