import { LEAGUE_CONFIG, type HomeLeagueId } from "constants/leagues";
import dayjs from "dayjs";
import { useFocusEffect } from "expo-router";
import { useSportsRequestScope } from "hooks/Sports/useSportsRequestScope";
import { useCallback, useEffect, useRef, useState } from "react";
import { subscribeSportsLive } from "services/liveSportsSocket";
import type { HomeGameItem, HomeGameSection, LeagueGame } from "types/leagues";
import type {
  LiveScoreboardSubscriptionInput,
  LiveSport,
} from "types/liveSports";
import type { RacingEvent } from "types/racing/racing";
import { apiClient } from "utils/apiClient";
import { shouldTrackGameUpdates } from "utils/games/gameStatus";
import {
  groupGeneralHomeGames,
  sampleGeneralHomeGames,
} from "utils/games/homeGames";

import {
  normalizeMMAGames,
  type MMAGamesResponse,
} from "./MMAHooks/useMMAEvents";
import { getRacingSessions } from "./RacingHooks/useRacingEvents";

type GeneralScoresResponse = {
  date: string;
  sections: HomeGameSection[];
  unavailableLeagues: HomeLeagueId[];
};

type LiveScoreboard = {
  games?: LeagueGame[];
  events?: RacingEvent[];
  matches?: LeagueGame[];
};

const emptySections: HomeGameSection[] = [];
const createSeed = () => Math.floor(Math.random() * 2 ** 32);

function getSubscription(
  league: HomeLeagueId,
  date: string,
): LiveScoreboardSubscriptionInput {
  const sport = LEAGUE_CONFIG[league].route.slice(
    "/league/".length,
  ) as LiveSport;
  return {
    sport,
    league,
    date: date.replaceAll("-", ""),
    ...(league === "mcbb" || league === "wcbb" ? { conferenceId: 50 } : {}),
    ...(sport === "mma" || sport === "racing" ? { feed: "eventList" } : {}),
  };
}

function gamesFromUpdate(
  league: HomeLeagueId,
  payload: LiveScoreboard,
): LeagueGame[] {
  if (league === "ufc") return normalizeMMAGames(payload as MMAGamesResponse);
  if (league === "f1" || league === "nascarpremier")
    return getRacingSessions(payload.events ?? []);
  return payload.games ?? payload.matches ?? [];
}

function updateScoreItems(
  items: HomeGameItem[],
  games: ReadonlyMap<string, LeagueGame>,
) {
  return items.map((item) => {
    const game = games.get(item.key);
    return game ? { ...item, game: Object.assign({}, item.game, game) } : item;
  });
}

export function useGeneralHomeScores(enabled: boolean, scopeKey: string) {
  const [snapshot, setSnapshot] = useState<
    (GeneralScoresResponse & { scopeKey: string }) | null
  >(null);
  const [failed, setFailed] = useState(false);
  const seedRef = useRef<number | null>(null);
  const pendingLiveScores = useRef<{
    scopeKey: string;
    gamesByDate: Map<string, Map<string, LeagueGame>>;
  } | null>(null);
  const scope = useSportsRequestScope("general-home-scores", {
    enabled,
    scopeKey,
  });
  const { begin, accept, isCurrent, finish, settled, hasData } = scope;

  const refresh = useCallback(
    async (mode: "initial" | "pull" | "retry") => {
      const request = begin();
      if (!request) return;
      if (seedRef.current === null || mode === "pull")
        seedRef.current = createSeed();
      const seed = seedRef.current;
      const gamesByDate = new Map<string, Map<string, LeagueGame>>();
      pendingLiveScores.current = { scopeKey, gamesByDate };
      try {
        const { data } = await apiClient.get<GeneralScoresResponse>(
          "/api/home/scores",
          {
            params: {
              date: dayjs().format("YYYY-MM-DD"),
              timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              seed,
            },
            signal: request.controller.signal,
          },
        );
        if (
          !Array.isArray(data.sections) ||
          !Array.isArray(data.unavailableLeagues) ||
          typeof data.date !== "string"
        )
          throw new Error("Invalid Home scores response");
        if (!accept(request)) return;
        setSnapshot((previous) => {
          const unavailable = new Set(data.unavailableLeagues);
          const retained =
            previous?.date === data.date && previous.scopeKey === scopeKey
              ? previous.sections.flatMap(({ data: items }) =>
                  items.filter(({ league }) => unavailable.has(league)),
                )
              : [];
          let sections = retained.length
            ? sampleGeneralHomeGames(
                [
                  ...data.sections.flatMap((section) => section.data),
                  ...retained,
                ],
                seed,
              )
            : data.sections;
          const newerScores = gamesByDate.get(data.date);
          if (newerScores) {
            sections = groupGeneralHomeGames(
              updateScoreItems(
                sections.flatMap((section) => section.data),
                newerScores,
              ),
            );
          }
          return { ...data, scopeKey, sections };
        });
        setFailed(data.unavailableLeagues.length > 0);
      } catch {
        if (isCurrent(request)) setFailed(true);
      } finally {
        if (pendingLiveScores.current?.gamesByDate === gamesByDate)
          pendingLiveScores.current = null;
        finish(request);
      }
    },
    [accept, begin, finish, isCurrent, scopeKey],
  );

  useEffect(() => {
    if (enabled) void refresh("initial");
  }, [enabled, refresh]);

  const current = hasData && snapshot?.scopeKey === scopeKey ? snapshot : null;
  const sections = current?.sections ?? emptySections;
  const date = current?.date;
  const liveLeagueKey = [
    ...new Set(
      sections.flatMap(({ data }) =>
        data
          .filter(({ game }) => shouldTrackGameUpdates(game))
          .map(({ league }) => league),
      ),
    ),
  ]
    .sort()
    .join(",");

  useFocusEffect(
    useCallback(() => {
      if (!enabled || !date || !liveLeagueKey) return;
      let active = true;
      const leagues = liveLeagueKey.split(",") as HomeLeagueId[];
      const subscriptions = leagues.map((league) =>
        subscribeSportsLive<LiveScoreboard>({
          kind: "scoreboard",
          payload: getSubscription(league, date),
          listener: ({ payload }) => {
            if (!active) return;
            const games = new Map(
              gamesFromUpdate(league, payload).map((game, index) => [
                `${league}:${game.id ?? game.uid ?? `index-${index}`}`,
                game,
              ]),
            );
            const pending = pendingLiveScores.current;
            if (pending?.scopeKey === scopeKey) {
              const recent =
                pending.gamesByDate.get(date) ?? new Map<string, LeagueGame>();
              for (const [key, game] of games) recent.set(key, game);
              pending.gamesByDate.set(date, recent);
            }
            setSnapshot((previous) => {
              if (previous?.scopeKey !== scopeKey || previous.date !== date)
                return previous;
              const items = previous.sections.flatMap(
                (section) => section.data,
              );
              if (!items.some(({ key }) => games.has(key))) return previous;
              return {
                ...previous,
                sections: groupGeneralHomeGames(updateScoreItems(items, games)),
              };
            });
          },
        }),
      );
      return () => {
        active = false;
        subscriptions.forEach((unsubscribe) => unsubscribe());
      };
    }, [date, enabled, liveLeagueKey, scopeKey]),
  );

  return {
    date,
    sections,
    loading: enabled && !settled,
    error: enabled && settled && failed,
    refresh,
  };
}
