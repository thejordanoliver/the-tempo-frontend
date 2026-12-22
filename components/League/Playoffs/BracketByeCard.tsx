import { Text, View } from "react-native";
import type { PlayoffTeam } from "types/playoffs";
import {
  BRACKET_HEADER_HEIGHT,
  type BracketNode,
} from "utils/playoffs/bracketLayout";
import { bracketCardStyles } from "../../../styles/GamecardStyles/BracketCardStyles";
import ByeTeamRow from "./ByeTeamRow";

type Props = {
  node: BracketNode;
  isDark: boolean;
  onTeamPress?: (team: PlayoffTeam) => void;
};

/** A first-round bye has one team and no game, score, or game action. */
export default function BracketByeCard({ node, isDark, onTeamPress }: Props) {
  const team = node.bye;
  const styles = bracketCardStyles(isDark);

  if (!team) return null;

  return (
    <View
      testID={`bracket-${node.key}`}
      style={[
        styles.card,
        { left: node.x, top: node.y + BRACKET_HEADER_HEIGHT },
      ]}
    >
      <View style={styles.body}>
        <ByeTeamRow team={team} isDark={isDark} />
        <View style={styles.info}>
          <Text style={styles.status}>BYE</Text>
        </View>
      </View>
    </View>
  );
}
