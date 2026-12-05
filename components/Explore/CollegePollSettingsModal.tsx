import { snapPoints } from "@/utils/ui/modalUtils";
import { Ionicons } from "@expo/vector-icons";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import HeadingTwo from "components/Headings/HeadingTwo";
import SettingsSheet from "components/Settings/SettingsSheet";
import SettingsSwitch from "components/Settings/SettingsSwitch";
import { LEAGUE_CONFIG } from "constants/leagues";
import { Colors } from "constants/styles";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { settingsSheetStyles } from "styles/ModalsStyles/SettingsSheetStyles";
import { collegePollSettingsStyles } from "styles/ExploreStyles/CollegePollSettingsStyles";
import type { CollegePollSettingsModalProps } from "types/collegePollWidget";
import {
  EXPLORE_COLLEGE_POLL_LEAGUES,
  type ExploreCollegePollLeague,
  type ExploreCollegePollType,
} from "types/widgets";
import {
  getCollegePollOptions,
  normalizeCollegePollType,
} from "utils/widgets/collegePollWidget";

const collegePollSnapPoints = [snapPoints[1]];

export default function CollegePollSettingsModal({
  visible,
  isDark,
  selectedLeague,
  selectedPollType,
  autoPlay,
  onClose,
  onSelect,
  onChangeAutoPlay,
}: CollegePollSettingsModalProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const hasPresentedRef = useRef(false);
  const theme = isDark ? Colors.dark : Colors.light;
  const styles = useMemo(() => settingsSheetStyles(isDark), [isDark]);
  const pickerStyles = useMemo(
    () => collegePollSettingsStyles(isDark),
    [isDark],
  );
  const pollOptions = getCollegePollOptions(selectedLeague);

  useEffect(() => {
    if (!visible) {
      if (hasPresentedRef.current) sheetRef.current?.dismiss();
      return;
    }

    if (hasPresentedRef.current) return;

    const frame = requestAnimationFrame(() => {
      hasPresentedRef.current = true;
      sheetRef.current?.present();
    });

    return () => cancelAnimationFrame(frame);
  }, [visible]);

  const handleDismiss = useCallback(() => {
    hasPresentedRef.current = false;
    onClose();
  }, [onClose]);

  const handleLeagueSelect = useCallback(
    (league: ExploreCollegePollLeague) => {
      onSelect(league, normalizeCollegePollType(league, selectedPollType));
    },
    [onSelect, selectedPollType],
  );

  const handlePollSelect = useCallback(
    (pollType: ExploreCollegePollType) => {
      onSelect(selectedLeague, pollType);
      sheetRef.current?.dismiss();
    },
    [onSelect, selectedLeague],
  );

  return (
    <SettingsSheet
      sheetRef={sheetRef}
      isDark={isDark}
      title="College Poll"
      snapPoints={collegePollSnapPoints}
      stackBehavior="push"
      onDismiss={handleDismiss}
    >
      <View>
        <HeadingTwo isDark={isDark}>Sport</HeadingTwo>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Sport"
          style={pickerStyles.sportRow}
        >
          {EXPLORE_COLLEGE_POLL_LEAGUES.map((league) => {
            const config = LEAGUE_CONFIG[league];
            const selected = league === selectedLeague;

            return (
              <Pressable
                key={league}
                onPress={() => handleLeagueSelect(league)}
                style={({ pressed }) => [
                  pickerStyles.sportOption,
                  selected && pickerStyles.optionSelected,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="radio"
                accessibilityLabel={`Show ${config.shortName} polls`}
                aria-checked={selected}
              >
                <Image
                  source={isDark ? config.logoLight : config.logo}
                  style={styles.logo}
                  resizeMode="contain"
                />
                <Text style={pickerStyles.sportText}>
                  {league.toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View>
        <HeadingTwo isDark={isDark}>Ranking</HeadingTwo>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Ranking"
          style={styles.card}
        >
          {pollOptions.map((option, index) => {
            const selected = option.value === selectedPollType;

            return (
              <Pressable
                key={option.value}
                onPress={() => handlePollSelect(option.value)}
                style={({ pressed }) => [
                  styles.row,
                  index < pollOptions.length - 1 && styles.rowDivider,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="radio"
                accessibilityLabel={`Show ${option.label}`}
                aria-checked={selected}
              >
                <Text style={[styles.rowTitle, styles.rowCopy]}>
                  {option.label}
                </Text>
                <Ionicons
                  name={selected ? "radio-button-on" : "radio-button-off"}
                  size={22}
                  color={selected ? theme.text : theme.secondaryText}
                />
              </Pressable>
            );
          })}
        </View>
      </View>
      <View>
        <HeadingTwo isDark={isDark}>Playback</HeadingTwo>
        <View style={[styles.row, styles.card]}>
          <View style={styles.rowCopy}>
            <Text style={styles.rowTitle}>Autoplay rankings</Text>
            <Text style={styles.rowDescription}>
              Automatically advance through the poll slides.
            </Text>
          </View>
          <SettingsSwitch
            isDark={isDark}
            value={autoPlay}
            onValueChange={onChangeAutoPlay}
            accessibilityLabel="Automatically advance college poll slides"
          />
        </View>
      </View>
    </SettingsSheet>
  );
}
