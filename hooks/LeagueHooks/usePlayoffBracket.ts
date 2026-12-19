import { useScreenActivity } from "hooks/useScreenActivity";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PlayoffBracketData, PlayoffLeague } from "types/playoffs";
import { apiClient } from "utils/apiClient";
import { PLAYOFF_ENDPOINTS } from "utils/playoffs/playoffConfig";

const LIVE_REFRESH_INTERVAL = 30_000;
const REFRESH_BEFORE_START = 5 * 60_000;
const REFRESH_AFTER_START = 6 * 60 * 60_000;
const MAX_REFRESH_DELAY = 24 * 60 * 60_000;

function getRefreshDelay(data: PlayoffBracketData, now = Date.now()) {
  let delay = Infinity;
  for (const round of data.rounds) {
    for (const { currentGame } of round.matchups) {
      if (currentGame?.state === "in") return LIVE_REFRESH_INTERVAL;
      if (currentGame?.state !== "pre" || !currentGame.date) continue;

      const timeUntilStart = Date.parse(currentGame.date) - now;
      if (timeUntilStart >= -REFRESH_AFTER_START) {
        delay = Math.min(
          delay,
          Math.max(
            LIVE_REFRESH_INTERVAL,
            timeUntilStart - REFRESH_BEFORE_START,
          ),
        );
      }
    }
  }
  return delay;
}

type State = {
  key: string;
  data: PlayoffBracketData | null;
  template: PlayoffBracketData | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
};
export function usePlayoffBracket(
  league: PlayoffLeague,
  season: number | undefined,
  enabled = true,
) {
  const { active: screenActive } = useScreenActivity();
  const active = enabled && screenActive;
  const key = `${league}:${season}`;
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<State>({
    key,
    data: null,
    template: null,
    loading: true,
    refreshing: false,
    error: null,
  });
  const manualRefresh = useRef(false);
  const refresh = useCallback(() => {
    manualRefresh.current = true;
    setRevision((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    const { signal } = controller;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const showRefreshIndicator = manualRefresh.current;
    manualRefresh.current = false;

    const getBracket = async () => {
      const { data } = await apiClient.get<PlayoffBracketData>(
        PLAYOFF_ENDPOINTS[league],
        { params: { season }, signal },
      );
      if (!data || !Array.isArray(data.rounds))
        throw new Error("Invalid playoff response");
      return data;
    };

    const scheduleRefresh = (data: PlayoffBracketData) => {
      const delay = getRefreshDelay(data);
      if (!Number.isFinite(delay)) return;

      refreshTimer = setTimeout(
        async () => {
          let latest = data;
          try {
            latest = await getBracket();
            if (signal.aborted) return;
            setState((previous) => ({
              ...previous,
              data: latest,
              error: null,
            }));
          } catch {
            // Keep the last bracket visible through a temporary refresh failure.
          }
          if (!signal.aborted) scheduleRefresh(latest);
        },
        Math.min(delay, MAX_REFRESH_DELAY),
      );
    };

    const load = async () => {
      setState((previous) => {
        const data = previous.key === key ? previous.data : null;
        return {
          key,
          data,
          template: previous.key === key ? previous.template : null,
          loading: !data,
          refreshing: !!data && showRefreshIndicator,
          error: null,
        };
      });
      try {
        const { data: template } = await apiClient.get<PlayoffBracketData>(
          PLAYOFF_ENDPOINTS[league],
          { params: { season, template: true }, signal },
        );
        if (signal.aborted) return;
        setState((previous) => ({ ...previous, template }));
        const data = await getBracket();
        if (signal.aborted) return;
        setState({
          key,
          data,
          template,
          loading: false,
          refreshing: false,
          error: null,
        });
        scheduleRefresh(data);
      } catch {
        if (signal.aborted) return;
        setState((previous) => ({
          key,
          data:
            previous.key === key
              ? (previous.data ??
                (previous.template?.isPlaceholderAllowed
                  ? previous.template
                  : null))
              : null,
          template: previous.key === key ? previous.template : null,
          loading: false,
          refreshing: false,
          error: "Playoff data is temporarily unavailable. Pull to refresh.",
        }));
      }
    };
    void load();
    return () => {
      clearTimeout(refreshTimer);
      controller.abort();
    };
  }, [active, key, league, season, revision]);

  return {
    ...(state.key === key
      ? state
      : {
          key,
          data: null,
          template: null,
          loading: true,
          refreshing: false,
          error: null,
        }),
    refresh,
  };
}
