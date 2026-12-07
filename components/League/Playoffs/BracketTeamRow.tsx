import PlaceholderLogo from "assets/Placeholders/teamPlaceholder.png";
import { Colors, Fonts, MIN_TOUCH_TARGET } from "constants/styles";
import { Image, StyleSheet, Text, View } from "react-native";
import type { PlayoffMatchup, PlayoffTeam } from "types/playoffs";
import {
  getBracketTeamLabel,
  getBracketTeamScore,
  isBracketWinner,
} from "utils/playoffs/bracketPresentation";

type Props = {
  team: PlayoffTeam | null;
  matchup?: PlayoffMatchup;
  isDark: boolean;
  onTeamPress?: (team: PlayoffTeam) => void;
};

export default function BracketTeamRow({ team, matchup, isDark }: Props) {
  const colors = isDark ? Colors.dark : Colors.light;
  const winner = isBracketWinner(team, matchup);
  const styles = BracketTeamRowStyles(isDark, winner);
  const score = getBracketTeamScore(team, matchup);

  const status = matchup?.status ?? "scheduled";
  const scheduled = status === "scheduled";
  const inProgress = status === "in_progress";
  const final = status === "complete";

  const fadeScore = final && !winner && typeof score === "number";
  const teamLogo = isDark ? team?.logoDark || team?.logo : team?.logo;

  const displayValue = () => {
    if (scheduled)
      return <Text style={styles.record}>{team?.record ?? "0-0"}</Text>;
    if (inProgress) return <Text style={styles.score}>{score}</Text>;

    if (final)
      return (
        <Text
          style={[styles.score, fadeScore && { color: colors.secondaryText }]}
        >
          {score}
        </Text>
      );
  };

  return (
    <View style={styles.row}>
      <Text style={[styles.seed]}>{team?.seed ?? "-"}</Text>
      <Image
        source={teamLogo ? { uri: teamLogo } : PlaceholderLogo}
        style={styles.logo}
        resizeMode="contain"
        accessible={false}
      />
      <View style={styles.teamInfo}>
        <Text
          numberOfLines={1}
          style={[styles.name, fadeScore && { color: colors.secondaryText }]}
        >
          {getBracketTeamLabel(team)}
        </Text>
      </View>
      {displayValue()}
    </View>
  );
}

const BracketTeamRowStyles = (isDark: boolean, winner: boolean) =>
  StyleSheet.create({
    row: {
      minHeight: MIN_TOUCH_TARGET,
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    seed: {
      fontFamily: Fonts.MEDIUM,
      color: isDark ? Colors.lightGray : Colors.darkGray,
      width: 20,
      textAlign: "center",
      fontSize: 12,
    },
    logo: {
      width: 24,
      height: 24,
      alignItems: "center",
      justifyContent: "center",
    },
    teamInfo: { flex: 1, minWidth: 0 },
    name: {
      fontSize: 14,
      fontFamily: winner ? Fonts.BOLD : Fonts.MEDIUM,
      color: isDark ? Colors.white : Colors.black,
    },
    score: {
      minWidth: 20,
      fontSize: 14,
      textAlign: "right",
      fontFamily: winner ? Fonts.BOLD : Fonts.MEDIUM,
      color: isDark ? Colors.white : Colors.black,
    },
    record: {
      minWidth: 20,
      fontSize: 12,
      textAlign: "right",
      fontFamily: winner ? Fonts.BOLD : Fonts.MEDIUM,
      color: isDark ? Colors.white : Colors.black,
    },
  });
