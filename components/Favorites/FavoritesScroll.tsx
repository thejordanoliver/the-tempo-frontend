import { Ionicons } from "@expo/vector-icons";
import ListStatus from "components/ListStatus";
import FavoritesScrollSkeleton from "components/Skeletons/FavoritesScrollSkeleton";
import { LEAGUE_CONFIG } from "constants/leagues";
import { Colors } from "constants/styles";
import { useFavoriteTeamsContext } from "contexts/FavoriteTeamsContext";
import * as Haptics from "expo-haptics";
import type { Href } from "expo-router";
import { useScopedRouter } from "hooks/useScopedRouter";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  Text,
  View,
  type ListRenderItem,
} from "react-native";
import {
  FAVORITES_RAIL_CELL_WIDTH,
  FavoritesScrollStyles,
} from "styles/HomeStyles/FavoritesScrollStyles";
import {
  isFavoriteLeague,
  type FavoriteItem,
  type FavoriteLeagueItem,
  type FavoriteTeamItem,
} from "types/favorites";
import {
  getFavoriteBaseTeam,
  getFavoriteTeamHref,
} from "utils/favorites/favoriteTeams";
import { FavoritesTab } from "./FavoritesTab";

type Props = {
  isDark: boolean;
  onInteractionChange: (interacting: boolean) => void;
};

const FAVORITE_NAVIGATION_LOCK_MS = 750;

function getItemLayout(
  _: ArrayLike<FavoriteItem> | null | undefined,
  index: number,
) {
  return {
    length: FAVORITES_RAIL_CELL_WIDTH,
    offset: FAVORITES_RAIL_CELL_WIDTH * index,
    index,
  };
}

export default function FavoritesScroll({
  isDark,
  onInteractionChange,
}: Props) {
  const router = useScopedRouter();
  const styles = useMemo(() => FavoritesScrollStyles(isDark), [isDark]);
  const navigationUnlockTimer = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const {
    favorites: favoriteTeamIds,
    allTeams,
    teamFavoritesLoading,
    teamFavoritesError,
    directoryLoading,
    directoryError,
    refreshDirectory,
    ready: teamsReady,
    loadFavorites,
    refreshFavorites,
    favoriteSports,
    favoriteSportsLoadError,
    favoriteSportsLoading,
    loadFavoriteSports,
    favoriteSportsReady,
    userId,
  } = useFavoriteTeamsContext();

  const [retry, setRetry] = useState<{
    userId: number | null;
    title: string;
  } | null>(null);
  const pendingRetry = retry?.userId === userId ? retry : null;

  const teamData = useMemo<FavoriteTeamItem[]>(() => {
    return favoriteTeamIds.reduce<FavoriteTeamItem[]>((teams, favorite) => {
      const separatorIndex = favorite.indexOf(":");

      if (separatorIndex === -1) {
        return teams;
      }

      const league = favorite.slice(0, separatorIndex);

      const favoriteId = favorite.slice(separatorIndex + 1);

      if (!isFavoriteLeague(league) || !favoriteId) {
        return teams;
      }

      const baseTeam =
        getFavoriteBaseTeam(league, favoriteId) ??
        allTeams.find(
          (team) => team.league === league && String(team.id) === favoriteId,
        );

      if (!baseTeam) {
        return teams;
      }

      teams.push({
        ...baseTeam,
        kind: "team",
        id: favoriteId,
        code: baseTeam.code ?? "",
        league,
        key: `${league}:${favoriteId}`,
        color: baseTeam.primaryColor ?? undefined,
      });

      return teams;
    }, []);
  }, [allTeams, favoriteTeamIds]);

  const leagueData = useMemo<FavoriteLeagueItem[]>(() => {
    return favoriteSports.map((sport) => {
      const config = LEAGUE_CONFIG[sport];

      return {
        kind: "league",
        id: sport,
        league: sport,
        name: config.shortName,
        logo: config.logoLight,
        color: config.color,
        key: `league:${sport}`,
      };
    });
  }, [favoriteSports]);

  const data = useMemo(
    () => [...leagueData, ...teamData],
    [leagueData, teamData],
  );

  useEffect(
    () => () => {
      if (navigationUnlockTimer.current) {
        clearTimeout(navigationUnlockTimer.current);
        navigationUnlockTimer.current = null;
      }
    },
    [],
  );

  const pushOnce = useCallback(
    (href: Href) => {
      if (navigationUnlockTimer.current) return;

      navigationUnlockTimer.current = setTimeout(() => {
        navigationUnlockTimer.current = null;
      }, FAVORITE_NAVIGATION_LOCK_MS);

      void Haptics.selectionAsync().catch(() => {});
      router.push(href);
    },
    [router],
  );

  const handleFavoritePress = useCallback(
    (item: FavoriteItem) => {
      if (item.kind === "league") {
        const config = LEAGUE_CONFIG[item.id];
        const sport = config.route.split("/").at(-1);

        if (!sport) {
          return;
        }

        pushOnce({
          pathname: "/(tabs)/(home)/league/[sport]",
          params: {
            sport,
            league: item.id,
            leagueLabel: config.shortName,
          },
        });
        return;
      }

      pushOnce(getFavoriteTeamHref(item.league, item.id, "(home)"));
    },
    [pushOnce],
  );

  const renderItem = useCallback<ListRenderItem<FavoriteItem>>(
    ({ item }) => (
      <FavoritesTab
        item={item}
        onPressItem={handleFavoritePress}
        styles={styles}
      />
    ),
    [handleFavoritePress, styles],
  );

  const lastLeagueKey = leagueData.at(-1)?.key;
  const showSectionDivider = lastLeagueKey !== undefined && teamData.length > 0;
  const renderItemSeparator = useCallback(
    ({ leadingItem }: { leadingItem?: FavoriteItem }) =>
      leadingItem?.key === lastLeagueKey ? (
        <View pointerEvents="none" style={styles.sectionDividerSlot}>
          <View style={styles.sectionDivider} />
        </View>
      ) : null,
    [lastLeagueKey, styles],
  );

  const hasFavorites = favoriteTeamIds.length > 0 || favoriteSports.length > 0;

  const renderFooter = useCallback(
    () => (
      <View style={styles.cell}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hasFavorites ? "Edit favorites" : "Add favorites"}
          onPress={() => pushOnce("/(tabs)/(home)/edit-favorites")}
          style={({ pressed }) => [
            styles.tabContainer,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.editIcon}>
            <Ionicons
              name={hasFavorites ? "create" : "add"}
              size={28}
              color={isDark ? Colors.dark.background : Colors.light.background}
            />
          </View>
          <View style={styles.labelContainer}>
            <Text style={styles.tabLabel}>
              {hasFavorites ? "Edit" : "Add favorites"}
            </Text>
          </View>
        </Pressable>
      </View>
    ),
    [hasFavorites, isDark, pushOnce, styles],
  );

  const hasMissingTeams = favoriteTeamIds.length > teamData.length;
  const teamsUnavailable = hasMissingTeams && !directoryLoading;
  const sportsLoading =
    userId !== null && !favoriteSportsReady && !favoriteSportsLoadError;
  const teamError = teamFavoritesError || teamsUnavailable;
  let errorTitle = pendingRetry?.title ?? null;
  if (!errorTitle) {
    if (teamError && favoriteSportsLoadError) {
      errorTitle = "Couldn’t load all favorites";
    } else if (teamError) {
      errorTitle =
        teamData.length > 0
          ? "Some favorite teams are unavailable"
          : "Favorite teams are unavailable";
    } else if (favoriteSportsLoadError) {
      errorTitle = "Favorite sports are unavailable";
    }
  }
  const canRetryDirectory = teamsUnavailable && !!directoryError;
  const canRetry =
    teamFavoritesError || !!favoriteSportsLoadError || canRetryDirectory;
  const favoritesLoading =
    !pendingRetry &&
    (!teamsReady ||
      teamFavoritesLoading ||
      sportsLoading ||
      (hasMissingTeams && directoryLoading));

  // Release the Home pager if loading replaces the list during a touch.
  useEffect(() => {
    if (!favoritesLoading) return () => onInteractionChange(false);
  }, [favoritesLoading, onInteractionChange]);

  if (favoritesLoading) {
    return <FavoritesScrollSkeleton />;
  }

  const retryFavorites = async () => {
    if (!errorTitle || pendingRetry) return;
    const request = { userId, title: errorTitle };
    setRetry(request);
    try {
      await Promise.allSettled([
        teamFavoritesError &&
          (userId === null ? loadFavorites() : refreshFavorites()),
        favoriteSportsLoadError && loadFavoriteSports(favoriteSportsReady),
        canRetryDirectory && refreshDirectory(),
      ]);
    } finally {
      setRetry((current) => (current === request ? null : current));
    }
  };

  return (
    <>
      <FlatList
        data={data}
        horizontal
        keyExtractor={(item) => item.key}
        getItemLayout={getItemLayout}
        showsHorizontalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        style={styles.scroll}
        contentContainerStyle={[
          styles.container,
          errorTitle && styles.withStatus,
        ]}
        directionalLockEnabled
        nestedScrollEnabled
        renderItem={renderItem}
        ItemSeparatorComponent={
          showSectionDivider ? renderItemSeparator : undefined
        }
        ListFooterComponent={renderFooter}
        onTouchStart={() => onInteractionChange(true)}
        onTouchEnd={() => onInteractionChange(false)}
        onTouchCancel={() => onInteractionChange(false)}
      />
      {errorTitle ? (
        <ListStatus
          isDark={isDark}
          title={errorTitle}
          retry={
            canRetry || pendingRetry
              ? {
                  onPress: () => void retryFavorites(),
                  label: "Try again to load favorites",
                  pending:
                    !!pendingRetry ||
                    (!!favoriteSportsLoadError && favoriteSportsLoading),
                }
              : undefined
          }
        />
      ) : null}
    </>
  );
}
