import {
  GameListEmpty,
  GameListError,
} from "components/League/Games/GameListStatus";
import GameCardSkeleton from "components/Skeletons/GameCards/GameCardSkeleton";
import SquareGameCardSkeleton from "components/Skeletons/GameCards/SquareGameCardSkeleton";
import StackedGameCardSkeleton from "components/Skeletons/GameCards/StackedGameCardSkeleton";
import { usePreferences } from "contexts/PreferencesContext";
import * as Haptics from "expo-haptics";
import { useNavigationBarContentStyle } from "hooks/useNavigationBarContentStyle";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  SectionList,
  SectionListData,
  View,
  ViewStyle,
} from "react-native";
import { LongPressGestureHandler, State } from "react-native-gesture-handler";
import { gameListStyles } from "styles/GamecardStyles/GameListStyles";
import GamePreviewModal from "../GamePreview/SoccerGamePreviewModal";
import SoccerGameCard from "./SoccerGameCard";
import SoccerSquareGameCard from "./SoccerSquareGameCard";
import SoccerStackedGameCard from "./SoccerStackedGameCard";

type Props = {
  games: any[];
  loading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  error: Error | string | null;
  expectedCount?: number;
  day?: "todayTomorrow";
  showHeaders?: boolean;
  scrollEnabled?: boolean;
  isEPL?: boolean;
};

type GameSection = {
  title: string;
  data: any[];
};

export default function GamesList({
  games,
  loading,
  refreshing,
  onRefresh,
  error,
  expectedCount,
  showHeaders,
  scrollEnabled = true,
}: Props) {
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const { viewMode, viewModeReady } = usePreferences();
  const navigationContentStyle = useNavigationBarContentStyle();
  const styles = gameListStyles;

  const [previewGame, setPreviewGame] = useState<any | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  /* ----------------------------- Sections ----------------------------- */

  const sections: GameSection[] = useMemo(() => {
    if (games.length === 0) return [];
    if (!showHeaders) return [{ title: "All", data: games }];
    return [{ title: "Regular Season", data: games }];
  }, [games, showHeaders]);

  /* --------------------------- Interactions ---------------------------- */

  const handleLongPress = (game: any) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPreviewGame(game);
    setModalVisible(true);
  };

  /* -------------------------- Game Renderer ---------------------------- */

  const renderGameCard = (game: any) => {
    if ((game as any)?._isPlaceholder) {
      return <View style={styles.gridItem} />;
    }

    const wrapper = (children: React.ReactNode) => (
      <LongPressGestureHandler
        key={game?.game?.id ?? game?.id}
        minDurationMs={300}
        onHandlerStateChange={({ nativeEvent }) => {
          if (nativeEvent.state === State.ACTIVE) handleLongPress(game);
        }}
      >
        <View style={viewMode === "grid" ? styles.gridItem : undefined}>
          {children}
        </View>
      </LongPressGestureHandler>
    );

    if (viewMode === "list") {
      return wrapper(<SoccerGameCard game={game} />);
    }

    if (viewMode === "grid") {
      return wrapper(<SoccerSquareGameCard game={game} />);
    }

    return wrapper(<SoccerStackedGameCard game={game} />);
  };

  /* --------------------------- Skeletons ------------------------------- */

  const renderSkeletons = (count: number) => {
    if (viewMode === "list") {
      return (
        <View style={styles.skeletonWrapper}>
          {Array.from({ length: count }).map((_, i) => (
            <GameCardSkeleton key={`list-skel-${i}`} />
          ))}
        </View>
      );
    }

    if (viewMode === "grid") {
      const skeletons = Array.from({ length: count }).map((_, i) => ({
        _id: `grid-skel-${i}`,
      }));

      // Add placeholder if odd count
      const dataWithPlaceholder =
        count % 2 === 1
          ? [...skeletons, { _id: `grid-skel-placeholder` }]
          : skeletons;

      return (
        <FlatList
          data={dataWithPlaceholder}
          keyExtractor={(item) => item._id}
          numColumns={2}
          renderItem={({ item, index }) => {
            if (item._id.includes("placeholder")) {
              return (
                <View
                  style={[styles.gridItem, { backgroundColor: "transparent" }]}
                />
              );
            }

            const isLastOdd = count % 2 === 1 && index === count - 1;

            const itemStyle: ViewStyle = {
              flex: 1,
              marginLeft: isLastOdd ? 12 : index % 2 === 0 ? 12 : 6,
              marginRight: isLastOdd ? 12 : index % 2 === 0 ? 6 : 12,
            };

            return <SquareGameCardSkeleton key={item._id} style={itemStyle} />;
          }}
          scrollEnabled={scrollEnabled}
          contentContainerStyle={navigationContentStyle(
            styles.skeletonGridWrapper,
          )}
        />
      );
    }

    return (
      <View style={styles.skeletonWrapper}>
        {Array.from({ length: count }).map((_, i) => (
          <StackedGameCardSkeleton key={`stack-skel-${i}`} />
        ))}
      </View>
    );
  };

  /* ----------------------------- LOADING ------------------------------ */

  // Wait for the saved layout before mounting cards in the wrong layout.
  if (!viewModeReady) return null;

  if (loading && !(refreshing && games.length > 0)) {
    const count = games.length > 0 ? games.length : (expectedCount ?? 4);
    return renderSkeletons(count);
  }

  if (error) {
    return (
      <GameListError
        isDark={isDark}
        refreshing={refreshing}
        onRefresh={onRefresh}
        items="matches"
      />
    );
  }

  /* ----------------------------- CONTENT ------------------------------ */

  return (
    <>
      {viewMode === "grid" ? (
        <FlatList
          data={
            games.length % 2 === 1
              ? [...games, { _isPlaceholder: true } as any]
              : games
          }
          keyExtractor={(item, index) =>
            (item as any)?._isPlaceholder
              ? `placeholder-${index}`
              : `game-${item?.game?.id ?? item?.id ?? index}`
          }
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          renderItem={({ item }) => renderGameCard(item)}
          refreshing={refreshing}
          onRefresh={onRefresh}
          scrollEnabled={scrollEnabled}
          contentContainerStyle={navigationContentStyle(
            styles.gridListContainer,
          )}
          ListEmptyComponent={
            <GameListEmpty
              isDark={isDark}
              refreshing={refreshing}
              items="matches"
            />
          }
        />
      ) : (
        <SectionList
          sections={sections as SectionListData<any, GameSection>[]}
          keyExtractor={(item, index) =>
            `game-${item?.game?.id ?? item?.id ?? index}`
          }
          renderItem={({ item }) => renderGameCard(item)}
          refreshing={refreshing}
          onRefresh={onRefresh}
          stickySectionHeadersEnabled={false}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          contentContainerStyle={navigationContentStyle(
            styles.contentContainer,
          )}
          scrollEnabled={scrollEnabled}
          ListEmptyComponent={
            <GameListEmpty
              isDark={isDark}
              refreshing={refreshing}
              items="matches"
            />
          }
        />
      )}

      {modalVisible && previewGame && (
        <GamePreviewModal
          game={previewGame}
          visible={modalVisible}
          onClose={() => setModalVisible(false)}
        />
      )}
    </>
  );
}
