import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import LastFiveGames, {
  type LastFiveGame,
} from "components/Sports/Basketball/GameDetails/LastFiveGames";
import type { WeatherData } from "hooks/useWeather";
import { View, type ImageSourcePropType } from "react-native";
import { GamePreviewModalStyles } from "styles/ModalsStyles/GamePreviewModalStyles";
import type {
  VolleyballGame,
  VolleyballMatchDetails,
  VolleyballScore,
} from "types/volleyball/volleyball";
import { formatVenueAddress } from "utils/games/games";
import {
  BoxScore,
  GameTeamStats,
  Highlights,
  LineScore,
  Odds,
  Officials,
  PlayByPlay,
  Venue,
} from "../GameDetails";

type Props = {
  game: VolleyballGame;
  score: VolleyballScore | null;
  details: VolleyballMatchDetails | null;
  homeLogo: ImageSourcePropType;
  awayLogo: ImageSourcePropType;
  homeLastGames: LastFiveGame[];
  awayLastGames: LastFiveGame[];
  weather: WeatherData | null;
  isDark: boolean;
};

export default function GamePreviewContent({
  game,
  score,
  details,
  homeLogo,
  awayLogo,
  homeLastGames,
  awayLastGames,
  weather,
  isDark,
}: Props) {
  const styles = GamePreviewModalStyles({ isDark });
  const league = game.league.code;
  const state = game.status.state;
  const homeId = game.home.id ?? 0;
  const awayId = game.away.id ?? 0;
  const homeCode = game.home.code ?? "TBD";
  const awayCode = game.away.code ?? "TBD";

  const sets = score?.periodScores?.length ? score.periodScores : game.sets;
  const lineScore = sets.length
    ? { home: sets.map((set) => set.home), away: sets.map((set) => set.away) }
    : undefined;
  const odds =
    details?.odds === undefined
      ? game.odds
      : Array.isArray(details.odds)
        ? null
        : details.odds;

  const venue = details?.venueInfo;
  const baseVenue = details?.venue;
  const venueName = venue?.name ?? baseVenue?.fullName ?? game.venue?.name;
  const venueCity =
    venue?.address.city ?? baseVenue?.address.city ?? game.venue?.city;
  const venueRegion =
    venue?.address.state ??
    baseVenue?.address.state ??
    game.venue?.state ??
    venue?.address.country ??
    baseVenue?.address.country;
  const venueAddress =
    venue?.address.formatted ??
    (formatVenueAddress(venue?.address) ||
      formatVenueAddress(baseVenue?.address));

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
          awaySets={game.away.setsWon ?? game.away.score}
          homeSets={game.home.setsWon ?? game.home.score}
          league={league}
          isDark={isDark}
          state={state}
        />

        <Odds
          homeId={homeId}
          homeCode={homeCode}
          homeLogo={homeLogo}
          awayId={awayId}
          awayCode={awayCode}
          awayLogo={awayLogo}
          odds={odds}
          isDark={isDark}
        />

        <GameTeamStats
          stats={score?.teamStats}
          awayCode={awayCode}
          awayLogo={awayLogo}
          homeCode={homeCode}
          homeLogo={homeLogo}
          league={league}
          state={state}
          isDark={isDark}
        />

        {!!score?.playerStats?.length && (
          <BoxScore score={score} isDark={isDark} />
        )}

        <LastFiveGames
          homeId={homeId}
          awayId={awayId}
          homeCode={homeCode}
          awayCode={awayCode}
          homeLogo={homeLogo}
          awayLogo={awayLogo}
          homeGames={homeLastGames}
          awayGames={awayLastGames}
          league={league}
          state={state}
          isDark={isDark}
        />

        <Highlights highlights={details?.highlights} isDark={isDark} />
        {score?.plays && <PlayByPlay plays={score.plays} isDark={isDark} />}
        <Officials
          officials={details?.officials ?? []}
          isDark={isDark}
          state={state}
        />

        <Venue
          venueImage={venue?.image ?? baseVenue?.images[0]?.href}
          venueName={venueName}
          location={[venueCity, venueRegion].filter(Boolean).join(", ")}
          address={venueAddress}
          venueCapacity={venue?.capacity}
          venueAttendance={details?.attendance}
          weather={weather}
          isDark={isDark}
        />
      </View>
    </BottomSheetScrollView>
  );
}
