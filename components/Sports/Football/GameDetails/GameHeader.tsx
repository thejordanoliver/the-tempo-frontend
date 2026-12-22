import { BlurView } from "expo-blur";
import { Text, View } from "react-native";
import { gameHeaderStyles } from "styles/GameDetailStyles/GameHeaderStyles";
import { CenterInfo } from "./CenterInfo";
import { TeamRow } from "./TeamRow";

type GameHeaderProps = {
  homeId: number;
  awayId: number;
  awayLogo: any;
  homeLogo: any;
  homeName: string;
  awayName: string;
  homeRank: number | null | undefined;
  awayRank: number | null | undefined;
  homeScore: number;
  awayScore: number;
  homeTimeouts?: number | null;
  awayTimeouts?: number | null;
  period?: number | string | null;
  clock: string;
  downDistance: string | undefined | null;
  awayPossession: boolean | null;
  homePossession: boolean | null;
  homeWins: boolean | null;
  awayWins: boolean | null;
  isTie: boolean | null;
  isAwayActive: boolean;
  isHomeActive: boolean;
  isDark: boolean;
  homeRecord: string | undefined;
  awayRecord: string | undefined;
  date: string;
  time: string;
  broadcast: string;
  headline: string | null;
  state: string;
  gameStatusShortDetail: string;
  gameStatusDescription: string;
  league: string;
  redzone: boolean | undefined;
  isCFB: boolean;
};

export default function GameHeader({
  homeId,
  awayId,
  awayLogo,
  homeLogo,
  homeName,
  awayName,
  homeRank,
  awayRank,
  homeScore,
  awayScore,
  homeTimeouts = 0,
  awayTimeouts = 0,
  awayPossession,
  homePossession,
  period,
  clock,
  downDistance,
  homeWins,
  awayWins,
  isTie,
  isAwayActive,
  isHomeActive,
  isDark,
  homeRecord,
  awayRecord,
  date = "",
  time = "",
  broadcast,
  headline,
  state,
  gameStatusShortDetail,
  gameStatusDescription,
  league,
  redzone = false,
  isCFB,
}: GameHeaderProps) {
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
        <TeamRow
          id={awayId}
          isActive={isAwayActive}
          name={awayName}
          logo={awayLogo}
          rank={awayRank}
          score={awayScore}
          record={awayRecord}
          isWinner={awayWins}
          isTie={isTie}
          timeouts={awayTimeouts}
          state={state}
          gameStatusDescription={gameStatusDescription}
          hasPossession={awayPossession}
          isDark={isDark}
          league={league}
          isHome={false}
        />

        <CenterInfo
          date={date}
          time={time}
          period={period}
          clock={clock}
          isDark={isDark}
          broadcast={broadcast}
          downDistance={downDistance}
          state={state}
          gameStatusShortDetail={gameStatusShortDetail}
          gameStatusDescription={gameStatusDescription}
          isCFB={isCFB}
          redzone={redzone}
        />

        <TeamRow
          id={homeId}
          isActive={isHomeActive}
          name={homeName}
          logo={homeLogo}
          rank={homeRank}
          score={homeScore}
          record={homeRecord}
          isWinner={homeWins}
          isTie={isTie}
          timeouts={homeTimeouts}
          state={state}
          gameStatusDescription={gameStatusDescription}
          hasPossession={homePossession}
          isDark={isDark}
          league={league}
          isHome={true}
        />
      </View>
    </BlurView>
  );
}
