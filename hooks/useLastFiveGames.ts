import { useEffect, useState } from "react";
import type { ImageSourcePropType } from "react-native";
import type { VolleyballGame } from "types/volleyball/volleyball";
import { apiClient } from "utils/apiClient";
import { formatDate } from "utils/common/dateUtils";
import { resolveImage } from "utils/customheader/utils";
import { isGameFinalStatus } from "utils/games/gameStatus";

export type LastFiveGamesSport =
  | "basketball"
  | "baseball"
  | "football"
  | "hockey"
  | "soccer"
  | "volleyball";

export type LastFiveGameResult = {
  id: number | string | null;
  date: string | null;
  homeScore: number;
  awayScore: number;
  isHome: boolean;
  won: boolean;
  opponentId?: number | string | null;
  opponent?:
    | string
    | {
        id?: number | string | null;
        code?: string | null;
        abbreviation?: string | null;
        name?: string | null;
        logo?: string | ImageSourcePropType | null;
      }
    | null;
  opponentLogo?: string | ImageSourcePropType | null;
};

type MatchupLastFiveGames<T = LastFiveGameResult> = {
  homeGames: T[];
  awayGames: T[];
};

const emptyMatchup: MatchupLastFiveGames = { homeGames: [], awayGames: [] };

function teamResults(
  games: (LastFiveGameResult | VolleyballGame)[],
  teamId: number,
): LastFiveGameResult[] {
  return games.flatMap((game) => {
    if ("isHome" in game) return [game];

    if (game.home.id !== teamId && game.away.id !== teamId) return [];

    const homeScore = game.home.setsWon ?? game.home.score;
    const awayScore = game.away.setsWon ?? game.away.score;
    if (homeScore == null || awayScore == null) return [];

    const isHome = game.home.id === teamId;
    const team = isHome ? game.home : game.away;
    const opponent = isHome ? game.away : game.home;
    const date = game.date ?? game.startDate;
    return [
      {
        id: Number(game.id),
        date: date ? formatDate(date) : "",
        homeScore,
        awayScore,
        isHome,
        won:
          team.winner ??
          (isHome ? homeScore > awayScore : awayScore > homeScore),
        opponentId: opponent.id,
        opponent: opponent.code ?? opponent.name ?? "TBD",
        opponentLogo: resolveImage(opponent.logoDark ?? opponent.logo) ?? null,
      },
    ];
  });
}

function isTeamId(id: number | null | undefined): id is number {
  return id != null && Number.isSafeInteger(id) && id > 0;
}

export function useMatchupLastFiveGames(
  homeId: number | null | undefined,
  awayId: number | null | undefined,
  sport: LastFiveGamesSport,
  league: string,
  status: Parameters<typeof isGameFinalStatus>[0],
): MatchupLastFiveGames {
  const path =
    status &&
    !isGameFinalStatus(status) &&
    league &&
    isTeamId(homeId) &&
    isTeamId(awayId)
      ? `/api/games/matchup/last-five/${sport}/${encodeURIComponent(league)}?homeId=${homeId}&awayId=${awayId}`
      : null;
  const [result, setResult] = useState<{
    path: string;
    games: MatchupLastFiveGames;
  } | null>(null);

  useEffect(() => {
    if (!path || !isTeamId(homeId) || !isTeamId(awayId)) return;
    const controller = new AbortController();

    async function fetchMatchup(path: string, homeId: number, awayId: number) {
      try {
        const { data } = await apiClient.get<
          MatchupLastFiveGames<LastFiveGameResult | VolleyballGame>
        >(path, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setResult({
            path,
            games: {
              homeGames: teamResults(data.homeGames, homeId),
              awayGames: teamResults(data.awayGames, awayId),
            },
          });
        }
      } catch (error: unknown) {
        if (!controller.signal.aborted) {
          console.error("Error fetching matchup last five games", error);
        }
      }
    }

    void fetchMatchup(path, homeId, awayId);
    return () => controller.abort();
  }, [path, homeId, awayId]);

  return path !== null && result?.path === path ? result.games : emptyMatchup;
}
