import Button from "components/Buttons/Button";
import CalendarModal from "components/CalendarModal";
import CustomActivityIndicator from "components/CustomActivityIndicator";
import DateNavigator from "components/DateNavigator";
import { globalStyles } from "constants/styles";
import dayjs from "dayjs";
import { useLeagueTickets } from "hooks/TicketHooks/useLeagueTickets";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import LeagueTicketList from "./LeagueTicketList";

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
  const [selectedDate, setSelectedDate] = useState(() =>
    dayjs().format("YYYY-MM-DD"),
  );
  const [showCalendar, setShowCalendar] = useState(false);
  const { events, partial, loading, refreshing, error, refresh } =
    useLeagueTickets(league, selectedDate, active);
  const typography = globalStyles(isDark);

  return (
    <View style={styles.container}>
      <DateNavigator
        selectedDate={dayjs(selectedDate).toDate()}
        onChangeDate={(days) =>
          setSelectedDate((date) =>
            dayjs(date).add(days, "day").format("YYYY-MM-DD"),
          )
        }
        onOpenCalendar={() => setShowCalendar(true)}
        isDark={isDark}
      />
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
        <LeagueTicketList
          events={events}
          isDark={isDark}
          partial={partial}
          refreshing={refreshing}
          onRefresh={refresh}
        />
      )}
      <CalendarModal
        visible={showCalendar}
        selectedDate={selectedDate}
        onClose={() => setShowCalendar(false)}
        onSelectDate={setSelectedDate}
        markedDates={{}}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  status: { padding: 20, alignItems: "center", gap: 8 },
});
