import { Colors, Fonts, MIN_TOUCH_TARGET } from "constants/styles";
import { StyleSheet } from "react-native";

export const FAVORITES_GRID_GAP = 8;
export const FAVORITES_CARD_HEIGHT = 130;

/* ---------------- STYLES ---------------- */

export const FavoritesSectionStyles = (isDark: boolean, itemWidth: number) =>
  StyleSheet.create({
    container: {
      flex: 1,
    },
    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "flex-start",
      justifyContent: "flex-start",
      rowGap: FAVORITES_GRID_GAP,
      columnGap: FAVORITES_GRID_GAP,
      marginBottom: FAVORITES_GRID_GAP,
    },
    gridItem: {
      position: "relative",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      padding: 20,
      width: itemWidth,
      height: FAVORITES_CARD_HEIGHT,
      paddingHorizontal: 8,
      paddingVertical: 12,
      borderRadius: 8,
      backgroundColor: isDark
        ? Colors.dark.itemBackground
        : Colors.light.itemBackground,
      overflow: "hidden",
    },

    reorderButton: {
      minHeight: MIN_TOUCH_TARGET,
      minWidth: MIN_TOUCH_TARGET,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 8,
    },
    reorderLabel: {
      fontFamily: Fonts.MEDIUM,
      color: isDark ? Colors.dark.text : Colors.light.text,
    },
    dragHandle: {
      position: "absolute",
      top: 4,
      left: 6,
      backgroundColor: Colors.transparentBlack,
      borderRadius: 4,
      paddingHorizontal: 2,
    },
    disabledControl: {
      opacity: 0.4,
    },

    pressed: {
      opacity: 0.6,
    },

    sportTag: {
      position: "absolute",
      top: 0,
      right: 0,
      zIndex: 2,
      paddingLeft: 14,
      paddingRight: 6,
      paddingVertical: 4,
      borderTopLeftRadius: 6,
      borderBottomLeftRadius: 100,
    },
    sportTagText: {
      textTransform: "uppercase",
      fontFamily: Fonts.BOLD,
      fontSize: 10,
      color: Colors.white,
    },

    buttonContainer: {
      width: "100%",
      marginVertical: 12,
    },

    toggleIcon: {
      paddingHorizontal: 4,
    },
    teamItem: {
      flexDirection: "column",
      alignItems: "center",
    },
    logo: {
      width: 50,
      height: 50,
      marginBottom: 8,
      resizeMode: "contain",
    },
    name: {
      fontSize: 12,
      fontFamily: Fonts.REGULAR,
      color: isDark ? Colors.white : Colors.white,
    },

    editText: {
      fontFamily: Fonts.MEDIUM,
      fontSize: 20,
      color: isDark ? Colors.black : Colors.white,
    },
    editIcon: {
      marginLeft: 4,
      color: isDark ? Colors.black : Colors.white,
    },
    sectionTitle: {
      marginBottom: 8,
      fontFamily: Fonts.MEDIUM,
      fontSize: 18,
      color: isDark ? Colors.lightGray : Colors.darkGray,
    },
    nextSectionTitle: {
      marginTop: 12,
    },
  });
