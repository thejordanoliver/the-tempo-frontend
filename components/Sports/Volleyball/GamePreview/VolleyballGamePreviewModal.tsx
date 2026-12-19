import { BottomSheetBackdrop, BottomSheetModal } from "@gorhom/bottom-sheet";
import CustomActivityIndicator from "components/CustomActivityIndicator";
import { TeamRow } from "components/Sports/Basketball/GameDetails";
import { Colors } from "constants/styles";
import { getMCVBTeamLogo } from "constants/teamsMCVB";
import { getWCVBTeamLogo } from "constants/teamsWCVB";
import { usePreferences } from "contexts/PreferencesContext";
import { BlurView } from "expo-blur";
import { useLastFiveGames } from "hooks/useLastFiveGames";
import { useWeather } from "hooks/useWeather";
import { useVolleyballGameDetails } from "hooks/VolleyballHooks/useVolleyballGameDetails";
import { useEffect, useRef } from "react";
import { Text, View } from "react-native";
import { GamePreviewModalStyles } from "styles/ModalsStyles/GamePreviewModalStyles";
import type { VolleyballGame } from "types/volleyball/volleyball";
import {
  formatDate,
  formatTime,
  getHolidayLabel,
} from "utils/common/dateUtils";
import { formatPeriod, getBroadcastDisplay } from "utils/games/games";
import { isGameFinalStatus } from "utils/games/gameStatus";
import { snapPoints } from "utils/ui/modalUtils";
import { CenterInfo } from "../GameDetails/CenterInfo";
import GamePreviewContent from "./GamePreviewContent";

type Props = {
  game: VolleyballGame;
  onClose: () => void;
};

export default function VolleyballGamePreviewModal({ game, onClose }: Props) {
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const sheetRef = useRef<BottomSheetModal>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => sheetRef.current?.present());
    return () => cancelAnimationFrame(frame);
  }, []);

  const league = game.league.code;
  const isMCVB = league === "mcvb";
  const { score, details } = useVolleyballGameDetails(league, game.id);
  const isLoading = !!details;
  const match = score ?? game;
  const date = match.date ?? match.startDate ?? game.date ?? game.startDate;
  const formattedDate = formatDate(date);
  const formattedTime = formatTime(date);
  const { home, away } = match;

  const homeId = home.id ?? 0;
  const awayId = away.id ?? 0;
  const homeCode = home.code ?? "TBD";
  const awayCode = away.code ?? "TBD";
  const homeRank = home.rank ?? null;
  const awayRank = away.rank ?? null;
  const homeRecord = home.record ?? "0-0";
  const awayRecord = away.record ?? "0-0";

  const homeLogo = isMCVB
    ? getMCVBTeamLogo(homeId, isDark)
    : getWCVBTeamLogo(homeId, isDark);

  const awayLogo = isMCVB
    ? getMCVBTeamLogo(awayId, isDark)
    : getWCVBTeamLogo(awayId, isDark);

  const status = game?.status;
  const state = status?.state ?? null;
  const gameStatusDescription = status?.description ?? "";
  const gameStatusDetail =
    status?.shortDetail ?? status?.detail ?? gameStatusDescription;
  const isCanceled = gameStatusDescription === "Canceled";
  const isPostponed = gameStatusDescription === "Postponed";
  const isSuspended = gameStatusDescription === "Suspended";
  const isForfeited = gameStatusDescription === "Forfeit";
  const dontShowDetails =
    isCanceled || isPostponed || isSuspended || isForfeited;
  const isFinal = isGameFinalStatus(status);

  const period = formatPeriod({
    period: status.period,
    isVolleyball: true,
    statusText: gameStatusDescription,
  });
  const broadcast = getBroadcastDisplay(
    details?.broadcasts ?? match.broadcasts,
  );
  const headline =
    details?.headline ??
    match.headline ??
    getHolidayLabel(date ? new Date(date) : null);

  const homeScore = home.setsWon ?? home.score ?? undefined;
  const awayScore = away.setsWon ?? away.score ?? undefined;

  const homeWins =
    home.winner ??
    (isFinal &&
      homeScore != null &&
      awayScore != null &&
      homeScore > awayScore);

  const awayWins =
    away.winner ??
    (isFinal &&
      homeScore != null &&
      awayScore != null &&
      awayScore > homeScore);

  const { games: homeLastGames } = useLastFiveGames(
    homeId,
    "volleyball",
    league,
  );
  const { games: awayLastGames } = useLastFiveGames(
    awayId,
    "volleyball",
    league,
  );

  const venue = details?.venueInfo;
  const { weather } = useWeather({
    enabled: dontShowDetails && Boolean(venue),
    lat: venue?.latitude,
    lon: venue?.longitude,
    location: venue?.address.city,
    date,
  });

  const styles = GamePreviewModalStyles({
    isDark,
    homeColor: home.primaryColor ?? home.secondaryColor ?? Colors.midTone,
    awayColor: away.primaryColor ?? away.secondaryColor ?? Colors.midTone,
  });

  return (
    <BottomSheetModal
      ref={sheetRef}
      index={2}
      snapPoints={snapPoints}
      onDismiss={onClose}
      enableContentPanningGesture
      enableHandlePanningGesture
      enableDynamicSizing={false}
      backdropComponent={(props) => (
        <BottomSheetBackdrop
          {...props}
          appearsOnIndex={0}
          disappearsOnIndex={-1}
        />
      )}
      handleStyle={styles.handleStyle}
      handleIndicatorStyle={styles.handleIndicatorStyle}
      backgroundStyle={styles.backgroundStyle}
    >
      <View style={styles.container}>
        <View style={styles.leftCircle} />
        <View style={styles.rightCircle} />

        <BlurView intensity={100} style={styles.blurViewContainer}>
          {!isLoading ? (
            <View style={styles.loadingContainer}>
              <CustomActivityIndicator />
            </View>
          ) : (
            <>
              {headline && <Text style={styles.headlineText}>{headline}</Text>}
              <View style={styles.gameHeaderContainer}>
                <TeamRow
                  id={awayId}
                  name={awayCode}
                  logo={awayLogo}
                  rank={awayRank}
                  score={awayScore}
                  bonusState={null}
                  record={awayRecord}
                  isWinner={awayWins}
                  state={state}
                  gameStatusDescription={gameStatusDescription}
                  league={league}
                  isActive={false}
                  isDark={isDark}
                />

                <CenterInfo
                  date={formattedDate}
                  time={formattedTime}
                  period={period}
                  broadcast={broadcast}
                  state={state}
                  gameStatusShortDescription={gameStatusDetail}
                  gameStatusDescription={gameStatusDescription}
                  isDark={isDark}
                />

                <TeamRow
                  id={homeId}
                  name={homeCode}
                  logo={homeLogo}
                  rank={homeRank}
                  score={homeScore}
                  bonusState={null}
                  record={homeRecord}
                  isWinner={homeWins}
                  state={state}
                  gameStatusDescription={gameStatusDescription}
                  isHome
                  league={league}
                  isActive={false}
                  isDark={isDark}
                />
              </View>

              <GamePreviewContent
                game={match}
                score={score}
                details={details}
                homeLogo={homeLogo}
                awayLogo={awayLogo}
                homeLastGames={homeLastGames}
                awayLastGames={awayLastGames}
                weather={weather}
                isDark={isDark}
              />
            </>
          )}
        </BlurView>
      </View>
    </BottomSheetModal>
  );
}
