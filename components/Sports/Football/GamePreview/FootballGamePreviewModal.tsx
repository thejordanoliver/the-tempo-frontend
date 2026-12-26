import { emptyAwayTeam, emptyHomeTeam } from "types/team";
// ./NFL/GamePreview/NFLGamePreviewModal.tsx
import CustomActivityIndicator from "@/components/CustomActivityIndicator";
import { Colors } from "@/constants/styles";
import {
  getCFBRivalry,
  getCFBTeam,
  getCFBTeamLogo,
} from "@/constants/teamsCFB";
import { getUFLTeam, getUFLTeamLogo } from "@/constants/teamsUFL";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useFootballGameDetails } from "@/hooks/FootballHooks/useFootballGameDetails";
import { useMatchupLastFiveGames } from "@/hooks/useLastFiveGames";
import useTeams from "@/hooks/useTeams";
import { useWeather } from "@/hooks/useWeather";
import { GamePreviewModalStyles } from "@/styles/ModalsStyles/GamePreviewModalStyles";
import { FootballGame } from "@/types/football/football";
import {
  formatPeriod,
  formatVenueAddress,
  getBroadcastDisplay,
} from "@/utils/games/games";
import { BottomSheetBackdrop, BottomSheetModal } from "@gorhom/bottom-sheet";
import { getNFLTeam, getNFLTeamLogo } from "constants/teamsNFL";
import { BlurView } from "expo-blur";
import { useEffect, useRef } from "react";
import { Text, View } from "react-native";
import {
  formatDate,
  formatTime,
  getHolidayLabel,
  safeDate,
} from "utils/common/dateUtils";
import { snapPoints } from "utils/ui/modalUtils";
import { CenterInfo } from "../GameDetails/CenterInfo";
import { TeamRow } from "../GameDetails/TeamRow";
import GamePreviewContent from "./GamePreviewContent";

type Props = {
  game: FootballGame;
  isNFL: boolean;
  isCFB: boolean;
  visible: boolean;
  onClose: () => void;
};

export default function FootballGamePreviewModal({
  game,
  isNFL,
  isCFB,
  visible,
  onClose,
}: Props) {
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";

  const sheetRef = useRef<BottomSheetModal>(null);
  useEffect(() => {
    if (!sheetRef.current) return;
    const frame = requestAnimationFrame(() => {
      if (visible) sheetRef.current?.present();
      else sheetRef.current?.dismiss();
    });
    return () => cancelAnimationFrame(frame);
  }, [visible]);

  const gameDateObj = new Date(game.date);
  const gameDate = safeDate(game?.date);
  const formattedDate = formatDate(gameDate);
  const formattedTime = formatTime(gameDate);

  const gameId = game.id;
  const league = game?.league?.code ?? "nfl";
  const sport = "football";

  const homeId = game?.home?.id ?? 0;
  const awayId = game?.away?.id ?? 0;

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

  const awayCode = awayTeam.code ?? "TBD";
  const homeCode = homeTeam.code ?? "TBD";
  const awayName = awayTeam.name ?? "TBD";
  const homeName = homeTeam.name ?? "TBD";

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

  const homeColor = homeTeam.primaryColor ?? Colors.midTone;
  const awayColor = awayTeam.primaryColor ?? Colors.midTone;

  const holidayLabel = getHolidayLabel(gameDate);
  const rivalry = isCFB ? getCFBRivalry(homeId, awayId)?.name : null;
  const headline = game.headline ?? rivalry ?? holidayLabel;
  const isChampionship =
    game?.headline?.includes("Super Bowl") ??
    game?.headline?.includes("Championship");

  const styles = GamePreviewModalStyles({
    isDark: isDark,
    isChampionship: isChampionship,
    homeColor: homeColor,
    awayColor: awayColor,
  });

  const { score, details } = useFootballGameDetails(league, gameId);
  const { homeGames, awayGames } = useMatchupLastFiveGames(
    homeId,
    awayId,
    sport,
    league,
    score?.status ?? game?.status,
  );

  const { teamDetails: homeTeamDetails } = useTeams(league, homeId);
  const { teamDetails: awayTeamDetails } = useTeams(league, awayId);

  const homeCoach = homeTeamDetails?.coach;
  const awayCoach = awayTeamDetails?.coach;

  const state = score?.status.state ?? "pre";
  const gameStatusDescription = score?.status.gameStatusDescription ?? "";
  const gameStatusDetail =
    score?.status.shortDetail ?? game.status.shortDetail ?? "";
  const tbd = gameStatusDetail.includes("TBD") ? "TBD" : null;
  const isCanceled = gameStatusDescription === "Canceled";
  const isDelayed = gameStatusDescription === "Delayed";
  const isPostponed = gameStatusDescription === "Postponed";
  const isSuspended = gameStatusDescription === "Suspended";
  const isForfeited = gameStatusDescription === "Forfeit";
  const dontShowDetails =
    isDelayed || isCanceled || isPostponed || isSuspended || isForfeited;
  const clock = score?.status.displayClock ?? "0:00";
  const period = formatPeriod({ period: score?.status.period });
  const broadcast = getBroadcastDisplay(details?.broadcasts) ?? "";
  const homeHasPossession = score?.home?.possession ?? false;
  const awayHasPossession = score?.away?.possession ?? false;
  const homeTimeouts = score?.home?.timeouts ?? 0;
  const awayTimeouts = score?.away?.timeouts ?? 0;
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

  const homeRank = score?.home?.rank;
  const awayRank = score?.away?.rank;
  const lastPlay = score?.lastPlay ?? null;
  const drives = score?.drives ?? {
    current: [],
    previous: [],
  };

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
    yardsToEndzone != null && yardsToEndzone >= 0 && yardsToEndzone <= 20;
  const neutralSite = details?.neutralSite;
  const officials = details?.officials ?? [];
  const highlights = details?.highlights ?? [];
  const injuries = details?.injuries ?? [];
  const leaders = score?.leaders ?? [];
  const teamStats = score?.boxScore?.teams ?? [];
  const playerStats = score?.boxScore?.players ?? [];
  const venue = details?.venueInfo;
  const { weather } = useWeather({
    lat: venue?.latitude,
    lon: venue?.longitude,
    location: venue?.address.city,
    date: gameDateObj,
  });
  const baseVenue = details?.venue;
  const baseVenueAddress = formatVenueAddress(baseVenue?.address);
  const venueName = venue?.name ?? baseVenue?.fullName;
  const venueAddress =
    venue?.address.formatted ??
    (formatVenueAddress(venue?.address) || baseVenueAddress);
  const venueCapacity = venue?.capacity ?? null;
  const venueImage = venue?.image ?? baseVenue?.images?.[0]?.href;
  const venueAttendance = details?.attendance ?? game?.attendance ?? null;
  const venueCity = venue?.address.city ?? baseVenue?.address?.city;
  const venueSurface = venue?.grass ?? false;
  const venueRegion =
    venue?.address.state ??
    venue?.address.country ??
    baseVenue?.address?.state ??
    baseVenue?.address?.country;
  const venueLocation =
    venueCity && venueRegion
      ? `${venueCity}, ${venueRegion}`
      : (venueCity ?? "");

  const isLoading = !!details;

  // --------------------------------------------------------------
  // RENDER
  // --------------------------------------------------------------
  return (
    <BottomSheetModal
      ref={sheetRef}
      index={2}
      snapPoints={snapPoints}
      onDismiss={onClose}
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

              {/* HEADER */}
              <View style={styles.gameHeaderContainer}>
                <TeamRow
                  id={awayId}
                  isActive={false}
                  name={awayCode}
                  logo={awayLogo}
                  rank={awayRank}
                  score={awayScore}
                  record={awayRecord}
                  isWinner={awayWins}
                  isTie={isTie}
                  timeouts={awayTimeouts}
                  state={state}
                  gameStatusDescription={gameStatusDescription}
                  hasPossession={awayHasPossession}
                  league={league}
                  isHome={false}
                  isDark={isDark}
                />

                <CenterInfo
                  date={formattedDate}
                  time={tbd || formattedTime}
                  gameStatusShortDetail={gameStatusDetail}
                  gameStatusDescription={gameStatusDescription}
                  broadcast={broadcast}
                  downDistance={downDistance}
                  redzone={redzone}
                  period={period}
                  clock={clock}
                  state={state}
                  isCFB={isCFB}
                  isDark={isDark}
                />

                <TeamRow
                  id={homeId}
                  isActive={false}
                  name={homeCode}
                  logo={homeLogo}
                  rank={homeRank}
                  score={homeScore}
                  record={homeRecord}
                  isWinner={homeWins}
                  isTie={isTie}
                  timeouts={homeTimeouts}
                  state={state}
                  gameStatusDescription={gameStatusDescription}
                  hasPossession={homeHasPossession}
                  league={league}
                  isHome={true}
                  isDark={isDark}
                />
              </View>

              {/* --- Scrollable Content --- */}
              {!dontShowDetails && (
                <GamePreviewContent
                  gameStatus={score?.status}
                  state={state}
                  homeId={homeId}
                  awayId={awayId}
                  homeColor={homeColor}
                  homeName={homeName}
                  homeLogo={homeLogo}
                  awayLogo={awayLogo}
                  homeHeaderLogo={homeHeaderLogo}
                  awayHeaderLogo={awayHeaderLogo}
                  awayCode={awayCode}
                  awayColor={awayColor}
                  awayName={awayName}
                  homeCode={homeCode}
                  drives={drives}
                  neutralSite={neutralSite}
                  fieldPlay={fieldPlay}
                  homeChance={homeChance}
                  awayChance={awayChance}
                  homeCoach={homeCoach}
                  awayCoach={awayCoach}
                  lineScore={lineScore}
                  teamStats={teamStats}
                  playerStats={playerStats}
                  injuries={injuries}
                  homeGames={homeGames}
                  awayGames={awayGames}
                  officials={officials}
                  highlights={highlights}
                  venueImage={venueImage}
                  venueLocation={venueLocation}
                  venueName={venueName}
                  venueAddress={venueAddress}
                  venueCapacity={venueCapacity}
                  venueAttendance={venueAttendance}
                  venueSurface={venueSurface}
                  leaders={leaders}
                  weather={weather}
                  league={league}
                  isDark={isDark}
                />
              )}
            </>
          )}
        </BlurView>
      </View>
    </BottomSheetModal>
  );
}
