import { useFavoriteTeamsContext } from "contexts/FavoriteTeamsContext";
import { useMemo } from "react";
import type { LeagueType, Team } from "types/types";

export function useProfileFavorites(currentUserId: number | null) {
  const {
    allTeams,
    directoryLoading,
    favorites,
    favoriteSports,
    favoriteSportsError,
    favoriteSportsLoading,
    favoriteSportsReady,
    ready: favoriteTeamsReady,
    userId: favoritesUserId,
  } = useFavoriteTeamsContext();

  const favoriteTeamsWithLeague = useMemo<Team[]>(() => {
    return favorites
      .map((favorite): Team | null => {
        const [league, id] = favorite.split(":");
        const team = allTeams.find(
          (item) => item.league === league && String(item.id) === id,
        );

        if (!team) return null;

        return {
          ...team,
          city: team.city ?? undefined,
          location: team.location ?? undefined,
          league: league as LeagueType,
        };
      })
      .filter((team): team is Team => team !== null);
  }, [allTeams, favorites]);

  const waitingForFavorites =
    currentUserId !== null &&
    (!favoriteTeamsReady ||
      (favoritesUserId === currentUserId &&
        !favoriteSportsReady &&
        !favoriteSportsError) ||
      (directoryLoading && favoriteTeamsWithLeague.length < favorites.length));

  return {
    favoriteTeamsWithLeague,
    favoriteSports,
    favoriteSportsLoading,
    favoriteSportsReady,
    waitingForFavorites,
  };
}
