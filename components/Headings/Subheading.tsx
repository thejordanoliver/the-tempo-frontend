import { Ionicons } from "@expo/vector-icons";
import { Colors, Fonts } from "constants/styles";
import { usePreferences } from "contexts/PreferencesContext";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, TextStyle, View } from "react-native";

type Props = {
  children: ReactNode;
  style?: TextStyle | TextStyle[];
  collapsible?: boolean;
  collapsed?: boolean;
  onToggle?: () => void;
  action?: ReactNode;
};

export default function Subheading({
  children,
  style,
  collapsible = false,
  collapsed = false,
  onToggle,
  action,
}: Props) {
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const styles = SubheadingStyles(isDark);

  if (collapsible) {
    const accessibilityLabel = `${collapsed ? "Expand" : "Collapse"} ${String(children)}`;
    const chevron = (
      <Ionicons
        name={collapsed ? "chevron-forward" : "chevron-down"}
        size={20}
        color={isDark ? Colors.lightGray : Colors.darkGray}
      />
    );

    if (action) {
      return (
        <View style={styles.container}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ expanded: !collapsed }}
            onPress={onToggle}
            style={styles.collapsibleHeading}
          >
            <Text style={[styles.heading, style]}>{children}</Text>
          </Pressable>
          {action}
          <Pressable
            accessible={false}
            aria-hidden
            tabIndex={-1}
            hitSlop={{ top: 8, bottom: 8, right: 8, left: 0 }}
            onPress={onToggle}
          >
            {chevron}
          </Pressable>
        </View>
      );
    }

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ expanded: !collapsed }}
        hitSlop={8}
        onPress={onToggle}
        style={({ pressed }) => [styles.container, pressed && styles.pressed]}
      >
        <Text style={[styles.heading, styles.collapsibleHeading, style]}>
          {children}
        </Text>
        {chevron}
      </Pressable>
    );
  }

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={[styles.heading, style]}>
        {children}
      </Text>
    </View>
  );
}

const SubheadingStyles = (isDark: boolean) =>
  StyleSheet.create({
    heading: {
      fontFamily: Fonts.REGULAR,
      fontSize: 16,
      color: isDark ? Colors.lightGray : Colors.darkGray,
    },
    container: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
    },
    collapsibleHeading: {
      flex: 1,
    },
    pressed: {
      opacity: 0.6,
    },
  });
