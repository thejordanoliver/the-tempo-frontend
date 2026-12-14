import type {
  HomeGameSection,
  HomeLeagueSource,
  LeagueGame,
} from "@/types/leagues";
import { filterByDate } from "@/utils/common/dateUtils";
import { HOME_SCORE_LEAGUES, type HomeLeagueId } from "constants/leagues";
import { useFavoriteTeamsContext } from "contexts/FavoriteTeamsContext";
import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { normalizeGames } from "utils/games/games";
import {
  buildHomeGameSections,
  getHomeRequestLeagues,
} from "utils/games/homeGames";

import { useBaseballGames } from "./BaseballHooks/useBaseballGames";
import { useBasketballGames } from "./BasketballHooks/useBasketballGames";
import { useFootballGames } from "./FootballHooks/useFootballGames";
import { useHockeyGames } from "./HockeyHooks/useHockeyGames";
import { useMMAEvents } from "./MMAHooks/useMMAEvents";
import { useRacingEvents } from "./RacingHooks/useRacingEvents";
import { useSoccerGames } from "./SoccerHooks/useSoccerGames";
import { useTennisMatches } from "./TennisHooks/useTennisMatches";
import { useVolleyballGames } from "./VolleyballHooks/useVolleyball";
import { useForYouFeed } from "./useForYouFeed";
import { useGeneralHomeScores } from "./useGeneralHomeScores";

dayjs.extend(utc);
dayjs.extend(timezone);

const getStartOfToday = () => dayjs().startOf("day").toDate();

export function useHomeData(selectedTab: "scores" | "for you") {
  const {
    favorites,
    favoriteSports,
    favoriteSportsError,
    favoriteSportsReady,
    ready: favoriteTeamsReady,
    userId,
    refreshFavorites,
    loadFavoriteSports,
  } = useFavoriteTeamsContext();
  const [refreshMode, setRefreshMode] = useState<"pull" | "retry" | null>(null);
  const refreshInFlightRef = useRef(false);
  const dateRefreshRef = useRef<{
    userId: number | null;
    started: boolean;
    resolve: () => void;
  } | null>(null);
  const [refreshSnapshot, setRefreshSnapshot] = useState<{
    userId: number | null;
    leagueKey: string;
    sections: HomeGameSection[];
    loading: boolean;
    error: boolean;
  } | null>(null);
  const [selectedDate, setSelectedDate] = useState(getStartOfToday);
  const favoriteOrderReady =
    favoriteTeamsReady &&
    (userId === null || favoriteSportsReady || favoriteSportsError !== null);
  const requiredLeagues = getHomeRequestLeagues({
    selectedTab,
    favoriteTeams: favorites,
    favoriteSports,
    favoriteTeamsReady,
    favoriteSportsReady,
    favoriteSportsError,
    userId,
  });
  const requiredLeagueKey = [...requiredLeagues].join(",");
  const requestOptions = (league: HomeLeagueId) => ({
    enabled: requiredLeagues.has(league),
    scopeKey: String(userId),
  });
  const isGeneralHome =
    favoriteOrderReady && favorites.length === 0 && favoriteSports.length === 0;
  const generalScores = useGeneralHomeScores(
    selectedTab === "scores" && isGeneralHome,
    String(userId),
  );
  const shouldResetDate = favoriteOrderReady && !isGeneralHome;
  const [previousShouldResetDate, setPreviousShouldResetDate] =
    useState(shouldResetDate);

  // Reset before committing children when loaded preferences switch the home
  // feed to personalized scores, so game hooks receive the updated date.
  if (previousShouldResetDate !== shouldResetDate) {
    setPreviousShouldResetDate(shouldResetDate);
    if (
      shouldResetDate &&
      !dayjs(selectedDate).isSame(getStartOfToday(), "day")
    ) {
      setSelectedDate(getStartOfToday());
    }
  }

  const forYouFeed = useForYouFeed(
    selectedTab === "for you" &&
      favoriteTeamsReady &&
      (favoriteSportsReady || favoriteSportsError !== null || userId === null),
    userId,
    JSON.stringify([favorites, favoriteSports]),
  );

  const nba = useBasketballGames(
    selectedDate,
    "nba",
    undefined,
    requestOptions("nba"),
  );

  const gleague = useBasketballGames(
    selectedDate,
    "gleague",
    undefined,
    requestOptions("gleague"),
  );

  const mlb = useBaseballGames(
    selectedDate,
    "mlb",
    undefined,
    requestOptions("mlb"),
  );

  const cb = useBaseballGames(
    selectedDate,
    "cb",
    undefined,
    requestOptions("cb"),
  );

  const sb = useBaseballGames(
    selectedDate,
    "sb",
    undefined,
    requestOptions("sb"),
  );

  const nhl = useHockeyGames(
    selectedDate,
    "nhl",
    undefined,
    requestOptions("nhl"),
  );

  const mch = useHockeyGames(
    selectedDate,
    "mch",
    undefined,
    requestOptions("mch"),
  );

  const wch = useHockeyGames(
    selectedDate,
    "wch",
    undefined,
    requestOptions("wch"),
  );

  const cfb = useFootballGames({
    date: selectedDate,
    league: "cfb",
    ...requestOptions("cfb"),
  });

  const nfl = useFootballGames({
    date: selectedDate,
    league: "nfl",
    ...requestOptions("nfl"),
  });

  const ufl = useFootballGames({
    date: selectedDate,
    league: "ufl",
    ...requestOptions("ufl"),
  });

  const mcbb = useBasketballGames(
    selectedDate,
    "mcbb",
    50, // All Division I teams
    requestOptions("mcbb"),
  );
  const wcbb = useBasketballGames(
    selectedDate,
    "wcbb",
    50, // All Division I teams
    requestOptions("wcbb"),
  );

  const wnba = useBasketballGames(
    selectedDate,
    "wnba",
    undefined,
    requestOptions("wnba"),
  );

  const ufc = useMMAEvents({
    date: selectedDate,
    league: "ufc",
    ...requestOptions("ufc"),
  });

  const atp = useTennisMatches(
    selectedDate,
    "atp",
    undefined,
    requestOptions("atp"),
  );

  const wta = useTennisMatches(
    selectedDate,
    "wta",
    undefined,
    requestOptions("wta"),
  );

  const mls = useSoccerGames(
    selectedDate,
    "mls",
    undefined,
    requestOptions("mls"),
  );

  const leaguescup = useSoccerGames(
    selectedDate,
    "leaguescup",
    undefined,
    requestOptions("leaguescup"),
  );

  const fifa = useSoccerGames(
    selectedDate,
    "fifa",
    undefined,
    requestOptions("fifa"),
  );

  const fifaw = useSoccerGames(
    selectedDate,
    "fifaw",
    undefined,
    requestOptions("fifaw"),
  );

  const epl = useSoccerGames(
    selectedDate,
    "epl",
    undefined,
    requestOptions("epl"),
  );

  const champions = useSoccerGames(
    selectedDate,
    "champions",
    undefined,
    requestOptions("champions"),
  );

  const europa = useSoccerGames(
    selectedDate,
    "europa",
    undefined,
    requestOptions("europa"),
  );

  const bundesliga = useSoccerGames(
    selectedDate,
    "bundesliga",
    undefined,
    requestOptions("bundesliga"),
  );

  const laliga = useSoccerGames(
    selectedDate,
    "laliga",
    undefined,
    requestOptions("laliga"),
  );

  const ligue1 = useSoccerGames(
    selectedDate,
    "ligue1",
    undefined,
    requestOptions("ligue1"),
  );

  const ligue2 = useSoccerGames(
    selectedDate,
    "ligue2",
    undefined,
    requestOptions("ligue2"),
  );

  const msoc = useSoccerGames(
    selectedDate,
    "msoc",
    undefined,
    requestOptions("msoc"),
  );

  const wsoc = useSoccerGames(
    selectedDate,
    "wsoc",
    undefined,
    requestOptions("wsoc"),
  );

  const mcvb = useVolleyballGames(
    selectedDate,
    "mcvb",
    undefined,
    requestOptions("mcvb"),
  );
  const wcvb = useVolleyballGames(
    selectedDate,
    "wcvb",
    undefined,
    requestOptions("wcvb"),
  );

  const racingDate = dayjs(selectedDate).format("YYYYMMDD");
  const f1 = useRacingEvents({
    date: racingDate,
    league: "f1",
    ...requestOptions("f1"),
  });
  const nascar = useRacingEvents({
    date: racingDate,
    league: "nascarpremier",
    ...requestOptions("nascarpremier"),
  });

  const normalizedNBA = useMemo(
    () => normalizeGames(nba.games, "nba"),
    [nba.games],
  );
  const normalizedNFL = useMemo(
    () => normalizeGames(nfl.games, "nfl"),
    [nfl.games],
  );
  const normalizedUFL = useMemo(
    () => normalizeGames(ufl.games, "ufl"),
    [ufl.games],
  );
  const normalizedMLB = useMemo(
    () => normalizeGames(mlb.games, "mlb"),
    [mlb.games],
  );
  const normalizedCB = useMemo(
    () => normalizeGames(cb.games, "cb"),
    [cb.games],
  );
  const normalizedSB = useMemo(
    () => normalizeGames(sb.games, "sb"),
    [sb.games],
  );
  const normalizedNHL = useMemo(
    () => normalizeGames(nhl.games, "nhl"),
    [nhl.games],
  );

  const normalizedMCH = useMemo(
    () => normalizeGames(mch.games, "mch"),
    [mch.games],
  );

  const normalizedWCH = useMemo(
    () => normalizeGames(wch.games, "wch"),
    [wch.games],
  );
  const normalizedCFB = useMemo(
    () => normalizeGames(cfb.games, "cfb"),
    [cfb.games],
  );
  const normalizedMensMCBB = useMemo(
    () => normalizeGames(mcbb.games, "mcbb"),
    [mcbb.games],
  );
  const normalizedWomensMCBB = useMemo(
    () => normalizeGames(wcbb.games, "wcbb"),
    [wcbb.games],
  );
  const normalizedWNBA = useMemo(
    () => normalizeGames(wnba.games, "wnba"),
    [wnba.games],
  );
  const normalizedMLS = useMemo(
    () => normalizeGames(mls.games, "mls"),
    [mls.games],
  );
  const normalizedLeaguesCup = useMemo(
    () => normalizeGames(leaguescup.games, "leaguescup"),
    [leaguescup.games],
  );
  const normalizedFIFA = useMemo(
    () => normalizeGames(fifa.games, "fifa"),
    [fifa.games],
  );
  const normalizedEuropa = useMemo(
    () => normalizeGames(europa.games, "europa"),
    [europa.games],
  );
  const normalizedChampions = useMemo(
    () => normalizeGames(champions.games, "champions"),
    [champions.games],
  );
  const normalizedEPL = useMemo(
    () => normalizeGames(epl.games, "epl"),
    [epl.games],
  );
  const normalizedBundesliga = useMemo(
    () => normalizeGames(bundesliga.games, "bundesliga"),
    [bundesliga.games],
  );
  const normalizedLaliga = useMemo(
    () => normalizeGames(laliga.games, "laliga"),
    [laliga.games],
  );
  const normalizedLigue1 = useMemo(
    () => normalizeGames(ligue1.games, "ligue1"),
    [ligue1.games],
  );
  const normalizedLigue2 = useMemo(
    () => normalizeGames(ligue2.games, "ligue2"),
    [ligue2.games],
  );
  const normalizedMensSoccer = useMemo(
    () => normalizeGames(msoc.games, "msoc"),
    [msoc.games],
  );
  const normalizedWomensSoccer = useMemo(
    () => normalizeGames(wsoc.games, "wsoc"),
    [wsoc.games],
  );
  const normalizedMMA = useMemo(
    () => normalizeGames(ufc.games, "ufc"),
    [ufc.games],
  );

  const safeFilterByDate = useCallback(
    <Game extends LeagueGame>(
      games: readonly Game[],
      alreadyDateScoped = false,
    ): Game[] => {
      const filtered = filterByDate(games, selectedDate);

      if (alreadyDateScoped && games.length > 0 && filtered.length === 0) {
        return [...games];
      }

      return filtered;
    },
    [selectedDate],
  );

  const filteredNBA = useMemo(
    () => safeFilterByDate(normalizedNBA, true),
    [normalizedNBA, safeFilterByDate],
  );
  const filteredNFL = useMemo(
    () => safeFilterByDate(normalizedNFL, true),
    [normalizedNFL, safeFilterByDate],
  );
  const filteredUFL = useMemo(
    () => safeFilterByDate(normalizedUFL, true),
    [normalizedUFL, safeFilterByDate],
  );
  const filteredMLB = useMemo(
    () => safeFilterByDate(normalizedMLB, true),
    [normalizedMLB, safeFilterByDate],
  );
  const filteredCB = useMemo(
    () => safeFilterByDate(normalizedCB, true),
    [normalizedCB, safeFilterByDate],
  );
  const filteredSB = useMemo(
    () => safeFilterByDate(normalizedSB, true),
    [normalizedSB, safeFilterByDate],
  );
  const filteredNHL = useMemo(
    () => safeFilterByDate(normalizedNHL, true),
    [normalizedNHL, safeFilterByDate],
  );

  const filteredMCH = useMemo(
    () => safeFilterByDate(normalizedMCH, true),
    [normalizedMCH, safeFilterByDate],
  );

  const filteredWCH = useMemo(
    () => safeFilterByDate(normalizedWCH, true),
    [normalizedWCH, safeFilterByDate],
  );
  const filteredCFB = useMemo(
    () => safeFilterByDate(normalizedCFB, true),
    [normalizedCFB, safeFilterByDate],
  );
  const filteredMensMCBB = useMemo(
    () => safeFilterByDate(normalizedMensMCBB),
    [normalizedMensMCBB, safeFilterByDate],
  );
  const filteredWomensMCBB = useMemo(
    () => safeFilterByDate(normalizedWomensMCBB),
    [normalizedWomensMCBB, safeFilterByDate],
  );
  const filteredWNBA = useMemo(
    () => safeFilterByDate(normalizedWNBA),
    [normalizedWNBA, safeFilterByDate],
  );
  const filteredMLS = useMemo(
    () => safeFilterByDate(normalizedMLS),
    [normalizedMLS, safeFilterByDate],
  );
  const filteredLeaguesCup = useMemo(
    () => safeFilterByDate(normalizedLeaguesCup),
    [normalizedLeaguesCup, safeFilterByDate],
  );
  const filteredFIFA = useMemo(
    () => safeFilterByDate(normalizedFIFA),
    [normalizedFIFA, safeFilterByDate],
  );
  const filteredEPL = useMemo(
    () => safeFilterByDate(normalizedEPL),
    [normalizedEPL, safeFilterByDate],
  );
  const filteredChampions = useMemo(
    () => safeFilterByDate(normalizedChampions),
    [normalizedChampions, safeFilterByDate],
  );
  const filteredEuropa = useMemo(
    () => safeFilterByDate(normalizedEuropa),
    [normalizedEuropa, safeFilterByDate],
  );
  const filteredBundesliga = useMemo(
    () => safeFilterByDate(normalizedBundesliga),
    [normalizedBundesliga, safeFilterByDate],
  );
  const filteredLaliga = useMemo(
    () => safeFilterByDate(normalizedLaliga),
    [normalizedLaliga, safeFilterByDate],
  );
  const filteredLigue1 = useMemo(
    () => safeFilterByDate(normalizedLigue1),
    [normalizedLigue1, safeFilterByDate],
  );
  const filteredLigue2 = useMemo(
    () => safeFilterByDate(normalizedLigue2),
    [normalizedLigue2, safeFilterByDate],
  );
  const filteredMensSoccer = useMemo(
    () => safeFilterByDate(normalizedMensSoccer),
    [normalizedMensSoccer, safeFilterByDate],
  );
  const filteredWomensSoccer = useMemo(
    () => safeFilterByDate(normalizedWomensSoccer),
    [normalizedWomensSoccer, safeFilterByDate],
  );
  const filteredMMA = useMemo(
    () => safeFilterByDate(normalizedMMA, true),
    [normalizedMMA, safeFilterByDate],
  );
  const filteredGLeague = useMemo(
    () => safeFilterByDate(normalizeGames(gleague.games, "gleague"), true),
    [gleague.games, safeFilterByDate],
  );
  const filteredFIFAW = useMemo(
    () => safeFilterByDate(normalizeGames(fifaw.games, "fifaw")),
    [fifaw.games, safeFilterByDate],
  );
  // A racing scoreboard can include sessions from the entire race weekend.
  const filteredF1 = useMemo(
    () => safeFilterByDate(f1.games),
    [f1.games, safeFilterByDate],
  );
  const filteredNASCAR = useMemo(
    () => safeFilterByDate(nascar.games),
    [nascar.games, safeFilterByDate],
  );

  const homeLeagueSources = useMemo<HomeLeagueSource[]>(() => {
    const gamesByLeague: Record<HomeLeagueId, readonly LeagueGame[]> = {
      mcvb: mcvb.games,
      wcvb: wcvb.games,
      nba: filteredNBA,
      gleague: filteredGLeague,
      nfl: filteredNFL,
      ufl: filteredUFL,
      mlb: filteredMLB,
      cb: filteredCB,
      sb: filteredSB,
      nhl: filteredNHL,
      mch: filteredMCH,
      wch: filteredWCH,
      cfb: filteredCFB,
      msoc: filteredMensSoccer,
      wsoc: filteredWomensSoccer,
      mls: filteredMLS,
      leaguescup: filteredLeaguesCup,
      fifa: filteredFIFA,
      fifaw: filteredFIFAW,
      europa: filteredEuropa,
      champions: filteredChampions,
      epl: filteredEPL,
      bundesliga: filteredBundesliga,
      laliga: filteredLaliga,
      ligue1: filteredLigue1,
      ligue2: filteredLigue2,
      mcbb: filteredMensMCBB,
      wcbb: filteredWomensMCBB,
      wnba: filteredWNBA,
      ufc: filteredMMA,
      atp: atp.matches,
      wta: wta.matches,
      f1: filteredF1,
      nascarpremier: filteredNASCAR,
    };

    return HOME_SCORE_LEAGUES.filter((id) =>
      requiredLeagueKey.split(",").includes(id),
    ).map((id) => ({
      id,
      games: gamesByLeague[id],
    }));
  }, [
    requiredLeagueKey,
    mcvb.games,
    wcvb.games,
    filteredNBA,
    filteredGLeague,
    filteredNFL,
    filteredUFL,
    filteredMLB,
    filteredCB,
    filteredSB,
    filteredNHL,
    filteredMCH,
    filteredWCH,
    filteredCFB,
    filteredMensSoccer,
    filteredWomensSoccer,
    filteredMLS,
    filteredLeaguesCup,
    filteredFIFA,
    filteredFIFAW,
    filteredEuropa,
    filteredChampions,
    filteredEPL,
    filteredBundesliga,
    filteredLaliga,
    filteredLigue1,
    filteredLigue2,
    filteredMensMCBB,
    filteredWomensMCBB,
    filteredWNBA,
    filteredMMA,
    atp.matches,
    wta.matches,
    filteredF1,
    filteredNASCAR,
  ]);

  const homeGameSections = useMemo(
    () =>
      isGeneralHome
        ? generalScores.sections
        : buildHomeGameSections({
            sources: homeLeagueSources,
            favoriteTeams: favorites,
            favoriteSports,
            favoriteSportsReady: favoriteOrderReady,
          }),
    [
      favoriteSports,
      favoriteOrderReady,
      favorites,
      generalScores.sections,
      isGeneralHome,
      homeLeagueSources,
    ],
  );

  const scoreRequests = [
    mcvb,
    wcvb,
    nba,
    gleague,
    mlb,
    cb,
    sb,
    nhl,
    mch,
    wch,
    nfl,
    ufl,
    cfb,
    mcbb,
    wcbb,
    wnba,
    msoc,
    wsoc,
    mls,
    leaguescup,
    epl,
    fifa,
    fifaw,
    champions,
    europa,
    bundesliga,
    laliga,
    ligue1,
    ligue2,
    ufc,
    { ...atp, refreshGames: atp.refreshMatches },
    { ...wta, refreshGames: wta.refreshMatches },
    f1,
    nascar,
  ];

  // Wait for the league requests that affect the displayed sections and order.
  const scoresLoading =
    !favoriteOrderReady ||
    (isGeneralHome
      ? generalScores.loading
      : scoreRequests.some(({ loading }) => loading));
  const failedScoreRequests = scoreRequests.filter(({ error }) => !!error);
  const scoresError = isGeneralHome
    ? generalScores.error
    : failedScoreRequests.length > 0;

  const refreshHome = async (mode: "pull" | "retry") => {
    if (refreshInFlightRef.current) return;
    if (mode === "retry" && (selectedTab !== "scores" || !scoresError)) return;

    refreshInFlightRef.current = true;
    if (selectedTab === "scores") {
      setRefreshSnapshot({
        userId,
        leagueKey: requiredLeagueKey,
        sections: homeGameSections,
        loading: scoresLoading,
        error: scoresError,
      });
    }
    setRefreshMode(mode);

    try {
      if (selectedTab === "scores" && isGeneralHome) {
        if (mode === "retry") {
          await generalScores.refresh("retry");
        } else {
          await Promise.allSettled([
            refreshFavorites(),
            loadFavoriteSports(true),
            generalScores.refresh("pull"),
          ]);
        }
        return;
      }

      if (mode === "retry") {
        await Promise.allSettled(
          failedScoreRequests.map(({ refreshGames }) => refreshGames()),
        );
        return;
      }

      const today = getStartOfToday();
      const shouldUpdateSelectedDate = !dayjs(selectedDate).isSame(
        today,
        "day",
      );

      let dateRefresh: Promise<void> | null = null;
      if (
        shouldUpdateSelectedDate &&
        selectedTab === "scores" &&
        requiredLeagues.size > 0
      ) {
        // Changing the date already makes every game hook fetch. Wait for that
        // loading cycle instead of refreshing callbacks bound to the old date.
        dateRefresh = new Promise<void>((resolve) => {
          dateRefreshRef.current = { userId, started: false, resolve };
        });
      }

      if (shouldUpdateSelectedDate) {
        setSelectedDate(today);
      }

      if (selectedTab === "scores") {
        await Promise.allSettled([
          refreshFavorites(),
          loadFavoriteSports(true),
          ...(dateRefresh
            ? [dateRefresh]
            : scoreRequests.map(({ refreshGames }) => refreshGames())),
        ]);
      } else {
        await forYouFeed.refresh();
      }
    } finally {
      refreshInFlightRef.current = false;
      setRefreshMode(null);
      setRefreshSnapshot(null);
    }
  };

  useEffect(() => {
    const pending = dateRefreshRef.current;
    if (!pending) return;

    if (
      pending.userId !== userId ||
      selectedTab !== "scores" ||
      requiredLeagueKey.length === 0
    ) {
      dateRefreshRef.current = null;
      pending.resolve();
    } else if (scoresLoading) {
      pending.started = true;
    } else if (pending.started) {
      dateRefreshRef.current = null;
      pending.resolve();
    }
  }, [scoresLoading, selectedDate, selectedTab, userId, requiredLeagueKey]);

  useEffect(
    () => () => {
      dateRefreshRef.current?.resolve();
      dateRefreshRef.current = null;
    },
    [],
  );

  const scoresSnapshot =
    refreshMode !== null &&
    selectedTab === "scores" &&
    refreshSnapshot?.userId === userId &&
    refreshSnapshot.leagueKey === requiredLeagueKey
      ? refreshSnapshot
      : null;

  return {
    isGeneralHome,
    selectedDate:
      isGeneralHome && generalScores.date
        ? dayjs(generalScores.date).toDate()
        : selectedDate,
    setSelectedDate,
    currentUserId: userId,
    favorites,
    refreshing: refreshMode === "pull",
    handleRefresh: () => refreshHome("pull"),
    retryScores: () => refreshHome("retry"),
    refreshingScores: scoresSnapshot !== null,
    homeGameSections: scoresSnapshot?.sections ?? homeGameSections,
    scoresError: scoresSnapshot?.error ?? scoresError,
    forYouError: forYouFeed.error,
    errorFights: ufc.error,
    forYouLoading: forYouFeed.loading,
    forYouArticles: forYouFeed.articles,
    forYouPosts: forYouFeed.posts,
    forYouPredictions: forYouFeed.predictions,
    favoriteLeagues: forYouFeed.favoriteLeagues,
    loading:
      selectedTab === "scores"
        ? (scoresSnapshot?.loading ?? scoresLoading)
        : forYouFeed.loading,
  };
}
