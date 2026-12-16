import ForumFeed from "components/Forum/ForumFeed";
import MonthSelector from "components/League/Selectors/MonthSelector";
import { ConferenceStandingsList } from "components/League/Standings/ConferenceStandingsList";
import Rankings from "components/League/Standings/Rankings";
import NewsList from "components/News/NewsList";
import VolleyballGamesList from "components/Sports/Volleyball/VolleyballGamesList";
import TeamDetailScreen from "components/Team/TeamDetailScreen";
import { Colors } from "constants/styles";
import { getMCVBTeam, getMCVBTeamLogo } from "constants/teamsMCVB";
import { getWCVBTeam, getWCVBTeamLogo } from "constants/teamsWCVB";
import { useConferenceStandings } from "hooks/BasketballHooks/useConferenceStandings";
import { useTeamNews } from "hooks/NewsHooks/useTeamNews";
import { useTeamDetailScreen } from "hooks/TeamHooks/useTeamDetailScreen";
import { useVolleyballTeamSchedule } from "hooks/VolleyballHooks/useVolleyballTeamSchedule";
import { View } from "react-native";
import { TeamDetailStyles } from "styles/TeamStyles/TeamDetailsStyles";
import type { VolleyballLeagueKey } from "types/volleyball/volleyball";
import { resolveImage } from "utils/customheader/utils";

export default function VolleyballTeamScreen({
  league,
  teamId,
}: {
  league: VolleyballLeagueKey;
  teamId: string;
}) {
  const id = Number(teamId);
  const isMCVB = league === "mcvb";
  const isWCVB = league === "wcvb";
  const localTeam = isMCVB ? getMCVBTeam(id) : getWCVBTeam(id);
  const localLogo = isMCVB
    ? getMCVBTeamLogo(id, true)
    : getWCVBTeamLogo(id, true);
  const schedule = useVolleyballTeamSchedule(league, String(id));
  const team = schedule.team ?? localTeam;
  const teamLogo =
    resolveImage(schedule.team?.logoDark || schedule.team?.logo) ?? localLogo;
  const teamColor =
    team?.primaryColor ?? localTeam?.primaryColor ?? Colors.midTone;

  const screen = useTeamDetailScreen({
    loading: (schedule.loading || schedule.refreshing) && !team,
    useStoredTeamIdentity: true,
    tabLeague: league,
    header: {
      league,
      teamId: id,
      teamName: team?.name,
      showTeamNameAsTitle: true,
      teamColor,
      logo: teamLogo,
      favorite: localTeam?.isActive
        ? { lookupId: id, toggleId: id }
        : undefined,
      infoEnabled: true,
    },
  });
  const {
    conferences,
    conferencesLoading,
    ConferencesRefreshing,
    conferencesError,
    refresh: refreshStandings,
  } = useConferenceStandings(league, undefined, {
    enabled: screen.hasVisitedTab("standings"),
    teamId: id,
  });
  const news = useTeamNews(league, id, 10, {
    enabled: screen.hasVisitedTab("news"),
  });
  const styles = TeamDetailStyles;

  const hasTeam = Boolean(team || screen.teamDetails);
  const canRetry =
    (schedule.error && !schedule.notFound) || screen.teamDetailsError;
  const refreshSchedule = async () => {
    if (hasTeam) {
      await schedule.refresh();
      return;
    }

    await Promise.all([schedule.refresh(), screen.refreshTeamDetails()]);
  };

  return (
    <TeamDetailScreen
      ready={hasTeam || screen.loading || Boolean(canRetry)}
      screen={screen}
    >
      <View key="schedule" style={styles.contentArea}>
        <MonthSelector
          months={schedule.months}
          selected={schedule.selectedMonthKey}
          onSelect={schedule.selectMonth}
          loading={schedule.loading}
        />

        <VolleyballGamesList
          games={schedule.games}
          error={schedule.error}
          loading={schedule.loading || (schedule.refreshing && !schedule.team)}
          refreshing={schedule.refreshing}
          onRefresh={refreshSchedule}
          showHeaders
          isMCVB={isMCVB}
          isWCVB={isWCVB}
          showCountdown={schedule.showCountdown}
          countdownGame={schedule.firstSeasonGame}
          teamLogo={
            resolveImage(
              screen.teamDetails?.logoDark || screen.teamDetails?.logo,
            ) ?? teamLogo
          }
          teamName={screen.teamDetails?.name ?? team?.name ?? undefined}
          teamColor={screen.teamDetails?.primaryColor ?? teamColor}
          teamSecondaryColor={
            schedule.team?.secondaryColor ??
            localTeam?.secondaryColor ??
            undefined
          }
        />
      </View>

      <View key="news" style={styles.contentArea}>
        <NewsList
          items={news.articles}
          loading={news.loading}
          error={news.error}
          refreshing={news.refreshing}
          loadingMore={news.loadingMore}
          onRefresh={news.refresh}
          isDark={screen.isDark}
        />
      </View>

      <View key="standings" style={styles.contentArea}>
        <ConferenceStandingsList
          league={league}
          conferences={conferences}
          loading={conferencesLoading}
          refreshing={ConferencesRefreshing}
          error={conferencesError}
          onRefresh={refreshStandings}
        />
      </View>

      <View key="rankings" style={styles.contentArea}>
        <Rankings league={league} />
      </View>

      <View key="forum" style={styles.contentArea}>
        <ForumFeed teamId={String(id)} league={league} />
      </View>
    </TeamDetailScreen>
  );
}
