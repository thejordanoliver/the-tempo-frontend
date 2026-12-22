import { StyleSheet } from "react-native";
import {
  FAVORITES_RAIL_CELL_WIDTH,
  FAVORITES_RAIL_HORIZONTAL_PADDING,
} from "./FavoritesScrollStyles";

export const favoritesScrollSkeletonStyles = StyleSheet.create({
  container: {
    flexDirection: "row",
    marginBottom: 20,
    paddingTop: 24,
    paddingHorizontal: FAVORITES_RAIL_HORIZONTAL_PADDING,
    overflow: "hidden",
  },
  tabContainer: {
    alignItems: "center",
    width: FAVORITES_RAIL_CELL_WIDTH,
  },
  labelWrapper: {
    alignItems: "center",
    justifyContent: "center",
    height: 30,
    marginTop: 4,
  },
});
