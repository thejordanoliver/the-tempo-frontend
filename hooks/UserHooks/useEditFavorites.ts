import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert } from "react-native";
import type { EditFavoritesHeaderTab } from "components/CustomHeader";
import type { FavoriteSportId } from "constants/leagues";
import { useFavoriteTeamsContext } from "contexts/FavoriteTeamsContext";
import { useScopedRouter } from "hooks/useScopedRouter";
import { buildFavoriteTeamKey, type FavoriteTeamKey } from "types/favorites";
import { isEligibleFavoriteTeam } from "utils/favorites/favoriteTeamEligibility";

// Drafts and searches stay local until Save; leaving the screen discards edits.
export function useEditFavorites(
  selectedTab: EditFavoritesHeaderTab,
  onComplete?: () => void,
) {
  const router = useScopedRouter();
  const {
    favorites,
    syncFavorites,
    isLoading,
    ready: favoriteTeamsReady,
    allTeams,
    userId,
    favoriteSports,
    favoriteSportsLoading,
    favoriteSportsSaving,
    favoriteSportsReady,
    favoriteSportsLoadError,
    loadFavoriteSports,
    updateFavoriteSports,
  } = useFavoriteTeamsContext();

  const [teamSearch, setTeamSearch] = useState("");
  const [sportSearch, setSportSearch] = useState("");
  const [draftFavoriteTeams, setDraftFavoriteTeams] = useState<
    FavoriteTeamKey[]
  >([]);
  const [favoriteTeamsDirty, setFavoriteTeamsDirty] = useState(false);
  const [draftFavoriteSports, setDraftFavoriteSports] = useState<
    FavoriteSportId[]
  >([]);
  const [favoriteSportsDirty, setFavoriteSportsDirty] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const savePending = useRef(false);

  const finish = useCallback(() => {
    if (onComplete) onComplete();
    else router.back();
  }, [onComplete, router]);

  useEffect(() => {
    void loadFavoriteSports();
  }, [loadFavoriteSports]);

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      setDraftFavoriteTeams([]);
      setFavoriteTeamsDirty(false);
      setDraftFavoriteSports([]);
      setFavoriteSportsDirty(false);

      setTeamSearch("");
      setSportSearch("");
    });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      if (!favoriteTeamsReady || favoriteTeamsDirty) {
        return;
      }

      setDraftFavoriteTeams(favorites);
    });

    return () => {
      cancelled = true;
    };
  }, [favoriteTeamsDirty, favoriteTeamsReady, favorites, userId]);

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      if (!favoriteSportsReady || favoriteSportsDirty) {
        return;
      }

      setDraftFavoriteSports(favoriteSports);
    });

    return () => {
      cancelled = true;
    };
  }, [favoriteSports, favoriteSportsDirty, favoriteSportsReady, userId]);

  const activeSearch = selectedTab === "teams" ? teamSearch : sportSearch;

  const filteredTeams = useMemo(() => {
    const query = teamSearch.trim().toLowerCase();

    return allTeams.filter((team) => {
      if (!isEligibleFavoriteTeam(team)) {
        return false;
      }

      if (!query) {
        return true;
      }

      const teamName = team.fullName ?? team.name ?? "";

      return (
        teamName.toLowerCase().includes(query) ||
        team.league.toLowerCase().includes(query)
      );
    });
  }, [allTeams, teamSearch]);

  const handleSearchChange = useCallback(
    (value: string) => {
      if (selectedTab === "teams") {
        setTeamSearch(value);
        return;
      }

      setSportSearch(value);
    },
    [selectedTab],
  );

  const handleToggleFavoriteSport = useCallback((league: FavoriteSportId) => {
    if (savePending.current) return;
    setDraftFavoriteSports((current) => {
      if (current.includes(league)) {
        return current.filter((favorite) => favorite !== league);
      }

      return [...current, league];
    });

    setFavoriteSportsDirty(true);
  }, []);

  const handleToggleFavoriteTeam = useCallback((league: string, id: string) => {
    if (savePending.current) return;
    const key = buildFavoriteTeamKey(league, id);

    if (!key) {
      return;
    }

    setDraftFavoriteTeams((current) =>
      current.includes(key)
        ? current.filter((favorite) => favorite !== key)
        : [...current, key],
    );
    setFavoriteTeamsDirty(true);
  }, []);

  const handleSave = useCallback(async () => {
    if (
      savePending.current ||
      !userId ||
      !favoriteTeamsReady ||
      !favoriteSportsReady
    ) {
      return;
    }

    savePending.current = true;
    setSaving(true);
    setSaveError("");

    try {
      const [teamsSaved, sportsSaved] = await Promise.all([
        favoriteTeamsDirty
          ? syncFavorites(draftFavoriteTeams)
          : Promise.resolve(true),

        favoriteSportsDirty
          ? updateFavoriteSports(draftFavoriteSports)
          : Promise.resolve(true),
      ]);

      if (teamsSaved && sportsSaved) {
        finish();
        return;
      }

      if (teamsSaved) setFavoriteTeamsDirty(false);
      if (sportsSaved) setFavoriteSportsDirty(false);

      const message = !sportsSaved
        ? "Your previous favorite sports are still saved. Please try again."
        : "Your favorite sports were saved, but your teams could not be saved. Please try again.";

      if (onComplete) setSaveError(message);
      else Alert.alert("Couldn’t save favorites", message);
    } catch (error) {
      console.error("Failed to save favorites:", error);

      const message = "Couldn’t save your favorites. Please try again.";
      if (onComplete) setSaveError(message);
      else Alert.alert("Couldn’t save favorites", message);
    } finally {
      savePending.current = false;
      setSaving(false);
    }
  }, [
    draftFavoriteSports,
    draftFavoriteTeams,
    favoriteSportsDirty,
    favoriteSportsReady,
    favoriteTeamsDirty,
    favoriteTeamsReady,
    finish,
    onComplete,
    syncFavorites,
    updateFavoriteSports,
    userId,
  ]);

  const handleCancel = useCallback(() => {
    if (!savePending.current) finish();
  }, [finish]);

  const screenBusy =
    isLoading || favoriteSportsLoading || favoriteSportsSaving || saving;

  return {
    activeSearch,
    sportSearch,
    filteredTeams,
    draftFavoriteTeams,
    draftFavoriteSports,
    teamsLoading: isLoading || !favoriteTeamsReady,
    sportsLoading: favoriteSportsLoading,
    sportsSaving: favoriteSportsSaving || saving,
    saving,
    screenBusy,
    saveDisabled:
      screenBusy || !userId || !favoriteTeamsReady || !favoriteSportsReady,
    saveError,
    sportsLoadFailed: Boolean(favoriteSportsLoadError),
    retrySports: () => void loadFavoriteSports(true),
    handleSearchChange,
    handleToggleFavoriteTeam,
    handleToggleFavoriteSport,
    handleSave,
    handleCancel,
  };
}
