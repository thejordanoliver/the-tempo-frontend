import { useScreenActivity } from "hooks/useScreenActivity";
import { useEffect, useState } from "react";
import { apiClient } from "utils/apiClient";

type NbaGameTicketsResponse = {
  tickets: { url: string; startsAt: number } | null;
};

export function useNbaGameTickets(
  gameId: number | null,
  start: string | undefined,
) {
  const { active, activeRef } = useScreenActivity();
  const [result, setResult] = useState<{
    gameId: number;
    tickets: NbaGameTicketsResponse["tickets"];
  } | null>(null);
  const startsAt = Date.parse(start ?? "");

  useEffect(() => {
    if (!active || !gameId || !Number.isFinite(startsAt)) return;

    const controller = new AbortController();
    const updateTickets = (tickets: NbaGameTicketsResponse["tickets"]) => {
      if (!controller.signal.aborted && activeRef.current) {
        setResult({ gameId, tickets: startsAt > Date.now() ? tickets : null });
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
        .get<NbaGameTicketsResponse>(
          `api/basketball/details/tickets/${gameId}`,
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
  }, [active, activeRef, gameId, startsAt]);

  return active &&
    result?.gameId === gameId &&
    result.tickets?.startsAt === startsAt
    ? result.tickets
    : null;
}
