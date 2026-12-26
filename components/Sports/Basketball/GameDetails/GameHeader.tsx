import { ImageSourcePropType, Text, View } from "react-native";
import { gameHeaderStyles } from "styles/GameDetailStyles/GameHeaderStyles";
import { CenterInfo } from "./CenterInfo";
import { TeamRow } from "./TeamRow";
import { BlurView } from "expo-blur";

type Props = {
  homeId: number | null;
  awayId: number | null;
  homeName: string;
  awayName: string;
  awayLogo: ImageSourcePropType;
  homeLogo: ImageSourcePropType;
  homeRank: number | null;
  awayRank: number | null;
  homeScore?: number;
  awayScore?: number;
  homeBonusState?: string | null;
  awayBonusState?: string | null;
  homeTimeouts?: number;
  awayTimeouts?: number;
  homeWins: boolean;
  awayWins: boolean;
  isAwayActive: boolean;
  isHomeActive: boolean;
  period: string | number;
  clock: string;
  isDark: boolean;
  date: string;
  headline: string;
  time: string;
  broadcast: string | null;
  homeRecord: string;
  awayRecord: string;
  state: string | null;
  gameStatusDetail: string;
  gameStatusDescription: string | undefined;
  league: string;
};

export default function GameHeader({
  headline,
  homeId,
  awayId,
  homeLogo,
  awayLogo,
  homeName,
  awayName,
  homeRank,
  awayRank,
  homeScore,
  awayScore,
  homeWins,
  awayWins,
  isAwayActive,
  isHomeActive,
  homeBonusState,
  awayBonusState,
  homeTimeouts = 0,
  awayTimeouts = 0,
  period,
  clock,
  isDark,
  date = "",
  time = "",
  broadcast,
  homeRecord,
  awayRecord,
  state,
  gameStatusDetail,
  gameStatusDescription,
  league = "nba",
}: Props) {
  const styles = gameHeaderStyles(isDark);

  return (
    <BlurView intensity={100} style={styles.container}>
      {headline && (
        <View style={styles.headlineContainer}>
          <Text style={styles.headlineText} numberOfLines={1}>
            {headline}
          </Text>
        </View>
      )}

      <View style={styles.teamsContainer}>
        {/* Away Team Row */}
        <TeamRow
          id={awayId}
          name={awayName}
          logo={awayLogo}
          bonusState={awayBonusState}
          rank={awayRank}
          score={awayScore}
          record={awayRecord}
          isWinner={awayWins}
          timeouts={awayTimeouts}
          state={state}
          gameStatusDescription={gameStatusDescription}
          isActive={isAwayActive}
          isDark={isDark}
          league={league}
          isHome={false}
        />

        {/* Game Info */}
        <CenterInfo
          date={date}
          time={time}
          clock={clock}
          period={period}
          isDark={isDark}
          broadcast={broadcast}
          state={state}
          gameStatusShortDescription={gameStatusDetail}
          gameStatusDescription={gameStatusDescription}
        />

        <TeamRow
          id={homeId}
          name={homeName}
          logo={homeLogo}
          rank={homeRank}
          score={homeScore}
          record={homeRecord}
          bonusState={homeBonusState}
          isWinner={homeWins}
          timeouts={homeTimeouts}
          state={state}
          gameStatusDescription={gameStatusDescription}
          isActive={isHomeActive}
          isDark={isDark}
          league={league}
          isHome={true}
        />
      </View>
    </BlurView>
  );
}
