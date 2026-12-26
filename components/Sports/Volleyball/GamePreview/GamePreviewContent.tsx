import { Highlight } from "@/types/types";
import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import LastFiveGames from "components/Sports/Basketball/GameDetails/LastFiveGames";
import type { LastFiveGameResult } from "hooks/useLastFiveGames";
import { View, type ImageSourcePropType } from "react-native";
import type { VolleyballPlay } from "types/volleyball/volleyball";
import { GamePreviewModalStyles } from "styles/ModalsStyles/GamePreviewModalStyles";
import {
  GameTeamStats,
  Highlights,
  LineScore,
  PlayByPlay,
  Venue,
} from "../GameDetails";

type GamePreviewContentProps = {
  homeId: number;
  homeColor: string;
  homeName: string;
  homeCode: string;
  homeLogo: ImageSourcePropType;
  awayId: number;
  awayColor: string;
  awayName: string;
  awayCode: string;
  awayLogo: ImageSourcePropType;
  homeSets: number;
  awaySets: number;
  lineScore: any;
  homeGames: LastFiveGameResult[];
  awayGames: LastFiveGameResult[];
  playerStats: any[];
  teamStats: any[];
  plays: VolleyballPlay[];
  lastPlay?: VolleyballPlay | null;
  highlights: Highlight[];
  gameStatus?: any;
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
  homeName,
  homeCode,
  homeLogo,
  awayId,
  awayColor,
  awayName,
  awayCode,
  awayLogo,
  homeSets,
  awaySets,
  lineScore,
  highlights,
  plays,
  lastPlay,
  homeGames,
  awayGames,
  playerStats,
  teamStats,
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
  const styles = GamePreviewModalStyles({ isDark });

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
          awaySets={awaySets}
          homeSets={homeSets}
          league={league}
          isDark={isDark}
          state={state}
        />

        <GameTeamStats
          stats={teamStats}
          awayCode={awayCode}
          awayLogo={awayLogo}
          homeCode={homeCode}
          homeLogo={homeLogo}
          league={league}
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

        <PlayByPlay
          plays={plays}
          lastPlay={lastPlay}
          homeId={homeId}
          awayId={awayId}
          homeLogo={homeLogo}
          awayLogo={awayLogo}
          homeCode={homeCode}
          awayCode={awayCode}
          homeColor={homeColor}
          awayColor={awayColor}
          state={state}
          isDark={isDark}
        />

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
