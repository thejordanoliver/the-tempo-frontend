import { Colors, Fonts, MIN_TOUCH_TARGET } from "constants/styles";
import { useReducedMotion } from "hooks/useReducedMotion";
import React, { useLayoutEffect, useState } from "react";
import {
  Animated,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import Reanimated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

export interface TabBarProps<T extends string> {
  tabs: readonly T[];
  selected: T;
  onTabPress: (tab: T) => void;
  renderLabel?: (tab: T, isSelected: boolean) => React.ReactNode;
  style?: StyleProp<ViewStyle>;
  isDark: boolean;
  scrollProgress?: Animated.Value;
}

type UnderlineMetrics = { x: number; width: number };
type TabLayout = { tabX?: number; label?: UnderlineMetrics };

function SelectionUnderline({
  x,
  width,
  color,
  reduceMotion,
}: UnderlineMetrics & { color: string; reduceMotion: boolean }) {
  const styles = TabBarStyles;
  const metrics = useSharedValue({ x, width });

  useLayoutEffect(() => {
    metrics.set(
      reduceMotion
        ? { x, width }
        : withTiming(
            { x, width },
            { duration: 200, easing: Easing.out(Easing.cubic) },
          ),
    );
  }, [metrics, reduceMotion, width, x]);

  const animatedStyle = useAnimatedStyle(() => {
    const current = metrics.get();
    return {
      width: current.width,
      transform: [{ translateX: current.x }],
    };
  });

  return (
    <Reanimated.View
      pointerEvents="none"
      style={[styles.underline, { backgroundColor: color }, animatedStyle]}
    />
  );
}

export default function TabBar<T extends string>({
  tabs,
  selected,
  onTabPress,
  renderLabel,
  style,
  isDark,
  scrollProgress,
}: TabBarProps<T>) {
  const styles = TabBarStyles;
  const reduceMotion = useReducedMotion();
  const [layouts, setLayouts] = useState<Partial<Record<T, TabLayout>>>({});
  const colors = isDark ? Colors.dark : Colors.light;

  const updateLayout = (tab: T, update: TabLayout) => {
    setLayouts((current) => ({
      ...current,
      [tab]: { ...current[tab], ...update },
    }));
  };

  const metrics = tabs.map((tab) => {
    const layout = layouts[tab];
    if (layout?.tabX === undefined || !layout.label) return null;
    return { x: layout.tabX + layout.label.x, width: layout.label.width };
  });
  const selectedMetrics = metrics[tabs.indexOf(selected)];
  const pagerMetrics = metrics.filter((metric) => metric !== null);
  const followsPager = scrollProgress && !reduceMotion && tabs.length > 1;

  let underline: React.ReactNode;
  if (followsPager && pagerMetrics.length === tabs.length) {
    const inputRange = pagerMetrics.map((_, index) => index);
    const width = scrollProgress.interpolate({
      inputRange,
      outputRange: pagerMetrics.map((metric) => metric.width),
      extrapolate: "clamp",
    });
    const translateX = scrollProgress.interpolate({
      inputRange,
      outputRange: pagerMetrics.map((metric) => metric.x),
      extrapolate: "clamp",
    });

    underline = (
      <Animated.View
        pointerEvents="none"
        style={[
          styles.underline,
          { backgroundColor: colors.text, width, transform: [{ translateX }] },
        ]}
      />
    );
  } else if (!followsPager && selectedMetrics) {
    underline = (
      <SelectionUnderline
        {...selectedMetrics}
        color={colors.text}
        reduceMotion={reduceMotion}
      />
    );
  }

  return (
    <View accessibilityRole="tablist" style={[styles.tabs, style]}>
      {tabs.map((tab) => {
        const isSelected = selected === tab;
        return (
          <Pressable
            key={tab}
            onPress={() => onTabPress(tab)}
            onLayout={({ nativeEvent: { layout } }) =>
              updateLayout(tab, { tabX: layout.x })
            }
            style={styles.tab}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`Switch to ${tab} tab`}
          >
            <View
              onLayout={({
                nativeEvent: {
                  layout: { x, width },
                },
              }) => updateLayout(tab, { label: { x, width } })}
            >
              {renderLabel ? (
                renderLabel(tab, isSelected)
              ) : (
                <Text
                  style={[
                    styles.label,
                    tab.toLowerCase() === "home" && styles.homeLabel,
                    { color: isSelected ? colors.text : colors.secondaryText },
                  ]}
                >
                  {tab.toUpperCase()}
                </Text>
              )}
            </View>
          </Pressable>
        );
      })}

      {underline}
    </View>
  );
}

const TabBarStyles = StyleSheet.create({
  tabs: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 10,
  },
  tab: {
    flexShrink: 1,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 4,
    paddingHorizontal: 16,
  },
  label: {
    fontFamily: Fonts.REGULAR,
    fontSize: 18,
  },
  homeLabel: {
    fontSize: 20,
  },
  underline: {
    position: "absolute",
    bottom: 0,
    left: 0,
    height: 2,
    borderRadius: 100,
  },
});
