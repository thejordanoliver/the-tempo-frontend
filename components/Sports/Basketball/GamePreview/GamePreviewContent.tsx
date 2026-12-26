import {
  BasketballPlayByPlay,
  GameLeaders,
  GameTeamStats,
  HeadCoaches,
  Highlights,
  LastFiveGames,
  LineScore,
  MatchupPredictor,
  Officials,
  Venue,
} from "@/components/Sports/Basketball/GameDetails";
import { Official } from "@/hooks/FootballHooks/useFootballGameDetails";
import type { LastFiveGameResult } from "@/hooks/useLastFiveGames";
import { GamePreviewModalStyles } from "@/styles/ModalsStyles/GamePreviewModalStyles";
import type { Coach } from "@/types/team";
import { Highlight } from "@/types/types";
import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import type {
  GameStatus,
  Play,
} from "hooks/BasketballHooks/useBasketballGameDetails";
import React from "react";
import { View } from "react-native";

type GamePreviewContentProps = {
  homeId: any;
  homeColor: string;
  homeName: string;
  homeCode: string;
  homeLogo: any;
  homeHeaderLogo: any;
  awayHeaderLogo: any;
  awayId: number;
  awayColor: string;
  awayName: string;
  awayCode: string;
  awayLogo: any;
  homeChance: number;
  awayChance: number;
  lineScore?: {
    home: string[];
    away: string[];
  };
  homeGames: LastFiveGameResult[];
  awayGames: LastFiveGameResult[];
  teamStats: any[];
  officials: Official[];
  highlights: Highlight[];
  homeCoach: Coach | undefined | null;
  awayCoach: Coach | undefined | null;
  leaders: any;
  plays?: Play[];
  lastPlay?: Play | null;
  gameStatus?: GameStatus;
  venueImage?: any;
  venueName?: string;
  venueLocation?: string;
  venueAddress?: string;
  venueCapacity?: number | null;
  venueAttendance?: number | null;
  weather?: any;
  state: string | null;
  league: string;
  isDark: boolean;
  neutralSite?: boolean;
};

export default function GamePreviewContent({
  homeId,
  neutralSite = false,
  homeColor,
  homeCode,
  homeLogo,
  homeHeaderLogo,
  awayHeaderLogo,
  awayId,
  awayColor,
  awayCode,
  awayLogo,
  homeChance,
  awayChance,
  lineScore,
  homeGames,
  awayGames,
  highlights,
  homeCoach,
  awayCoach,
  teamStats,
  officials,
  leaders,
  plays,
  lastPlay,
  gameStatus,
  venueImage,
  venueName,
  venueLocation,
  venueAddress,
  venueCapacity,
  venueAttendance,
  weather,
  state,
  league,
  isDark,
}: GamePreviewContentProps) {
  const styles = GamePreviewModalStyles({ isDark: isDark });

  return (
    <BottomSheetScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.contentContainerStyle}
    >
      <View style={styles.bottomSheetScrollViewWrapper}>
        <LineScore
          linescore={lineScore}
          awayCode={awayCode}
          homeCode={homeCode}
          league={league}
          isDark={isDark}
          state={state}
        />

        <MatchupPredictor
          homeId={homeId}
          homeCode={homeCode}
          homeLogo={homeLogo}
          homeHeaderLogo={homeHeaderLogo}
          homeChance={homeChance}
          homeColor={homeColor}
          awayCode={awayCode}
          awayId={awayId}
          awayLogo={awayLogo}
          awayHeaderLogo={awayHeaderLogo}
          awayChance={awayChance}
          awayColor={awayColor}
          state={state}
          isDark={isDark}
          size={180}
        />

        <BasketballPlayByPlay
          plays={plays}
          lastPlay={lastPlay}
          homeId={homeId}
          awayId={awayId}
          homeLogo={homeLogo}
          awayLogo={awayLogo}
          homeColor={homeColor}
          awayColor={awayColor}
          state={state}
          gameStatus={gameStatus}
          neutralSite={neutralSite}
          isDark={isDark}
          league={league}
        />

        <GameLeaders
          leaders={leaders}
          homeId={homeId}
          homeLogo={homeLogo}
          awayId={awayId}
          awayLogo={awayLogo}
          state={state}
          isDark={isDark}
        />

        <GameTeamStats
          stats={teamStats}
          awayName={awayCode}
          awayLogo={awayLogo}
          awayColor={awayColor}
          homeName={homeCode}
          homeLogo={homeLogo}
          homeColor={homeColor}
          state={state}
          isDark={isDark}
        />

        <LastFiveGames
          homeGames={homeGames}
          awayGames={awayGames}
          homeId={homeId}
          awayId={awayId}
          homeCode={homeCode}
          awayCode={awayCode}
          homeLogo={homeLogo}
          awayLogo={awayLogo}
          league={league}
          state={state}
          isDark={isDark}
        />

        <Highlights highlights={highlights} isDark={isDark} />

        <HeadCoaches
          homeId={homeId}
          awayId={awayId}
          homeCode={homeCode}
          awayCode={awayCode}
          homeCoach={homeCoach}
          awayCoach={awayCoach}
          homeLogo={homeLogo}
          awayLogo={awayLogo}
          isDark={isDark}
          state={state}
        />

        <Officials officials={officials} isDark={isDark} state={state} />

        <Venue
          venueImage={venueImage}
          venueName={venueName}
          location={venueLocation}
          address={venueAddress}
          venueCapacity={venueCapacity}
          venueAttendance={venueAttendance}
          weather={weather}
          isDark={isDark}
        />
      </View>
    </BottomSheetScrollView>
  );
}
