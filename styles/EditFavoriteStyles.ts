import { StyleSheet } from "react-native";

const SPACING = 12;

export const EditFavoritesStyles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: {
    flex: 1,
    padding: SPACING,
  },

  onboardingEditor: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
  },

  onboardingActions: {
    gap: 6,
    paddingTop: SPACING,
  },

  skipButton: { alignSelf: "center" },

  pager: {
    flex: 1,
  },

  selectorContainer: {},

  buttonContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING,
    marginVertical: SPACING,
    paddingHorizontal: SPACING,
  },

  button: {
    flex: 1,
  },
});
