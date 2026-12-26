import useTeams from "@/hooks/useTeams";
import { snapPoints } from "@/utils/ui/modalUtils";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import CenteredHeader from "components/Headings/CenteredHeader";
import InfoSheet from "components/InfoSheet";
import InfoCard from "components/Team/InfoCard";
import type { LeagueConfig } from "constants/leagues";
import type { Ref } from "react";

type LeagueInfoModalProps = {
  sheetRef: Ref<BottomSheetModal>;
  league: LeagueConfig;
  isDark: boolean;
};

export default function LeagueInfoModal({
  sheetRef,
  league,
  isDark,
}: LeagueInfoModalProps) {
  const showTeamCount =
    league.route !== "/league/mma" &&
    league.id !== "f1" &&
    league.id !== "eybl";
  const { teamCount } = useTeams(showTeamCount ? league.id : "");

  return (
    <InfoSheet sheetRef={sheetRef} isDark={isDark} snapPoints={snapPoints}>
      <CenteredHeader isDark={isDark}>{league.shortName}</CenteredHeader>
      <InfoCard
        label="Established"
        value={league.established}
        teamColor={league.color}
      />
      {showTeamCount && (
        <InfoCard label="Teams" value={teamCount} teamColor={league.color} />
      )}
    </InfoSheet>
  );
}
