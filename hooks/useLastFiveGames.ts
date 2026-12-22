import { useEffect, useState } from "react";
import type { ImageSourcePropType } from "react-native";
import type { VolleyballGame } from "types/volleyball/volleyball";
import { apiClient } from "utils/apiClient";
import { formatDate } from "utils/common/dateUtils";
import { resolveImage } from "utils/customheader/utils";

export type LastFiveGamesSport =
  | "basketball"
  | "baseball"
  | "football"
  | "hockey"
  | "soccer"
  | "volleyball";

export type LastFiveGameResult = {
  id: number;
  date: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  isHome: boolean;
  won: boolean;
  teamLogo: string | ImageSourcePropType | null;
  opponentId: number | null;
  opponent: string;
  opponentLogo: string | ImageSourcePropType | null;
  opponentLogoLight?: string | ImageSourcePropType | null;
};

function volleyballResults(
  games: VolleyballGame[],
  teamId: number,
): LastFiveGameResult[] {
  return games.flatMap((game) => {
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
        homeTeam: game.home.code ?? game.home.name ?? "TBD",
        awayTeam: game.away.code ?? game.away.name ?? "TBD",
        homeScore,
        awayScore,
        isHome,
        won:
          team.winner ??
          (isHome ? homeScore > awayScore : awayScore > homeScore),
        teamLogo: resolveImage(team.logoDark ?? team.logo) ?? null,
        opponentId: opponent.id,
        opponent: opponent.code ?? opponent.name ?? "TBD",
        opponentLogo: resolveImage(opponent.logoDark ?? opponent.logo) ?? null,
      },
    ];
  });
}

export function useLastFiveGames(
  teamId: number | null | undefined,
  sport: LastFiveGamesSport,
  league: string,
) {
  // Unresolved matchups can contain missing or placeholder (non-positive) IDs.
  const hasTeam =
    typeof teamId === "number" && Number.isInteger(teamId) && teamId > 0;
  const requestKey = hasTeam && league ? `${sport}:${league}:${teamId}` : null;
  const [result, setResult] = useState<{
    requestKey: string;
    games: LastFiveGameResult[];
    error: Error | null;
  } | null>(null);

  useEffect(() => {
    if (!requestKey || teamId == null) return;

    let cancelled = false;
    const path = `api/games/${sport}/team/last-five/${league}/${teamId}`;
    const options = {
      validateStatus: (status: number) =>
        status === 404 || (status >= 200 && status < 300),
    };

    const fetchLastGames = async () => {
      try {
        let games: LastFiveGameResult[];
        if (sport === "volleyball") {
          const response = await apiClient.get<{ games: VolleyballGame[] }>(
            path,
            options,
          );
          games =
            response.status === 404
              ? []
              : volleyballResults(response.data.games, teamId);
        } else {
          const response = await apiClient.get<{ games: LastFiveGameResult[] }>(
            path,
            options,
          );
          games = response.status === 404 ? [] : response.data.games;
        }

        if (!cancelled) {
          setResult({
            requestKey,
            games,
            error: null,
          });
        }
      } catch (requestError: unknown) {
        if (cancelled) return;
        console.error("Error fetching last five games", requestError);
        setResult({
          requestKey,
          games: [],
          error:
            requestError instanceof Error
              ? requestError
              : new Error("Failed to fetch last five games"),
        });
      }
    };

    void fetchLastGames();

    return () => {
      cancelled = true;
    };
  }, [teamId, sport, league, requestKey]);

  const isCurrentResult =
    requestKey !== null && result?.requestKey === requestKey;
  const games = isCurrentResult ? result.games : [];
  const loading = requestKey !== null && !isCurrentResult;
  const error = isCurrentResult ? result.error : null;

  return { games, loading, error };
}
