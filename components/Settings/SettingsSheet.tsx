import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import { globalStyles } from "constants/styles";
import { useCallback, useMemo, type ReactNode, type Ref } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { settingsSheetStyles } from "styles/ModalsStyles/SettingsSheetStyles";

type SettingsSheetProps = {
  sheetRef: Ref<BottomSheetModal>;
  isDark: boolean;
  title: string;
  snapPoints: (string | number)[];
  onDismiss: () => void;
  stackBehavior?: "push";
  enablePanDownToClose?: boolean;
  children: ReactNode;
};

export default function SettingsSheet({
  sheetRef,
  isDark,
  title,
  snapPoints,
  onDismiss,
  stackBehavior,
  enablePanDownToClose = true,
  children,
}: SettingsSheetProps) {
  const { top, bottom } = useSafeAreaInsets();
  const styles = useMemo(() => settingsSheetStyles(isDark), [isDark]);
  const typography = globalStyles(isDark);
  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={isDark ? 0.58 : 0.34}
        pressBehavior="close"
      />
    ),
    [isDark],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      index={0}
      snapPoints={snapPoints}
      stackBehavior={stackBehavior}
      topInset={top}
      enableDynamicSizing={false}
      enablePanDownToClose={enablePanDownToClose}
      onDismiss={onDismiss}
      backdropComponent={renderBackdrop}
      handleIndicatorStyle={styles.handleIndicator}
      backgroundStyle={styles.background}
    >
      <View style={styles.container}>
        <Text
          accessibilityRole="header"
          style={[typography.title, styles.header]}
        >
          {title}
        </Text>
        <BottomSheetScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: bottom + 24 },
          ]}
        >
          {children}
        </BottomSheetScrollView>
      </View>
    </BottomSheetModal>
  );
}
