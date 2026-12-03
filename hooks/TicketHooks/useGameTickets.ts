import { useScreenActivity } from "hooks/useScreenActivity";
import { useEffect, useState } from "react";
import type { TicketLink } from "types/tickets";
import { apiClient } from "utils/apiClient";

type GameTicketsResponse = { tickets: TicketLink | null };

export function useGameTickets(
  league: string,
  gameId: string | number | null | undefined,
  start: string | null | undefined,
  enabled: boolean,
) {
  const { active, activeRef } = useScreenActivity();
  const [result, setResult] = useState<{
    key: string;
    tickets: GameTicketsResponse["tickets"];
  } | null>(null);
  const startsAt = Date.parse(start ?? "");
  const leagueId = league.trim().toLowerCase();
  const key = `${leagueId}:${gameId}`;

  useEffect(() => {
    if (
      !enabled ||
      !active ||
      !leagueId ||
      !gameId ||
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
        Math.min(remainingMs, 2_147_483_647),
      );
    };
    scheduleExpiry();

    if (startsAt > Date.now()) {
      void apiClient
        .get<GameTicketsResponse>(
          `api/tickets/${encodeURIComponent(leagueId)}/games/${encodeURIComponent(gameId)}`,
          {
            signal: controller.signal,
          },
        )
        .then(({ data }) => updateTickets(data?.tickets ?? null))
        .catch(() => updateTickets(null));
    }

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [active, activeRef, enabled, leagueId, gameId, key, startsAt]);

  return enabled &&
    active &&
    result?.key === key &&
    result.tickets?.startsAt === startsAt
    ? result.tickets
    : null;
}
