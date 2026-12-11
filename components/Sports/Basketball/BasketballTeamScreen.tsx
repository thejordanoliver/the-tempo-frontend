import ForumFeed from "@/components/Forum/ForumFeed";
import { TeamRecruitingList } from "@/components/League/Recruiting/RecruitsList";
import { ConferenceStandingsList } from "@/components/League/Standings/ConferenceStandingsList";
import GamesList from "@/components/Sports/Basketball/Games/GamesList";
import RosterStats from "@/components/Team/BasketballRosterStats";
import Roster from "@/components/Team/Roster";
import { Colors } from "@/constants/styles";
import { useBasketballTeamGames } from "@/hooks/BasketballHooks/useBasketballTeamGames";
import { useConferenceStandings } from "@/hooks/BasketballHooks/useConferenceStandings";
import { useRosterStats } from "@/hooks/BasketballHooks/useRosterStats";
import { useTeamStats } from "@/hooks/BasketballHooks/useTeamStats";
import useRoster from "@/hooks/LeagueHooks/useRoster";
import MonthSelector from "components/League/Selectors/MonthSelector";
import { StandingsList } from "components/League/Standings/StandingsList";
import TransactionList from "components/League/Transactions/TransactionList";
import NewsList from "components/News/NewsList";
import SharedTeamDetailScreen from "components/Team/TeamDetailScreen";
import { getNBATeam, getNBATeamLogo } from "constants/teams";
import { getGLeagueTeam, getGLeagueTeamLogo } from "constants/teamsGLeague";
import { getMCBBTeam, getMCBBTeamLogo } from "constants/teamsMCBB";
import { getWCBBTeam, getWCBBTeamLogo } from "constants/teamsWCBB";
import { getWNBATeam, getWNBATeamLogo } from "constants/teamsWNBA";
import { useTeamNews } from "hooks/NewsHooks/useTeamNews";
import { useTeamDetailScreen } from "hooks/TeamHooks/useTeamDetailScreen";
import { useState } from "react";
import { View } from "react-native";
import { TeamDetailStyles } from "styles/TeamStyles/TeamDetailsStyles";
import { getNBASeason, getWNBASeason } from "utils/common/dateUtils";
import type { TeamLeague } from "utils/navigation/teamNavigation";

const teamLookups = {
  nba: { getTeam: getNBATeam, getLogo: getNBATeamLogo },
  wnba: { getTeam: getWNBATeam, getLogo: getWNBATeamLogo },
  gleague: { getTeam: getGLeagueTeam, getLogo: getGLeagueTeamLogo },
  mcbb: { getTeam: getMCBBTeam, getLogo: getMCBBTeamLogo },
  wcbb: { getTeam: getWCBBTeam, getLogo: getWCBBTeamLogo },
};

export default function BasketballTeamScreen({
  league,
  teamId: teamIdStr,
}: {
  league: TeamLeague<"basketball">;
  teamId: string;
}) {
  const styles = TeamDetailStyles;
  const teamIdNum = Number.parseInt(teamIdStr, 10);
  const { getTeam, getLogo } = teamLookups[league];
  const team = getTeam(teamIdNum);
  const teamColor = team?.primaryColor ?? Colors.midTone;
  const teamName = team?.name;
  const teamLogo = getLogo(teamIdNum, true);
  const isCollege = league === "mcbb" || league === "wcbb";
  const teamSecondaryColor =
    team?.secondaryColor ?? (league === "mcbb" ? Colors.white : Colors.midTone);
  const [standingsYear, setStandingsYear] = useState(() =>
    (league === "wnba" ? getWNBASeason() : getNBASeason()).toString(),
  );
  const {
    games,
    months,
    loading: gamesLoading,
    refreshing: gamesRefreshing,
    error: gamesError,
    refresh: refreshTeamGames,
    selectedMonthKey,
    selectMonth,
    firstSeasonGame,
    showCountdown,
  } = useBasketballTeamGames(league, teamIdNum);

  const screen = useTeamDetailScreen({
    loading: Boolean(team) && gamesLoading,
    tabLeague: league,
    header: {
      league,
      teamId: teamIdNum,
      teamName,
      teamColor,
      logo: teamLogo,
      favorite: team ? { lookupId: team.id, toggleId: teamIdNum } : undefined,
      infoEnabled: true,
    },
  });
  const {
    hasVisitedTab,
    selectedTab,
    refreshing,
    isDark,
    teamDetails,
    teamDetailsLoading,
    teamDetailsError,
  } = screen;
  const [conferenceSeason, setConferenceSeason] = useState<string>();
  const {
    season,
    availableSeasons,
    conferences,
    conferencesLoading,
    ConferencesRefreshing,
    conferencesError,
    refresh: refreshConferenceStandings,
  } = useConferenceStandings(league, teamDetails?.conferenceId, {
    enabled:
      isCollege && (selectedTab === "standings" || hasVisitedTab("standings")),
    season: conferenceSeason,
  });

  const {
    articles,
    loading: newsLoading,
    error: newsError,
    refreshing: refreshingNews,
    loadingMore: loadingMoreNews,
    refresh: refreshNews,
  } = useTeamNews(league, teamIdNum, 10, {
    enabled: hasVisitedTab("news"),
  });

  const {
    teamRoster,
    refreshingStats,
    loading: rosterStatsLoading,
    error: rosterStatsError,
    refetch,
  } = useRosterStats(teamIdNum, league, { enabled: hasVisitedTab("stats") });

  const {
    teamStats,
    loading: teamStatsLoading,
    refresh: refreshTeamStats,
    error: teamStatsError,
  } = useTeamStats({
    enabled: hasVisitedTab("stats"),
    teamId: teamIdNum,
    league,
  });

  const {
    players,
    loading: playersLoading,
    error: playersError,
    refreshPlayers,
  } = useRoster(teamIdNum, league, { enabled: hasVisitedTab("roster") });

  const handleRefresh = async () => {
    await screen.runRefresh(async () => {
      if (selectedTab === "schedule") {
        await refreshTeamGames();
      }

      if (selectedTab === "roster") {
        await refreshPlayers();
      }

      if (selectedTab === "news") {
        await refreshNews();
      }

      if (selectedTab === "stats") {
        await Promise.all([refetch(), refreshTeamStats()]);
      }
    });
  };

  return (
    <SharedTeamDetailScreen ready={Boolean(team)} screen={screen}>
      <View key="schedule" style={styles.contentArea}>
        <MonthSelector
          months={months}
          selected={selectedMonthKey}
          onSelect={selectMonth}
          loading={gamesLoading}
        />

        <GamesList
          games={games}
          error={gamesError}
          loading={gamesLoading}
          refreshing={gamesRefreshing || refreshing}
          onRefresh={handleRefresh}
          showCountdown={showCountdown}
          countdownGame={firstSeasonGame}
          scrollEnabled={true}
          showHeaders
          teamLogo={isCollege ? teamLogo : undefined}
          teamColor={isCollege ? teamColor : undefined}
          teamSecondaryColor={isCollege ? teamSecondaryColor : undefined}
          teamName={isCollege ? teamName : undefined}
        />
      </View>

      <View key="news" style={styles.contentArea}>
        <NewsList
          items={articles}
          loading={newsLoading}
          error={newsError}
          refreshing={refreshingNews}
          loadingMore={loadingMoreNews}
          onRefresh={refreshNews}
          isDark={isDark}
        />
      </View>

      <View key="roster" style={styles.contentArea}>
        <Roster
          players={players}
          loading={playersLoading}
          error={playersError}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          league={league}
        />
      </View>

      {league === "mcbb" && team && (
        <View key="recruiting" style={styles.contentArea}>
          <TeamRecruitingList league={league} team={team} />
        </View>
      )}

      <View key="stats" style={styles.contentArea}>
        <RosterStats
          rosterStats={teamRoster}
          teamId={isCollege ? teamIdStr : teamIdNum}
          teamStats={teamStats}
          loading={rosterStatsLoading || teamStatsLoading}
          error={rosterStatsError || teamStatsError}
          refreshing={refreshingStats || refreshing}
          onRefresh={handleRefresh}
          league={league}
        />
      </View>

      <View key="standings" style={styles.contentArea}>
        {isCollege ? (
          <ConferenceStandingsList
            conferences={conferences}
            loading={
              conferencesLoading ||
              teamDetailsLoading ||
              (!teamDetails && !teamDetailsError)
            }
            refreshing={ConferencesRefreshing}
            error={conferencesError || teamDetailsError}
            onRefresh={refreshConferenceStandings}
            league={league}
            seasonPicker={{
              availableSeasons,
              selectedSeason: conferenceSeason ?? season,
              onSelect: setConferenceSeason,
            }}
          />
        ) : (
          <StandingsList
            year={standingsYear}
            onYearChange={setStandingsYear}
            league={league}
          />
        )}
      </View>

      <View key="transactions" style={styles.contentArea}>
        <TransactionList
          league={league}
          team={teamIdNum}
          active={selectedTab === "transactions"}
        />
      </View>

      <View key="forum" style={styles.contentArea}>
        <ForumFeed teamId={teamIdStr} league={league} />
      </View>
    </SharedTeamDetailScreen>
  );
}
