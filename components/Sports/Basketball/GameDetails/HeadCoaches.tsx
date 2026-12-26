import HeadingTwo from "@/components/Headings/HeadingTwo";
import { Colors, Fonts, gameDetailTeamLogo } from "@/constants/styles";
import type { Coach } from "@/types/team";
import { calculateAge } from "@/utils/common/dateUtils";
import {
  gameTeamIdsMatch,
  hasValidGameTeamIds,
  type GameTeamId,
} from "utils/games/gameTeamIdentity";

import { Image, StyleSheet, Text, View } from "react-native";

type CoachesProps = {
  homeId: GameTeamId;
  awayId: GameTeamId;
  homeCoach: Coach | null | undefined;
  awayCoach: Coach | null | undefined;
  homeLogo: any;
  awayLogo: any;
  homeCode: string;
  awayCode: string;
  isDark: boolean;
  state: string | null;
};

export default function HeadCoaches({
  homeId,
  awayId,
  homeCoach,
  awayCoach,
  homeLogo,
  awayLogo,
  homeCode,
  awayCode,
  isDark,
  state,
}: CoachesProps) {
  if (
    state === "post" ||
    !hasValidGameTeamIds(awayId, homeId) ||
    !awayCoach ||
    !homeCoach ||
    !gameTeamIdsMatch(awayCoach.teamId, awayId) ||
    !gameTeamIdsMatch(homeCoach.teamId, homeId)
  ) {
    return null;
  }

  const awayCoachName =
    `${awayCoach.firstName ?? ""} ${awayCoach.lastName ?? ""}`.trim();
  const homeCoachName =
    `${homeCoach.firstName ?? ""} ${homeCoach.lastName ?? ""}`.trim();
  if (!awayCoachName || !homeCoachName) return null;

  const styles = coachesStyles(isDark);

  const formatExperience = (coach: Coach) => {
    const experience = coach.experience;

    if (experience === null || experience === undefined) {
      return "Unknown";
    }

    if (experience === 0) {
      return "1st Season";
    }

    if (experience === 1) {
      return "1 Season";
    }

    return `${experience} Seasons`;
  };

  const getCoachAge = (coach: Coach) => {
    const age = calculateAge(coach.birthDate);

    return age === null ? "--" : String(age);
  };

  const getCoachRecord = (coach: Coach) => coach.record || "--";

  const renderCoachHeader = (
    coachName: string,
    teamName: string,
    teamLogo: any,
    side: "away" | "home",
  ) => {
    const isHome = side === "home";

    return (
      <View style={[styles.coachHeader, isHome && styles.homeCoachHeader]}>
        {!isHome && <Image source={teamLogo} style={styles.teamLogo} />}
        <View style={[styles.coachCopy, isHome && styles.homeCoachCopy]}>
          <Text
            style={[styles.coachName, isHome && styles.homeText]}
            numberOfLines={1}
            minimumFontScale={0.2}
            adjustsFontSizeToFit
          >
            {coachName}
          </Text>
          {teamName && (
            <Text style={[styles.teamName, isHome && styles.homeText]}>
              {teamName}
            </Text>
          )}
        </View>
        {isHome && <Image source={teamLogo} style={styles.teamLogo} />}
      </View>
    );
  };

  const renderComparisonRow = (
    label: string,
    awayValue: string,
    homeValue: string,
    isLast = false,
  ) => (
    <View style={[styles.comparisonRow, isLast && styles.lastRow]}>
      <Text
        style={[styles.valueText, styles.awayValue]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {awayValue}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
      <Text
        style={[styles.valueText, styles.homeValue]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {homeValue}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <HeadingTwo isDark={isDark}>Head Coaches</HeadingTwo>
      <View style={styles.wrapper}>
        <View style={[styles.comparisonRow, styles.headerRow]}>
          <View style={styles.sideCell}>
            {renderCoachHeader(awayCoachName, awayCode, awayLogo, "away")}
          </View>
          <Text style={styles.statLabel}>Coach</Text>
          <View style={styles.sideCell}>
            {renderCoachHeader(homeCoachName, homeCode, homeLogo, "home")}
          </View>
        </View>
        {renderComparisonRow(
          "Experience",
          formatExperience(awayCoach),
          formatExperience(homeCoach),
        )}
        {renderComparisonRow(
          "Record",
          getCoachRecord(awayCoach),
          getCoachRecord(homeCoach),
        )}
        {renderComparisonRow(
          "Age",
          getCoachAge(awayCoach),
          getCoachAge(homeCoach),
          true,
        )}
      </View>
    </View>
  );
}

const coachesStyles = (isDark: boolean) =>
  StyleSheet.create({
    container: { flex: 1 },

    wrapper: {
      borderWidth: 1,
      borderColor: Colors.midTone,
      borderRadius: 8,
      overflow: "hidden",
    },

    comparisonRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      minHeight: 44,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: isDark ? Colors.darkGray : Colors.lightGray,
    },

    headerRow: {
      minHeight: 64,
    },

    lastRow: {
      borderBottomWidth: 0,
    },

    sideCell: {
      flex: 1,
      minWidth: 0,
    },

    coachHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      minWidth: 0,
    },

    homeCoachHeader: {
      justifyContent: "flex-end",
    },

    coachCopy: {
      flex: 1,
      minWidth: 0,
    },

    homeCoachCopy: {
      alignItems: "flex-end",
    },

    coachName: {
      fontFamily: Fonts.MEDIUM,
      fontSize: 15,
      lineHeight: 18,
      color: isDark ? Colors.white : Colors.black,
    },

    teamName: {
      fontFamily: Fonts.REGULAR,
      fontSize: 12,
      lineHeight: 15,
      color: Colors.midTone,
    },

    statLabel: {
      width: 76,
      fontFamily: Fonts.REGULAR,
      fontSize: 10,
      color: Colors.midTone,
      textAlign: "center",
      textTransform: "uppercase",
    },

    valueText: {
      flex: 1,
      fontFamily: Fonts.REGULAR,
      fontSize: 14,
      lineHeight: 18,
      color: isDark ? Colors.white : Colors.black,
    },

    awayValue: {
      textAlign: "left",
    },

    homeValue: {
      textAlign: "right",
    },

    homeText: {
      textAlign: "right",
    },

    teamLogo: {
      ...gameDetailTeamLogo,
    },
  });
