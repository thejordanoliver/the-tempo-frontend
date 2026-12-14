import InfoCard from "@/components/Team/InfoCard";
import { StyleSheet, View } from "react-native";
import type { TeamDetails } from "types/team";

type Props = {
  teamId?: string | number;
  teamDetails: TeamDetails | null;
  league: string;
  teamColor?: string;
};

export default function TeamInfo({
  teamId,
  teamDetails,
  league,
  teamColor,
}: Props) {
  if (!teamId) return null;

  const styles = TeamInfoStyles;

  const coachName = `${teamDetails?.coach?.firstName ?? ""} ${
    teamDetails?.coach?.lastName ?? ""
  }`.trim();

  const showConference = ["cfb", "mcbb", "wcbb", "cb", "sb"].includes(league);

  return (
    <View style={styles.infoCardContainer}>
      {league !== "cb" && league !== "sb" && (
        <InfoCard
          label={league === "mlb" ? "Manager" : "Coach"}
          value={coachName}
          teamColor={teamColor}
        />
      )}

      <InfoCard
        label="Location"
        value={
          teamDetails?.location?.trim() ||
          [teamDetails?.city, teamDetails?.state].filter(Boolean).join(", ")
        }
        teamColor={teamColor}
      />

      <InfoCard
        label="Established"
        value={
          teamDetails?.established && teamDetails.established > 0
            ? teamDetails.established
            : null
        }
        teamColor={teamColor}
      />

      <InfoCard
        label="Venue"
        value={teamDetails?.venue?.name}
        teamColor={teamColor}
      />

      {showConference && (
        <InfoCard
          label="Conference"
          value={
            teamDetails?.conference?.shortName || teamDetails?.conference?.name
          }
          teamColor={teamColor}
        />
      )}
    </View>
  );
}

export const TeamInfoStyles = StyleSheet.create({
  infoCardContainer: {
    width: "100%",
  },
});
