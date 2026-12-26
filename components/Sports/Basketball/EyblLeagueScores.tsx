import CalendarModal from "components/CalendarModal";
import { CustomHeader } from "components/CustomHeader";
import { GameHeaderPlaceholder } from "components/CustomHeader/GameHeaderPlaceholder";
import DateNavigator from "components/DateNavigator";
import { LeagueLoadingScreen } from "components/League/LeagueLoadingScreen";
import { Colors } from "constants/styles";
import { usePreferences } from "contexts/PreferencesContext";
import dayjs from "dayjs";
import { useFocusEffect, useNavigation } from "expo-router";
import { useBasketballGames } from "hooks/BasketballHooks/useBasketballGames";
import { useLeagueEntryLoading } from "hooks/LeagueHooks/useLeagueEntryLoading";
import { useCallback, useLayoutEffect, useState } from "react";
import { AppState, View } from "react-native";
import { LeagueScreenStyles } from "styles/LeagueStyles/LeagueStyles";
import { shouldTrackGameUpdates } from "utils/games/gameStatus";
import GamesList from "./Games/GamesList";

const LEAGUE = "eybl";

export default function EyblLeagueScores() {
  const navigation = useNavigation();
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const styles = LeagueScreenStyles(isDark);
  const [selectedDate, setSelectedDate] = useState(() =>
    dayjs().startOf("day").toDate(),
  );
  const [dateInitialized, setDateInitialized] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const { games, scoreboardCalendar, loading, error, refreshGames } =
    useBasketballGames(selectedDate, LEAGUE);
  const hasActiveGame = games.some(shouldTrackGameUpdates);

  useFocusEffect(
    useCallback(() => {
      if (!hasActiveGame) return;
      // EYBL live scores are available through the HTTP scoreboard.
      const timer = setInterval(() => {
        if (AppState.currentState === "active") void refreshGames();
      }, 20_000);
      return () => clearInterval(timer);
    }, [hasActiveGame, refreshGames]),
  );
  const dateKey = dayjs(selectedDate).format("YYYY-MM-DD");
  const gameDates = (scoreboardCalendar.calendar ?? [])
    .filter(
      (date): date is string =>
        typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date),
    )
    .sort();

  if (!dateInitialized && !loading && !error) {
    setDateInitialized(true);
    const firstUpcoming = gameDates.find((date) => date >= dateKey);
    const initialDate = firstUpcoming ?? gameDates.at(-1);
    if (initialDate && initialDate !== dateKey) {
      setSelectedDate(dayjs(initialDate).toDate());
    }
  }

  const entryLoading = useLeagueEntryLoading(loading, LEAGUE);
  useLayoutEffect(() => {
    navigation.setOptions({
      header: () =>
        entryLoading ? (
          <GameHeaderPlaceholder />
        ) : (
          <CustomHeader
            tabName="EYBL"
            league={LEAGUE}
            onBack={navigation.goBack}
          />
        ),
    });
  }, [entryLoading, navigation]);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await refreshGames();
    } finally {
      setRefreshing(false);
    }
  }

  if (entryLoading) return <LeagueLoadingScreen isDark={isDark} />;

  return (
    <View style={styles.container}>
      <DateNavigator
        selectedDate={selectedDate}
        onChangeDate={(days) => {
          setDateInitialized(true);
          setSelectedDate((date) => dayjs(date).add(days, "day").toDate());
        }}
        onOpenCalendar={() => setShowCalendar(true)}
        isDark={isDark}
      />
      <GamesList
        games={games}
        error={error}
        loading={loading}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        showHeaders={false}
      />
      <CalendarModal
        visible={showCalendar}
        selectedDate={dateKey}
        onClose={() => setShowCalendar(false)}
        onSelectDate={(date) => {
          setDateInitialized(true);
          setSelectedDate(dayjs(date).toDate());
          setShowCalendar(false);
        }}
        markedDates={Object.fromEntries(
          gameDates.map((date) => [
            date,
            {
              marked: true,
              dotColor: isDark ? Colors.white : Colors.black,
            },
          ]),
        )}
      />
    </View>
  );
}
