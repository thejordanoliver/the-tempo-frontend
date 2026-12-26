import CountdownClock from "components/CountdownClock";
import HeadingTwo from "components/Headings/HeadingTwo";
import {
  GameListEmpty,
  GameListError,
} from "components/League/Games/GameListStatus";
import GameCardSkeleton from "components/Skeletons/GameCards/GameCardSkeleton";
import SquareGameCardSkeleton from "components/Skeletons/GameCards/SquareGameCardSkeleton";
import StackedGameCardSkeleton from "components/Skeletons/GameCards/StackedGameCardSkeleton";
import HeaderSkeleton from "components/Skeletons/HeaderSkeleton";
import { usePreferences } from "contexts/PreferencesContext";
import * as Haptics from "expo-haptics";
import { useNavigationBarContentStyle } from "hooks/useNavigationBarContentStyle";
import { useMemo, useState } from "react";
import { SectionList, View, type ImageSourcePropType } from "react-native";
import { LongPressGestureHandler, State } from "react-native-gesture-handler";
import { gameListStyles as styles } from "styles/GamecardStyles/GameListStyles";
import type { VolleyballGame } from "types/volleyball/volleyball";
import { chunkIntoGridRows } from "utils/games/gameGrid";
import VolleyballGamePreviewModal from "./GamePreview/VolleyballGamePreviewModal";
import VolleyballGameCard from "./VolleyballGameCard";
import VolleyballSquareGameCard from "./VolleyballSquareGameCard";
import VolleyballStackedGameCard from "./VolleyballStackedGameCard";

type Props = {
  games: VolleyballGame[];
  loading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  error: Error | null;
  expectedCount?: number;
  showHeaders?: boolean;
  scrollEnabled?: boolean;
  showCountdown?: boolean;
  countdownGame?: VolleyballGame | null;
  teamLogo?: ImageSourcePropType;
  teamName?: string;
  teamColor?: string;
  teamSecondaryColor?: string;
};

type GameRow = (VolleyballGame | null)[];
type ViewMode = ReturnType<typeof usePreferences>["viewMode"];

const seasonSections = [
  { slug: "pre-season", title: "Pre Season" },
  { slug: "regular-season", title: "Regular Season" },
  { slug: "post-season", title: "Postseason" },
  { slug: null, title: "Other Matches" },
];

function groupBySeason(games: VolleyballGame[]) {
  const bySeason = new Map<string | null, VolleyballGame[]>();
  for (const game of games) {
    const slug =
      seasonSections.find((season) => season.slug === game.season.slug)?.slug ??
      null;
    const group = bySeason.get(slug);
    if (group) group.push(game);
    else bySeason.set(slug, [game]);
  }

  return seasonSections.flatMap(({ slug, title }) => {
    const data = bySeason.get(slug);
    return data ? [{ title, data }] : [];
  });
}

function GameListSkeleton({
  count,
  viewMode,
}: {
  count: number;
  viewMode: ViewMode;
}) {
  const slots = Array.from({ length: count }, (_, index) => index);
  if (viewMode === "grid") {
    return (
      <View style={styles.skeletonGridWrapper}>
        {chunkIntoGridRows(slots).map(([first, second]) => (
          <View key={first} style={styles.gridRow}>
            <SquareGameCardSkeleton style={styles.gridItem} />
            {second == null ? (
              <View style={styles.gridItem} />
            ) : (
              <SquareGameCardSkeleton style={styles.gridItem} />
            )}
          </View>
        ))}
      </View>
    );
  }

  const Skeleton =
    viewMode === "list" ? GameCardSkeleton : StackedGameCardSkeleton;
  return (
    <View style={styles.skeletonWrapper}>
      {slots.map((slot) => (
        <Skeleton key={slot} />
      ))}
    </View>
  );
}

export default function VolleyballGamesList({
  games,
  loading,
  refreshing,
  onRefresh,
  error,
  expectedCount = 4,
  showHeaders = false,
  scrollEnabled = true,
  showCountdown = false,
  countdownGame = null,
  teamLogo,
  teamName,
  teamColor,
  teamSecondaryColor,
}: Props) {
  const { resolvedColorScheme, viewMode, viewModeReady } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const isGrid = viewMode === "grid";
  const navigationContentStyle = useNavigationBarContentStyle();
  const [previewGame, setPreviewGame] = useState<VolleyballGame | null>(null);

  const gameSections = useMemo(
    () =>
      games.length === 0
        ? []
        : showHeaders
          ? groupBySeason(games)
          : [{ title: "All", data: games }],
    [games, showHeaders],
  );
  const rowSections = useMemo(
    () =>
      gameSections.map(({ title, data }) => ({
        title,
        data: isGrid ? chunkIntoGridRows(data) : data.map((game) => [game]),
      })),
    [gameSections, isGrid],
  );
  const countdown =
    showHeaders && showCountdown && countdownGame ? (
      <CountdownClock
        game={countdownGame}
        loading={loading}
        teamLogo={teamLogo}
        teamName={teamName}
        teamColor={teamColor}
        teamSecondaryColor={teamSecondaryColor}
      />
    ) : undefined;

  if (!viewModeReady) return null;

  if (loading && !(refreshing && games.length > 0)) {
    const skeletonSections =
      gameSections.length > 0
        ? gameSections.map(({ title, data }) => ({ title, count: data.length }))
        : [{ title: "All", count: expectedCount }];
    return (
      <View>
        {countdown}
        {skeletonSections.map(({ title, count }) => (
          <View key={title}>
            {showHeaders && <HeaderSkeleton style={styles.headerSkeleton} />}
            <GameListSkeleton count={count} viewMode={viewMode} />
          </View>
        ))}
      </View>
    );
  }

  if (error) {
    return (
      <GameListError
        isDark={isDark}
        items="matches"
        refreshing={refreshing}
        onRefresh={onRefresh}
      />
    );
  }

  const GameCard = isGrid
    ? VolleyballSquareGameCard
    : viewMode === "list"
      ? VolleyballGameCard
      : VolleyballStackedGameCard;

  const renderCard = (game: VolleyballGame) => (
    <LongPressGestureHandler
      key={game.id}
      minDurationMs={300}
      onHandlerStateChange={({ nativeEvent }) => {
        if (nativeEvent.state === State.ACTIVE) {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setPreviewGame(game);
        }
      }}
    >
      <View style={isGrid ? styles.gridItem : undefined}>
        <GameCard game={game} />
      </View>
    </LongPressGestureHandler>
  );

  return (
    <>
      <SectionList<GameRow, { title: string }>
        sections={rowSections}
        keyExtractor={([game], index) => game?.id ?? String(index)}
        renderItem={({ item }) =>
          isGrid ? (
            <View style={styles.gridRow}>
              {item.map((game) =>
                game ? (
                  renderCard(game)
                ) : (
                  <View key="empty" style={styles.gridItem} />
                ),
              )}
            </View>
          ) : item[0] ? (
            renderCard(item[0])
          ) : null
        }
        renderSectionHeader={({ section }) =>
          showHeaders ? (
            <HeadingTwo isDark={isDark}>{section.title}</HeadingTwo>
          ) : null
        }
        refreshing={refreshing}
        onRefresh={onRefresh}
        scrollEnabled={scrollEnabled}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={countdown}
        ItemSeparatorComponent={
          isGrid ? undefined : () => <View style={{ height: 12 }} />
        }
        contentContainerStyle={navigationContentStyle(
          isGrid ? styles.gridListContainer : styles.contentContainer,
        )}
        ListEmptyComponent={
          <GameListEmpty
            isDark={isDark}
            refreshing={refreshing}
            items="matches"
          />
        }
      />
      {previewGame && (
        <VolleyballGamePreviewModal
          key={previewGame.id}
          game={previewGame}
          onClose={() => setPreviewGame(null)}
        />
      )}
    </>
  );
}
