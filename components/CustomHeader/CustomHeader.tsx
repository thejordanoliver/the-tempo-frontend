import { useNotifications } from "contexts/NotificationContext";
import type { NotificationTeamSport } from "types/notifications";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import {
  cfbConferences,
  resolveCFBConferenceSelection,
} from "@/constants/conferences/cfbConferences";
import { resolveMCBBConferenceselection } from "@/constants/conferences/mcbbConferences";
import { resolveWCBBConferenceselection } from "@/constants/conferences/wcbbConferences";
import { getMCBBTeam, mcbbTeams } from "@/constants/teamsMCBB";
import { getWCBBTeam, wcbbTeams } from "@/constants/teamsWCBB";
import { resolveRacingLeague } from "@/utils/customheader/racingConfig";
import { CustomHeaderProps, HeaderTeamLike } from "@/utils/customheader/types";
import {
  isCollegeConferenceLeague,
  resolveCollegeConference,
} from "constants/conferences/collegeConferences";
import { resolveLeagueConfig } from "constants/leagues";
import { Colors, Fonts } from "constants/styles";
import LeagueInfoModal from "components/League/LeagueInfoModal";
import { getNBATeam, teams as nbaTeams } from "constants/teams";
import { cbTeams } from "constants/teamsCB";
import { cfbTeams, getCFBTeam } from "constants/teamsCFB";
import { getMLBTeam, mlbTeams } from "constants/teamsMLB";
import { getNFLTeam, nflTeams } from "constants/teamsNFL";
import { getNHLTeam, nhlTeams } from "constants/teamsNHL";
import { sbTeams } from "constants/teamsSB";
import { getWNBATeam, wnbaTeams } from "constants/teamsWNBA";
import { usePreferences } from "contexts/PreferencesContext";
import { useNavigation, useRoute, useRouter, useSegments } from "expo-router";
import { HeaderTitle, useNavigationState } from "expo-router/react-navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  type LayoutChangeEvent,
  TextStyle,
  useWindowDimensions,
  View,
  ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getContrastingTextColor } from "utils/ui/color";
import { CustomHeaderStyles } from "../../styles/CustomHeaderStyles";
import { AuthHeader } from "./AuthHeader";
import { ConferenceBackground } from "./ConferenceBackground";
import { EditFavoritesHeader } from "./EditFavoritesHeader";
import { GameHeader } from "./GameHeader";
import { HeaderLeftActions } from "./HeaderLeftActions";
import { HeaderRightActions } from "./HeaderRightActions";
import { HomeHeader } from "./HomeHeader";
import { LeagueHeader } from "./LeagueHeader";
import { MessageThreadHeader } from "./MessageThreadHeader";
import { NotificationsHeaderMenu } from "./NotificationsHeaderMenu";
import { TeamBackground } from "./TeamBackground";

const HEADER_HORIZONTAL_PADDING = 16;
const MIN_CENTERED_LEAGUE_TITLE_WIDTH = 160;

const isConferenceSelectorTab = (tabName?: string) =>
  tabName === "College Football" ||
  tabName === "Men's College Basketball" ||
  tabName === "Women's College Basketball";

export function CustomHeader({
  title,
  tabName,
  rightAction,
  onLogout,
  onSettings,
  onEdit,
  onMessages,
  onCreateMessage,
  onBack,
  onOpenLeagueModal,
  onHomeTabPress,
  onAuthTabPress,
  onEditTabPress,
  homeScrollProgress,
  authScrollProgress,
  onToggleLayout,
  isGrid,
  teamColor,
  teamName,
  isTeamScreen = false,
  onSearchToggle,
  onNotificationsCenter,
  onMarkAllNotificationsRead,
  onToggleNotificationEditing,
  isNotificationEditing = false,
  hasNotifications = false,
  hasUnreadNotifications = false,
  unreadNotificationCount,
  onOpenThemesSettings,
  onAddWidget,
  onToggleWidgetEditing,
  isWidgetEditing = false,
  teamId,
  teamCode,
  homeTeamCode,
  awayTeamCode,
  homeTeamId,
  awayTeamId,
  homeLogo,
  awayLogo,
  homeColor,
  awayColor,
  isFavorite,
  showFavoriteAction = false,
  favoritePending = false,
  notificationPending = false,
  isNotified,
  selectedConferenceName,
  onToggleFavorite,
  onToggleNotifications,
  isPlayerScreen,
  showBackButton = true,
  isEvent = false,
  isNeutralSite = false,
  modalVisible = false,
  onOpenInfo,
  league = "Leagues",
  racingLeague,
  logo,
  messageAvatar,
  messageUsername,
  messageFullName,
  messageIsOnline,
  messageIsVerified,
  homeSelectedTab = "scores",
  authSelectedTab = "sign in",
  editFavoritesSelectedTab = "teams",
}: CustomHeaderProps) {
  const { resolvedColorScheme } = usePreferences();
  const navigation = useNavigation();
  const router = useRouter();
  const headerRoute = useRoute();
  const segments = useSegments();
  const routeSegments = segments as readonly string[];
  const { width } = useWindowDimensions();
  const isDark = resolvedColorScheme === "dark";
  const insets = useSafeAreaInsets();
  const styles = CustomHeaderStyles(isDark, width);

  const isTabRoute = routeSegments.includes("(tabs)");
  const canPopCurrentTabStack = useNavigationState(
    (state) =>
      isTabRoute &&
      state.type === "stack" &&
      state.routes.findIndex((route) => route.key === headerRoute.key) > 0,
  );

  const handleTabStackBack = useCallback(() => {
    const state = navigation.getState();

    if (
      !isTabRoute ||
      !state ||
      state.type !== "stack" ||
      state.index <= 0 ||
      state.routes[state.index]?.key !== headerRoute.key
    ) {
      return;
    }

    navigation.dispatch({
      type: "POP",
      payload: { count: 1 },
      source: headerRoute.key,
      target: state.key,
    });
  }, [headerRoute.key, isTabRoute, navigation]);

  const returnToLeagueList = useCallback(() => {
    router.replace("/(tabs)/(league)/league");
  }, [router]);

  const resolvedOnBack = isTabRoute
    ? canPopCurrentTabStack
      ? handleTabStackBack
      : headerRoute.name === "league/[sport]"
        ? returnToLeagueList
        : undefined
    : onBack;

  const [leftActionWidth, setLeftActionWidth] = useState(0);
  const [rightActionWidth, setRightActionWidth] = useState(0);

  const measureLeftActions = useCallback((event: LayoutChangeEvent) => {
    setLeftActionWidth(event.nativeEvent.layout.width);
  }, []);

  const measureRightActions = useCallback((event: LayoutChangeEvent) => {
    setRightActionWidth(event.nativeEvent.layout.width);
  }, []);

  const [profileMenuVisible, setProfileMenuVisible] = useState(false);
  const [notificationsMenuVisible, setNotificationsMenuVisible] =
    useState(false);

  const toggleProfileMenu = useCallback(() => {
    setProfileMenuVisible((current) => !current);
  }, []);

  const closeProfileMenu = useCallback(() => {
    setProfileMenuVisible(false);
  }, []);

  const handleProfileMessages = useCallback(() => {
    closeProfileMenu();
    onMessages?.();
  }, [closeProfileMenu, onMessages]);

  const handleProfileSettings = useCallback(() => {
    closeProfileMenu();
    onSettings?.();
  }, [closeProfileMenu, onSettings]);

  const handleEditProfile = useCallback(() => {
    closeProfileMenu();
    onEdit?.();
  }, [closeProfileMenu, onEdit]);

  const handleProfileLogout = useCallback(() => {
    closeProfileMenu();
    onLogout?.();
  }, [closeProfileMenu, onLogout]);

  const toggleNotificationsMenu = useCallback(() => {
    setNotificationsMenuVisible((current) => !current);
  }, []);

  const handleToggleNotificationEditing = useCallback(() => {
    setNotificationsMenuVisible(false);
    onToggleNotificationEditing?.();
  }, [onToggleNotificationEditing]);

  const handleMarkAllNotificationsRead = useCallback(() => {
    setNotificationsMenuVisible(false);
    onMarkAllNotificationsRead?.();
  }, [onMarkAllNotificationsRead]);

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      if (tabName !== "Profile") {
        setProfileMenuVisible(false);
      }

      if (tabName !== "Notifications") {
        setNotificationsMenuVisible(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [tabName]);

  const selectedConference = useMemo(() => {
    if (!selectedConferenceName) {
      return null;
    }

    if (isCollegeConferenceLeague(league)) {
      return resolveCollegeConference(league, selectedConferenceName) ?? null;
    }

    if (tabName === "College Football") {
      return resolveCFBConferenceSelection(selectedConferenceName) ?? null;
    }

    if (tabName === "Men's College Basketball") {
      return resolveMCBBConferenceselection(selectedConferenceName) ?? null;
    }
    if (tabName === "Women's College Basketball") {
      return resolveWCBBConferenceselection(selectedConferenceName) ?? null;
    }

    return (
      cfbConferences.find(
        (conference) =>
          conference.uid !== "top25" &&
          (conference.shortName === selectedConferenceName ||
            conference.name === selectedConferenceName ||
            String(conference.groupId) === String(selectedConferenceName)),
      ) ?? null
    );
  }, [league, selectedConferenceName, tabName]);

  const conferenceLogo = selectedConference?.logoLight ?? null;

  const primaryColor = selectedConference?.color
    ? selectedConference.color
    : isDark
      ? Colors.black
      : Colors.white;

  const leagueConfig = useMemo(
    () => resolveLeagueConfig(league) ?? resolveLeagueConfig(tabName),
    [league, tabName],
  );
  const isLeagueScreen = Boolean(
    leagueConfig && !isTeamScreen && !isPlayerScreen && tabName !== "Game",
  );
  const { leagueSubscriptions, openLeagueNotificationSettings } =
    useNotifications();
  const leagueSport = leagueConfig?.route.split("/").pop();
  const supportsLeagueNotifications =
    isLeagueScreen &&
    leagueConfig?.id !== "eybl" &&
    ["basketball", "football", "baseball", "hockey", "soccer"].includes(
      leagueSport ?? "",
    );
  const leagueNotified = leagueSubscriptions.some(
    (sub) =>
      sub.sport === leagueSport &&
      sub.league === leagueConfig?.id &&
      [
        sub.gameStartEnabled,
        sub.touchdownEnabled,
        sub.quarterEndEnabled,
        sub.halftimeEnabled,
        sub.closeGameEnabled,
        sub.finalScoreEnabled,
      ].some(Boolean),
  );
  const leagueHeaderLogo = leagueConfig?.logoLight ?? null;
  const leagueHeaderColor = leagueConfig?.color;

  const [rotateAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(rotateAnim, {
      toValue: modalVisible ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [modalVisible, rotateAnim]);

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  const selectedTeam = useMemo<HeaderTeamLike | null>(() => {
    if (!teamCode) {
      return null;
    }

    switch (league) {
      case "WNBA":
        return getWNBATeam(teamId ?? 0) as HeaderTeamLike;

      case "NFL":
        return getNFLTeam(teamId ?? 0) as HeaderTeamLike;

      case "CFB":
        return getCFBTeam(teamId ?? 0) as HeaderTeamLike;

      case "MCBB":
        return getMCBBTeam(teamId ?? 0) as HeaderTeamLike;

      case "WCBB":
        return getWCBBTeam(teamId ?? 0) as HeaderTeamLike;

      case "MLB":
        return getMLBTeam(teamId ?? 0) as HeaderTeamLike;

      case "NHL":
        return getNHLTeam(teamId ?? 0) as HeaderTeamLike;

      case "NBA":
      default:
        return getNBATeam(teamId ?? 0) as HeaderTeamLike;
    }
  }, [league, teamCode, teamId]);

  const teamsForLeague = useMemo<HeaderTeamLike[]>(() => {
    switch (league) {
      case "NFL":
        return nflTeams as HeaderTeamLike[];

      case "CFB":
        return cfbTeams as HeaderTeamLike[];

      case "MCBB":
        return mcbbTeams as HeaderTeamLike[];

      case "WCBB":
        return wcbbTeams as HeaderTeamLike[];

      case "MLB":
        return mlbTeams as HeaderTeamLike[];

      case "CB":
        return cbTeams as HeaderTeamLike[];

      case "SB":
        return sbTeams as HeaderTeamLike[];

      case "NHL":
        return nhlTeams as HeaderTeamLike[];

      case "WNBA":
        return wnbaTeams as HeaderTeamLike[];

      case "NBA":
      default:
        return nbaTeams as HeaderTeamLike[];
    }
  }, [league]);

  const homeTeam = useMemo<HeaderTeamLike>(() => {
    const team = teamsForLeague.find(
      (currentTeam) => String(currentTeam.id) === String(homeTeamId),
    );

    return (
      team ?? {
        id: homeTeamId,
        code: homeTeamCode ?? "HOM",
        color: Colors.lightGray,
      }
    );
  }, [homeTeamCode, homeTeamId, teamsForLeague]);

  const awayTeam = useMemo<HeaderTeamLike>(() => {
    const team = teamsForLeague.find(
      (currentTeam) => String(currentTeam.id) === String(awayTeamId),
    );

    return (
      team ?? {
        id: awayTeamId,
        code: awayTeamCode ?? "AWY",
        color: Colors.midTone,
      }
    );
  }, [awayTeamCode, awayTeamId, teamsForLeague]);

  const resolvedRacingLeague = useMemo(
    () => resolveRacingLeague(racingLeague, tabName, league),
    [league, racingLeague, tabName],
  );

  const isRacingHeader = Boolean(isEvent && resolvedRacingLeague);

  const textStyle: TextStyle = {
    fontFamily: Fonts.REGULAR,
    fontSize: 20,
    color:
      isTeamScreen && teamColor
        ? getContrastingTextColor(teamColor)
        : isDark
          ? Colors.white
          : Colors.black,
    textAlign: "center",
  };

  const containerStyle: ViewStyle = {
    width: width,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: HEADER_HORIZONTAL_PADDING,
    height: 56,
  };

  const headerIconColor =
    tabName === "Game" ||
    isRacingHeader ||
    selectedConference ||
    isLeagueScreen ||
    isTeamScreen ||
    isPlayerScreen
      ? Colors.white
      : isDark
        ? Colors.white
        : Colors.black;

  const isMessagesListScreen = tabName === "Messages" || title === "Messages";

  const shouldRenderGameHeader = tabName === "Game" || isRacingHeader;

  const shouldRenderLeagueHeader =
    !shouldRenderGameHeader &&
    (isConferenceSelectorTab(tabName) || isLeagueScreen);
  const infoLeague =
    shouldRenderLeagueHeader && isLeagueScreen ? leagueConfig : null;
  const leagueInfoSheetRef = useRef<BottomSheetModal>(null);
  const openLeagueInfo = useCallback(() => {
    leagueInfoSheetRef.current?.present();
  }, []);
  const leagueTitleInset =
    HEADER_HORIZONTAL_PADDING + Math.max(leftActionWidth, rightActionWidth);
  const useMeasuredTitleInsets =
    infoLeague &&
    width - 2 * leagueTitleInset < MIN_CENTERED_LEAGUE_TITLE_WIDTH;

  const leftActions = (
    <HeaderLeftActions
      tabName={tabName}
      showBackButton={showBackButton}
      onBack={resolvedOnBack}
      onAddWidget={onAddWidget}
      onToggleWidgetEditing={onToggleWidgetEditing}
      isWidgetEditing={isWidgetEditing}
      onProfileMessages={onMessages ? handleProfileMessages : undefined}
      isDark={isDark}
      headerIconColor={headerIconColor}
    />
  );

  const rightActions = (
    <HeaderRightActions
      rightAction={rightAction}
      isTeamScreen={isTeamScreen}
      isPlayerScreen={isPlayerScreen}
      showFavoriteAction={showFavoriteAction}
      favoritePending={favoritePending}
      notificationPending={notificationPending}
      favoriteIconColor={headerIconColor}
      onToggleFavorite={onToggleFavorite}
      onToggleNotifications={
        supportsLeagueNotifications
          ? () =>
              openLeagueNotificationSettings(
                leagueSport as NotificationTeamSport,
                leagueConfig!.id,
              )
          : onToggleNotifications
      }
      isLeagueScreen={Boolean(infoLeague)}
      onOpenInfo={infoLeague ? openLeagueInfo : onOpenInfo}
      isFavorite={isFavorite}
      isNotified={supportsLeagueNotifications ? leagueNotified : isNotified}
      tabName={tabName}
      isDark={isDark}
      profileMenuVisible={profileMenuVisible}
      onToggleProfileMenu={toggleProfileMenu}
      onProfileSettings={handleProfileSettings}
      onEditProfile={handleEditProfile}
      onProfileLogout={handleProfileLogout}
      onSearchToggle={onSearchToggle}
      onNotificationsCenter={onNotificationsCenter}
      notificationsMenu={
        tabName === "Notifications" ? (
          <NotificationsHeaderMenu
            visible={notificationsMenuVisible}
            isDark={isDark}
            isEditing={isNotificationEditing}
            selectionDisabled={!hasNotifications && !isNotificationEditing}
            markAllDisabled={!hasUnreadNotifications}
            onMarkAllRead={handleMarkAllNotificationsRead}
            onToggleEditing={handleToggleNotificationEditing}
          />
        ) : undefined
      }
      notificationsMenuVisible={notificationsMenuVisible}
      onToggleNotificationsMenu={toggleNotificationsMenu}
      unreadNotificationCount={unreadNotificationCount}
      onOpenThemesSettings={onOpenThemesSettings}
      isMessagesListScreen={isMessagesListScreen}
      onCreateMessage={onCreateMessage}
      onToggleLayout={onToggleLayout}
      isGrid={isGrid}
    />
  );

  return (
    <View
      style={{
        paddingTop: insets.top,
        height: 56 + insets.top,
        zIndex: tabName === "Profile" ? 50 : 1,
        overflow: "visible",
      }}
    >
      {isConferenceSelectorTab(tabName) || isLeagueScreen ? (
        <ConferenceBackground
          insets={insets}
          isDark={isDark}
          selectedTeam={selectedConference}
          logo={conferenceLogo ?? leagueHeaderLogo}
          conferenceColor={
            selectedConference && !isCollegeConferenceLeague(league)
              ? primaryColor
              : (selectedConference?.color ?? leagueHeaderColor)
          }
          isConferenceScreen
        />
      ) : (
        <TeamBackground
          insets={insets}
          isDark={isDark}
          selectedTeam={selectedTeam}
          logo={logo}
          teamColor={teamColor}
          teamName={teamName}
          isTeamScreen={isTeamScreen}
          isPlayerScreen={isPlayerScreen}
        />
      )}

      <View
        style={[
          containerStyle,
          {
            zIndex: 2,
            overflow: "visible",
          },
        ]}
      >
        {shouldRenderLeagueHeader ? (
          <View onLayout={measureLeftActions}>{leftActions}</View>
        ) : (
          leftActions
        )}

        {shouldRenderGameHeader ? (
          <GameHeader
            tabName={tabName}
            homeTeam={homeTeam}
            awayTeam={awayTeam}
            homeCode={homeTeamCode}
            awayCode={awayTeamCode}
            homeLogo={homeLogo}
            awayLogo={awayLogo}
            homeColor={homeColor}
            awayColor={awayColor}
            isEvent={isEvent}
            isNeutralSite={isNeutralSite}
            racingLeague={resolvedRacingLeague}
            eventTitle={title}
            eventLogo={logo ?? homeLogo}
            isDark={false}
          />
        ) : shouldRenderLeagueHeader ? (
          <LeagueHeader
            selectedConference={selectedConference}
            selectedConferenceName={selectedConferenceName}
            tabName={tabName}
            onOpenLeagueModal={onOpenLeagueModal}
            rotate={rotate}
            isDark={isDark}
            logo={selectedConference?.logoLight ?? leagueHeaderLogo}
            hasLeagueColor={isLeagueScreen}
            leftInset={
              useMeasuredTitleInsets
                ? HEADER_HORIZONTAL_PADDING + leftActionWidth
                : leagueTitleInset
            }
            rightInset={
              useMeasuredTitleInsets
                ? HEADER_HORIZONTAL_PADDING + rightActionWidth
                : leagueTitleInset
            }
          />
        ) : tabName === "Message" ? (
          <MessageThreadHeader
            avatar={messageAvatar}
            username={messageUsername || title}
            fullName={messageFullName}
            isOnline={messageIsOnline}
            isVerified={messageIsVerified}
            isDark={isDark}
          />
        ) : tabName === "Home" ? (
          <HomeHeader
            isDark={isDark}
            selectedTab={homeSelectedTab}
            onTabPress={onHomeTabPress ?? (() => undefined)}
            scrollProgress={homeScrollProgress}
          />
        ) : tabName === "Login" && onAuthTabPress ? (
          <AuthHeader
            isDark={isDark}
            selectedTab={authSelectedTab}
            onTabPress={onAuthTabPress}
            scrollProgress={authScrollProgress}
          />
        ) : tabName === "Edit Favorites" ? (
          <EditFavoritesHeader
            isDark={isDark}
            selectedTab={editFavoritesSelectedTab}
            onTabPress={onEditTabPress ?? (() => undefined)}
            scrollProgress={homeScrollProgress}
          />
        ) : (
          <View
            pointerEvents="none"
            style={[
              styles.defaultHeaderTitleContainer,
              tabName === "Explore" && styles.exploreHeaderTitleContainer,
            ]}
          >
            <HeaderTitle style={textStyle}>
              {title || tabName || ""}
            </HeaderTitle>
          </View>
        )}

        {shouldRenderLeagueHeader ? (
          <View onLayout={measureRightActions}>{rightActions}</View>
        ) : (
          rightActions
        )}
      </View>
      {infoLeague && (
        <LeagueInfoModal
          key={infoLeague.id}
          sheetRef={leagueInfoSheetRef}
          isDark={isDark}
          league={infoLeague}
        />
      )}
    </View>
  );
}
