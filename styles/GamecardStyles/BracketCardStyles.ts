import { Colors, Fonts, MIN_TOUCH_TARGET } from "constants/styles";
import { StyleSheet } from "react-native";
import {
  BRACKET_CARD_HEIGHT,
  BRACKET_CARD_WIDTH,
} from "utils/playoffs/bracketLayout";
export const bracketCardStyles = (isDark: boolean) => {
  const bgColor = isDark
    ? Colors.dark.itemBackground
    : Colors.light.itemBackground;
  const textColor = isDark ? Colors.dark.text : Colors.light.text;
  const subTextColor = isDark ? Colors.lightGray : Colors.darkGray;
  const accentRed = isDark ? Colors.dark.lightRed : Colors.light.red;
  const borderColor = isDark ? Colors.darkGray : Colors.lightGray;

  return StyleSheet.create({
    card: {
      position: "absolute",
      width: BRACKET_CARD_WIDTH,
      height: BRACKET_CARD_HEIGHT,
      borderRadius: 8,
      overflow: "hidden",
      paddingHorizontal: 10,
      paddingVertical: 10,
      backgroundColor: bgColor,
    },
    cardWrapper: {
      flex: 1,
      minWidth: 0,
      paddingRight: 8,
      justifyContent: "center",
      borderRightWidth: 0.5,
      borderRightColor: borderColor,
    },
    headline: {
      fontFamily: Fonts.REGULAR,
      fontSize: 10,
      lineHeight: 13,
      color: subTextColor,
      marginBottom: 4,
    },
    body: {
      flex: 1,
      flexDirection: "row",
      alignItems: "stretch",
      minHeight: MIN_TOUCH_TARGET * 2,
    },
    teams: {
      flex: 1,
      minWidth: 0,
      paddingRight: 8,
      justifyContent: "center",
    },
    info: {
      width: 58,
      flexShrink: 0,
      minHeight: MIN_TOUCH_TARGET,
      paddingLeft: 6,
      justifyContent: "center",
      alignItems: "center",
      gap: 4,
    },
    infoWrapper: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
    },
    divider: {
      width: StyleSheet.hairlineWidth,
      height: 12,
      marginHorizontal: 4,
      backgroundColor: isDark ? Colors.white : Colors.black,
    },
    status: {
      fontFamily: Fonts.MEDIUM,
      color: subTextColor,
      textAlign: "center",
      fontSize: 16,
    },
    date: {
      fontFamily: Fonts.REGULAR,
      fontSize: 12,
      color: textColor,
      textAlign: "center",
    },
    period: {
      fontFamily: Fonts.REGULAR,
      fontSize: 12,
      color: textColor,
      textAlign: "center",
    },
    dateFinal: {
      fontFamily: Fonts.REGULAR,
      fontSize: 12,
      color: textColor,
    },
    time: {
      fontFamily: Fonts.REGULAR,
      fontSize: 12,
      color: textColor,
      textAlign: "center",
    },
    clock: {
      fontFamily: Fonts.REGULAR,
      fontSize: 12,
      color: accentRed,
      textAlign: "center",
    },
    live: {
      fontFamily: Fonts.BOLD,
      fontSize: 11,
      color: accentRed,
      textAlign: "center",
    },
    basesContainer: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      marginVertical: 2,
    },
    outs: {
      fontFamily: Fonts.REGULAR,
      fontSize: 12,
      color: accentRed,
      textAlign: "center",
    },
    finalText: {
      fontFamily: Fonts.REGULAR,
      fontSize: 12,
      color: accentRed,
      textAlign: "center",
    },
    broadcast: {
      paddingHorizontal: 4,
      fontFamily: Fonts.REGULAR,
      fontSize: 10,
      color: subTextColor,
      textAlign: "center",
    },
    headlineText: {
      position: "absolute",
      top: 4,
      left: 8,
      right: 8,
      fontFamily: Fonts.REGULAR,
      fontSize: 10,
      color: subTextColor,
    },
    downDistance: {
      fontFamily: Fonts.MEDIUM,
      fontSize: 10,
      color: subTextColor,
      textAlign: "center",
    },
    detail: {
      fontFamily: Fonts.REGULAR,
      fontSize: 10,
      lineHeight: 13,
      textAlign: "center",
      color: subTextColor,
    },
    pressed: { opacity: 0.65 },
  });
};
