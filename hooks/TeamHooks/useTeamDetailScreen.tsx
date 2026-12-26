import { CustomHeader } from "components/CustomHeader";
import { GameHeaderPlaceholder } from "components/CustomHeader/GameHeaderPlaceholder";
import type { HeaderImageSource } from "utils/customheader/types";
import { useFavoriteTeamsContext } from "contexts/FavoriteTeamsContext";
import { useNotifications } from "contexts/NotificationContext";
import { usePreferences } from "contexts/PreferencesContext";
import { useNavigation } from "expo-router";
import { useScopedRouter } from "hooks/useScopedRouter";
import { useTeamTabs } from "hooks/LeagueHooks/useLeagueTabs";
import { usePagerTabScrollProgress } from "hooks/usePagerTabScrollProgress";
import useTeams from "hooks/useTeams";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";

type TeamHeaderConfig = {
  league: string;
  teamId: number;
  notificationTeamId?: number;
  teamName?: string | null;
  title?: string;
  showTeamNameAsTitle?: boolean;
  teamColor: string;
  logo: HeaderImageSource;
  favorite?: { lookupId: number; toggleId: number };
  favoriteLeague?: string;
  infoEnabled?: boolean;
  notificationsEnabled?: boolean;
};

type TeamDetailConfig = {
  tabLeague: string;
  header: TeamHeaderConfig;
  loading: boolean;
  useStoredTeamIdentity?: boolean;
};

export function useTeamDetailScreen({
  tabLeague,
  header,
  loading: contentLoading,
  useStoredTeamIdentity = false,
}: TeamDetailConfig) {
  const navigation = useNavigation();
  const router = useScopedRouter();
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const { toggleFavorite, isFavorite } = useFavoriteTeamsContext();
  const { toggleNotifications, isNotified } = useNotifications();
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) setModalVisible(false);
    });
    return () => {
      cancelled = true;
    };
  }, [header.league, header.teamId]);
  const detailsLeague = ["socc", "msoc", "wsoc"].includes(
    tabLeague.trim().toLowerCase(),
  )
    ? "socc"
    : header.league;
  const {
    teamDetails,
    loading: teamDetailsLoading,
    error: teamDetailsError,
    refetch: refreshTeamDetails,
  } = useTeams(detailsLeague, header.teamId);
  const loading =
    contentLoading || (useStoredTeamIdentity && teamDetailsLoading);
  const storedTeam = useStoredTeamIdentity ? teamDetails : null;
  const teamName = storedTeam?.name ?? header.teamName;
  const title =
    header.title ??
    (header.showTeamNameAsTitle ? (teamName ?? undefined) : undefined);
  const teamColor = storedTeam?.primaryColor ?? header.teamColor;
  const logo = storedTeam?.logoDark || storedTeam?.logo || header.logo;
  const { tabs, selectedTab, setSelectedTab, hasVisitedTab } =
    useTeamTabs(tabLeague);
  const { scrollProgress, handlePageScroll, syncPageScrollProgress } =
    usePagerTabScrollProgress();

  const handleTabPress = useCallback(
    (tab: string) => {
      const index = tabs.indexOf(tab);
      if (index < 0) return;
      setSelectedTab(tab);
    },
    [setSelectedTab, tabs],
  );

  const handlePageChange = useCallback(
    (index: number) => {
      const tab = tabs[index];
      if (!tab) return;
      syncPageScrollProgress(index);
      setSelectedTab(tab);
    },
    [setSelectedTab, syncPageScrollProgress, tabs],
  );

  const runRefresh = useCallback(async (refresh: () => Promise<void>) => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, []);

  const favoriteLookupId =
    header.favorite?.lookupId ??
    (storedTeam?.isActive ? storedTeam.id : undefined);
  const favoriteToggleId = header.favorite?.toggleId ?? favoriteLookupId;
  const notificationTeamId =
    favoriteToggleId ?? header.notificationTeamId ?? header.teamId;
  const favoriteLeague = header.favoriteLeague ?? header.league;
  const notificationLeague =
    favoriteLeague === "socc" ? favoriteLeague : header.league;
  const favorited =
    favoriteLookupId !== undefined
      ? isFavorite(favoriteLeague, favoriteLookupId)
      : false;

  useLayoutEffect(() => {
    if (loading) {
      navigation.setOptions({ header: () => <GameHeaderPlaceholder /> });
      return;
    }

    navigation.setOptions({
      header: () => (
        <CustomHeader
          title={title}
          teamId={header.teamId}
          logo={logo}
          teamName={teamName}
          teamColor={teamColor}
          onBack={router.back}
          isTeamScreen
          isFavorite={favorited}
          onToggleFavorite={
            favoriteToggleId === undefined
              ? undefined
              : () => toggleFavorite(favoriteLeague, favoriteToggleId)
          }
          onToggleNotifications={
            header.notificationsEnabled === false
              ? undefined
              : () =>
                  void toggleNotifications(
                    notificationLeague,
                    notificationTeamId,
                  )
          }
          isNotified={
            header.notificationsEnabled !== false &&
            isNotified(notificationLeague, notificationTeamId)
          }
          onOpenInfo={
            header.infoEnabled ? () => setModalVisible(true) : undefined
          }
          league={header.league}
        />
      ),
    });
  }, [
    loading,
    navigation,
    router,
    isDark,
    header.league,
    title,
    header.teamId,
    notificationTeamId,
    notificationLeague,
    logo,
    teamName,
    teamColor,
    header.infoEnabled,
    header.notificationsEnabled,
    favoriteLeague,
    favoriteToggleId,
    favorited,
    toggleFavorite,
    toggleNotifications,
    isNotified,
  ]);

  return {
    loading,
    teamDetails,
    teamDetailsLoading,
    teamDetailsError,
    refreshTeamDetails,
    teamInfo: {
      enabled: header.infoEnabled,
      league: detailsLeague,
      teamId: header.teamId,
      teamLogo: logo,
      teamColor,
    },
    isDark,
    tabs,
    selectedTab,
    hasVisitedTab,
    scrollProgress,
    handlePageScroll,
    handleTabPress,
    handlePageChange,
    refreshing,
    runRefresh,
    modalVisible,
    setModalVisible,
  };
}
