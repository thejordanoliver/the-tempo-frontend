import { useReducedMotion } from "hooks/useReducedMotion";
import HeaderSkeleton from "components/Skeletons/HeaderSkeleton";
import { Colors } from "constants/styles";
import { usePreferences } from "contexts/PreferencesContext";
import React, { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { ScrollView } from "react-native-gesture-handler";

interface PlayerCardSkeletonListProps {
  count?: number;
  showHeader?: boolean;
}

export default function PlayerCardSkeletonList({
  count = 5,
  showHeader = true,
}: PlayerCardSkeletonListProps) {
  const reduceMotion = useReducedMotion();

  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const styles = playerCardSkeletonListStyles(isDark);

  const [pulseAnim] = useState(() => new Animated.Value(0.3)); // start at low opacity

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
          easing: Easing.inOut(Easing.ease), // ✅ use Easing directly
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 1200,
          easing: Easing.inOut(Easing.ease), // ✅ use Easing directly
          useNativeDriver: true,
        }),
      ]),
      { iterations: -1, resetBeforeIteration: false }, // keeps it perfectly continuous
    );

    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim, reduceMotion]);

  const PlayerCardSkeleton = () => (
    <Animated.View
      style={[
        styles.card,
        { opacity: pulseAnim }, // 🔥 pulsing effect here
      ]}
    >
      {/* Avatar placeholder */}
      <View style={styles.avatar} />

      {/* Text placeholders */}
      <View style={styles.textContainer}>
        <View style={styles.nameBar} />
        <View style={styles.statBar} />
      </View>
    </Animated.View>
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {showHeader && <HeaderSkeleton />}
      <View style={styles.listContainer}>
        {Array.from({ length: count }).map((_, idx) => (
          <PlayerCardSkeleton key={idx} />
        ))}
      </View>
    </ScrollView>
  );
}

const playerCardSkeletonListStyles = (isDark: boolean) =>
  StyleSheet.create({
    card: {
      flexDirection: "row",
      alignItems: "center",
      padding: 12,
      borderRadius: 8,
      backgroundColor: isDark
        ? Colors.dark.itemBackground
        : Colors.light.itemBackground,
      overflow: "hidden",
    },
    avatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: isDark ? Colors.darkGray : Colors.lightGray,
    },
    textContainer: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginLeft: 12,
    },
    nameBar: {
      width: "50%",
      height: 14,
      borderRadius: 6,
      backgroundColor: isDark ? Colors.darkGray : Colors.lightGray,
    },
    statBar: {
      width: 40,
      height: 12,
      borderRadius: 6,
      backgroundColor: isDark ? Colors.darkGray : Colors.lightGray,
    },
    listContainer: {
      gap: 12,
    },
    container: {
      width: "100%",
      paddingHorizontal: 12,
    },
  });
