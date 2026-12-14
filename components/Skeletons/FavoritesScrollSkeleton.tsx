import { View } from "react-native";
import { favoritesScrollSkeletonStyles as styles } from "styles/HomeStyles/FavoritesScrollSkeletonStyles";
import { FAVORITES_RAIL_ITEM_SIZE } from "styles/HomeStyles/FavoritesScrollStyles";
import { SkeletonBlock, SkeletonCircle } from "./primitives";

export default function FavoritesScrollSkeleton() {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading favorites"
      accessibilityState={{ busy: true }}
      style={styles.container}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <View key={index} style={styles.tabContainer}>
          <SkeletonCircle size={FAVORITES_RAIL_ITEM_SIZE} />
          <View style={styles.labelWrapper}>
            <SkeletonBlock width={50} height={12} radius={4} />
          </View>
        </View>
      ))}
    </View>
  );
}
