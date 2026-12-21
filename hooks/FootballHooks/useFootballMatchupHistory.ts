import { isAxiosError } from "axios";
import { useSportsRequestScope } from "hooks/Sports/useSportsRequestScope";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiClient } from "utils/apiClient";

export type FootballMatchupLeague = "nfl" | "cfb";
export type FootballMatchupGameType = "regular" | "postseason";

type FootballMatchupTeamIdentity = {
  id: number | null;
  code: string | null;
  name: string;
  fullName: string;
};

export type FootballMatchupTeam = FootballMatchupTeamIdentity & {
  score: number;
  winner: boolean;
};

export type FootballMatchupHistoryGame = {
  game_id: string;
  espn_event_id: string | null;
  season: number;
  game_date: string;
  league: "APFA" | "NFL" | "AFL" | "AAFC" | "AFL/NFL" | "CFB";
  game_type: FootballMatchupGameType;
  away: FootballMatchupTeam;
  home: FootballMatchupTeam;
  location: string | null;
  venue: string | null;
  neutral_site: boolean | null;
  home_away_verified: boolean;
};

export type FootballMatchupSeriesRecord = {
  team_wins: number;
  opponent_wins: number;
  ties: number;
  total_games: number;
};

type TeamId = string | number | null | undefined;

type Options = {
  league: FootballMatchupLeague | null;
  teamId: TeamId;
  opponentId: TeamId;
  season?: number;
  type?: FootballMatchupGameType;
  limit?: number;
  enabled?: boolean;
};

type HistoryPage = {
  games: FootballMatchupHistoryGame[];
  team?: FootballMatchupTeamIdentity | null;
  opponent?: FootballMatchupTeamIdentity | null;
  series_record?: FootballMatchupSeriesRecord;
  next_offset: number | null;
};

type RequestMode = "initial" | "refresh" | "loadMore";

type HistoryState = {
  key: string;
  data: HistoryPage | null;
  mode: RequestMode | null;
  error: string | null;
};

const emptyGames: FootballMatchupHistoryGame[] = [];

function readTeamId(value: TeamId) {
  const text = String(value ?? "").trim();
  if (!/^\d+$/.test(text)) return null;

  const id = Number(text);
  return id > 0 && id <= 2_147_483_647 ? id : null;
}

function findTeamInfo(games: FootballMatchupHistoryGame[], id: number | null) {
  if (id === null) return null;

  for (const game of games) {
    for (const team of [game.away, game.home]) {
      if (team.id === id) return team;
    }
  }

  return null;
}

export function useFootballMatchupHistory({
  league,
  teamId,
  opponentId,
  season,
  type,
  limit = 25,
  enabled = true,
}: Options) {
  const team = readTeamId(teamId);
  const opponent = readTeamId(opponentId);
  const active =
    enabled &&
    league !== null &&
    team !== null &&
    opponent !== null &&
    team !== opponent;
  const key = JSON.stringify([league, team, opponent, season, type, limit]);
  const { begin, accept, finish, isCurrent } = useSportsRequestScope(key, {
    enabled: active,
  });
  const [state, setState] = useState<HistoryState | null>(null);
  const inFlight = useRef<{ key: string } | null>(null);

  const fetchPage = useCallback(
    async (mode: RequestMode, offset = 0) => {
      if (league === null) return;
      if (mode === "loadMore" && inFlight.current?.key === key) return;
      const request = begin();
      if (!request) return;

      const flight = { key };
      inFlight.current = flight;
      setState((previous) => ({
        key,
        data: previous?.key === key ? previous.data : null,
        mode,
        error: null,
      }));

      try {
        const { data } = await apiClient.get<HistoryPage>(
          `/api/games/football/${league}/matchup-history`,
          {
            params: {
              teamId: team,
              opponentId: opponent,
              season,
              type,
              limit,
              offset,
            },
            signal: request.controller.signal,
          },
        );
        if (
          !Array.isArray(data?.games) ||
          data.games.some(
            (game) =>
              typeof game?.away?.winner !== "boolean" ||
              typeof game?.home?.winner !== "boolean",
          )
        ) {
          throw new Error("Invalid matchup history");
        }
        if (!accept(request)) return;

        setState((previous) => {
          if (previous?.key !== key) return previous;

          const priorGames =
            mode === "loadMore" ? previous.data?.games : undefined;
          let games = data.games;
          if (priorGames) {
            const gamesById = new Map(
              priorGames.map((game) => [game.game_id, game]),
            );
            for (const game of games) gamesById.set(game.game_id, game);
            games = Array.from(gamesById.values());
          }
          return { ...previous, data: { ...data, games } };
        });
      } catch (error: unknown) {
        if (!isCurrent(request)) return;
        const message = isAxiosError<{ error?: string }>(error)
          ? error.response?.data?.error
          : undefined;
        setState((previous) =>
          previous?.key === key
            ? {
                ...previous,
                error: message ?? "Unable to load matchup history.",
              }
            : previous,
        );
      } finally {
        if (inFlight.current === flight) inFlight.current = null;
        if (finish(request)) {
          setState((previous) =>
            previous?.key === key ? { ...previous, mode: null } : previous,
          );
        }
      }
    },
    [
      accept,
      begin,
      finish,
      isCurrent,
      key,
      league,
      limit,
      opponent,
      season,
      team,
      type,
    ],
  );

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) return fetchPage("initial");
    });
    return () => {
      cancelled = true;
    };
  }, [fetchPage]);

  const current = state?.key === key ? state : null;
  const nextOffset = current?.data?.next_offset ?? null;
  const refresh = useCallback(() => fetchPage("refresh"), [fetchPage]);
  const loadMore = useCallback(
    () =>
      nextOffset === null
        ? Promise.resolve()
        : fetchPage("loadMore", nextOffset),
    [fetchPage, nextOffset],
  );

  const games = current?.data?.games ?? emptyGames;

  return {
    games,
    teamInfo: current?.data?.team ?? findTeamInfo(games, team),
    opponentInfo: current?.data?.opponent ?? findTeamInfo(games, opponent),
    seriesRecord: current?.data?.series_record ?? null,
    loading: active && (current === null || current.mode === "initial"),
    refreshing: active && current?.mode === "refresh",
    loadingMore: active && current?.mode === "loadMore",
    hasMore: active && nextOffset !== null,
    error: current?.error ?? null,
    refresh,
    loadMore,
  };
}
