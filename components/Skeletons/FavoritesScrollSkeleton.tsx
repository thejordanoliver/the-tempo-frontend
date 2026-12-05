import { useReducedMotion } from "hooks/useReducedMotion";
import { Colors } from "constants/styles";
import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { FavoritesScrollSkeletonStyles } from "styles/HomeStyles/FavoritesScrollSkeletonStyles";

type Props = {
  isDark: boolean;
};

export default function FavoritesScrollSkeleton({ isDark }: Props) {
  const reduceMotion = useReducedMotion();

  const styles = FavoritesScrollSkeletonStyles(isDark);

  // Smooth breathing shimmer animation
  const [pulseAnim] = useState(() => new Animated.Value(0.3));

  useEffect(() => {
    if (reduceMotion) {
      pulseAnim.setValue(0.7);
      return;
    }

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
      { iterations: -1, resetBeforeIteration: false },
    );

    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim, reduceMotion]);

  const baseColor = isDark
    ? Colors.dark.itemBackground
    : Colors.light.itemBackground;

  const overlayColor = isDark
    ? "rgba(136, 136, 136, 0.5)"
    : "rgba(136, 136, 136, 0.5)";

  return (
    <View style={styles.container}>
      {Array.from({ length: 5 }).map((_, index) => (
        <View key={index} style={styles.tabContainer}>
          {/* Circle (team logo placeholder) */}

          <View
            style={[
              styles.circle,
              { backgroundColor: baseColor, overflow: "hidden" },
            ]}
          >
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: overlayColor,
                  opacity: pulseAnim,
                },
              ]}
            />
          </View>

          {/* Label (team name placeholder) */}
          <View style={styles.labelWrapper}>
            <View
              style={[
                styles.label,
                { backgroundColor: baseColor, overflow: "hidden" },
              ]}
            >
              <Animated.View
                style={[
                  StyleSheet.absoluteFill,
                  {
                    backgroundColor: overlayColor,
                    opacity: pulseAnim,
                  },
                ]}
              />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}
