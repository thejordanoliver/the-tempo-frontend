import { snapPoints } from "@/utils/ui/modalUtils";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import HeadingTwo from "components/Headings/HeadingTwo";
import SettingsSheet from "components/Settings/SettingsSheet";
import SettingsSwitch from "components/Settings/SettingsSwitch";
import { LEAGUE_CONFIG } from "constants/leagues";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { Image, Text, View } from "react-native";
import { settingsSheetStyles } from "styles/ModalsStyles/SettingsSheetStyles";
import {
  EXPLORE_WIDGET_LEAGUES,
  type ExploreWidgetLeague,
} from "types/widgets";

type FavoriteGamesSettingsModalProps = {
  visible: boolean;
  isDark: boolean;
  selectedLeagues: readonly ExploreWidgetLeague[];
  autoPlay: boolean;
  favoriteLeagues: readonly ExploreWidgetLeague[];
  onClose: () => void;
  onChangeLeagues: (leagues: ExploreWidgetLeague[]) => void;
  onChangeAutoPlay: (autoPlay: boolean) => void;
};

const favoriteGamesSnapPoints = [snapPoints[2]];

export default function FavoriteGamesSettingsModal({
  visible,
  isDark,
  selectedLeagues,
  autoPlay,
  favoriteLeagues,
  onClose,
  onChangeLeagues,
  onChangeAutoPlay,
}: FavoriteGamesSettingsModalProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const hasPresentedRef = useRef(false);
  const styles = useMemo(() => settingsSheetStyles(isDark), [isDark]);
  const orderedLeagues = useMemo(
    () => [
      ...EXPLORE_WIDGET_LEAGUES.filter((league) =>
        favoriteLeagues.includes(league),
      ),
      ...EXPLORE_WIDGET_LEAGUES.filter(
        (league) => !favoriteLeagues.includes(league),
      ),
    ],
    [favoriteLeagues],
  );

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

  const setLeagueEnabled = useCallback(
    (league: ExploreWidgetLeague, enabled: boolean) => {
      if (!enabled && selectedLeagues.length === 1) return;

      const nextLeagues = enabled
        ? EXPLORE_WIDGET_LEAGUES.filter(
            (candidate) =>
              selectedLeagues.includes(candidate) || candidate === league,
          )
        : selectedLeagues.filter((selected) => selected !== league);

      onChangeLeagues(nextLeagues);
    },
    [onChangeLeagues, selectedLeagues],
  );

  return (
    <SettingsSheet
      sheetRef={sheetRef}
      isDark={isDark}
      title="Favorite Team Games"
      snapPoints={favoriteGamesSnapPoints}
      stackBehavior="push"
      onDismiss={handleDismiss}
    >
      <View>
        <HeadingTwo isDark={isDark}>Sports</HeadingTwo>
        <View style={styles.card}>
          {orderedLeagues.map((league, index) => {
            const config = LEAGUE_CONFIG[league];
            const selected = selectedLeagues.includes(league);
            const isOnlySelection = selected && selectedLeagues.length === 1;
            const hasFavoriteTeam = favoriteLeagues.includes(league);
            const isDisabled =
              isOnlySelection || (!hasFavoriteTeam && !selected);

            return (
              <View
                key={league}
                style={[
                  styles.row,
                  index < orderedLeagues.length - 1 && styles.rowDivider,
                  isDisabled && styles.disabled,
                ]}
              >
                <Image
                  source={isDark ? config.logoLight : config.logo}
                  style={styles.logo}
                  resizeMode="contain"
                />
                <View style={styles.rowCopy}>
                  <Text style={styles.rowTitle}>{config.shortName}</Text>
                  {!hasFavoriteTeam && (
                    <Text style={styles.rowDescription}>No favorite teams</Text>
                  )}
                </View>
                <SettingsSwitch
                  isDark={isDark}
                  value={selected}
                  disabled={isDisabled}
                  onValueChange={(enabled) => setLeagueEnabled(league, enabled)}
                  accessibilityLabel={`Show ${config.shortName} favorite-team games`}
                  accessibilityHint={
                    isOnlySelection
                      ? "At least one league must remain selected"
                      : isDisabled
                        ? "Add a favorite team from this league to enable it"
                        : undefined
                  }
                />
              </View>
            );
          })}
        </View>
      </View>
      <View>
        <HeadingTwo isDark={isDark}>Playback</HeadingTwo>
        <View style={[styles.row, styles.card]}>
          <View style={styles.rowCopy}>
            <Text style={styles.rowTitle}>Autoplay games</Text>
            <Text style={styles.rowDescription}>
              Automatically advance through favorite-team game slides.
            </Text>
          </View>
          <SettingsSwitch
            isDark={isDark}
            value={autoPlay}
            onValueChange={onChangeAutoPlay}
            accessibilityLabel="Automatically advance favorite-team game slides"
          />
        </View>
      </View>
    </SettingsSheet>
  );
}
