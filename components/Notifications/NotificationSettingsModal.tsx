import { snapPoints } from "@/utils/ui/modalUtils";
import { Ionicons } from "@expo/vector-icons";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import HeadingTwo from "components/Headings/HeadingTwo";
import SettingsSheet from "components/Settings/SettingsSheet";
import SettingsSwitch from "components/Settings/SettingsSwitch";
import { Colors, globalStyles, MIN_TOUCH_TARGET } from "constants/styles";
import { usePreferences } from "contexts/PreferencesContext";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { settingsSheetStyles } from "styles/ModalsStyles/SettingsSheetStyles";
import type { NotificationTeamSport } from "types/notifications";
import {
  DISABLED_NOTIFICATION_EVENT_SETTINGS,
  type NotificationEventSettings,
} from "utils/notifications/notification-settings";
import Button from "../Buttons/Button";

type NotificationSettingsModalProps = {
  visible: boolean;
  scope: "team" | "game" | "league";
  sport: NotificationTeamSport;
  league: string;
  enabled: boolean;
  settings: NotificationEventSettings;
  hasGameOverride?: boolean;
  isSaving: boolean;
  onClose: () => void;
  onSave: (
    settings: NotificationEventSettings,
    enabled: boolean,
  ) => Promise<void>;
  onUseTeamDefaults?: () => Promise<void>;
};

type SettingKey = keyof NotificationEventSettings;

type SettingOption = {
  key: SettingKey;
  label: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
};

const COMMON_OPTIONS: SettingOption[] = [
  {
    key: "gameStartEnabled",
    label: "Game starting",
    description: "Get an alert shortly before the game begins.",
    icon: "play-circle-outline",
  },
  {
    key: "closeGameEnabled",
    label: "Close game",
    description: "Get an alert when the game is close late.",
    icon: "flame-outline",
  },
  {
    key: "finalScoreEnabled",
    label: "Final score",
    description: "Get the result when the game ends.",
    icon: "checkmark-circle-outline",
  },
];

function getOptions(
  sport: NotificationTeamSport,
  league: string,
  scope: NotificationSettingsModalProps["scope"],
): SettingOption[] {
  const options = [...COMMON_OPTIONS];

  if (sport === "football") {
    options.splice(
      1,
      0,
      {
        key: "touchdownEnabled",
        label: "Touchdowns",
        description: "Get an alert after either team scores a touchdown.",
        icon: "american-football-outline",
      },
      {
        key: "quarterEndEnabled",
        label: "End of quarter",
        description: "Get the score after each quarter.",
        icon: "time-outline",
      },
      {
        key: "halftimeEnabled",
        label: "Halftime",
        description: "Get the score at halftime.",
        icon: "pause-circle-outline",
      },
    );
  } else if (sport === "basketball") {
    const periodOptions: SettingOption[] = [];
    if (league.toLowerCase() !== "mcbb") {
      periodOptions.push({
        key: "quarterEndEnabled",
        label: "End of quarter",
        description: "Get the score after each quarter.",
        icon: "time-outline",
      });
    }
    periodOptions.push({
      key: "halftimeEnabled",
      label: "Halftime",
      description: "Get the score at halftime.",
      icon: "pause-circle-outline",
    });
    options.splice(1, 0, ...periodOptions);
  }

  if (scope === "team" && (league === "cfb" || league === "mcbb")) {
    options.push({
      key: "recruitCommitmentEnabled",
      label: "Recruiting updates",
      description: "Get alerts when recruits commit, sign, or decommit.",
      icon: "school-outline",
    });
  }

  return options;
}

const notificationSnapPoints = [snapPoints[2]];

export default function NotificationSettingsModal({
  visible,
  scope,
  sport,
  league,
  enabled,
  settings,
  hasGameOverride = false,
  isSaving,
  onClose,
  onSave,
  onUseTeamDefaults,
}: NotificationSettingsModalProps) {
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const styles = useMemo(() => settingsSheetStyles(isDark), [isDark]);
  const typography = globalStyles(isDark);
  const theme = isDark ? Colors.dark : Colors.light;
  const sheetRef = useRef<BottomSheetModal>(null);
  const [masterEnabled, setMasterEnabled] = useState(enabled);
  const [draft, setDraft] = useState(settings);
  const [saveError, setSaveError] = useState<string | null>(null);
  const options = useMemo(
    () => getOptions(sport, league, scope),
    [league, scope, sport],
  );

  useEffect(() => {
    if (!visible) {
      sheetRef.current?.dismiss();
      return;
    }

    const timeout = setTimeout(() => sheetRef.current?.present(), 0);
    return () => clearTimeout(timeout);
  }, [visible]);

  const toggleSetting = useCallback((key: SettingKey, value: boolean) => {
    setDraft((current) => ({ ...current, [key]: value }));
  }, []);

  const handleSave = useCallback(async () => {
    const nextSettings = masterEnabled
      ? draft
      : DISABLED_NOTIFICATION_EVENT_SETTINGS;
    setSaveError(null);
    try {
      await onSave(nextSettings, masterEnabled);
    } catch (caught) {
      setSaveError(
        caught instanceof Error
          ? caught.message
          : "Could not save notification settings.",
      );
    }
  }, [draft, masterEnabled, onSave]);

  const handleUseTeamDefaults = useCallback(async () => {
    if (!onUseTeamDefaults) return;
    setSaveError(null);
    try {
      await onUseTeamDefaults();
    } catch (caught) {
      setSaveError(
        caught instanceof Error
          ? caught.message
          : "Could not restore team notification settings.",
      );
    }
  }, [onUseTeamDefaults]);

  return (
    <SettingsSheet
      sheetRef={sheetRef}
      isDark={isDark}
      title={
        scope === "league"
          ? "League Notifications"
          : scope === "team"
            ? "Team Notifications"
            : "Game Notifications"
      }
      snapPoints={notificationSnapPoints}
      enablePanDownToClose={!isSaving}
      onDismiss={onClose}
    >
      <View style={[styles.row, styles.card]}>
        <View style={styles.rowCopy}>
          <Text style={styles.rowTitle}>Notifications</Text>
          <Text style={styles.rowDescription}>
            {masterEnabled
              ? "Choose which updates you want."
              : "All updates are off."}
          </Text>
        </View>
        <SettingsSwitch
          isDark={isDark}
          value={masterEnabled}
          onValueChange={setMasterEnabled}
          disabled={isSaving}
          accessibilityLabel="Enable notifications"
        />
      </View>

      <View>
        <HeadingTwo isDark={isDark}>Updates</HeadingTwo>
        <View style={styles.card}>
          {options.map((option, index) => (
            <View
              key={option.key}
              style={[
                styles.row,
                index < options.length - 1 && styles.rowDivider,
                !masterEnabled && styles.disabled,
              ]}
            >
              <Ionicons
                name={option.icon}
                size={22}
                color={theme.secondaryText}
              />
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{option.label}</Text>
                <Text style={styles.rowDescription}>{option.description}</Text>
              </View>
              <SettingsSwitch
                isDark={isDark}
                value={draft[option.key] ?? false}
                onValueChange={(value) => toggleSetting(option.key, value)}
                disabled={!masterEnabled || isSaving}
                accessibilityLabel={option.label}
              />
            </View>
          ))}
        </View>
      </View>

      <View style={actionStyles.actions}>
        <Button
          onPress={() => void handleSave()}
          disabled={isSaving}
          isDark={isDark}
        >
          {isSaving ? (
            <ActivityIndicator color={Colors.white} />
          ) : (
            "Save preferences"
          )}
        </Button>

        {saveError ? (
          <Text style={typography.errorText}>{saveError}</Text>
        ) : null}

        {scope === "game" && hasGameOverride && onUseTeamDefaults ? (
          <Pressable
            accessibilityState={{ disabled: isSaving }}
            onPress={() => void handleUseTeamDefaults()}
            disabled={isSaving}
            style={({ pressed }) => [
              actionStyles.defaultsButton,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Use league and team notification settings for this game"
          >
            <Text style={actionStyles.defaultsButtonText}>
              Use league and team settings
            </Text>
          </Pressable>
        ) : null}
      </View>
    </SettingsSheet>
  );
}

const actionStyles = StyleSheet.create({
  actions: { gap: 12 },
  defaultsButton: {
    minHeight: MIN_TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },
  defaultsButtonText: {
    ...globalStyles(false).textMedium,
    color: Colors.light.blue,
    textAlign: "center",
  },
});
