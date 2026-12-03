import Button from "components/Buttons/Button";
import CalendarModal from "components/CalendarModal";
import CustomActivityIndicator from "components/CustomActivityIndicator";
import GameTicketsLink from "components/Sports/Tickets/GameTicketsLink";
import { Colors, globalStyles } from "constants/styles";
import dayjs from "dayjs";
import { useLeagueTickets } from "hooks/TicketHooks/useLeagueTickets";
import { useNavigationBarContentStyle } from "hooks/useNavigationBarContentStyle";
import { useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import type { LeagueTicket } from "types/tickets";

type LeagueTicketsPageProps = {
  league: string;
  active: boolean;
  isDark: boolean;
};

export default function LeagueTicketsPage({
  league,
  active,
  isDark,
}: LeagueTicketsPageProps) {
  const [offset, setOffset] = useState(0);
  const [showCalendar, setShowCalendar] = useState(false);
  const [today] = useState(() => dayjs().startOf("day"));
  const start = today.add(offset, "week");
  const end = start.add(6, "day");
  const { events, partial, loading, refreshing, error, refresh } =
    useLeagueTickets(league, start.format("YYYY-MM-DD"), active);
  const navigationContentStyle = useNavigationBarContentStyle();
  const typography = globalStyles(isDark);
  const theme = isDark ? Colors.dark : Colors.light;

  const renderTicket = ({ item }: { item: LeagueTicket }) => (
    <View style={[styles.row, { backgroundColor: theme.itemBackground }]}>
      <Text style={typography.title}>{item.name}</Text>
      <Text style={typography.secondaryText}>
        {dayjs(item.startsAt).format("ddd, MMM D · h:mm A")}
      </Text>
      {(item.venue || item.city) && (
        <Text style={typography.secondaryText}>
          {[item.venue, item.city].filter(Boolean).join(" · ")}
        </Text>
      )}
      <GameTicketsLink
        url={item.url}
        provider={item.provider}
        isDark={isDark}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.week}>
        <Text accessibilityRole="header" style={typography.title}>
          {start.format("MMM D")} – {end.format("MMM D, YYYY")}
        </Text>
        <View style={styles.weekActions}>
          <Button
            isDark={isDark}
            variant="outline"
            disabled={offset === 0}
            onPress={() => setOffset((week) => Math.max(0, week - 1))}
          >
            Previous week
          </Button>
          <Button
            isDark={isDark}
            variant="text"
            onPress={() => setShowCalendar(true)}
          >
            Choose week
          </Button>
          <Button
            isDark={isDark}
            variant="outline"
            onPress={() => setOffset((week) => week + 1)}
          >
            Next week
          </Button>
        </View>
      </View>
      {loading ? (
        <View style={styles.status}>
          <CustomActivityIndicator />
        </View>
      ) : error ? (
        <View style={styles.status}>
          <Text style={typography.text}>Couldn’t load tickets.</Text>
          <Button isDark={isDark} variant="outline" onPress={refresh}>
            Try again
          </Button>
        </View>
      ) : (
        <FlatList
          data={events}
          keyExtractor={(item) => item.id}
          renderItem={renderTicket}
          refreshing={refreshing}
          onRefresh={refresh}
          contentContainerStyle={navigationContentStyle(styles.list)}
          ListHeaderComponent={
            partial ? (
              <Text style={typography.secondaryText}>
                Some listings could not be loaded.
              </Text>
            ) : undefined
          }
          ListEmptyComponent={
            <View style={styles.status}>
              <Text style={typography.text}>
                No ticket listings for this week.
              </Text>
            </View>
          }
        />
      )}
      <CalendarModal
        visible={showCalendar}
        selectedDate={start.format("YYYY-MM-DD")}
        onClose={() => setShowCalendar(false)}
        onSelectDate={(date) =>
          setOffset(Math.max(0, dayjs(date).diff(today, "week")))
        }
        markedDates={{}}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  week: { paddingHorizontal: 12, paddingVertical: 12, gap: 8 },
  weekActions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  list: { paddingHorizontal: 12, paddingBottom: 20, gap: 8 },
  row: { gap: 6, borderRadius: 8, padding: 12 },
  status: { padding: 20, alignItems: "center", gap: 8 },
});
