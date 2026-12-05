import { Colors, Fonts } from "constants/styles";
import { StyleSheet } from "react-native";

export const collegePollSettingsStyles = (isDark: boolean) =>
  StyleSheet.create({
    sportRow: {
      flexDirection: "row",
      gap: 10,
    },
    sportOption: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      minHeight: 54,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: isDark ? Colors.darkGray : Colors.lightGray,
      borderRadius: 8,
    },
    optionSelected: {
      borderWidth: 1,
      borderColor: isDark ? Colors.white : Colors.black,
      backgroundColor: isDark
        ? Colors.dark.itemBackground
        : Colors.light.itemBackground,
    },
    sportText: {
      fontFamily: Fonts.SEMIBOLD,
      fontSize: 15,
      color: isDark ? Colors.white : Colors.black,
    },
  });
