import { useScreenActivity } from "hooks/useScreenActivity";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PlayoffBracketData, PlayoffLeague } from "types/playoffs";
import { apiClient } from "utils/apiClient";
import { PLAYOFF_ENDPOINTS } from "utils/playoffs/playoffConfig";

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
    let disposed = false;
    let controller: AbortController | null = null;
    const showRefreshIndicator = manualRefresh.current;
    manualRefresh.current = false;
    const load = async () => {
      controller = new AbortController();
      const request = controller;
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
          { params: { season, template: true }, signal: request.signal },
        );
        if (disposed || request.signal.aborted) return;
        setState((previous) => ({ ...previous, template }));
        const { data } = await apiClient.get<PlayoffBracketData>(
          PLAYOFF_ENDPOINTS[league],
          {
            params: { season },
            signal: request.signal,
          },
        );
        if (disposed || request.signal.aborted) return;
        if (!data || !Array.isArray(data.rounds))
          throw new Error("Invalid playoff response");
        setState({
          key,
          data,
          template,
          loading: false,
          refreshing: false,
          error: null,
        });
      } catch {
        if (disposed || request.signal.aborted) return;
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
      disposed = true;
      controller?.abort();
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
