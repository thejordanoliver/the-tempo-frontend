import ListStatus from "components/ListStatus";
import { Colors } from "constants/styles";
import { useNavigationBarContentStyle } from "hooks/useNavigationBarContentStyle";
import { RefreshControl, ScrollView, StyleSheet } from "react-native";
import { gameListStyles } from "styles/GamecardStyles/GameListStyles";

type StatusProps = {
  isDark: boolean;
  items?: "games" | "matches" | "fights" | "racing events";
  refreshing: boolean;
};

export function GameListEmpty({
  isDark,
  items = "games",
  refreshing,
  title,
}: StatusProps & { title?: string }) {
  return (
    <ListStatus
      isDark={isDark}
      title={
        refreshing ? `Refreshing ${items}…` : (title ?? `No ${items} to show`)
      }
      variant={refreshing ? "loading" : "empty"}
      style={styles.inList}
    />
  );
}

export function GameListError({
  isDark,
  items = "games",
  refreshing,
  onRefresh,
}: StatusProps & { onRefresh: () => void }) {
  const navigationContentStyle = useNavigationBarContentStyle();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={navigationContentStyle(
        gameListStyles.contentContainer,
      )}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={isDark ? Colors.white : Colors.black}
        />
      }
    >
      <ListStatus
        isDark={isDark}
        title={`Unable to load ${items}`}
        retry={{
          onPress: onRefresh,
          label: `Try again to load ${items}`,
          pending: refreshing,
        }}
        style={styles.inList}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  inList: { marginHorizontal: 0, marginTop: 4 },
});
