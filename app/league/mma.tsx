import LeagueTicketsPage from "components/League/Tickets/LeagueTicketsPage";
import { GameHeaderPlaceholder } from "components/CustomHeader/GameHeaderPlaceholder";
import { LeagueLoadingScreen } from "components/League/LeagueLoadingScreen";
import { useLeagueEntryLoading } from "hooks/LeagueHooks/useLeagueEntryLoading";
import EventSelector, {
  getDefaultUFCEventIndex,
} from "@/components/League/Selectors/EventSelector";
import MMAChampionsList from "@/components/Sports/MMA/Champions/MMAChampionsList";
import { useLeagueCalendar } from "@/hooks/LeagueHooks/useLeagueCalendar";
import { usePagerTabScrollProgress } from "@/hooks/usePagerTabScrollProgress";
import { useLeagueFavoriteHeader } from "@/hooks/UserHooks/useLeagueFavoriteHeader";
import { useLocalSearchParams, useNavigation } from "expo-router";
import { useScoreboardCalendar } from "hooks/LeagueHooks/useScoreboardCalendar";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import PagerView from "components/PagerView";
import { CustomHeader } from "../../components/CustomHeader";
import ForumFeed from "../../components/Forum/ForumFeed";
import NewsList from "../../components/News/NewsList";
import GamesList from "../../components/Sports/MMA/Games/GamesList";
import MainScrollTabBar from "../../components/TabBars/MainTabScrollBar";
import { usePreferences } from "../../contexts/PreferencesContext";
import { useLeagueTabs } from "../../hooks/LeagueHooks/useLeagueTabs";
import { useMMAEvents } from "../../hooks/MMAHooks/useMMAEvents";
import { useLeaguesNews } from "../../hooks/NewsHooks/useLeaguesNews";
import { LeagueScreenStyles } from "../../styles/LeagueStyles/LeagueStyles";

/* -------------------------------------------------------------------------- */
/*                                 Main Route                                 */
/* -------------------------------------------------------------------------- */

export default function MMALeagueScreen() {
  const params = useLocalSearchParams<{
    league?: string | string[];
    leagueLabel?: string;
  }>();

  const league = params.league;
  const isUFC = league === "ufc";

  if (isUFC) return <UFCLeagueScreen />;

  return <UFCLeagueScreen />;
}

function UFCLeagueScreen() {
  const league = "ufc";
  const favoriteHeaderProps = useLeagueFavoriteHeader(league);
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const styles = LeagueScreenStyles(isDark);
  const navigation = useNavigation();

  const [selectedEventIndex, setSelectedEventIndex] = useState<number | null>(
    null,
  );
  const { tabs, selectedTab, setSelectedTab, hasVisitedTab } =
    useLeagueTabs(league);
  const pagerRef = useRef<PagerView>(null);
  const { scrollProgress, handlePageScroll, syncPageScrollProgress } =
    usePagerTabScrollProgress();
  const tabToIndex = (tab: (typeof tabs)[number]) => tabs.indexOf(tab);
  const indexToTab = (index: number) => tabs[index];
  const handleTabPress = (tab: (typeof tabs)[number]) => {
    setSelectedTab(tab);
    pagerRef.current?.setPage(tabToIndex(tab));
  };
  const handlePageChange = (index: number) => {
    syncPageScrollProgress(index);
    setSelectedTab(indexToTab(index));
  };

  const { scoreboardCalendar, onScoreboardCalendar } =
    useScoreboardCalendar(league);
  const { calendar, loading: calendarLoading } = useLeagueCalendar(
    league,
    league,
    undefined,
    scoreboardCalendar,
  );

  const sortedCalendar = useMemo(() => {
    return [...(calendar ?? [])].sort((a, b) => {
      const aDate = new Date(a.startDate).getTime();
      const bDate = new Date(b.startDate).getTime();

      return aDate - bDate;
    });
  }, [calendar]);

  const defaultEventIndex = useMemo(() => {
    return getDefaultUFCEventIndex(sortedCalendar);
  }, [sortedCalendar]);

  const safeSelectedEventIndex = useMemo(() => {
    if (!sortedCalendar.length) return 0;

    const rawIndex = selectedEventIndex ?? defaultEventIndex;

    return Math.min(Math.max(rawIndex, 0), sortedCalendar.length - 1);
  }, [selectedEventIndex, defaultEventIndex, sortedCalendar.length]);

  const selectedEvent = sortedCalendar[safeSelectedEventIndex] ?? null;
  const selectedEventDate = selectedEvent?.startDate ?? null;

  const {
    games: mmaGames,
    loading,
    refreshing: refreshingGames,
    refreshGames,
    error,
  } = useMMAEvents({
    onScoreboardCalendar,
    league: "ufc",
    date: selectedEventDate,
    enabled: true,
  });

  const {
    articles,
    loading: newsLoading,
    refreshing: refreshingNews,
    loadingMore: loadingMoreNews,
    error: newsError,
    refresh: refreshNews,
  } = useLeaguesNews(league, 10, { enabled: hasVisitedTab("news") });

  const entryLoading = useLeagueEntryLoading(
    calendarLoading || loading,
    league,
  );

  useLayoutEffect(() => {
    if (entryLoading) {
      navigation.setOptions({ header: () => <GameHeaderPlaceholder /> });
      return;
    }

    navigation.setOptions({
      header: () => (
        <CustomHeader
          tabName={league.toUpperCase()}
          league={league}
          onBack={navigation.goBack}
          {...favoriteHeaderProps}
        />
      ),
    });
  }, [entryLoading, favoriteHeaderProps, navigation, league]);

  if (entryLoading) return <LeagueLoadingScreen isDark={isDark} />;

  return (
    <>
      <MainScrollTabBar
        tabs={tabs}
        selected={selectedTab}
        onTabPress={handleTabPress}
        isDark={isDark}
        scrollProgress={scrollProgress}
      />

      <View style={styles.container}>
        <PagerView
          key={league}
          ref={pagerRef}
          style={styles.container}
          initialPage={tabToIndex(selectedTab)}
          onPageScroll={handlePageScroll}
          onPageSelected={(event) =>
            handlePageChange(event.nativeEvent.position)
          }
        >
          <View key="fights" style={styles.contentArea}>
            <EventSelector
              events={sortedCalendar}
              loading={!sortedCalendar.length}
              selectedEventIndex={safeSelectedEventIndex}
              onSelectEvent={setSelectedEventIndex}
              isDark={isDark}
            >
              <GamesList
                games={mmaGames}
                loading={loading}
                error={error}
                refreshing={refreshingGames}
                onRefresh={refreshGames}
              />
            </EventSelector>
          </View>

          <View key="news" style={styles.contentArea}>
            {hasVisitedTab("news") ? (
              <NewsList
                items={articles}
                loading={newsLoading}
                error={newsError}
                refreshing={refreshingNews}
                loadingMore={loadingMoreNews}
                onRefresh={refreshNews}
                isDark={isDark}
              />
            ) : null}
          </View>

          <View key="champions" style={styles.contentArea}>
            {hasVisitedTab("champions") ? <MMAChampionsList /> : null}
          </View>

          <View key="forum" style={styles.contentArea}>
            {hasVisitedTab("forum") ? <ForumFeed league={league} /> : null}
          </View>
          <View key="tickets" style={styles.contentArea} collapsable={false}>
            {hasVisitedTab("tickets") ? (
              <LeagueTicketsPage
                key={league}
                league={league}
                active={selectedTab === "tickets"}
                isDark={isDark}
              />
            ) : null}
          </View>
        </PagerView>
      </View>
    </>
  );
}
