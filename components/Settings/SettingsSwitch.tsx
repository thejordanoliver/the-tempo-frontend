import { Colors } from "constants/styles";
import { Switch, type SwitchProps } from "react-native";

type SettingsSwitchProps = Pick<
  SwitchProps,
  | "accessibilityHint"
  | "accessibilityLabel"
  | "disabled"
  | "onValueChange"
  | "value"
> & { isDark: boolean };

export default function SettingsSwitch({
  isDark,
  ...props
}: SettingsSwitchProps) {
  const theme = isDark ? Colors.dark : Colors.light;

  return (
    <Switch
      {...props}
      trackColor={{ false: theme.gray, true: theme.blue }}
      thumbColor={Colors.white}
      ios_backgroundColor={theme.gray}
    />
  );
}
