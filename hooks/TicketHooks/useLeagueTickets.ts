import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import { useScreenActivity } from "hooks/useScreenActivity";
import { useEffect, useState } from "react";
import type { LeagueTicketsResponse } from "types/tickets";
import { apiClient } from "utils/apiClient";

dayjs.extend(utc);
dayjs.extend(timezone);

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
    const start = day.valueOf();
    const end = day.add(1, "day").startOf("day").valueOf();
    if (end <= Date.now()) {
      settle({ events: [], partial: false });
      return;
    }

    // The API window starts on an Eastern calendar day. Request the one
    // containing local midnight so the response covers the full local day.
    const scheduleDate = day.tz("America/New_York").format("YYYY-MM-DD");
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
