import { Colors, Fonts, MIN_TOUCH_TARGET } from "constants/styles";
import { StyleSheet } from "react-native";

export const authFormStyles = (isDark: boolean) => {
  const colors = isDark ? Colors.dark : Colors.light;
  const action = isDark ? Colors.dark.text : Colors.light.actionBackground;
  const touchTarget = Math.max(44, MIN_TOUCH_TARGET);

  return StyleSheet.create({
    content: {
      justifyContent: "center",
      paddingHorizontal: 24,
      paddingVertical: 24,
    },
    panel: {
      alignSelf: "center",
      width: "100%",
      maxWidth: 420,
      gap: 14,
    },
    heading: {
      fontFamily: Fonts.BOLD,
      fontSize: 34,
      color: colors.text,
    },
    secondary: {
      fontFamily: Fonts.REGULAR,
      fontSize: 15,
      color: colors.secondaryText,
    },
    headingGroup: { gap: 4 },
    label: {
      fontFamily: Fonts.MEDIUM,
      fontSize: 14,
      color: colors.text,
    },
    row: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      columnGap: 10,
    },
    signInOptions: { justifyContent: "space-between" },
    switchPrompt: { justifyContent: "center", columnGap: 5 },
    touchTarget: {
      minHeight: touchTarget,
      minWidth: touchTarget,
      justifyContent: "center",
      paddingVertical: 6,
    },
    checkbox: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    checkboxIcon: { color: colors.text },
    link: {
      fontFamily: Fonts.SEMIBOLD,
      fontSize: 15,
      color: action,
      textDecorationLine: "underline",
    },
    toggle: { alignItems: "center", paddingHorizontal: 4 },
    button: { minHeight: 48, paddingHorizontal: 44 },
    arrow: {
      position: "absolute",
      right: 14,
      color: isDark ? Colors.black : Colors.white,
    },
    error: {
      fontFamily: Fonts.REGULAR,
      fontSize: 14,
      color: isDark ? Colors.dark.lightRed : Colors.light.red,
    },
    backLink: { alignSelf: "flex-start" },
    codeInput: { letterSpacing: 5 },
  });
};
