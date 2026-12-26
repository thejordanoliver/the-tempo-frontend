import { globalStyles } from "constants/styles";
import type { FootballMatchupTeam } from "hooks/FootballHooks/useFootballMatchupHistory";
import { Image, Text, View, type ImageProps } from "react-native";
import { MatchupHistoryStyles } from "styles/GameDetailStyles/MatchupHistoryStyles";

type Props = {
  team: FootballMatchupTeam;
  logo: ImageProps["source"];
  isDark: boolean;
};

export default function MatchupHistoryTeamRow({ team, logo, isDark }: Props) {
  const styles = MatchupHistoryStyles(isDark);
  const typography = globalStyles(isDark);
  const { code, fullName, name, score, winner } = team;

  return (
    <View style={styles.teamRow}>
      <Image
        accessible={false}
        aria-hidden
        source={logo}
        style={styles.teamLogo}
      />
      <Text
        accessibilityLabel={fullName}
        style={[
          typography.subtitle,
          styles.teamName,
          winner && styles.winnerText,
        ]}
      >
        {code || name}
      </Text>
      <Text
        accessibilityLabel={winner ? `${score} points, winner` : undefined}
        style={[
          typography.textMedium,
          styles.score,
          winner && styles.winnerText,
        ]}
      >
        {score}
      </Text>
    </View>
  );
}
