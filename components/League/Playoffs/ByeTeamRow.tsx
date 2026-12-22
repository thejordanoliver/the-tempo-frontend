import PlaceholderLogo from "assets/Placeholders/teamPlaceholder.png";
import { Colors, Fonts, MIN_TOUCH_TARGET } from "constants/styles";
import { Image, StyleSheet, Text, View } from "react-native";
import type { PlayoffMatchup, PlayoffTeam } from "types/playoffs";

type Props = {
  team: PlayoffTeam | null;
  matchup?: PlayoffMatchup;
  isDark: boolean;
  onTeamPress?: (team: PlayoffTeam) => void;
};

export default function ByeTeamRow({ team, matchup, isDark }: Props) {
  const styles = ByeTeamRowStyles(isDark);
  const teamLogo = isDark ? team?.logoDark || team?.logo : team?.logo;

  return (
    <View style={styles.row}>
      <Text style={[styles.seed]}>{team?.seed ?? ""}</Text>
      <Image
        source={teamLogo ? { uri: teamLogo } : PlaceholderLogo}
        style={styles.logo}
        resizeMode="contain"
        accessible={false}
      />
      <View style={styles.teamInfo}>
        <Text numberOfLines={1} style={styles.name}>
          {team?.code ?? "TBD"}
        </Text>
      </View>
    </View>
  );
}

const ByeTeamRowStyles = (isDark: boolean) => {
  const textColor = isDark ? Colors.dark.text : Colors.light.text;
  const subTextColor = isDark ? Colors.lightGray : Colors.darkGray;

  return StyleSheet.create({
    row: {
      minHeight: MIN_TOUCH_TARGET,
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    seed: {
      fontFamily: Fonts.MEDIUM,
      textAlign: "center",
      fontSize: 16,
      color: subTextColor,
      width: 24,
    },
    logo: {
      width: 40,
      height: 40,
      alignItems: "center",
      justifyContent: "center",
    },
    teamInfo: { flex: 1, minWidth: 0 },
    name: {
      fontSize: 14,
      fontFamily: Fonts.MEDIUM,
      color: textColor,
    },
  });
};
