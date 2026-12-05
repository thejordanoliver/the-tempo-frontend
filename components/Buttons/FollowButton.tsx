import {
  activeOpacity,
  Colors,
  Fonts,
  MIN_TOUCH_TARGET,
} from "@/constants/styles";
import { usePreferences } from "contexts/PreferencesContext";
import { useMemo } from "react";
import {
  ActivityIndicator,
  Text,
  View,
  GestureResponderEvent,
  Pressable,
  StyleSheet,
} from "react-native";

type FollowButtonProps = {
  isFollowing: boolean | null;
  loading?: boolean;
  onToggle: () => void;
  compact?: boolean;
};

export default function FollowButton({
  isFollowing,
  loading = false,
  onToggle,
  compact = false,
}: FollowButtonProps) {
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";

  const styles = useMemo(
    () => FollowButtonStyles(isDark, isFollowing),
    [isDark, isFollowing],
  );

  const compactContainerStyle = useMemo(
    () =>
      compact
        ? {
            minWidth: 80,
            marginVertical: 4,
            borderRadius: 8,
          }
        : undefined,
    [compact],
  );

  const compactTextStyle = useMemo(
    () =>
      compact
        ? {
            fontSize: 12,
            paddingVertical: 8,
            paddingHorizontal: 16,
          }
        : undefined,
    [compact],
  );

  const handlePress = (e: GestureResponderEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!loading && isFollowing !== null) {
      onToggle();
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        isFollowing === null
          ? "Loading follow status"
          : isFollowing
            ? "Unfollow"
            : "Follow"
      }
      accessibilityState={{
        disabled: loading || isFollowing === null,
        busy: loading || isFollowing === null,
        selected: isFollowing === true,
      }}
      onPress={handlePress}
      disabled={loading || isFollowing === null}
      style={({ pressed }) => [
        styles.followButtonContainer,
        compactContainerStyle,
        pressed && { opacity: activeOpacity },
      ]}
    >
      {isFollowing === null ? (
        <View
          style={[
            styles.loadingContainer,
            compact && styles.compactLoadingContainer,
          ]}
        >
          <ActivityIndicator
            size="small"
            color={isDark ? Colors.white : Colors.black}
          />
        </View>
      ) : (
        <Text style={[styles.followText, compactTextStyle]}>
          {isFollowing ? "Following" : "Follow"}
        </Text>
      )}
    </Pressable>
  );
}

const FollowButtonStyles = (isDark: boolean, isFollowing: boolean | null) => {
  const colors = isDark ? Colors.dark : Colors.light;
  const primaryText = isDark ? Colors.black : Colors.white;
  const isPrimary = isFollowing === false;

  return StyleSheet.create({
    followButtonContainer: {
      minWidth: 120,
      minHeight: MIN_TOUCH_TARGET,
      justifyContent: "center",
      borderRadius: 10,
      overflow: "hidden",
      backgroundColor: isPrimary ? colors.text : colors.itemBackground,
    },

    loadingContainer: {
      paddingVertical: 10,
      alignItems: "center",
    },
    compactLoadingContainer: {
      paddingVertical: 8,
    },

    followText: {
      fontFamily: Fonts.MEDIUM,
      fontSize: 16,
      color: isPrimary ? primaryText : colors.text,
      textAlign: "center",
      paddingVertical: 10,
      paddingHorizontal: 20,
    },
  });
};
