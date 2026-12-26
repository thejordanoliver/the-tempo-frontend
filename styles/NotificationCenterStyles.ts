import { Colors, Fonts, MIN_TOUCH_TARGET } from "@/constants/styles";
import { StyleSheet } from "react-native";

const rowPaddingVertical = 12;
const rowPaddingHorizontal = 11;

const createNotificationsCenterStyles = (isDark: boolean) => {
  const theme = isDark ? Colors.dark : Colors.light;
  const action = isDark ? theme.text : Colors.light.actionBackground;
  const pressedBackground = isDark ? Colors.darkGray : Colors.lightGray;

  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.background,
    },
    list: {
      flex: 1,
    },
    container: {
      flexGrow: 1,
      paddingHorizontal: 12,
      paddingTop: 8,
      paddingBottom: 20,
      width: "100%",
      maxWidth: 680,
      alignSelf: "center",
    },
    emptyContainer: {
      justifyContent: "center",
    },
    groupLabel: {
      marginTop: 14,
      marginBottom: 8,
      marginHorizontal: 4,
    },
    selectionHeader: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 4,
      marginBottom: 6,
    },
    selectionCount: {
      flexShrink: 1,
      fontFamily: Fonts.MEDIUM,
      fontSize: 14,
      color: theme.secondaryText,
      fontVariant: ["tabular-nums"],
    },
    markAllButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      minHeight: MIN_TOUCH_TARGET,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 12,
      backgroundColor: theme.itemBackground,
    },
    markAllButtonPressed: {
      opacity: 0.7,
    },
    selectAllText: {
      flexShrink: 1,
      fontFamily: Fonts.MEDIUM,
      fontSize: 14,
      color: action,
    },
    swipeContainer: {
      marginBottom: 8,
      borderRadius: 8,
      overflow: "hidden",
    },

    swipeDelete: {
      alignItems: "center",
      justifyContent: "center",
      width: 92,
      height: "100%",
      backgroundColor: isDark ? Colors.dark.lightRed : Colors.light.red,
    },
    swipeActionText: {
      marginTop: 4,
      fontFamily: Fonts.BOLD,
      fontSize: 12,
      color: Colors.white,
    },
    swipeActionPressed: {
      backgroundColor: pressedBackground,
    },
    notificationRow: {
      overflow: "hidden",
      backgroundColor: theme.itemBackground,
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 10,
      paddingVertical: rowPaddingVertical,
      paddingHorizontal: rowPaddingHorizontal,
    },
    notificationRowSelected: {
      borderColor: theme.blue,
    },
    notificationRowPressed: {
      backgroundColor: pressedBackground,
    },
    selectionCircle: {
      width: 23,
      height: 23,
      flexShrink: 0,
      marginTop: 10,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1.5,
      borderColor: theme.icon,
      borderRadius: 999,
    },
    selectionCircleSelected: {
      borderColor: Colors.light.actionBackground,
      backgroundColor: Colors.light.actionBackground,
    },
    iconWrapper: {
      width: 44,
      height: 44,
      flexShrink: 0,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 22,
      backgroundColor: theme.transparentGray,
    },
    gameTeamLogoWrapper: {
      backgroundColor: "transparent",
    },
    profileImage: {
      width: "100%",
      height: "100%",
      borderRadius: 22,
    },
    unreadDot: {
      position: "absolute",
      top: 1,
      right: 1,
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: isDark ? theme.blue : Colors.light.actionBackground,
    },
    textContainer: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    rowDetails: {
      alignSelf: "stretch",
      maxWidth: "25%",
      gap: 4,
    },
    leagueBadge: {
      alignSelf: "flex-end",
      maxWidth: "100%",
      marginTop: -rowPaddingVertical - StyleSheet.hairlineWidth,
      transform: [
        { translateX: rowPaddingHorizontal + StyleSheet.hairlineWidth },
      ],
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderBottomLeftRadius: 8,
      overflow: "hidden",
      backgroundColor: theme.gray,
    },
    leagueLabel: {
      color: theme.text,
      fontFamily: Fonts.BOLD,
      fontSize: 12,
    },
    notificationHeader: {
      fontFamily: Fonts.SEMIBOLD,
      fontSize: 16,
      lineHeight: 22,
      color: theme.text,
    },
    notificationText: {
      fontFamily: Fonts.REGULAR,
      fontSize: 14,
      lineHeight: 20,
      color: theme.secondaryText,
    },
    timestampContainer: {
      flexGrow: 1,
      justifyContent: "center",
    },
    notificationTime: {
      textAlign: "center",
      fontFamily: Fonts.REGULAR,
      fontSize: 12,
      lineHeight: 16,
      color: theme.secondaryText,
    },
    emptyState: {
      alignItems: "center",
      gap: 8,
      alignSelf: "center",
      maxWidth: 340,
      padding: 24,
    },
    emptyIcon: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.itemBackground,
      marginBottom: 4,
    },
    skeletonHeading: {
      width: 52,
      marginTop: 16,
      marginBottom: 12,
    },
    skeletonText: {
      flex: 1,
      gap: 8,
    },
    skeletonTitle: {
      width: "62%",
      height: 16,
    },
    skeletonBody: {
      width: "86%",
    },
    selectionToolbar: {
      paddingHorizontal: 12,
      paddingTop: 12,
      backgroundColor: theme.background,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.gray,
    },
    deleteButton: {
      width: "100%",
      maxWidth: 656,
      alignSelf: "center",
      minHeight: 48,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      padding: 8,
      gap: 8,
      borderRadius: 12,
      backgroundColor: isDark ? Colors.dark.lightRed : Colors.light.red,
    },
    deleteButtonDisabled: {
      opacity: 0.4,
    },
    deleteButtonPressed: {
      opacity: 0.7,
    },
    deleteButtonText: {
      flexShrink: 1,
      fontFamily: Fonts.MEDIUM,
      fontSize: 16,
      color: Colors.white,
    },
  });
};

const lightStyles = createNotificationsCenterStyles(false);
const darkStyles = createNotificationsCenterStyles(true);

export const NotificationsCenterStyles = (isDark: boolean) =>
  isDark ? darkStyles : lightStyles;
