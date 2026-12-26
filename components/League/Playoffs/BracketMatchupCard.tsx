import { Text, View } from "react-native";
import type { PlayoffMatchup } from "types/playoffs";
import {
  BRACKET_HEADER_HEIGHT,
  type BracketNode,
} from "utils/playoffs/bracketLayout";
import { bracketCardStyles } from "../../../styles/GamecardStyles/BracketCardStyles";
import BracketGameInfo from "./BracketGameInfo";
import BracketTeamRow from "./BracketTeamRow";

type Props = {
  node: BracketNode;
  isDark: boolean;
  onMatchupPress?: (matchup: PlayoffMatchup) => void;
};
export default function BracketMatchupCard({
  node,
  isDark,
  onMatchupPress,
}: Props) {
  const styles = bracketCardStyles(isDark);
  const matchup = node.matchup;
  const teamProps = { isDark };

  if (!matchup) return null;

  return (
    <View
      key={`bracket-${node.key}`}
      testID={`bracket-${node.key}`}
      style={[
        styles.card,
        { left: node.x, top: node.y + BRACKET_HEADER_HEIGHT },
      ]}
    >
      {matchup?.headline ? (
        <Text
          numberOfLines={2}
          accessibilityLabel={matchup.headline}
          style={styles.headline}
        >
          {matchup.headline}
        </Text>
      ) : null}

      <View style={styles.body}>
        <View style={styles.cardWrapper}>
          <BracketTeamRow
            team={matchup.teams[0] ?? null}
            matchup={matchup}
            {...teamProps}
          />
          <BracketTeamRow
            team={matchup.teams[1] ?? null}
            matchup={matchup}
            {...teamProps}
          />
        </View>

        <BracketGameInfo game={matchup.currentGame} isDark={isDark} />
      </View>
    </View>
  );
}
