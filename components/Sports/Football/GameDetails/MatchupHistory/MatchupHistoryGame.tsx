import { formatDate } from "@/utils/common/dateUtils";
import { globalStyles } from "constants/styles";
import type { FootballMatchupHistoryGame } from "hooks/FootballHooks/useFootballMatchupHistory";
import { Text, View, type ImageProps } from "react-native";
import { MatchupHistoryStyles as styles } from "styles/GameDetailStyles/MatchupHistoryStyles";
import MatchupHistoryTeamRow from "./MatchupHistoryTeamRow";

type Props = {
  game: FootballMatchupHistoryGame;
  awayLogo: ImageProps["source"];
  homeLogo: ImageProps["source"];
  isDark: boolean;
};

export default function MatchupHistoryGame({
  game,
  awayLogo,
  homeLogo,
  isDark,
}: Props) {
  const typography = globalStyles(isDark);
  const details = {
    date: formatDate(game.game_date, false, false, true),
    venue: game.venue,
    location: game.location,
  };

  return (
    <View style={[styles.game, styles.divider, isDark && styles.darkDivider]}>
      <MatchupHistoryTeamRow team={game.away} logo={awayLogo} isDark={isDark} />
      <MatchupHistoryTeamRow team={game.home} logo={homeLogo} isDark={isDark} />
      <View>
        <Text style={typography.secondaryText}>{details.date}</Text>
        <Text
          style={typography.secondaryText}
        >{`${details.location}, ${details.venue}`}</Text>
      </View>
    </View>
  );
}
