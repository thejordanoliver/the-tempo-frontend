import type { FavoriteSportId } from "constants/leagues";
import { useFavoriteTeamsContext } from "contexts/FavoriteTeamsContext";
import { useRef, useState } from "react";

export function applyFavoriteOrder<T>(
  favorites: T[],
  order: readonly T[] | null,
): T[] {
  if (!order) return favorites;

  const membership = new Set(favorites);
  const sorted = order.filter((item) => membership.has(item));
  const reordered = new Set(sorted);
  let index = 0;
  // Keep the slots of favorites outside the draft, including unloaded teams.
  return favorites.map((item) =>
    reordered.has(item) ? sorted[index++] : item,
  );
}

export function useReorderProfileFavorites() {
  const {
    favorites,
    ready,
    teamFavoritesLoading,
    syncFavorites,
    favoriteSports,
    favoriteSportsReady,
    favoriteSportsLoading,
    favoriteSportsSaving,
    updateFavoriteSports,
  } = useFavoriteTeamsContext();
  const [teamOrder, setTeamOrder] = useState<string[] | null>(null);
  const [sportOrder, setSportOrder] = useState<FavoriteSportId[] | null>(null);
  const savingRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  const teamsReady = ready && !teamFavoritesLoading;
  const sportsReady =
    favoriteSportsReady && !favoriteSportsLoading && !favoriteSportsSaving;

  async function saveOrder() {
    if (savingRef.current) return false;

    const nextTeams = applyFavoriteOrder<string>(favorites, teamOrder);
    const nextSports = applyFavoriteOrder(favoriteSports, sportOrder);
    const teamsChanged = nextTeams.some(
      (item, index) => item !== favorites[index],
    );
    const sportsChanged = nextSports.some(
      (item, index) => item !== favoriteSports[index],
    );

    savingRef.current = true;
    setSaving(true);
    setError(false);

    try {
      const [teams, sports] = await Promise.allSettled([
        teamsChanged ? teamsReady && syncFavorites(nextTeams) : true,
        sportsChanged ? sportsReady && updateFavoriteSports(nextSports) : true,
      ]);
      const teamsSaved = teams.status === "fulfilled" && teams.value;
      const sportsSaved = sports.status === "fulfilled" && sports.value;

      if (teamsSaved) setTeamOrder(null);
      if (sportsSaved) setSportOrder(null);
      setError(!teamsSaved || !sportsSaved);
      return teamsSaved && sportsSaved;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return {
    teamsReady,
    sportsReady,
    saving,
    error,
    teamOrder,
    sportOrder,
    reorderTeams: setTeamOrder,
    reorderSports: setSportOrder,
    saveOrder,
  };
}
