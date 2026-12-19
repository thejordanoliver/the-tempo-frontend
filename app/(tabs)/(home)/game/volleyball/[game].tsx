import {
  GameLiveChatOverlay,
  LastFiveGames,
} from "@/components/Sports/Basketball/GameDetails";
import { getMCVBTeamLogo } from "@/constants/teamsMCVB";
import { getWCVBTeamLogo } from "@/constants/teamsWCVB";
import { useNotifications } from "@/contexts/NotificationContext";
import { useLastFiveGames } from "@/hooks/useLastFiveGames";
import { useNavigationBarContentStyle } from "@/hooks/useNavigationBarContentStyle";
import { useScrollFade } from "@/hooks/useScrollFade";
import { useWeather } from "@/hooks/useWeather";
import { useVolleyballGameDetails } from "@/hooks/VolleyballHooks/useVolleyballGameDetails";
import {
  formatDate,
  formatTime,
  getHolidayLabel,
} from "@/utils/common/dateUtils";
import {
  formatPeriod,
  formatVenueAddress,
  getBroadcastDisplay,
} from "@/utils/games/games";
import {
  getRouteLeague,
  parseGameParam,
} from "@/utils/navigation/gameRouteParams";
import { getVolleyballGameParams } from "@/utils/navigation/volleyballGame";
import CustomActivityIndicator from "components/CustomActivityIndicator";
import { CustomHeader } from "components/CustomHeader";
import { GameHeaderPlaceholder } from "components/CustomHeader/GameHeaderPlaceholder";
import {
  GameHeader,
  GameTeamStats,
  Highlights,
  LineScore,
  PlayByPlay,
  Venue,
} from "components/Sports/Volleyball/GameDetails";
import { Colors } from "constants/styles";
import { usePreferences } from "contexts/PreferencesContext";
import { useLocalSearchParams, useNavigation } from "expo-router";
import { useLayoutEffect, useMemo } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { gameDetailsScreenStyles } from "styles/GameDetailStyles/GameDetailsScreenStyles";
import type {
  VolleyballGame,
  VolleyballGameCardProps,
} from "types/volleyball/volleyball";
import { isGameFinalStatus } from "utils/games/gameStatus";

type RouteParams = {
  game?: string | string[];
  data?: string | string[];
  leagueId?: string | string[];
  LEAGUE?: string | string[];
};

export default function VolleyballGameScreen(
  props: Partial<VolleyballGameCardProps> = {},
) {
  const navigationContentStyle = useNavigationBarContentStyle();
  const styles = gameDetailsScreenStyles;
  const params = useLocalSearchParams<RouteParams>();
  const { resolvedColorScheme } = usePreferences();
  const { isGameNotified, openGameNotificationSettings } = useNotifications();
  const isDark = resolvedColorScheme === "dark";
  const navigation = useNavigation();
  const { opacityAnim, handleScrollStart, handleScrollEnd } = useScrollFade();

  const game = useMemo(() => {
    return (
      props.game ??
      parseGameParam<VolleyballGame>(params.data) ??
      parseGameParam<VolleyballGame>(params.game)
    );
  }, [params.data, params.game, props.game]);

  const { gameId } = getVolleyballGameParams(params, game);

  const LEAGUE = (
    game?.league?.code ??
    getRouteLeague(params.LEAGUE) ??
    "mcvb"
  ).toLowerCase();
  const gameDate = game?.date ?? game?.startDate;
  const gameDateObj = gameDate ? new Date(gameDate) : null;
  const formattedDate = gameDate ? formatDate(gameDate) : "";
  const formattedTime = gameDate ? formatTime(gameDate) : "";
  const holidayLabel = getHolidayLabel(gameDateObj);

  const { score, details, refreshing, refresh } = useVolleyballGameDetails(
    LEAGUE,
    gameId,
  );

  const home = game?.home;
  const away = game?.away;
  const homeCode = home?.code ?? home?.shortName ?? "Home";
  const awayCode = away?.code ?? away?.shortName ?? "Away";
  const homeColor =
    home?.primaryColor ?? home?.secondaryColor ?? Colors.midTone;
  const awayColor =
    away?.primaryColor ?? away?.secondaryColor ?? Colors.midTone;
  const homeId = home?.id ?? 0;
  const awayId = away?.id ?? 0;

  const homeLogo =
    LEAGUE === "mcvb"
      ? getMCVBTeamLogo(homeId, isDark)
      : getWCVBTeamLogo(homeId, isDark);

  const awayLogo =
    LEAGUE === "mcvb"
      ? getMCVBTeamLogo(awayId, isDark)
      : getWCVBTeamLogo(awayId, isDark);

  const homeHeaderLogo =
    LEAGUE === "mcvb"
      ? getMCVBTeamLogo(homeId, true)
      : getWCVBTeamLogo(homeId, true);

  const awayHeaderLogo =
    LEAGUE === "mcvb"
      ? getMCVBTeamLogo(awayId, true)
      : getWCVBTeamLogo(awayId, true);

  const gameNotificationsEnabled =
    !!LEAGUE && isGameNotified("volleyball", LEAGUE, gameId, homeId, awayId);

  const headline = details?.headline ?? game?.headline ?? holidayLabel ?? "";
  const broadcast = getBroadcastDisplay(
    details?.broadcasts ?? game?.broadcasts,
  );
  const plays = score?.plays ?? [];
  const highlights = details?.highlights;

  const homeScore = home?.setsWon ?? home?.score;
  const awayScore = away?.setsWon ?? away?.score;
  const homeRank = home?.rank ?? null;
  const awayRank = away?.rank ?? null;
  const homeRecord = home?.record ?? "—";
  const awayRecord = away?.record ?? "—";

  const { games: homeLastGames } = useLastFiveGames(
    homeId,
    "volleyball",
    LEAGUE,
  );
  const { games: awayLastGames } = useLastFiveGames(
    awayId,
    "volleyball",
    LEAGUE,
  );

  const status = game?.status;
  const state = status?.state ?? null;
  const isLive = status?.state === "in";
  const isFinal = isGameFinalStatus(status);
  const gameStatusDescription = status?.description ?? "";
  const gameStatusDetail =
    status?.shortDetail ?? status?.detail ?? gameStatusDescription;
  const isCanceled = gameStatusDescription === "Canceled";
  const isPostponed = gameStatusDescription === "Postponed";
  const isSuspended = gameStatusDescription === "Suspended";
  const isForfeited = gameStatusDescription === "Forfeit";
  const dontShowDetails =
    isCanceled || isPostponed || isSuspended || isForfeited;

  const homeWins =
    home?.winner ??
    (isFinal &&
      homeScore != null &&
      awayScore != null &&
      homeScore > awayScore);
  const awayWins =
    away?.winner ??
    (isFinal &&
      homeScore != null &&
      awayScore != null &&
      awayScore > homeScore);
  const period = formatPeriod({
    period: status?.period,
    isVolleyball: true,
    statusText: gameStatusDescription,
  });

  const sets = score?.periodScores ?? game?.sets;
  const lineScore = sets?.length
    ? {
        home: sets.map((set) => set.home),
        away: sets.map((set) => set.away),
      }
    : undefined;
  const neutralSite = details?.neutralSite ?? false;
  const venue = details?.venueInfo;
  const { weather } = useWeather({
    lat: venue?.latitude,
    lon: venue?.longitude,
    location: venue?.address.city,
    date: gameDate,
  });
  const baseVenue = details?.venue;
  const baseVenueAddress = formatVenueAddress(baseVenue?.address);
  const venueName = venue?.name ?? baseVenue?.fullName ?? "N/A";
  const venueAddress =
    venue?.address.formatted ??
    (formatVenueAddress(venue?.address) || baseVenueAddress);
  const venueCapacity = venue?.capacity ?? null;
  const venueImage = venue?.image ?? baseVenue?.images?.[0]?.href;
  const venueAttendance = details?.attendance ?? null;
  const venueCity = venue?.address.city ?? baseVenue?.address?.city;
  const venueRegion =
    venue?.address.state ??
    venue?.address.country ??
    baseVenue?.address?.state ??
    baseVenue?.address?.country;
  const venueLocation =
    venueCity && venueRegion
      ? `${venueCity}, ${venueRegion}`
      : (venueCity ?? "");

  const isLoading = !score || !details || !game || !home || !away;

  useLayoutEffect(() => {
    if (isLoading) {
      navigation.setOptions({ header: () => <GameHeaderPlaceholder /> });
      return;
    }

    navigation.setOptions({
      header: () => (
        <CustomHeader
          tabName="Game"
          onBack={navigation.goBack}
          homeLogo={homeHeaderLogo}
          awayLogo={awayHeaderLogo}
          homeTeamCode={homeCode}
          awayTeamCode={awayCode}
          homeColor={homeColor}
          awayColor={awayColor}
          isNeutralSite={!!neutralSite}
          league={LEAGUE}
          isNotified={gameNotificationsEnabled}
          onToggleNotifications={
            isFinal
              ? undefined
              : () =>
                  openGameNotificationSettings(
                    "volleyball",
                    LEAGUE,
                    gameId,
                    homeId,
                    awayId,
                  )
          }
        />
      ),
    });
  }, [
    LEAGUE,
    awayCode,
    awayColor,
    awayHeaderLogo,
    away,
    awayId,
    homeCode,
    homeColor,
    homeHeaderLogo,
    home,
    homeId,
    gameId,
    gameNotificationsEnabled,
    isFinal,
    isLoading,
    navigation,
    neutralSite,
    openGameNotificationSettings,
  ]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <CustomActivityIndicator />
      </View>
    );
  }

  if (isLoading || !home || !away) return <View />;

  return (
    <>
      <ScrollView
        contentContainerStyle={navigationContentStyle(styles.container)}
        onScrollBeginDrag={handleScrollStart}
        onScrollEndDrag={handleScrollEnd}
        onMomentumScrollEnd={handleScrollEnd}
        stickyHeaderIndices={[0]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        <GameHeader
          // Game details
          headline={headline}
          league={LEAGUE}
          date={formattedDate}
          time={formattedTime}
          broadcast={broadcast}
          isDark={isDark}
          // Away team
          awayId={awayId}
          awayName={awayCode}
          awayLogo={awayLogo}
          awayRank={awayRank}
          awayScore={awayScore ?? undefined}
          awayRecord={awayRecord}
          awayWins={awayWins}
          isAwayActive={awayId > 0}
          // Home team
          homeId={homeId}
          homeName={homeCode}
          homeLogo={homeLogo}
          homeRank={homeRank}
          homeScore={homeScore ?? undefined}
          homeRecord={homeRecord}
          homeWins={homeWins}
          isHomeActive={homeId > 0}
          period={period}
          gameStatusDescription={gameStatusDescription}
          gameStatusDetail={gameStatusDetail}
          state={state}
        />

        <View style={styles.innerContainer}>
          {!dontShowDetails && (
            <>
              <PlayByPlay
                key={gameId}
                plays={plays}
                lastPlay={score?.lastPlay}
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

              <LineScore
                linescore={lineScore}
                homeCode={homeCode}
                awayCode={awayCode}
                isDark={isDark}
                state={state}
                league={LEAGUE}
                homeSets={homeScore}
                awaySets={awayScore}
              />

              <GameTeamStats
                stats={score?.teamStats}
                awayCode={awayCode}
                awayLogo={awayLogo}
                homeCode={homeCode}
                homeLogo={homeLogo}
                league={LEAGUE}
                state={state}
                isDark={isDark}
              />

              <Highlights highlights={highlights} isDark={isDark} />

              <LastFiveGames
                homeId={homeId}
                awayId={awayId}
                homeCode={homeCode}
                awayCode={awayCode}
                homeLogo={homeLogo}
                awayLogo={awayLogo}
                homeGames={homeLastGames}
                awayGames={awayLastGames}
                league={LEAGUE}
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
            </>
          )}
        </View>
      </ScrollView>

      {!dontShowDetails && gameDate && (
        <GameLiveChatOverlay
          context={{
            sport: "volleyball",
            league: LEAGUE,
            date: gameDate,
          }}
          gameId={gameId}
          opacityAnim={opacityAnim}
          isLive={isLive}
        />
      )}
    </>
  );
}
