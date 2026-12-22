import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import { BlurView } from "expo-blur";
import { useCallback, type ReactNode, type Ref } from "react";
import { View } from "react-native";
import { InfoSheetStyles } from "styles/ModalsStyles/InfoSheetStyles";

type InfoSheetProps = {
  sheetRef: Ref<BottomSheetModal>;
  isDark: boolean;
  snapPoints: (string | number)[];
  onDismiss?: () => void;
  children: ReactNode;
};

export default function InfoSheet({
  sheetRef,
  isDark,
  snapPoints,
  onDismiss,
  children,
}: InfoSheetProps) {
  const styles = InfoSheetStyles(isDark);
  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
      />
    ),
    [],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      index={0}
      snapPoints={snapPoints}
      onDismiss={onDismiss}
      enablePanDownToClose
      enableDynamicSizing={false}
      backdropComponent={renderBackdrop}
      handleStyle={styles.handleStyle}
      handleIndicatorStyle={styles.handleIndicatorStyle}
      backgroundStyle={styles.backgroundStyle}
    >
      <View style={styles.container}>
        <BlurView intensity={100} style={styles.blurViewContainer}>
          <BottomSheetScrollView
            contentContainerStyle={styles.contentContainerStyle}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </BottomSheetScrollView>
        </BlurView>
      </View>
    </BottomSheetModal>
  );
}
