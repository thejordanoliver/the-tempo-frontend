import Button from "components/Buttons/Button";
import { SkeletonBlock } from "components/Skeletons/primitives";
import { Colors, globalStyles } from "constants/styles";
import type { useHockeyTeamStats } from "hooks/HockeyHooks/useTeamStats";
import { useNavigationBarContentStyle } from "hooks/useNavigationBarContentStyle";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { RosterStatsStyles } from "styles/TeamStyles/RosterStatStyles";

type Props = ReturnType<typeof useHockeyTeamStats> & { isDark: boolean };

export default function HockeyTeamStats({
  sections,
  loading,
  refreshing,
  error,
  refresh,
  isDark,
}: Props) {
  const styles = RosterStatsStyles(isDark);
  const global = globalStyles(isDark);
  const contentStyle = useNavigationBarContentStyle();
  const stripe = {
    backgroundColor: (isDark ? Colors.dark : Colors.light).itemBackground,
  };

  return (
    <ScrollView
      contentContainerStyle={contentStyle([
        styles.scrollContainer,
        layout.content,
      ])}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} />
      }
    >
      {loading ? (
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Loading team stats"
          accessibilityState={{ busy: true }}
          style={styles.teamTableContainer}
        >
          {[3, 5].map((rowCount) => (
            <View key={rowCount}>
              <SkeletonBlock
                width={120}
                height={20}
                style={layout.placeholderTitle}
              />
              <View style={styles.table}>
                {Array.from({ length: rowCount }, (_, index) => (
                  <View
                    key={index}
                    style={[
                      styles.teamTableRow,
                      layout.placeholderRow,
                      index % 2 === 1 && stripe,
                      index === rowCount - 1 && layout.lastRow,
                    ]}
                  >
                    <SkeletonBlock width="35%" />
                    <SkeletonBlock width="15%" />
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.teamTableContainer}>
          {error && (
            <View
              style={[
                global.emptyContainer,
                sections.length > 0 && layout.inlineError,
              ]}
            >
              <Text accessibilityRole="alert" style={global.errorText}>
                Couldn’t load team stats.
              </Text>
              <Button variant="outline" isDark={isDark} onPress={refresh}>
                Try again
              </Button>
            </View>
          )}

          {!error && !sections.length && (
            <View style={global.emptyContainer}>
              <Text style={global.emptyTitle}>No team stats available</Text>
            </View>
          )}

          {sections.map((section) => (
            <View key={section.key}>
              <Text accessibilityRole="header" style={styles.categoryTitle}>
                {section.title}
              </Text>
              <View style={styles.table}>
                {section.rows.map((row, index) => (
                  <View
                    key={row.key}
                    style={[
                      styles.teamTableRow,
                      index % 2 === 1 && stripe,
                      index === section.rows.length - 1 && layout.lastRow,
                    ]}
                  >
                    <Text
                      style={[
                        styles.tableCell,
                        styles.headerText,
                        layout.label,
                      ]}
                    >
                      {row.label}
                    </Text>
                    <Text
                      style={[
                        styles.tableCell,
                        styles.teamStatValue,
                        layout.value,
                      ]}
                    >
                      {row.value}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const layout = StyleSheet.create({
  content: { paddingTop: 12 },
  placeholderTitle: { marginBottom: 8 },
  placeholderRow: { paddingHorizontal: 16 },
  lastRow: { borderBottomWidth: 0 },
  inlineError: { flex: 0, paddingVertical: 0 },
  label: { flex: 1, textAlign: "left" },
  value: { maxWidth: "50%", textAlign: "right", fontVariant: ["tabular-nums"] },
});
