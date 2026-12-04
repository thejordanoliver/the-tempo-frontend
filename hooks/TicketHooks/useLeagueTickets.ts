import dayjs from "dayjs";
import { useScreenActivity } from "hooks/useScreenActivity";
import { useEffect, useState } from "react";
import type { LeagueTicketsResponse } from "types/tickets";
import { apiClient } from "utils/apiClient";

const easternDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function useLeagueTickets(
  league: string,
  date: string,
  enabled: boolean,
) {
  const { active, activeRef } = useScreenActivity();
  const leagueId = league.trim().toLowerCase();
  const key = `${leagueId}:${date}`;
  const [revision, setRevision] = useState(0);
  const [snapshot, setSnapshot] = useState<{
    key: string;
    revision: number;
    data: LeagueTicketsResponse | null;
  } | null>(null);

  useEffect(() => {
    if (!active || !enabled) return;
    const controller = new AbortController();
    const settle = (data: LeagueTicketsResponse | null) => {
      if (!controller.signal.aborted && activeRef.current) {
        setSnapshot({ key, revision, data });
      }
    };

    const day = dayjs(date);
    if (!day.isValid()) {
      settle(null);
      return;
    }
    const start = day.valueOf();
    const end = day.add(1, "day").startOf("day").valueOf();
    if (end <= Date.now()) {
      settle({ events: [], partial: false });
      return;
    }

    // Format local midnight directly to avoid parsing a localized date on iOS.
    const parts = Object.fromEntries(
      easternDate.formatToParts(start).map(({ type, value }) => [type, value]),
    );
    const scheduleDate = `${parts.year}-${parts.month}-${parts.day}`;
    void apiClient
      .get<LeagueTicketsResponse>(
        `api/tickets/${encodeURIComponent(leagueId)}`,
        {
          params: { date: scheduleDate },
          signal: controller.signal,
        },
      )
      .then(({ data }) =>
        settle({
          ...data,
          events: data.events.filter(
            ({ provider, startsAt }) =>
              provider === "Ticketmaster" &&
              startsAt >= start &&
              startsAt < end,
          ),
        }),
      )
      .catch(() => settle(null));
    return () => controller.abort();
  }, [active, activeRef, date, enabled, key, leagueId, revision]);

  const current = snapshot?.key === key ? snapshot : null;
  const settled = current?.revision === revision;
  return {
    events: current?.data?.events ?? [],
    partial: current?.data?.partial ?? false,
    loading: !current || (!current.data && !settled),
    refreshing: Boolean(current?.data && !settled),
    error: settled && !current?.data,
    refresh: () => setRevision((value) => value + 1),
  };
}
