import { globalStyles } from "constants/styles";
import type { FootballMatchupSeriesRecord } from "hooks/FootballHooks/useFootballMatchupHistory";
import { Image, Text, View, type ImageProps } from "react-native";
import { MatchupHistoryStyles } from "styles/GameDetailStyles/MatchupHistoryStyles";

type Team = {
  logo: ImageProps["source"];
  name: string;
  code?: string | null;
};

type Props = {
  record: FootballMatchupSeriesRecord;
  homeTeam: Team;
  awayTeam: Team;
  isDark: boolean;
};

function SeriesTeam({
  team,
  isDark,
  isHome = false,
}: {
  team: Team;
  isDark: boolean;
  isHome?: boolean;
}) {
  const styles = MatchupHistoryStyles(isDark);
  const typography = globalStyles(isDark);

  return (
    <View style={[styles.seriesTeam, isHome && styles.seriesHomeTeam]}>
      <Image
        accessible={false}
        aria-hidden
        source={team.logo}
        style={styles.teamLogo}
      />
      <Text
        accessibilityLabel={team.name}
        style={[
          typography.subtitle,
          isHome ? styles.seriesHomeTeamLabel : styles.seriesTeamLabel,
        ]}
      >
        {team.code}
      </Text>
    </View>
  );
}

export default function MatchupHistorySeriesRecord({
  record,
  homeTeam,
  awayTeam,
  isDark,
}: Props) {
  const styles = MatchupHistoryStyles(isDark);
  const typography = globalStyles(isDark);

  return (
    <View style={[styles.series]}>
      <SeriesTeam team={awayTeam} isDark={isDark} />
      <View style={styles.record}>
        <Text
          accessibilityLabel={`${awayTeam.name} ${record.opponent_wins} wins, ${homeTeam.name} ${record.team_wins} wins`}
          style={[typography.title, styles.wins]}
        >
          {record.opponent_wins} – {record.ties} – {record.team_wins}
        </Text>
        <Text style={[typography.secondaryText, styles.centerText]}>
          {record.total_games} {record.total_games === 1 ? "game" : "games"}
        </Text>
      </View>
      <SeriesTeam team={homeTeam} isDark={isDark} isHome />
    </View>
  );
}
