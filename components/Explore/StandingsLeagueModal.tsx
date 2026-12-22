import { snapPoints } from "@/utils/ui/modalUtils";
import { Ionicons } from "@expo/vector-icons";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import SettingsSheet from "components/Settings/SettingsSheet";
import { LEAGUE_CONFIG } from "constants/leagues";
import { Colors } from "constants/styles";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { settingsSheetStyles } from "styles/ModalsStyles/SettingsSheetStyles";
import {
  EXPLORE_STANDINGS_LEAGUES,
  type ExploreStandingsLeague,
} from "types/widgets";

type StandingsLeagueModalProps = {
  visible: boolean;
  isDark: boolean;
  selectedLeague: ExploreStandingsLeague;
  onClose: () => void;
  onSelect: (league: ExploreStandingsLeague) => void;
};

const standingsSnapPoints = [snapPoints[0]];

export default function StandingsLeagueModal({
  visible,
  isDark,
  selectedLeague,
  onClose,
  onSelect,
}: StandingsLeagueModalProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const hasPresentedRef = useRef(false);
  const styles = useMemo(() => settingsSheetStyles(isDark), [isDark]);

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

  const handleSelect = useCallback(
    (league: ExploreStandingsLeague) => {
      onSelect(league);
      sheetRef.current?.dismiss();
    },
    [onSelect],
  );

  return (
    <SettingsSheet
      sheetRef={sheetRef}
      isDark={isDark}
      title="Standings League"
      snapPoints={standingsSnapPoints}
      stackBehavior="push"
      onDismiss={handleDismiss}
    >
      <View style={styles.card}>
        {EXPLORE_STANDINGS_LEAGUES.map((league, index) => {
          const config = LEAGUE_CONFIG[league];
          const selected = league === selectedLeague;

          return (
            <Pressable
              key={league}
              onPress={() => handleSelect(league)}
              style={({ pressed }) => [
                styles.row,
                index < EXPLORE_STANDINGS_LEAGUES.length - 1 &&
                  styles.rowDivider,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Show ${config.shortName} standings`}
              accessibilityState={{ selected }}
            >
              <Image
                source={isDark ? config.logoLight : config.logo}
                style={styles.logo}
                resizeMode="contain"
              />
              <Text style={[styles.rowTitle, styles.rowCopy]}>
                {config.shortName}
              </Text>
              <Ionicons
                name={selected ? "checkmark-circle" : "chevron-forward"}
                size={selected ? 22 : 18}
                color={
                  selected
                    ? isDark
                      ? Colors.white
                      : Colors.black
                    : Colors.midTone
                }
              />
            </Pressable>
          );
        })}
      </View>
    </SettingsSheet>
  );
}
