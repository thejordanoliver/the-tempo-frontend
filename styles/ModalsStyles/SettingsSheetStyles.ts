import { activeOpacity, Colors, globalStyles } from "constants/styles";
import { StyleSheet } from "react-native";

export const settingsSheetStyles = (isDark: boolean) => {
  const theme = isDark ? Colors.dark : Colors.light;
  const typography = globalStyles(isDark);

  return StyleSheet.create({
    background: {
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      backgroundColor: theme.background,
    },
    handleIndicator: {
      width: 38,
      backgroundColor: Colors.midTone,
    },
    container: {
      flex: 1,
      paddingHorizontal: 16,
    },
    header: {
      textAlign: "center",
      paddingTop: 4,
      paddingBottom: 14,
    },
    content: {
      gap: 12,
    },
    card: {
      backgroundColor: theme.itemBackground,
      borderRadius: 8,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: 52,
      paddingHorizontal: 12,
      paddingVertical: 12,
    },
    rowDivider: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.gray,
    },
    logo: {
      width: 28,
      height: 28,
    },
    rowCopy: {
      flex: 1,
      gap: 2,
    },
    rowTitle: {
      ...typography.textMedium,
    },
    rowDescription: {
      ...typography.secondaryText,
    },
    disabled: {
      opacity: 0.48,
    },
    pressed: {
      opacity: activeOpacity,
    },
  });
};
