import { globalStyles } from "constants/styles";
import { useNavigationBarContentStyle } from "hooks/useNavigationBarContentStyle";
import { FlatList, StyleSheet, Text, View } from "react-native";
import type { LeagueTicket } from "types/tickets";
import LeagueTicketCard from "./LeagueTicketCard";

type LeagueTicketListProps = {
  events: LeagueTicket[];
  isDark: boolean;
  partial: boolean;
  refreshing: boolean;
  onRefresh: () => void;
};

export default function LeagueTicketList({
  events,
  isDark,
  partial,
  refreshing,
  onRefresh,
}: LeagueTicketListProps) {
  const navigationContentStyle = useNavigationBarContentStyle();
  const typography = globalStyles(isDark);

  return (
    <FlatList
      data={events}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <LeagueTicketCard ticket={item} isDark={isDark} />
      )}
      refreshing={refreshing}
      onRefresh={onRefresh}
      contentContainerStyle={navigationContentStyle(styles.list)}
      ListHeaderComponent={
        partial ? (
          <Text style={typography.secondaryText}>
            Some listings could not be loaded.
          </Text>
        ) : undefined
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text style={typography.text}>No ticket listings for this date.</Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 12, paddingBottom: 20, gap: 8 },
  empty: { padding: 20, alignItems: "center" },
});
