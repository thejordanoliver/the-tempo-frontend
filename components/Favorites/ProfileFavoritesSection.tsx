import Button from "@/components/Buttons/Button";
import { LEAGUE_CONFIG, type FavoriteSportId } from "@/constants/leagues";
import { getWCBBTeamLogo } from "@/constants/teamsWCBB";
import { FavoritesSectionStyles } from "@/styles/FavoritesSectionStyles";
import { isFavoriteLeague } from "@/types/favorites";
import { Ionicons } from "@expo/vector-icons";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import PreviewModal, {
  type PreviewItem,
} from "components/Favorites/PreviewModal";
import { Colors } from "constants/styles";
import { getNBATeamLogo } from "constants/teams";
import { getCBTeamLogo } from "constants/teamsCB";
import { getCFBTeamLogo } from "constants/teamsCFB";
import { getMCBBTeamLogo } from "constants/teamsMCBB";
import { getMLBTeamLogo } from "constants/teamsMLB";
import { getNFLTeamLogo } from "constants/teamsNFL";
import { getNHLTeamLogo } from "constants/teamsNHL";
import { getSBTeamLogo } from "constants/teamsSB";
import { getWNBATeamLogo } from "constants/teamsWNBA";
import { useFavoriteTeamsContext } from "contexts/FavoriteTeamsContext";
import { usePreferences } from "contexts/PreferencesContext";
import * as Haptics from "expo-haptics";
import { useSegments } from "expo-router";
import {
  applyFavoriteOrder,
  useReorderProfileFavorites,
} from "hooks/UserHooks/useReorderProfileFavorites";
import type { FavoritesDragScroll } from "hooks/useFavoritesDragScroll";
import { useScopedRouter } from "hooks/useScopedRouter";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  Animated,
  Image,
  LayoutAnimation,
  Pressable,
  Text,
  View,
} from "react-native";
import type { Team } from "types/types";
import { getFavoriteTeamHref } from "utils/favorites/favoriteTeams";
import Subheading from "../Headings/Subheading";
import SortableFavoritesGrid from "./SortableFavoritesGrid";

type Props = {
  favoriteTeams: Team[];
  favoriteSports?: FavoriteSportId[];
  favoriteSportsLoading?: boolean;
  favoriteSportsReady?: boolean;
  itemWidth: number;
  isCurrentUser: boolean;
  fadeAnim: Animated.Value;
  dragScroll: FavoritesDragScroll;
};

type FavoriteSportItem = {
  type: "sport";
  sport: FavoriteSportId;
};

type FavoriteTeamItem = {
  type: "team";
  team: Team;
};

type FavoriteItem = FavoriteSportItem | FavoriteTeamItem;

type FavoriteRow = FavoriteItem[];

type FavoriteSection = {
  key: "sports" | "teams";
  title: string;
  data: FavoriteRow[];
};

const chunkItems = <T,>(items: T[], size: number): T[][] => {
  const rows: T[][] = [];

  for (let index = 0; index < items.length; index += size) {
    rows.push(items.slice(index, index + size));
  }

  return rows;
};

const getLeagueBadgeColor = (league: string) => {
  const badgeColor =
    league === "mcvb"
      ? "#009CDE"
      : league === "wcvb"
        ? "#C2185B"
        : league === "cfb"
          ? "#009CDE"
          : league === "wcbb"
            ? "#C2185B"
            : league === "cb"
              ? "#009CDE"
              : league === "sb"
                ? "#C2185B"
                : league === "mch"
                  ? "#009CDE"
                  : league === "wch"
                    ? "#C2185B"
                    : "#009CDE";

  if (league) return badgeColor;

  return "transparent";
};

const getTeamLogo = (team: Team) => {
  const id = Number(team.id);

  switch (team.league) {
    case "mch":
    case "wch":
    case "mcvb":
    case "wcvb":
      return team.logoLight ?? team.logo;
    case "nfl":
      return getNFLTeamLogo(id, true);

    case "nba":
      return getNBATeamLogo(id, true);

    case "wnba":
      return getWNBATeamLogo(id, true);

    case "cfb":
      return getCFBTeamLogo(id, true);

    case "mcbb":
      return getMCBBTeamLogo(id, true);

    case "wcbb":
      return getWCBBTeamLogo(id, true);

    case "nhl":
      return getNHLTeamLogo(id, true);

    case "mlb":
      return getMLBTeamLogo(id, true);

    case "cb":
      return getCBTeamLogo(id, true);

    case "sb":
      return getSBTeamLogo(id, true);

    default:
      return null;
  }
};

export default function ProfileFavoritesSection({
  favoriteTeams,
  favoriteSports,
  favoriteSportsLoading = false,
  favoriteSportsReady = true,
  itemWidth,
  isCurrentUser,
  fadeAnim,
  dragScroll,
}: Props) {
  const router = useScopedRouter();
  const segments = useSegments();
  const routeSegments = segments as readonly string[];
  const scopedStack = routeSegments.includes("(profile)")
    ? "profile"
    : routeSegments.includes("(explore)")
      ? "explore"
      : null;
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const styles = FavoritesSectionStyles(isDark, itemWidth);
  const [isEditingOrder, setIsEditingOrder] = useState(false);
  const reorder = useReorderProfileFavorites();

  const {
    previewTeam,
    setModalVisible,
    handleLongPress,
    handleRemoveFavorite,
    toggleFavoriteSport,
  } = useFavoriteTeamsContext();
  const [previewSport, setPreviewSport] = useState<FavoriteSportId | null>(
    null,
  );
  const previewSheetRef = useRef<BottomSheetModal>(null);
  const [collapsedSections, setCollapsedSections] = useState<
    Record<FavoriteSection["key"], boolean>
  >({
    sports: false,
    teams: false,
  });

  const showFavoriteSports = favoriteSports !== undefined;

  const sports = useMemo(() => favoriteSports ?? [], [favoriteSports]);

  const showSportsLoader = favoriteSportsLoading && !favoriteSportsReady;
  const sections = useMemo<FavoriteSection[]>(() => {
    const columns = 3;

    const favoriteSportItems: FavoriteSportItem[] = showSportsLoader
      ? []
      : applyFavoriteOrder(sports, reorder.sportOrder).map((sport) => ({
          type: "sport",
          sport,
        }));

    const teamsByKey = new Map(
      favoriteTeams.map((team) => [`${team.league}:${team.id}`, team]),
    );
    const favoriteTeamItems = applyFavoriteOrder(
      [...teamsByKey.keys()],
      reorder.teamOrder,
    ).flatMap<FavoriteTeamItem>((key) => {
      const team = teamsByKey.get(key);
      return team ? [{ type: "team", team }] : [];
    });

    const nextSections: FavoriteSection[] = [];

    if (showFavoriteSports) {
      nextSections.push({
        key: "sports",
        title: "Favorite Sports",
        data: chunkItems(favoriteSportItems, columns),
      });
    }

    nextSections.push({
      key: "teams",
      title: showFavoriteSports || isCurrentUser ? "Favorite Teams" : "",
      data: chunkItems(favoriteTeamItems, columns),
    });

    return nextSections;
  }, [
    favoriteTeams,
    isCurrentUser,
    reorder.sportOrder,
    reorder.teamOrder,
    showFavoriteSports,
    showSportsLoader,
    sports,
  ]);

  const editing = isCurrentUser && isEditingOrder;
  const canReorder =
    isCurrentUser &&
    sections.some(
      (section) =>
        (section.data[0]?.length ?? 0) > 1 &&
        (section.key === "sports" ? reorder.sportsReady : reorder.teamsReady),
    );

  const visibleSections = useMemo(
    () =>
      sections.map((section) => ({
        ...section,
        data: collapsedSections[section.key] ? [] : section.data,
      })),
    [collapsedSections, sections],
  );

  const toggleSection = useCallback((sectionKey: FavoriteSection["key"]) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setCollapsedSections((current) => ({
      ...current,
      [sectionKey]: !current[sectionKey],
    }));
  }, []);

  const navigateToSport = useCallback(
    (sport: FavoriteSportId) => {
      const config = LEAGUE_CONFIG[sport];
      const sportRoute = config.route.split("/").at(-1);

      if (!sportRoute) {
        return;
      }

      if (scopedStack === "profile") {
        router.push({
          pathname: "/(tabs)/(profile)/league/[sport]",
          params: {
            sport: sportRoute,
            league: sport,
            leagueLabel: config.shortName,
          },
        } as any);
        return;
      }

      if (scopedStack === "explore") {
        router.push({
          pathname: "/(tabs)/(explore)/league/[sport]",
          params: {
            sport: sportRoute,
            league: sport,
            leagueLabel: config.shortName,
          },
        } as any);
        return;
      }

      router.push({
        pathname: config.route,
        params: {
          league: sport,
          leagueLabel: config.shortName,
        },
      });
    },
    [router, scopedStack],
  );

  const navigateToTeam = useCallback(
    (team: Team) => {
      const id = team.id;
      const { league } = team;

      if (id == null) return;
      if (!isFavoriteLeague(league)) {
        console.warn(`Unsupported favorite league: ${league}`);
        return;
      }

      const fallbackGroup =
        league === "mcvb" || league === "wcvb" ? "(home)" : undefined;
      const tabGroup = scopedStack
        ? (`(${scopedStack})` as const)
        : fallbackGroup;
      router.push(getFavoriteTeamHref(league, id, tabGroup));
    },
    [router, scopedStack],
  );

  const renderSport = (sport: FavoriteSportId, editing: boolean) => {
    const config = LEAGUE_CONFIG[sport];

    return (
      <Pressable
        key={`sport:${sport}`}
        disabled={editing}
        accessibilityRole={editing ? undefined : "button"}
        accessibilityLabel={
          editing ? config.shortName : `Open ${config.shortName}`
        }
        delayLongPress={300}
        onLongPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(
            (error) =>
              console.warn("Failed to trigger haptic feedback:", error),
          );
          setPreviewSport(sport);
          setModalVisible(true);
          requestAnimationFrame(() => previewSheetRef.current?.present());
        }}
        onPress={() => navigateToSport(sport)}
        style={({ pressed }) => [
          pressed && styles.pressed,
          styles.gridItem,
          {
            backgroundColor: config.color,
          },
        ]}
      >
        <View style={styles.teamItem}>
          <Image source={config.logoLight} style={styles.logo} />

          <Text style={styles.name}>{config.shortName}</Text>
        </View>
        {editing && dragHandle}
      </Pressable>
    );
  };

  const renderTeam = (team: Team, editing: boolean) => {
    const id = team.id;
    const { league } = team;

    const logo = getTeamLogo(team);

    const teamBackgroundColor = team.primaryColor ?? Colors.midTone;

    const showLeagueBadge = [
      "cfb",
      "mcbb",
      "wcbb",
      "cb",
      "sb",
      "mcvb",
      "wcvb",
      "mch",
      "wch",
    ].includes(league);

    const teamName = team.name ?? team.shortName ?? String(id);

    return (
      <Pressable
        disabled={editing}
        accessibilityRole={editing ? undefined : "button"}
        key={`${league}:${id}`}
        delayLongPress={300}
        onLongPress={() => {
          setPreviewSport(null);
          handleLongPress(team);
          requestAnimationFrame(() => previewSheetRef.current?.present());
        }}
        style={({ pressed }) => [
          pressed && styles.pressed,
          styles.gridItem,
          {
            backgroundColor: teamBackgroundColor,
          },
        ]}
        onPress={() => navigateToTeam(team)}
      >
        {showLeagueBadge && (
          <View
            style={[
              styles.sportTag,
              {
                backgroundColor: getLeagueBadgeColor(league),
              },
            ]}
          >
            <Text style={styles.sportTagText}>{league}</Text>
          </View>
        )}

        <View style={styles.teamItem}>
          {logo && <Image source={logo} style={styles.logo} />}
          <Text style={styles.name}>{teamName}</Text>
        </View>
        {editing && dragHandle}
      </Pressable>
    );
  };

  const dragHandle = (
    <View pointerEvents="none" style={styles.dragHandle}>
      <Ionicons name="reorder-three-outline" size={20} color={Colors.white} />
    </View>
  );

  return (
    <>
      <PreviewModal
        sheetRef={previewSheetRef}
        item={
          previewSport
            ? ({ type: "sport", sport: previewSport } satisfies PreviewItem)
            : previewTeam
              ? ({ type: "team", team: previewTeam } satisfies PreviewItem)
              : null
        }
        onClose={() => {
          setModalVisible(false);
          setPreviewSport(null);
        }}
        onGo={() => {
          if (previewSport) {
            previewSheetRef.current?.dismiss();
            navigateToSport(previewSport);
            setModalVisible(false);
            setPreviewSport(null);
            return;
          }

          if (previewTeam) {
            previewSheetRef.current?.dismiss();
            navigateToTeam(previewTeam);
            setModalVisible(false);
          }
        }}
        onRemove={() => {
          if (previewSport) {
            previewSheetRef.current?.dismiss();
            void toggleFavoriteSport(previewSport);
            setModalVisible(false);
            setPreviewSport(null);
            return;
          }

          if (previewTeam) {
            previewSheetRef.current?.dismiss();
            void handleRemoveFavorite(previewTeam);
          }
        }}
        currentUser={isCurrentUser}
      />

      <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
        {visibleSections.map((section, index) => {
          const isCollapsed = collapsedSections[section.key];

          const showEditControl = index === 0 && (editing || canReorder);
          const disabled =
            reorder.saving ||
            (section.key === "sports"
              ? !reorder.sportsReady
              : !reorder.teamsReady);

          return (
            <View key={section.key}>
              {!!section.title && (
                <Subheading
                  collapsible
                  collapsed={isCollapsed}
                  onToggle={() => {
                    if (!reorder.saving) toggleSection(section.key);
                  }}
                  action={
                    showEditControl && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          editing
                            ? "Finish reordering favorites"
                            : "Reorder favorites"
                        }
                        accessibilityState={{ disabled: reorder.saving }}
                        disabled={reorder.saving}
                        style={[
                          styles.reorderButton,
                          reorder.saving && styles.disabledControl,
                        ]}
                        onPress={async () => {
                          if (editing) {
                            if (await reorder.saveOrder())
                              setIsEditingOrder(false);
                          } else {
                            setCollapsedSections({
                              sports: false,
                              teams: false,
                            });
                            setIsEditingOrder(true);
                          }
                        }}
                      >
                        {editing ? (
                          <Text style={styles.reorderLabel}>Done</Text>
                        ) : (
                          <Ionicons
                            name="create-outline"
                            size={18}
                            color={
                              isDark ? Colors.dark.text : Colors.light.text
                            }
                          />
                        )}
                      </Pressable>
                    )
                  }
                >
                  {section.title}
                </Subheading>
              )}
              {index === 0 && editing && reorder.error && (
                <Text
                  accessibilityLiveRegion="polite"
                  style={styles.reorderLabel}
                >
                  Couldn’t save the new order. Try again.
                </Text>
              )}
              {editing && !isCollapsed && (section.data[0]?.length ?? 0) > 1 ? (
                <SortableFavoritesGrid
                  key={section.key}
                  items={section.data.flat().map((item) =>
                    item.type === "sport"
                      ? {
                          id: item.sport,
                          card: renderSport(item.sport, true),
                        }
                      : {
                          id: `${item.team.league}:${item.team.id}`,
                          card: renderTeam(item.team, true),
                        },
                  )}
                  itemWidth={itemWidth}
                  dragScroll={dragScroll}
                  enabled={!disabled}
                  onReorder={(ids) =>
                    section.key === "sports"
                      ? reorder.reorderSports(ids as FavoriteSportId[])
                      : reorder.reorderTeams(ids)
                  }
                />
              ) : (
                section.data.map((row, index) => (
                  <View key={index} style={styles.grid}>
                    {row.map((item) =>
                      item.type === "sport"
                        ? renderSport(item.sport, false)
                        : renderTeam(item.team, false),
                    )}
                  </View>
                ))
              )}
            </View>
          );
        })}
        {isCurrentUser && (
          <View style={styles.buttonContainer}>
            <Button
              onPress={() => router.push("/edit-favorites")}
              isDark={isDark}
            >
              Edit Favorites
            </Button>
          </View>
        )}
      </Animated.View>
    </>
  );
}
