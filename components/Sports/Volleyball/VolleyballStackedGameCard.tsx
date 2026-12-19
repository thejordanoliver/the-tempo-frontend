import { activeOpacity } from "@/constants/styles";
import { getMCVBTeam, getMCVBTeamLogo } from "@/constants/teamsMCVB";
import { getWCVBTeam, getWCVBTeamLogo } from "@/constants/teamsWCVB";
import { emptyAwayTeam, emptyHomeTeam } from "@/types/team";
import type { VolleyballGameCardProps } from "@/types/volleyball/volleyball";
import {
  formatDate,
  formatTime,
  getHolidayLabel,
  safeDate,
} from "@/utils/common/dateUtils";
import {
  formatPeriod,
  getBroadcastDisplay,
  winnerStyle,
} from "@/utils/games/games";
import { usePreferences } from "contexts/PreferencesContext";

import { stackedGameCardStyles } from "@/styles/GamecardStyles/StackedGameCardStyles";
import { LinearGradient } from "expo-linear-gradient";
import { useScopedRouter } from "hooks/useScopedRouter";
import { memo } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";

function VolleyballStackedGameCard({ game }: VolleyballGameCardProps) {
  const router = useScopedRouter();
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const isMCVB = game.league.code === "mcvb";
  const isWCVB = game.league.code === "wcvb";
  const league = game.league.id;
  const handlePress = () => {
    router.push({
      pathname: "/game/volleyball/[game]",
      params: {
        game: String(game.id),
        leagueId: String(league),
        data: encodeURIComponent(JSON.stringify(game)),
      },
    });
  };

  const gameDate = safeDate(game.date);
  const formattedDate = formatDate(gameDate);
  const formattedTime = formatTime(gameDate);
  const holidayLabel = getHolidayLabel(gameDate);

  const homeId = game?.home?.id ?? 0;
  const awayId = game?.away?.id ?? 0;

  const home = isMCVB
    ? getMCVBTeam(homeId)
    : isWCVB
      ? getWCVBTeam(homeId)
      : emptyHomeTeam;

  const away = isMCVB
    ? getMCVBTeam(awayId)
    : isWCVB
      ? getWCVBTeam(awayId)
      : emptyAwayTeam;

  const homeName = game.home?.fullName;
  const awayName = game.away?.fullName;

  const homeLogo =
    home?.id === emptyHomeTeam.id
      ? emptyHomeTeam.logo
      : isMCVB
        ? getMCVBTeamLogo(homeId, isDark)
        : isWCVB
          ? getWCVBTeamLogo(homeId, isDark)
          : emptyAwayTeam;

  const awayLogo =
    away?.id === emptyAwayTeam.id
      ? emptyAwayTeam.logo
      : isMCVB
        ? getMCVBTeamLogo(awayId, isDark)
        : isWCVB
          ? getWCVBTeamLogo(awayId, isDark)
          : emptyAwayTeam;

  const headline = game?.headline || holidayLabel;
  const isChampionship =
    headline === "NCAA Men's Volleyball Championship" ||
    headline === "NCAA Women's Volleyball Championship";
  const styles = stackedGameCardStyles(isDark, isChampionship);

  const state = game?.status?.state;
  const gameStatusDescription = game?.status.description ?? "";
  const gameStatusDetail = game?.status.shortDetail ?? "";
  const tbd = gameStatusDetail.includes("TBD") ? "TBD" : null;
  const isScheduled = state === "pre";
  const inProgress = state === "in";
  const isFinal = gameStatusDescription === "Final";
  const isCanceled = gameStatusDescription === "Canceled";
  const isDelayed = gameStatusDescription === "Delayed";
  const isPostponed = gameStatusDescription === "Postponed";
  const isForfeited = gameStatusDescription === "Forfeited";
  const isSuspended = gameStatusDescription === "Suspended";
  const endOfPeriod = gameStatusDescription === "End of Period";
  const period = formatPeriod({
    period: game.status.period,
    isVolleyball: true,
  });
  const broadcasts = game?.broadcasts;
  const broadcast = getBroadcastDisplay(broadcasts);
  const homeRecord = game?.home?.record ?? "0-0";
  const awayRecord = game?.away?.record ?? "0-0";
  const homeScore = game?.home?.score ?? 0;
  const awayScore = game?.away?.score ?? 0;
  const homeRank = game?.home?.rank ?? null;
  const awayRank = game?.away?.rank ?? null;

  // -----------------------------------------------------
  // SCORE TEXT COMPONENT
  // -----------------------------------------------------
  const homeWins = game.home.winner ?? false;
  const awayWins = game.away.winner ?? false;
  const isTie = game.home.winner === game.away.winner;

  const ScoreText = ({
    score,
    record,
    isWinner,
  }: {
    score: number;
    record: string | undefined;
    isWinner: boolean;
  }) => {
    const showRecord = isScheduled;

    return (
      <Text
        style={
          showRecord
            ? styles.teamRecord
            : [
                styles.teamScore,
                winnerStyle({
                  isWinner: isWinner,
                  isTie: isTie,
                  isDark: isDark,
                }),
              ]
        }
      >
        {showRecord ? record : score}
      </Text>
    );
  };

  const renderStatus = () => {
    if (inProgress)
      return (
        <View style={styles.infoWrapper}>
          <Text style={styles.date}>{period}</Text>
        </View>
      );

    if (isDelayed || isCanceled || isPostponed || isForfeited || isSuspended)
      return <Text style={styles.finalText}>{gameStatusDescription}</Text>;

    if (endOfPeriod) return <Text style={styles.clock}>End of {period}</Text>;

    if (isFinal)
      return (
        <View style={styles.infoWrapper}>
          <Text style={styles.finalText}>{gameStatusDetail}</Text>
          <View style={styles.finalStatusDivider} />
          <Text style={styles.finalText}>{formattedDate}</Text>
        </View>
      );

    return (
      <View style={styles.infoWrapper}>
        <Text style={styles.date}>{formattedDate}</Text>
        <View style={styles.statusDivider} />
        <Text style={styles.date}>{tbd || formattedTime}</Text>
      </View>
    );
  };

  const renderCardContent = () => (
    <>
      <View style={styles.cardWrapper}>
        {/* Away Team */}
        <View style={styles.teamSection}>
          <View style={styles.teamWrapper}>
            <Image
              source={awayLogo}
              style={styles.expoLogo}
              resizeMode="contain"
              accessibilityLabel={`${awayName} logo`}
            />
            <Text
              style={styles.teamName}
              numberOfLines={1}
              adjustsFontSizeToFit={true}
              minimumFontScale={0.5}
            >
              {awayRank && <Text style={styles.rank}>{awayRank} </Text>}
              {awayName}
            </Text>
          </View>
          {/* Away Score / Record */}
          <ScoreText
            score={awayScore}
            record={awayRecord}
            isWinner={awayWins}
          />
        </View>

        {/* Home Team */}
        <View style={styles.teamSection}>
          <View style={styles.teamWrapper}>
            <Image
              source={homeLogo}
              style={styles.expoLogo}
              resizeMode="contain"
              accessibilityLabel={`${homeName} logo`}
            />
            <Text
              style={styles.teamName}
              numberOfLines={1}
              adjustsFontSizeToFit={true}
              minimumFontScale={0.5}
            >
              {homeRank && <Text style={styles.rank}>{homeRank} </Text>}
              {homeName}
            </Text>
          </View>

          {/* Home Score / Record */}
          <ScoreText
            score={homeScore}
            record={homeRecord}
            isWinner={homeWins}
          />
        </View>
      </View>

      {/* headlineText */}
      <Text style={styles.headlineText} numberOfLines={1}>
        {headline}
      </Text>

      {/* Game Info */}
      <View style={styles.info}>
        {renderStatus()}
        {!isFinal && broadcast && (
          <Text style={styles.broadcast}>{broadcast}</Text>
        )}
      </View>
    </>
  );

  return (
    <TouchableOpacity
      accessibilityRole="button"
      activeOpacity={activeOpacity}
      onPress={handlePress}
    >
      {isChampionship ? (
        <LinearGradient
          colors={
            isDark
              ? ["#846f4a", "#50412a"]
              : (["#dbb145ff", "#CDA765"] as [string, string])
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={styles.card}
        >
          {renderCardContent()}
        </LinearGradient>
      ) : (
        <View style={styles.card}>{renderCardContent()}</View>
      )}
    </TouchableOpacity>
  );
}
export default memo(VolleyballStackedGameCard);
