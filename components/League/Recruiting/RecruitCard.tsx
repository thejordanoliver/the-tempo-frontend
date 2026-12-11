import { getMCBBTeamLogo } from "@/constants/teamsMCBB";
import { Recruit } from "@/types/recruiting/recruits";
import { Ionicons } from "@expo/vector-icons";
import { activeOpacity, Colors, Fonts } from "constants/styles";
import { getCFBTeamLogo } from "constants/teamsCFB";
import { LinearGradient } from "expo-linear-gradient";
import { useScopedRouter } from "hooks/useScopedRouter";
import { memo } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
  getSportsCardGradient,
  SportsCardBackgroundStyles,
} from "styles/SportsCardBackgroundStyles";
import {
  formatRecruitRating,
  getRecruitRanking,
  getRecruitStatus,
  type RecruitRankingSource,
} from "utils/recruiting/recruits";
import RecruitingCardLogo from "./RecruitingCardLogo";

type Props = {
  recruit: Recruit;
  league: "mcbb" | "cfb";
  isDark: boolean;
  animationIndex?: number;
  rankingSource?: RecruitRankingSource;
};

const RecruitCard = memo(function RecruitCard({
  recruit,
  league,
  isDark,
  animationIndex,
  rankingSource = "industry",
}: Props) {
  const styles = RecruitCardStyles(isDark);
  const router = useScopedRouter();

  const isCommittedOrSigned =
    recruit.is_enrolled || recruit.is_signed || recruit.is_committed;

  const committedTeamId = recruit.committed_team_id;
  const localLogo =
    isCommittedOrSigned && committedTeamId
      ? league === "cfb"
        ? getCFBTeamLogo(committedTeamId, isDark)
        : getMCBBTeamLogo(committedTeamId, isDark)
      : null;
  const committedLogo =
    localLogo ??
    (isCommittedOrSigned && recruit.committed_school_logo_url
      ? { uri: recruit.committed_school_logo_url }
      : null);

  const ranking = getRecruitRanking(recruit, rankingSource);
  const starCount = ranking.stars ?? 0;
  const avatar = recruit.image_url;

  const nationalRankValue = ranking.national ?? "—";
  const positionRankValue = ranking.position ?? "—";
  const stateRankValue = ranking.state ?? "—";
  const scoreValue = formatRecruitRating(ranking.rating);
  const highSchoolValue = recruit.high_school ?? "High school unavailable";
  const heightValue = recruit.height ?? "—";
  const weightValue = recruit.weight ? `${recruit.weight} lbs` : "—";

  return (
    <View style={styles.cardWrapper}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`Open ${recruit.name}`}
        activeOpacity={activeOpacity}
        onPress={() =>
          router.push({
            pathname: "/recruit/[id]",
            params: {
              id: recruit.id,
              teamId: recruit.committed_team_id ?? undefined,
              league: league,
            },
          })
        }
      >
        {committedLogo && (
          <RecruitingCardLogo animationIndex={animationIndex}>
            <Image
              source={committedLogo}
              style={styles.backgroundLogo}
              resizeMode="contain"
            />
          </RecruitingCardLogo>
        )}

        <LinearGradient
          {...getSportsCardGradient(isDark)}
          style={styles.cardGradient}
        />

        <View style={styles.cardContent}>
          <View style={styles.row}>
            <View style={styles.playerHeader}>
              <View style={styles.avatarContainer}>
                {avatar ? (
                  <Image source={{ uri: avatar }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarFallback}>
                    <Ionicons
                      name="person"
                      size={26}
                      color={isDark ? Colors.dark.icon : Colors.light.icon}
                    />
                  </View>
                )}
              </View>

              <View style={styles.namePosition}>
                <Text style={styles.name} numberOfLines={1}>
                  {recruit.name}
                </Text>

                <Text style={styles.positionText}>
                  {recruit.position ?? "—"}
                </Text>
              </View>
            </View>
            <View style={styles.rankingBadge}>
              <Text style={styles.rankingText}>#{nationalRankValue}</Text>
              <Text
                style={[
                  styles.rankLabel,
                  isCommittedOrSigned && styles.commitText,
                ]}
              >
                {isCommittedOrSigned
                  ? getRecruitStatus(recruit).toUpperCase()
                  : "NATIONAL"}
              </Text>
            </View>
          </View>

          <View style={styles.contentRow}>
            <Text style={styles.subText}>Nat {nationalRankValue}</Text>

            <View style={styles.divider} />

            <Text style={styles.subText}>Pos {positionRankValue}</Text>

            <View style={styles.divider} />

            <Text style={styles.subText}>St {stateRankValue}</Text>
          </View>

          <View style={styles.contentRow}>
            {[...Array(5)].map((_, starIndex) => {
              const filled = starIndex < starCount;

              return (
                <Ionicons
                  key={starIndex}
                  name={filled ? "star" : "star-outline"}
                  size={16}
                  color={
                    filled
                      ? isDark
                        ? Colors.dark.gold
                        : Colors.light.gold
                      : isDark
                        ? Colors.lightGray
                        : Colors.darkGray
                  }
                  style={styles.star}
                />
              );
            })}

            <View style={styles.divider} />

            <Text style={styles.subText}>
              {ranking.stars === null ? "Unrated · " : ""}
              {scoreValue}
            </Text>
          </View>

          <View style={styles.contentRow}>
            <Text
              style={[styles.subText, styles.highSchoolText]}
              numberOfLines={1}
            >
              {highSchoolValue}
            </Text>

            <View style={styles.divider} />

            <Text style={styles.subText}>{heightValue}</Text>

            <View style={styles.divider} />

            <Text style={styles.subText}>{weightValue}</Text>
          </View>

          {!isCommittedOrSigned && (
            <Text style={styles.uncommittedText}>
              {getRecruitStatus(recruit)}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    </View>
  );
});

export default RecruitCard;

export const RecruitCardStyles = (isDark: boolean) =>
  StyleSheet.create({
    cardWrapper: {
      overflow: "hidden",
      position: "relative",
      marginHorizontal: 12,
      marginBottom: 10,
      borderRadius: 8,
      backgroundColor: isDark
        ? Colors.dark.itemBackground
        : Colors.light.itemBackground,
    },

    backgroundLogo: SportsCardBackgroundStyles.backgroundLogo,

    cardGradient: SportsCardBackgroundStyles.cardGradient,

    cardContent: {
      paddingHorizontal: 12,
      paddingVertical: 12,
    },

    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },

    playerHeader: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 4,
      paddingRight: 8,
    },

    namePosition: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },

    avatarContainer: {
      width: 50,
      height: 50,
      marginRight: 8,
      borderWidth: 1,
      borderColor: Colors.midTone,
      borderRadius: 30,
      backgroundColor: isDark ? Colors.darkGray : Colors.lightGray,
      overflow: "hidden",
    },

    avatar: {
      width: "100%",
      height: "100%",
    },

    avatarFallback: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },

    name: {
      flexShrink: 1,
      fontFamily: Fonts.BOLD,
      fontSize: 18,
      color: isDark ? Colors.dark.white : Colors.light.black,
    },

    positionText: {
      fontFamily: Fonts.BOLD,
      fontSize: 14,
      color: isDark ? Colors.lightGray : Colors.darkGray,
    },

    rankingBadge: {
      alignItems: "center",
      justifyContent: "center",
      minWidth: 50,
      marginLeft: 8,
    },
    rankingText: {
      fontFamily: Fonts.BOLD,
      fontSize: 28,
      color: isDark ? Colors.dark.text : Colors.light.text,
    },
    rankLabel: {
      fontFamily: Fonts.MEDIUM,
      fontSize: 9,
      letterSpacing: 0.5,
      color: isDark ? Colors.dark.secondaryText : Colors.light.secondaryText,
    },

    contentRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 4,
    },

    highSchoolText: {
      flexShrink: 1,
    },

    star: {
      marginRight: 2,
    },

    divider: {
      width: StyleSheet.hairlineWidth,
      height: 12,
      marginHorizontal: 8,
      backgroundColor: isDark ? Colors.lightGray : Colors.darkGray,
    },

    subText: {
      fontFamily: Fonts.REGULAR,
      fontSize: 14,
      color: isDark ? Colors.dark.white : Colors.light.black,
    },

    commitText: {
      fontFamily: Fonts.BOLD,
      fontSize: 12,
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 4,
      overflow: "hidden",
      color: isDark ? Colors.black : Colors.white,
      backgroundColor: isDark ? Colors.dark.leafGreen : Colors.light.green,
    },

    uncommittedText: {
      marginTop: 8,
      fontFamily: Fonts.BOLD,
      fontSize: 14,
      color: isDark ? Colors.dark.secondaryText : Colors.light.secondaryText,
    },
  });
