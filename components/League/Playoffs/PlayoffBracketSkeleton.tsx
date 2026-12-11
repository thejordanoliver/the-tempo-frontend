import { SkeletonBlock } from "components/Skeletons/primitives";
import { Colors, MIN_TOUCH_TARGET } from "constants/styles";
import { usePreferences } from "contexts/PreferencesContext";
import { useMemo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import type { PlayoffRound } from "types/playoffs";
import {
  BRACKET_CARD_HEIGHT,
  BRACKET_CARD_WIDTH,
  BRACKET_HEADER_HEIGHT,
} from "utils/playoffs/bracketLayout";
import { getBracketSkeletonLayout } from "utils/playoffs/bracketSkeletonLayout";
import BracketConnections from "./BracketConnections";

function TeamRowSkeleton() {
  return (
    <View style={styles.teamRow}>
      <SkeletonBlock width={8} height={9} />
      <SkeletonBlock width={20} height={20} radius={999} />
      <View style={styles.teamCode}>
        <SkeletonBlock width={28} height={12} />
        <SkeletonBlock width={22} height={8} />
      </View>
      <SkeletonBlock width={16} height={14} />
    </View>
  );
}

function MatchupSkeleton({
  isBye,
  borderColor,
}: {
  isBye: boolean;
  borderColor: string;
}) {
  return (
    <>
      <View style={styles.headline}>
        <SkeletonBlock width={132} height={9} />
      </View>
      <View style={styles.body}>
        <View style={[styles.teams, { borderRightColor: borderColor }]}>
          <TeamRowSkeleton />
          {!isBye ? <TeamRowSkeleton /> : null}
        </View>
        <View style={styles.info}>
          <SkeletonBlock width={40} height={11} />
          <SkeletonBlock width={32} height={8} />
        </View>
      </View>
    </>
  );
}

export default function PlayoffBracketSkeleton({
  rounds,
}: {
  rounds?: PlayoffRound[];
}) {
  const { resolvedColorScheme } = usePreferences();
  const colors = resolvedColorScheme === "dark" ? Colors.dark : Colors.light;
  const layout = useMemo(() => getBracketSkeletonLayout(rounds), [rounds]);

  return (
    <View
      testID="playoff-bracket-skeleton"
      accessibilityRole="progressbar"
      accessibilityLabel="Loading playoff bracket"
    >
      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View
          style={{ width: layout.width, height: layout.height }}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <BracketConnections
            nodes={layout.nodes}
            width={layout.width}
            height={layout.height}
            color={colors.gray}
          />
          {layout.headers.map(({ key, x }) => (
            <View
              key={key}
              testID={`bracket-skeleton-heading-${key}`}
              style={[styles.heading, { left: x }]}
            >
              <SkeletonBlock width={128} height={18} />
            </View>
          ))}
          {layout.nodes.map((node) => (
            <View
              key={node.key}
              style={[
                styles.card,
                {
                  left: node.x,
                  top: node.y + BRACKET_HEADER_HEIGHT,
                  backgroundColor: colors.itemBackground,
                  borderColor: colors.transparentGray,
                },
              ]}
            >
              <MatchupSkeleton
                isBye={node.isBye}
                borderColor={colors.transparentGray}
              />
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingHorizontal: 16, paddingBottom: 16 },
  heading: {
    position: "absolute",
    top: 0,
    width: BRACKET_CARD_WIDTH,
    height: BRACKET_HEADER_HEIGHT,
    alignItems: "center",
  },
  card: {
    position: "absolute",
    width: BRACKET_CARD_WIDTH,
    height: BRACKET_CARD_HEIGHT,
    borderRadius: 8,
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  headline: { height: 26, justifyContent: "center" },
  body: { flex: 1, flexDirection: "row", minHeight: MIN_TOUCH_TARGET * 2 },
  teams: {
    flex: 1,
    minWidth: 0,
    paddingRight: 8,
    borderRightWidth: StyleSheet.hairlineWidth,
    justifyContent: "center",
  },
  teamRow: {
    minHeight: MIN_TOUCH_TARGET,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  teamCode: { flex: 1, gap: 4 },
  info: {
    width: 58,
    paddingLeft: 6,
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
});
