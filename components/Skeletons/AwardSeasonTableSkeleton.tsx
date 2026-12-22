import { Colors } from "constants/styles";
import { useReducedMotion } from "hooks/useReducedMotion";
import { useEffect, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { AwardTableStyles } from "styles/LeagueStyles/AwardTableSyles";

type Props = {
  isDark: boolean;
  showLogo?: boolean;
};

export default function AwardSeasonTableSkeleton({ isDark, showLogo }: Props) {
  const reduceMotion = useReducedMotion();
  const tableStyles = AwardTableStyles(isDark);
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(0.7);
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [opacity, reduceMotion]);

  const placeholder = {
    backgroundColor: isDark ? Colors.dark.gray : Colors.light.gray,
    opacity,
  };

  return (
    <View
      accessible
      accessibilityLabel="Loading awards"
      accessibilityState={{ busy: true }}
    >
      <View style={tableStyles.listHeading}>
        <Animated.View style={[styles.heading, placeholder]} />
        <Animated.View style={[styles.value, placeholder]} />
      </View>
      {Array.from({ length: 6 }, (_, index) => (
        <View
          key={index}
          style={[
            tableStyles.row,
            index === 5 ? tableStyles.lastRow : tableStyles.rowDivider,
          ]}
        >
          <View style={tableStyles.rowIdentity}>
            {showLogo ? (
              <Animated.View
                style={[tableStyles.logo, styles.logo, placeholder]}
              />
            ) : null}
            <Animated.View style={[styles.name, placeholder]} />
          </View>
          <Animated.View style={[styles.value, placeholder]} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { width: 82, height: 10, borderRadius: 4 },
  name: { width: 126, maxWidth: "70%", height: 13, borderRadius: 4 },
  value: { width: 42, height: 12, borderRadius: 4 },
  logo: { borderRadius: 6 },
});
