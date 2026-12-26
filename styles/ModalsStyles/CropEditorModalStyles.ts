import { Colors, Fonts, MIN_TOUCH_TARGET } from "constants/styles";
import { Platform, StyleSheet } from "react-native";

const TOUCH_SIZE = Math.max(44, MIN_TOUCH_TARGET);

export const cropEditorModalStyles = (isDark: boolean) => {
  const colors = isDark ? Colors.dark : Colors.light;

  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    wrapper: {
      flex: 1,
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
      paddingHorizontal: 12,
      paddingVertical: 8,
      gap: 12,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },
    stage: {
      flex: 1,
      minHeight: 0,
      overflow: "hidden",
      borderRadius: 12,
      backgroundColor: Colors.black,
      ...(Platform.OS === "web" && { touchAction: "none" as const }),
    },
    stageContent: {
      ...StyleSheet.absoluteFill,
      alignItems: "center",
      justifyContent: "center",
    },
    guide: StyleSheet.absoluteFill,
    tools: {
      gap: 5,
    },
    toolsBody: {
      height: 106,
      justifyContent: "center",
    },
    hiddenTools: {
      display: "none",
    },
    toolTabs: {
      alignSelf: "center",
      width: "100%",
      maxWidth: 280,
      marginTop: 0,
      marginBottom: 0,
    },
    toolTab: {
      minHeight: TOUCH_SIZE,
      paddingVertical: 0,
    },
    sliderRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 4,
    },
    sliderLabel: {
      width: 78,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    controlLabel: {
      color: colors.text,
      fontFamily: Fonts.MEDIUM,
      fontSize: 15,
    },
    sliderTouch: {
      flex: 1,
      minWidth: 40,
      minHeight: TOUCH_SIZE,
      justifyContent: "center",
      paddingHorizontal: 9,
      ...(Platform.OS === "web" && {
        touchAction: "none" as const,
        cursor: "pointer",
      }),
    },
    sliderTrack: {
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.gray,
      justifyContent: "center",
    },
    sliderFill: {
      position: "absolute",
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.text,
    },
    sliderTick: {
      position: "absolute",
      top: 7,
      width: 1,
      height: 4,
      backgroundColor: colors.gray,
    },
    sliderMajorTick: {
      height: 6,
      backgroundColor: colors.secondaryText,
    },
    sliderThumb: {
      position: "absolute",
      width: 18,
      height: 18,
      marginLeft: -9,
      borderRadius: 9,
      borderWidth: 2,
      borderColor: colors.background,
      backgroundColor: colors.text,
    },
    sliderValue: {
      width: 48,
      textAlign: "right",
      color: colors.secondaryText,
      fontFamily: Fonts.MEDIUM,
      fontVariant: ["tabular-nums"],
      fontSize: 14,
    },
    filterStrip: {
      flexGrow: 0,
    },
    filterStripContent: {
      paddingHorizontal: 2,
      gap: 8,
    },
    filterOption: {
      gap: 2,
      alignItems: "center",
      minWidth: 72,
    },
    filterFrame: {
      padding: 2,
      borderWidth: 2,
      borderColor: "transparent",
      borderRadius: 12,
    },
    activeFilterFrame: {
      borderColor: colors.text,
    },
    filterTile: {
      width: 64,
      height: 64,
      borderRadius: 8,
      overflow: "hidden",
      backgroundColor: colors.itemBackground,
      alignItems: "center",
      justifyContent: "center",
    },
    filterLabel: {
      color: colors.secondaryText,
      fontFamily: Fonts.REGULAR,
      fontSize: 14,
    },
    activeFilterLabel: {
      color: colors.text,
      fontFamily: Fonts.BOLD,
    },
    pressed: {
      opacity: 0.75,
    },
    imageStatus: {
      maxWidth: "90%",
      alignItems: "center",
      gap: 8,
    },
    imageStatusText: {
      color: Colors.white,
      fontFamily: Fonts.REGULAR,
      fontSize: 15,
      textAlign: "center",
    },
    filterProgress: {
      position: "absolute",
      top: 8,
      right: 8,
      borderRadius: 8,
      padding: 8,
      backgroundColor: Colors.black,
    },
    cropError: {
      position: "absolute",
      top: 8,
      left: 8,
      right: 8,
      padding: 8,
      borderRadius: 8,
      backgroundColor: colors.background,
      color: isDark ? Colors.dark.lightRed : Colors.light.red,
      fontFamily: Fonts.REGULAR,
      fontSize: 15,
      textAlign: "center",
    },
    iconButton: {
      minWidth: TOUCH_SIZE,
      minHeight: TOUCH_SIZE,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 8,
    },
    applyButton: {
      minHeight: 48,
    },
  });
};
