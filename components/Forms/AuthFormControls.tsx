import { Ionicons } from "@expo/vector-icons";
import Button from "components/Buttons/Button";
import { activeOpacity, Colors } from "constants/styles";
import { usePreferences } from "contexts/PreferencesContext";
import {
  Platform,
  Pressable,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { authFormStyles } from "styles/AuthFormStyles";

type ActionProps = {
  text: string;
  onPress: () => void;
  disabled?: boolean;
};

export function AuthSubmitButton({
  text,
  onPress,
  disabled,
  busy,
}: ActionProps & { busy?: boolean }) {
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const styles = authFormStyles(isDark);

  return (
    <Button
      isDark={isDark}
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityLabel={text}
      accessibilityState={{ busy }}
      style={styles.button}
    >
      {text}
    </Button>
  );
}

export function AuthLink({
  text,
  onPress,
  disabled,
  style,
}: ActionProps & { style?: StyleProp<ViewStyle> }) {
  const { resolvedColorScheme } = usePreferences();
  const styles = authFormStyles(resolvedColorScheme === "dark");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.touchTarget,
        style,
        (pressed || disabled) && { opacity: activeOpacity },
      ]}
    >
      <Text style={styles.link}>{text}</Text>
    </Pressable>
  );
}

export function AuthCheckbox({
  text,
  onPress,
  checked,
  disabled,
  accessibilityLabel,
}: ActionProps & { checked: boolean; accessibilityLabel?: string }) {
  const { resolvedColorScheme } = usePreferences();
  const styles = authFormStyles(resolvedColorScheme === "dark");

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel ?? text}
      accessibilityState={{ checked, disabled }}
      aria-checked={checked}
      onPress={onPress}
      disabled={disabled}
      {...(Platform.OS === "web" && {
        onKeyDown: (event) => {
          if (!disabled && event.nativeEvent.key === " ") {
            event.preventDefault();
            onPress();
          }
        },
      })}
      style={({ pressed }) => [
        styles.touchTarget,
        styles.checkbox,
        (pressed || disabled) && { opacity: activeOpacity },
      ]}
    >
      <Ionicons
        name={checked ? "checkbox" : "square-outline"}
        size={19}
        accessible={false}
        style={styles.checkboxIcon}
      />
      <Text style={styles.label}>{text}</Text>
    </Pressable>
  );
}

export function AuthPasswordToggle({
  visible,
  onPress,
  disabled,
}: Omit<ActionProps, "text"> & { visible: boolean }) {
  const { resolvedColorScheme } = usePreferences();
  const styles = authFormStyles(resolvedColorScheme === "dark");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={visible ? "Hide password" : "Show password"}
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.touchTarget,
        styles.toggle,
        (pressed || disabled) && { opacity: activeOpacity },
      ]}
    >
      <Ionicons
        name={visible ? "eye-off" : "eye"}
        size={20}
        color={Colors[resolvedColorScheme].secondaryText}
        accessible={false}
      />
    </Pressable>
  );
}
