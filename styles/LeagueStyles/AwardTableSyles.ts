import { Colors, Fonts } from "constants/styles";
import { StyleSheet } from "react-native";

export const AwardTableStyles = (isDark: boolean) => {
  const theme = isDark ? Colors.dark : Colors.light;

  return StyleSheet.create({
    content: {
      paddingHorizontal: 12,
      paddingTop: 12,
      paddingBottom: 20,
    },
    controls: {
      gap: 10,
      marginBottom: 14,
    },
    viewTabs: {
      marginTop: 0,
      marginBottom: 0,
    },
    tab: {
      minHeight: 40,
      paddingHorizontal: 8,
      paddingVertical: 8,
    },
    picker: {
      width: "100%",
    },
    spotlight: {
      backgroundColor: theme.itemBackground,
      borderLeftWidth: 3,
      borderLeftColor: theme.gold,
      borderRadius: 12,
      marginBottom: 14,
      padding: 12,
      gap: 8,
    },
    spotlightHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      gap: 6,
    },
    spotlightLabel: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    periodBadge: {
      backgroundColor: theme.transparentGold,
      borderRadius: 8,
      paddingHorizontal: 8,
      paddingVertical: 3,
      flexShrink: 1,
    },
    spotlightRecord: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 4,
    },
    sectionTitle: {
      marginBottom: 8,
    },
    leaders: {
      marginBottom: 14,
    },
    leaderGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    leader: {
      flex: 1,
      minWidth: 76,
      alignItems: "center",
      justifyContent: "center",
      gap: 3,
      paddingVertical: 10,
      paddingHorizontal: 5,
      borderRadius: 12,
      backgroundColor: theme.itemBackground,
    },
    firstLeader: {
      backgroundColor: theme.transparentGold,
    },
    leaderLogo: {
      width: 34,
      height: 34,
      marginBottom: 2,
    },
    centeredText: {
      textAlign: "center",
    },
    listHeading: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderTopLeftRadius: 12,
      borderTopRightRadius: 12,
      backgroundColor: theme.itemBackground,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.transparentGray,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      minHeight: 49,
      paddingVertical: 8,
      paddingHorizontal: 12,
      backgroundColor: theme.itemBackground,
    },
    rowDivider: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.transparentGray,
    },
    lastRow: {
      borderBottomLeftRadius: 12,
      borderBottomRightRadius: 12,
    },
    rowIdentity: {
      flex: 1,
      minWidth: 0,
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
    },
    rowLabel: {
      flex: 1,
      minWidth: 0,
    },
    logo: {
      width: 30,
      height: 30,
      flexShrink: 0,
    },
    valueColumn: {
      flexShrink: 1,
      alignItems: "flex-end",
    },
    valueText: {
      textAlign: "right",
      fontVariant: ["tabular-nums"],
    },
    supportingValue: {
      textAlign: "right",
    },
    headingLabel: {
      flexShrink: 1,
      color: theme.secondaryText,
    },
    stateCard: {
      backgroundColor: theme.itemBackground,
      borderRadius: 12,
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 14,
      paddingVertical: 20,
    },
    emptyText: {
      color: theme.secondaryText,
      fontFamily: Fonts.REGULAR,
      fontSize: 14,
      lineHeight: 20,
      textAlign: "center",
    },
  });
};
