import { Colors, Fonts, gameDetailTeamLogo } from "constants/styles";
import { StyleSheet } from "react-native";

export const MatchupHistoryStyles = (isDark: boolean) =>
  StyleSheet.create({
    skeleton: { gap: 4 },
    wrapper: {
      paddingTop: 12,
      borderWidth: 1,
      borderColor: Colors.midTone,
      borderRadius: 8,
      overflow: "hidden",
    },
    status: { marginHorizontal: 0, marginBottom: 0 },

    game: {
      padding: 12,
      gap: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: isDark ? Colors.darkGray : Colors.lightGray,
    },
    gameFooter: { flexDirection: "row", justifyContent: "space-between" },
    series: {
      padding: 12,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    seriesTeam: {
      flex: 1,
      minWidth: 0,
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    seriesHomeTeam: { justifyContent: "flex-end" },
    seriesTeamLabel: { textAlign: "left" },
    seriesHomeTeamLabel: { textAlign: "right" },
    record: { flex: 1, alignItems: "center", gap: 2 },
    centerText: { textAlign: "center" },
    wins: { textAlign: "center", fontVariant: ["tabular-nums"] },
    teamRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 4,
      borderRadius: 8,
    },
    teamLogo: gameDetailTeamLogo,
    winnerText: { fontFamily: Fonts.BOLD, opacity: 1 },
    teamName: { flex: 1 },
    score: {
      opacity: 0.5,
      minWidth: 28,
      textAlign: "right",
    },
  });
