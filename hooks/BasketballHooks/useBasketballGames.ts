import {
  useSportsRequestScope,
  type SportsRequestOptions,
} from "hooks/Sports/useSportsRequestScope";
import { shouldTrackGameUpdates } from "utils/games/gameStatus";
import { BasketballGame } from "@/types/basketball/basketball";
import dayjs from "dayjs";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useLiveSportsSubscription } from "hooks/useLiveSportsSubscription";
import { apiClient } from "utils/apiClient";

type FetchGamesOptions = {
  forceRefresh?: boolean;
  silent?: boolean;
};

type BasketballGamesResponse = {
  games?: BasketballGame[];
  calendar?: unknown[] | null;
  calendarStartDate?: string | null;
  calendarEndDate?: string | null;
};

type ConferenceId = number | string | null | undefined;

function getBasketballEndpoint(league: string) {
  switch (league) {
    case "mcbb":
      return "api/games/basketball/mcbb";

    case "wcbb":
      return "api/games/basketball/wcbb";

    case "wnba":
      return "api/games/basketball/wnba";

    case "summervegas":
      return "api/games/basketball/summervegas";

    case "summerutah":
      return "api/games/basketball/summerutah";

    case "summercalifornia":
      return "api/games/basketball/summercalifornia";

    case "gleague":
      return "api/games/basketball/gleague";

    case "eybl":
      return "api/games/basketball/eybl";

    default:
      return "api/games/basketball/nba";
  }
}

export function useBasketballGames(
  date?: Date,
  league: string = "nba",
  conferenceId?: ConferenceId,
  options: SportsRequestOptions = {},
) {
  const [storedGames, setGames] = useState<BasketballGame[]>([]);
  const [calendarResponse, setCalendarResponse] = useState<{
    league: string;
    data: BasketballGamesResponse;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const formattedDate = useMemo(() => {
    return date ? dayjs(date).format("YYYYMMDD") : "today";
  }, [date]);

  const endpoint = getBasketballEndpoint(league);

  const isCollegeBasketball = league === "mcbb" || league === "wcbb";

  const normalizedConferenceId = useMemo(() => {
    if (!isCollegeBasketball) {
      return undefined;
    }

    if (conferenceId === null || conferenceId === undefined) {
      return undefined;
    }

    const value = String(conferenceId).trim();

    if (!value) {
      return undefined;
    }

    return value;
  }, [conferenceId, isCollegeBasketball]);

  const requestParams = useMemo(() => {
    const params: {
      date?: string;
      conferenceId?: string;
    } = {};

    if (formattedDate !== "today") {
      params.date = formattedDate;
    }

    if (normalizedConferenceId !== undefined) {
      params.conferenceId = normalizedConferenceId;
    }

    return params;
  }, [formattedDate, normalizedConferenceId]);

  const scope = useSportsRequestScope(
    JSON.stringify([league, formattedDate, normalizedConferenceId]),
    options,
  );
  const { enabled, begin, isCurrent, accept, finish } = scope;
  const games = useMemo(
    () => (scope.hasData ? storedGames : []),
    [scope.hasData, storedGames],
  );

  const fetchGames = useCallback(
    async ({
      forceRefresh = false,
      silent = false,
    }: FetchGamesOptions = {}) => {
      const request = begin();
      if (!request) return;

      try {
        setError(null);

        // Background updates keep the current list visible.
        if (!forceRefresh && !silent) {
          setLoading(!request.hasData);
        }

        const { data } = await apiClient.get<BasketballGamesResponse>(
          endpoint,
          {
            params: requestParams,
            signal: request.controller.signal,
          },
        );

        const gamesData: BasketballGame[] = Array.isArray(data?.games)
          ? data.games
          : [];

        if (accept(request)) {
          setGames(gamesData);
          setCalendarResponse({ league, data });
        }
      } catch (err) {
        if (!isCurrent(request)) return;
        console.error(`Failed to fetch ${league} games:`, err);

        setError(new Error(`Failed to fetch ${league} games`));

        if (!forceRefresh && !silent) setGames([]);
      } finally {
        if (finish(request)) {
          setLoading(false);
        }
      }
    },
    [endpoint, league, requestParams, begin, accept, finish, isCurrent],
  );

  const refreshGames = useCallback(async () => {
    await fetchGames({
      forceRefresh: true,
    });
  }, [fetchGames]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled && enabled) void fetchGames();
    });
    return () => {
      cancelled = true;
    };
  }, [enabled, fetchGames]);

  const hasActiveGame = useMemo(() => {
    return games.some(shouldTrackGameUpdates);
  }, [games]);
  useLiveSportsSubscription<BasketballGamesResponse>({
    enabled:
      league !== "eybl" &&
      enabled &&
      scope.settled &&
      !loading &&
      hasActiveGame,

    kind: "scoreboard",

    payload: {
      sport: "basketball",
      league,

      date: formattedDate !== "today" ? formattedDate : undefined,

      conferenceId: normalizedConferenceId,
    },

    onUpdate: (payload) => {
      if (!accept()) return;
      setLoading(false);
      setGames(Array.isArray(payload?.games) ? payload.games : []);
    },
  });

  const scoreboardCalendar = useMemo(
    () => ({
      pending: enabled && !scope.hasData && (!scope.settled || loading),
      calendar:
        scope.hasData && calendarResponse?.league === league
          ? calendarResponse.data.calendar
          : null,
      startDate:
        scope.hasData && calendarResponse?.league === league
          ? calendarResponse.data.calendarStartDate
          : null,
      endDate:
        scope.hasData && calendarResponse?.league === league
          ? calendarResponse.data.calendarEndDate
          : null,
    }),
    [calendarResponse, league, loading, enabled, scope.hasData, scope.settled],
  );

  return {
    games,
    scoreboardCalendar,
    loading: enabled && !scope.hasData && (!scope.settled || loading),
    error: enabled && scope.settled ? error : null,
    refreshGames,
  };
}
