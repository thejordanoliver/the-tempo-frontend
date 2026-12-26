import Button from "@/components/Buttons/Button";
import CustomActivityIndicator from "@/components/CustomActivityIndicator";
import CenteredHeader from "@/components/Headings/CenteredHeader";
import InfoSheet from "@/components/InfoSheet";
import ChampionshipBanner from "@/components/Team/ChampionshipBanner";
import { usePreferences } from "@/contexts/PreferencesContext";
import type { TeamDetails } from "@/types/team";
import { snapPoints } from "@/utils/ui/modalUtils";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { globalStyles } from "constants/styles";
import { useCallback, useEffect, useRef } from "react";
import { Text, View } from "react-native";
import TeamInfo from "./TeamInfo";

const teamInfoSnapPoints = [snapPoints[2]];

type Props = {
  teamDetails: TeamDetails | null;
  visible: boolean;
  onClose: () => void;
  coach?: string;
  teamHistory?: string;
  teamId?: string | number;
  teamLogo?: any;
  teamColor?: string;
  league: string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => Promise<void>;
};

export default function TeamInfoModal({
  teamDetails,
  visible,
  onClose,
  teamId,
  teamLogo,
  teamColor,
  league,
  loading = false,
  error,
  onRetry,
}: Props) {
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const sheetRef = useRef<BottomSheetModal>(null);
  const isPresentedRef = useRef(false);
  const global = globalStyles(isDark);

  useEffect(() => {
    if (visible) {
      const timeout = setTimeout(() => {
        isPresentedRef.current = true;
        sheetRef.current?.present();
      }, 0);

      return () => clearTimeout(timeout);
    }

    if (isPresentedRef.current) {
      sheetRef.current?.dismiss();
    }
  }, [visible]);

  const handleDismiss = useCallback(() => {
    isPresentedRef.current = false;
    onClose();
  }, [onClose]);

  return (
    <InfoSheet
      sheetRef={sheetRef}
      isDark={isDark}
      snapPoints={teamInfoSnapPoints}
      onDismiss={handleDismiss}
    >
      {!teamDetails && loading ? (
        <View style={global.emptyContainer}>
          <CustomActivityIndicator />
        </View>
      ) : error ? (
        <>
          <Text style={global.errorText}>Could not load team information.</Text>
          {onRetry && (
            <Button
              accessibilityRole="button"
              accessibilityLabel="Retry loading team information"
              onPress={() => void onRetry()}
              isDark={isDark}
              variant="outline"
            >
              Try again
            </Button>
          )}
        </>
      ) : !teamDetails ? (
        <View style={global.emptyContainer}>
          <Text style={global.emptyTitle}>Team information unavailable</Text>
        </View>
      ) : (
        <>
          <CenteredHeader isDark={isDark}>Championships</CenteredHeader>
          <ChampionshipBanner
            championships={teamDetails?.championships}
            teamName={teamDetails?.name ?? teamDetails?.shortName}
            teamLogo={teamLogo}
            teamColor={teamColor}
            teamId={teamId}
            league={league}
          />
          <TeamInfo
            teamId={teamId}
            teamDetails={teamDetails ?? null}
            league={league}
            teamColor={teamColor}
          />
        </>
      )}
    </InfoSheet>
  );
}
