import { Ionicons } from "@expo/vector-icons";
import Button from "components/Buttons/Button";
import { Colors, globalStyles } from "constants/styles";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

type Props = {
  isDark: boolean;
  title: string;
  style?: StyleProp<ViewStyle>;
  variant?: "error" | "loading" | "empty";
  retry?: { onPress: () => void; label: string; pending: boolean };
};

export default function ListStatus({
  isDark,
  title,
  variant = "error",
  retry,
  style,
}: Props) {
  const colors = isDark ? Colors.dark : Colors.light;
  const typography = globalStyles(isDark);
  const isError = variant === "error";
  const errorColor = isDark ? Colors.dark.lightRed : Colors.light.red;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.itemBackground },
        style,
      ]}
    >
      <View style={styles.message}>
        <View
          aria-hidden
          style={[
            styles.icon,
            {
              backgroundColor: isError
                ? colors.errorBackground
                : colors.background,
            },
          ]}
        >
          {variant === "loading" ? (
            <ActivityIndicator size="small" color={colors.secondaryText} />
          ) : (
            <Ionicons
              name={isError ? "alert-circle-outline" : "calendar-outline"}
              size={20}
              color={isError ? errorColor : colors.secondaryText}
            />
          )}
        </View>
        <Text
          accessibilityLiveRegion="polite"
          accessibilityRole={isError ? "alert" : undefined}
          style={[typography.subtitle, styles.title]}
        >
          {title}
        </Text>
      </View>
      {retry && (
        <Button
          isDark={isDark}
          variant="outline"
          style={styles.button}
          accessibilityLabel={retry.label}
          accessibilityState={{ busy: retry.pending }}
          disabled={retry.pending}
          onPress={retry.onPress}
        >
          <Text style={[typography.textMedium, styles.buttonLabel]}>
            {retry.pending ? "Retrying…" : "Try again"}
          </Text>
        </Button>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginHorizontal: 12,
    marginBottom: 12,
    borderRadius: 8,
    padding: 12,
  },
  message: {
    flexDirection: "row",
    flexBasis: 148,
    flexGrow: 1,
    flexShrink: 1,
    alignItems: "center",
    gap: 10,
  },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { flex: 1 },
  button: {
    maxWidth: "100%",
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  buttonLabel: { flexShrink: 1, textAlign: "center" },
});
