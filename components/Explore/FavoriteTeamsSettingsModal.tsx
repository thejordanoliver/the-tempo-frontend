import { snapPoints } from "@/utils/ui/modalUtils";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import HeadingTwo from "components/Headings/HeadingTwo";
import SettingsSheet from "components/Settings/SettingsSheet";
import SettingsSwitch from "components/Settings/SettingsSwitch";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { Text, View } from "react-native";
import { settingsSheetStyles } from "styles/ModalsStyles/SettingsSheetStyles";

type FavoriteTeamsSettingsModalProps = {
  visible: boolean;
  isDark: boolean;
  autoPlay: boolean;
  onClose: () => void;
  onChangeAutoPlay: (autoPlay: boolean) => void;
};

const favoriteTeamsSnapPoints = [snapPoints[1]];

export default function FavoriteTeamsSettingsModal({
  visible,
  isDark,
  autoPlay,
  onClose,
  onChangeAutoPlay,
}: FavoriteTeamsSettingsModalProps) {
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

  return (
    <SettingsSheet
      sheetRef={sheetRef}
      isDark={isDark}
      title="Favorite Teams"
      snapPoints={favoriteTeamsSnapPoints}
      stackBehavior="push"
      onDismiss={handleDismiss}
    >
      <View>
        <HeadingTwo isDark={isDark}>Playback</HeadingTwo>
        <View style={[styles.row, styles.card]}>
          <View style={styles.rowCopy}>
            <Text style={styles.rowTitle}>Autoplay teams</Text>
            <Text style={styles.rowDescription}>
              Automatically advance through your favorite teams.
            </Text>
          </View>
          <SettingsSwitch
            isDark={isDark}
            value={autoPlay}
            onValueChange={onChangeAutoPlay}
            accessibilityLabel="Automatically advance favorite team slides"
          />
        </View>
      </View>
    </SettingsSheet>
  );
}
