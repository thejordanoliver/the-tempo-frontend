import { CustomHeader } from "@/components/CustomHeader";
import {
  FanPrediction,
  GameLiveChatOverlay,
  GameTeamStats,
  HeadCoaches,
  Highlights,
  LastFiveGames,
  LineScore,
  MatchupPredictor,
  Officials,
  TeamInjuries,
  Venue,
} from "@/components/Sports/Basketball/GameDetails";
import Odds from "@/components/Sports/Basketball/GameDetails/Odds";
import BoxScore from "@/components/Sports/Football/GameDetails/BoxScore";
import GameLeaders from "@/components/Sports/Football/GameDetails/GameLeaders";
import MatchupHistory from "@/components/Sports/Football/GameDetails/MatchupHistory";
import PlayByPlay from "@/components/Sports/Football/GameDetails/PlayByPlay/PlayByPlay";
import ScoringSummary from "@/components/Sports/Football/GameDetails/ScoringSummary";
import TeamDrives from "@/components/Sports/Football/GameDetails/TeamDrives";
import { Colors } from "@/constants/styles";
import {
  getCFBRivalry,
  getCFBTeam,
  getCFBTeamLogo,
} from "@/constants/teamsCFB";
import { getUFLTeam, getUFLTeamLogo } from "@/constants/teamsUFL";
import { useNotifications } from "@/contexts/NotificationContext";
import { useLiveVotes } from "@/hooks/FanPredictionHooks/useLiveVotes";
import { useFootballGameDetails } from "@/hooks/FootballHooks/useFootballGameDetails";
import { useMatchupLastFiveGames } from "@/hooks/useLastFiveGames";
import useTeams from "@/hooks/useTeams";
import { FootballGameCardProps } from "@/types/football/football";
import {
  formatPeriod,
  formatVenueAddress,
  getBroadcastDisplay,
} from "@/utils/games/games";
import { isGameFinalStatus } from "@/utils/games/gameStatus";
import CustomActivityIndicator from "components/CustomActivityIndicator";
import { GameHeaderPlaceholder } from "components/CustomHeader/GameHeaderPlaceholder";
import GameHeader from "components/Sports/Football/GameDetails/GameHeader";
import GameInstagramSection from "components/Sports/Football/GameDetails/GameInstagramSection";
import GameSummary from "components/Sports/Football/GameDetails/GameSummary";
import { getNFLTeam, getNFLTeamLogo } from "constants/teamsNFL";
import { usePreferences } from "contexts/PreferencesContext";
import { useLocalSearchParams, useNavigation } from "expo-router";
import { useGameInstagramPosts } from "hooks/NewsHooks/useGameInstagramPosts";
import { useNavigationBarContentStyle } from "hooks/useNavigationBarContentStyle";
import { useScrollFade } from "hooks/useScrollFade";
import { useWeather } from "hooks/useWeather";
import { useLayoutEffect, useMemo } from "react";
import { ScrollView, View } from "react-native";
import { gameDetailsScreenStyles } from "styles/GameDetailStyles/GameDetailsScreenStyles";
import { emptyAwayTeam, emptyHomeTeam } from "types/team";
import {
  formatDate,
  formatTime,
  getHolidayLabel,
  safeDate,
} from "utils/common/dateUtils";
import {
  getRouteGameId,
  getRouteLeague,
  parseGameParam,
} from "utils/navigation/gameRouteParams";

type RouteParams = {
  game?: string | string[];
  data?: string | string[];
  leagueId?: string | string[];
  league?: string | string[];
};

type FootballGame = FootballGameCardProps["game"];

export default function GameDetailsScreen(
  props: Partial<FootballGameCardProps> = {},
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
      parseGameParam<FootballGame>(params.data) ??
      parseGameParam<FootballGame>(params.game)
    );
  }, [params.data, params.game, props.game]);

  const league = (
    game?.league?.code ??
    getRouteLeague(params.league) ??
    "nfl"
  ).toLowerCase();
  const isCFB = league === "cfb";
  const isNFL = league === "nfl";
  const sport = "football";

  const rawGameId = game?.id ?? getRouteGameId(params.game);
  const parsedGameId = Number(rawGameId);
  const gameId = Number.isFinite(parsedGameId) ? parsedGameId : 0;
  const { score, details, loading } = useFootballGameDetails(league, gameId);

  const chatDate = score?.date || game?.date;
  const gameDateObj = chatDate ? new Date(chatDate) : null;
  const startDate = game?.date || score?.date;
  const gameDate = safeDate(startDate);
  const formattedDate = formatDate(gameDate);
  const formattedTime = formatTime(gameDate);
  const holidayLabel = getHolidayLabel(gameDate);

  const home = game?.home ?? score?.home;
  const away = game?.away ?? score?.away;

  const homeId = Number(home?.id ?? 0);
  const awayId = Number(away?.id ?? 0);

  const { homeGames, awayGames } = useMatchupLastFiveGames(
    homeId,
    awayId,
    sport,
    league,
    score?.status ?? game?.status,
  );

  const homeTeam =
    (isNFL
      ? getNFLTeam(homeId)
      : isCFB
        ? getCFBTeam(homeId)
        : getUFLTeam(homeId)) ?? emptyHomeTeam;

  const awayTeam =
    (isNFL
      ? getNFLTeam(awayId)
      : isCFB
        ? getCFBTeam(awayId)
        : getUFLTeam(awayId)) ?? emptyAwayTeam;

  const homeLogo =
    homeTeam.id === emptyHomeTeam.id
      ? emptyHomeTeam.logo
      : isNFL
        ? getNFLTeamLogo(homeId, isDark)
        : isCFB
          ? getCFBTeamLogo(homeId, isDark)
          : getUFLTeamLogo(homeId, isDark);
  const awayLogo =
    awayTeam.id === emptyAwayTeam.id
      ? emptyAwayTeam.logo
      : isNFL
        ? getNFLTeamLogo(awayId, isDark)
        : isCFB
          ? getCFBTeamLogo(awayId, isDark)
          : getUFLTeamLogo(awayId, isDark);

  const homeHeaderLogo =
    homeTeam.id === emptyHomeTeam.id
      ? emptyHomeTeam.logo
      : isNFL
        ? getNFLTeamLogo(homeId, true)
        : isCFB
          ? getCFBTeamLogo(homeId, true)
          : getUFLTeamLogo(homeId, true);

  const awayHeaderLogo =
    awayTeam.id === emptyAwayTeam.id
      ? emptyAwayTeam.logo
      : isNFL
        ? getNFLTeamLogo(awayId, true)
        : isCFB
          ? getCFBTeamLogo(awayId, true)
          : getUFLTeamLogo(awayId, true);

  const homeCode = home?.code ?? "";
  const awayCode = away?.code ?? "";
  const homeName = game?.home?.fullName ?? home?.shortName ?? home?.name ?? "";
  const awayName = game?.away?.fullName ?? away?.shortName ?? away?.name ?? "";

  const isHomeActive = homeTeam.isActive;
  const isAwayActive = awayTeam.isActive;

  const awayColor =
    awayTeam?.primaryColor ??
    game?.away?.primaryColor ??
    away?.secondaryColor ??
    Colors.midTone;

  const homeColor =
    homeTeam?.primaryColor ??
    game?.home?.primaryColor ??
    home?.secondaryColor ??
    Colors.midTone;

  const { teamDetails: homeTeamDetails } = useTeams(league, homeId);
  const { teamDetails: awayTeamDetails } = useTeams(league, awayId);

  const homeCoach = homeTeamDetails?.coach;
  const awayCoach = awayTeamDetails?.coach;

  const gameNotificationsEnabled = isGameNotified(
    "football",
    league,
    gameId,
    homeId,
    awayId,
  );

  const status = score?.status;
  const state = status?.state ?? "pre";
  const isFinal = isGameFinalStatus(score?.status);

  const gameStatusDescription = status?.gameStatusDescription ?? "";
  const gameStatusDetail = status?.shortDetail ?? "";
  const isLive = state === "in";
  const isCanceled = gameStatusDescription === "Canceled";
  const isPostponed = gameStatusDescription === "Postponed";
  const isSuspended = gameStatusDescription === "Suspended";
  const isForfeited = gameStatusDescription === "Forfeit";
  const dontShowDetails =
    isCanceled || isPostponed || isSuspended || isForfeited;
  const {
    votes: liveVotes,
    castVote: castLiveVote,
    scoring,
    scoringError,
    retryScoring,
    initialState,
    loadError,
    predictionLoading,
  } = useLiveVotes(
    gameId,
    {
      sport: "football",
      league: league,
      state: score?.status?.state ?? undefined,
      date: startDate,
    },
    !dontShowDetails,
  );
  const isLoading =
    loading || !home || !away || !score || !details || predictionLoading;
  const clock = status?.displayClock ?? "0:00";
  const period = formatPeriod({ period: status?.period });
  const rivalry = isCFB ? getCFBRivalry(homeId, awayId)?.name : null;
  const headline = details?.headline ?? rivalry ?? holidayLabel;
  const broadcast = getBroadcastDisplay(details?.broadcasts) ?? "";
  const plays = score?.plays;
  const scoringPlays = score?.scoringPlays;
  const lastPlay = score?.lastPlay ?? null;
  const drives = score?.drives;
  const currentDrives = drives?.current ?? [];
  const previousDrives = drives?.previous ?? [];

  const fieldPlay = (() => {
    const plays = score?.plays ?? [];
    const currentDrives = score?.drives?.current ?? [];
    const previousDrives = score?.drives?.previous ?? [];

    if (lastPlay) {
      return lastPlay;
    }

    if (plays.length > 0) {
      return plays[plays.length - 1];
    }

    for (let index = currentDrives.length - 1; index >= 0; index -= 1) {
      const drivePlays = currentDrives[index]?.plays ?? [];

      if (drivePlays.length > 0) {
        return drivePlays[drivePlays.length - 1];
      }
    }

    for (let index = previousDrives.length - 1; index >= 0; index -= 1) {
      const drivePlays = previousDrives[index]?.plays ?? [];

      if (drivePlays.length > 0) {
        return drivePlays[drivePlays.length - 1];
      }
    }

    return null;
  })();

  const downDistance = fieldPlay?.end?.downDistanceText;
  const yardsToEndzone = fieldPlay?.end?.yardsToEndzone;
  const redzone =
    yardsToEndzone != null && yardsToEndzone >= 0 && yardsToEndzone < 20;

  const odds =
    details?.odds === undefined
      ? game?.odds
      : Array.isArray(details.odds)
        ? null
        : details.odds;

  const homeHasPossession = score?.home?.possession ?? false;
  const awayHasPossession = score?.away?.possession ?? false;

  const homeTimeouts = score?.home?.timeouts;
  const awayTimeouts = score?.away?.timeouts;
  const homeRecord = score?.home.record;
  const awayRecord = score?.away.record;
  const homeChance = Number(details?.predictor?.homeTeam?.gameProjection) || 0;
  const awayChance = Number(details?.predictor?.awayTeam?.gameProjection) || 0;

  const homeScore = score?.home.score ?? 0;
  const awayScore = score?.away.score ?? 0;
  const homeWins = homeScore > awayScore;
  const awayWins = awayScore > homeScore;
  const isTie = homeScore === awayScore;
  const lineScore = score?.periodScores?.length
    ? {
        home: score.periodScores.map((p) => p.home.toString()),
        away: score.periodScores.map((p) => p.away.toString()),
      }
    : undefined;

  const instagramPosts = useGameInstagramPosts({
    league,
    gameId,
    startDate: score?.date ?? startDate,
    home: homeTeam,
    away: awayTeam,
    enabled: !dontShowDetails,
    isLive: true,
  });

  const homeRank = score?.home?.rank;
  const awayRank = score?.away?.rank;
  const officials = details?.officials ?? [];
  const highlights = details?.highlights;
  const injuries = details?.injuries ?? [];
  const leaders = score?.leaders;
  const teamStats = score?.boxScore?.teams ?? [];
  const playerStats = score?.boxScore?.players ?? [];
  const neutralSite = details?.neutralSite;

  const baseVenue = details?.venue;
  const venue = details?.venueInfo;
  const { weather } = useWeather({
    lat: venue?.latitude,
    lon: venue?.longitude,
    location: venue?.address.city,
    date: gameDateObj,
  });
  const baseVenueAddress = formatVenueAddress(baseVenue?.address);
  const venueName = venue?.name ?? baseVenue?.fullName ?? null;
  const venueAddress =
    venue?.address.formatted ??
    (formatVenueAddress(venue?.address) || baseVenueAddress);
  const venueCapacity = venue?.capacity ?? null;
  const venueImage = venue?.image ?? baseVenue?.images?.[0]?.href ?? null;
  const venueAttendance = details?.attendance ?? null;
  const venueSurface = venue?.grass ?? baseVenue?.grass ?? undefined;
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
          isNeutralSite={neutralSite}
          league={league}
          isNotified={gameNotificationsEnabled}
          onToggleNotifications={
            isFinal
              ? undefined
              : () =>
                  openGameNotificationSettings(
                    "football",
                    league,
                    gameId,
                    homeId,
                    awayId,
                  )
          }
        />
      ),
    });
  }, [
    league,
    away,
    awayId,
    awayCode,
    game,
    awayHeaderLogo,
    homeHeaderLogo,
    home,
    homeId,
    homeCode,
    awayColor,
    homeColor,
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

  return (
    <>
      <ScrollView
        contentContainerStyle={navigationContentStyle(styles.container)}
        onScrollBeginDrag={handleScrollStart}
        onScrollEndDrag={handleScrollEnd}
        onMomentumScrollEnd={handleScrollEnd}
        stickyHeaderIndices={[0]}
      >
        <GameHeader
          isHomeActive={isHomeActive}
          isAwayActive={isAwayActive}
          // Game details
          headline={headline}
          league={league}
          state={state}
          date={formattedDate}
          time={formattedTime}
          broadcast={broadcast}
          isDark={isDark}
          // Away team
          awayId={awayId}
          awayName={awayCode}
          awayLogo={awayLogo}
          awayRank={awayRank}
          awayScore={awayScore}
          awayWins={awayWins}
          awayRecord={awayRecord}
          awayTimeouts={awayTimeouts}
          awayPossession={awayHasPossession}
          // Home team
          homeId={homeId}
          homeName={homeCode}
          homeLogo={homeLogo}
          homeRank={homeRank}
          homeScore={homeScore}
          homeWins={homeWins}
          homeRecord={homeRecord}
          homeTimeouts={homeTimeouts}
          homePossession={homeHasPossession}
          // Live game state
          clock={clock}
          period={period}
          downDistance={downDistance}
          redzone={redzone}
          isTie={isTie}
          // Status
          gameStatusShortDetail={gameStatusDetail}
          gameStatusDescription={gameStatusDescription}
          isCFB={isCFB}
        />

        {!dontShowDetails && (
          <View style={styles.innerContainer}>
            <PlayByPlay
              gameStatus={status}
              awayCode={awayCode}
              homeCode={homeCode}
              awayName={awayName}
              homeName={homeName}
              awayLogo={awayLogo}
              homeLogo={homeLogo}
              awayTeamId={awayId}
              homeTeamId={homeId}
              awayColor={awayColor}
              homeColor={homeColor}
              drives={drives}
              play={fieldPlay}
              showPlay={Boolean(fieldPlay)}
              isDark={isDark}
              state={state}
              league={league}
              neutralSite={neutralSite}
            />

            <LineScore
              linescore={lineScore}
              homeCode={homeCode}
              awayCode={awayCode}
              isDark={isDark}
              state={state}
              league={league}
            />

            <GameInstagramSection
              key={gameId}
              posts={instagramPosts}
              isDark={isDark}
            />

            <FanPrediction
              initialState={initialState}
              loadError={loadError}
              scoring={scoring}
              scoringError={scoringError}
              retryScoring={retryScoring}
              votes={liveVotes}
              castVote={castLiveVote}
              gameId={gameId}
              awayId={awayId}
              awayCode={awayCode}
              awayLogo={awayLogo}
              awayColor={awayColor}
              homeId={homeId}
              homeCode={homeCode}
              homeLogo={homeLogo}
              homeColor={homeColor}
              state={state}
            />

            <MatchupPredictor
              homeId={homeId}
              homeCode={homeCode}
              homeLogo={homeLogo}
              homeHeaderLogo={homeHeaderLogo}
              homeChance={homeChance}
              homeColor={homeColor}
              awayId={awayId}
              awayCode={awayCode}
              awayLogo={awayLogo}
              awayHeaderLogo={awayHeaderLogo}
              awayChance={awayChance}
              awayColor={awayColor}
              size={180}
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

            <MatchupHistory
              teamId={homeId}
              opponentId={awayId}
              teamName={homeCode}
              opponentName={awayCode}
              league={league}
              isDark={isDark}
            />

            <GameLeaders
              leaders={leaders}
              awayId={awayId}
              homeId={homeId}
              awayLogo={awayLogo}
              homeLogo={homeLogo}
              awayCode={awayCode}
              homeCode={homeCode}
              isDark={isDark}
              state={state}
              league={league}
            />

            <GameTeamStats
              stats={teamStats}
              awayName={awayCode}
              awayLogo={awayLogo}
              awayColor={awayColor}
              homeName={homeCode}
              homeLogo={homeLogo}
              homeColor={homeColor}
              league={league}
              state={state}
              isDark={isDark}
            />

            <BoxScore
              playerStats={playerStats}
              homeId={homeId}
              awayId={awayId}
              homeName={homeName}
              awayName={awayName}
              homeLogo={homeLogo}
              awayLogo={awayLogo}
              league={league}
              isDark={isDark}
              state={state}
            />

            <GameSummary
              gameId={gameId}
              plays={plays}
              drives={drives}
              homeId={homeId}
              awayId={awayId}
              homeLogo={homeLogo}
              awayLogo={awayLogo}
              isDark={isDark}
              state={state}
            />

            <ScoringSummary
              scoringPlays={scoringPlays}
              homeId={homeId}
              awayId={awayId}
              homeCode={homeCode}
              awayCode={awayCode}
              homeLogo={homeLogo}
              awayLogo={awayLogo}
              isDark={isDark}
              state={state}
              league={league}
            />

            <TeamDrives
              previousDrives={previousDrives}
              currentDrives={currentDrives}
              awayId={awayId}
              homeId={homeId}
              homeCode={homeCode}
              awayCode={awayCode}
              homeLogo={homeLogo}
              awayLogo={awayLogo}
              league={league}
              isDark={isDark}
              state={state}
            />

            <LastFiveGames
              homeId={homeId}
              awayId={awayId}
              homeCode={homeCode}
              awayCode={awayCode}
              homeGames={homeGames}
              awayGames={awayGames}
              homeLogo={homeLogo}
              awayLogo={awayLogo}
              league={league}
              state={state}
              isDark={isDark}
            />

            <Highlights highlights={highlights} isDark={isDark} />

            <TeamInjuries
              injuries={injuries}
              homeId={homeId}
              awayId={awayId}
              homeCode={homeCode}
              awayCode={awayCode}
              homeLogo={homeLogo}
              awayLogo={awayLogo}
              isDark={isDark}
              state={state}
              league={league}
            />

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
              grass={venueSurface}
              surface={"football"}
              isDark={isDark}
            />
          </View>
        )}
      </ScrollView>

      {!dontShowDetails && gameDateObj && (
        <GameLiveChatOverlay
          context={{
            sport: "football",
            league: league,
            date: gameDateObj.toJSON() ?? undefined,
          }}
          gameId={String(gameId)}
          opacityAnim={opacityAnim}
          isLive={state === "in"}
        />
      )}
    </>
  );
}
