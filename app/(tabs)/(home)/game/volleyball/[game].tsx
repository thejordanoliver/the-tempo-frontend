import { GameLiveChatOverlay } from "@/components/Sports/Basketball/GameDetails";
import { getMCVBTeamLogo } from "@/constants/teamsMCVB";
import { getWCVBTeamLogo } from "@/constants/teamsWCVB";
import { useNotifications } from "@/contexts/NotificationContext";
import { useNavigationBarContentStyle } from "@/hooks/useNavigationBarContentStyle";
import { useScrollFade } from "@/hooks/useScrollFade";
import { useVolleyballGameDetails } from "@/hooks/VolleyballHooks/useVolleyballGameDetails";
import {
  formatDate,
  formatTime,
  getHolidayLabel,
} from "@/utils/common/dateUtils";
import { formatPeriod, getBroadcastDisplay } from "@/utils/games/games";
import { parseGameParam } from "@/utils/navigation/gameRouteParams";
import {
  getVolleyballGameParams,
  getVolleyballLeagueKey,
} from "@/utils/navigation/volleyballGame";
import Button from "components/Buttons/Button";
import CustomActivityIndicator from "components/CustomActivityIndicator";
import { CustomHeader } from "components/CustomHeader";
import { GameHeaderPlaceholder } from "components/CustomHeader/GameHeaderPlaceholder";
import {
  GameHeader,
  LineScore,
  Venue,
} from "components/Sports/Volleyball/GameDetails";
import { Colors, globalStyles } from "constants/styles";
import { usePreferences } from "contexts/PreferencesContext";
import { useLocalSearchParams, useNavigation } from "expo-router";
import { useLayoutEffect, useMemo } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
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
  league?: string | string[];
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
  const global = globalStyles(isDark);
  const navigation = useNavigation();
  const { opacityAnim, handleScrollStart, handleScrollEnd } = useScrollFade();
  const routeGame = useMemo(() => {
    return (
      props.game ??
      parseGameParam<VolleyballGame>(params.data) ??
      parseGameParam<VolleyballGame>(params.game)
    );
  }, [params.data, params.game, props.game]);

  const { gameId, league } = getVolleyballGameParams(params, routeGame);
  const { score, loading, refreshing, error, refresh } =
    useVolleyballGameDetails(league, gameId);
  const initialGame =
    routeGame &&
    String(routeGame.id) === gameId &&
    getVolleyballLeagueKey(routeGame.league?.code ?? routeGame.league?.id) ===
      league &&
    routeGame.home &&
    routeGame.away &&
    routeGame.status
      ? routeGame
      : null;
  const game = score ?? initialGame;
  const gameDate = game?.date ?? game?.startDate;
  const gameDateObj = gameDate ? new Date(gameDate) : null;
  const formattedDate = gameDate ? formatDate(gameDate) : "";
  const formattedTime = gameDate ? formatTime(gameDate) : "";
  const holidayLabel = getHolidayLabel(gameDateObj);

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
    league === "mcvb"
      ? getMCVBTeamLogo(homeId, isDark)
      : getWCVBTeamLogo(homeId, isDark);

  const awayLogo =
    league === "mcvb"
      ? getMCVBTeamLogo(awayId, isDark)
      : getWCVBTeamLogo(awayId, isDark);

  const homeHeaderLogo =
    league === "mcvb"
      ? getMCVBTeamLogo(homeId, true)
      : getWCVBTeamLogo(homeId, true);

  const awayHeaderLogo =
    league === "mcvb"
      ? getMCVBTeamLogo(awayId, true)
      : getWCVBTeamLogo(awayId, true);

  const neutralSite = game?.neutralSite;
  const gameNotificationsEnabled =
    !!league && isGameNotified("volleyball", league, gameId, homeId, awayId);

  const headline = game?.headline ?? holidayLabel ?? "";
  const broadcast = getBroadcastDisplay(game?.broadcasts);
  const homeScore = home?.setsWon ?? home?.score;
  const awayScore = away?.setsWon ?? away?.score;
  const homeRank = home?.rank ?? initialGame?.home.rank ?? null;
  const awayRank = away?.rank ?? initialGame?.away.rank ?? null;
  const homeRecord = home?.record ?? initialGame?.home.record ?? "—";
  const awayRecord = away?.record ?? initialGame?.away.record ?? "—";

  const status = game?.status;
  const state = status?.state ?? null;
  const gameStatusDescription = status?.description ?? "";
  const gameStatusDetail =
    status?.shortDetail ?? status?.detail ?? gameStatusDescription;
  const dontShowDetails =
    /^(canceled|cancelled|postponed|suspended|forfeit(?:ed)?)$/i.test(
      gameStatusDescription,
    );
  const isFinal = isGameFinalStatus(status);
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
  const venue = game?.venue;
  const venueLocation = [venue?.city, venue?.state].filter(Boolean).join(", ");

  const isLoading = !game && (loading || refreshing);
  const canNotify = !!league && !isFinal && !dontShowDetails;

  useLayoutEffect(() => {
    if (isLoading) {
      navigation.setOptions({ header: () => <GameHeaderPlaceholder /> });
      return;
    }

    navigation.setOptions({
      header: () => (
        <CustomHeader
          tabName="Game"
          title={game ? undefined : "Match Details"}
          onBack={navigation.goBack}
          homeLogo={game ? homeHeaderLogo : undefined}
          awayLogo={game ? awayHeaderLogo : undefined}
          homeTeamCode={game ? homeCode : undefined}
          awayTeamCode={game ? awayCode : undefined}
          homeColor={homeColor}
          awayColor={awayColor}
          isNeutralSite={neutralSite}
          league={league ?? undefined}
          isNotified={gameNotificationsEnabled}
          onToggleNotifications={
            canNotify && game && league
              ? () =>
                  openGameNotificationSettings(
                    "volleyball",
                    league,
                    gameId,
                    homeId,
                    awayId,
                  )
              : undefined
          }
        />
      ),
    });
  }, [
    league,
    awayId,
    awayCode,
    game,
    awayHeaderLogo,
    homeHeaderLogo,
    homeId,
    homeCode,
    awayColor,
    homeColor,
    gameId,
    gameNotificationsEnabled,
    canNotify,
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

  const retry = (
    <Button
      isDark={isDark}
      onPress={refresh}
      disabled={refreshing}
      variant="text"
    >
      Try again
    </Button>
  );

  if (!game || !league) {
    return (
      <View style={global.emptyContainer}>
        <Text accessibilityRole="alert" style={global.emptyTitle}>
          {error ? "Couldn’t load match details." : "Match unavailable"}
        </Text>
        {gameId && league ? retry : null}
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
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        <GameHeader
          // Game details
          headline={headline}
          league={league}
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
              <LineScore
                linescore={lineScore}
                homeCode={homeCode}
                awayCode={awayCode}
                isDark={isDark}
                state={state}
                league={league}
                homeSets={homeScore}
                awaySets={awayScore}
              />

              <Venue
                venueImage={null}
                venueName={venue?.name}
                location={venueLocation}
                address={null}
                venueCapacity={null}
                venueAttendance={null}
                weather={null}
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
            league,
            date: gameDate,
          }}
          gameId={gameId}
          opacityAnim={opacityAnim}
          isLive={state === "in"}
        />
      )}
    </>
  );
}
