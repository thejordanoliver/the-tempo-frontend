import { useScreenActivity } from "hooks/useScreenActivity";
import { useEffect, useState } from "react";
import type { LeagueTicketsResponse } from "types/tickets";
import { apiClient } from "utils/apiClient";

export function useLeagueTickets(
  league: string,
  startDate: string,
  enabled: boolean,
) {
  const { active, activeRef } = useScreenActivity();
  const leagueId = league.trim().toLowerCase();
  const key = `${leagueId}:${startDate}`;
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
    void apiClient
      .get<LeagueTicketsResponse>(
        `api/tickets/${encodeURIComponent(leagueId)}`,
        {
          params: { date: startDate },
          signal: controller.signal,
        },
      )
      .then(({ data }) => settle(data))
      .catch(() => settle(null));
    return () => controller.abort();
  }, [active, activeRef, enabled, key, leagueId, revision, startDate]);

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
