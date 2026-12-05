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

dayjs.extend(utc);
dayjs.extend(timezone);

const getStartOfToday = () => dayjs().startOf("day").toDate();
const getGeneralSampleSeed = () => Math.floor(Math.random() * 2 ** 32);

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
  const [refreshing, setRefreshing] = useState(false);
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
  } | null>(null);
  const [selectedDate, setSelectedDate] = useState(getStartOfToday);
  const [generalSampleSeed, setGeneralSampleSeed] =
    useState(getGeneralSampleSeed);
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

  const {
    games: nbaGames,
    loading: nbaLoading,
    refreshGames: refreshNBAGames,
  } = useBasketballGames(selectedDate, "nba", undefined, requestOptions("nba"));

  const gleague = useBasketballGames(
    selectedDate,
    "gleague",
    undefined,
    requestOptions("gleague"),
  );

  const {
    games: mlbGames,
    loading: mlbLoading,
    refreshGames: refreshMLBGames,
  } = useBaseballGames(selectedDate, "mlb", undefined, requestOptions("mlb"));

  const {
    games: cbGames,
    loading: cbLoading,
    refreshGames: refreshCBGames,
  } = useBaseballGames(selectedDate, "cb", undefined, requestOptions("cb"));

  const {
    games: sbGames,
    loading: sbLoading,
    refreshGames: refreshSBGames,
  } = useBaseballGames(selectedDate, "sb", undefined, requestOptions("sb"));

  const {
    games: nhlGames,
    loading: nhlLoading,
    refreshGames: refreshNHLGames,
  } = useHockeyGames(selectedDate, "nhl", undefined, requestOptions("nhl"));

  const {
    games: mchGames,
    loading: mchLoading,
    refreshGames: refreshMCHGames,
  } = useHockeyGames(selectedDate, "mch", undefined, requestOptions("mch"));

  const {
    games: wchGames,
    loading: wchLoading,
    refreshGames: refreshWCHGames,
  } = useHockeyGames(selectedDate, "wch", undefined, requestOptions("wch"));

  const {
    games: cfbGames,
    loading: cfbLoading,
    refreshGames: refreshCFBGames,
  } = useFootballGames({
    date: selectedDate,
    league: "cfb",
    ...requestOptions("cfb"),
  });

  const {
    games: nflGames,
    loading: nflLoading,
    refreshGames: refreshNFLGames,
  } = useFootballGames({
    date: selectedDate,
    league: "nfl",
    ...requestOptions("nfl"),
  });

  const {
    games: uflGames,
    loading: uflLoading,
    refreshGames: refreshUFLGames,
  } = useFootballGames({
    date: selectedDate,
    league: "ufl",
    ...requestOptions("ufl"),
  });

  const {
    games: mensBasketballGames,
    loading: mensMCBBLoading,
    refreshGames: refreshMensMCBB,
  } = useBasketballGames(
    selectedDate,
    "mcbb",
    50, // All Division I teams
    requestOptions("mcbb"),
  );
  const {
    games: womensBasketballGames,
    loading: womensMCBBLoading,
    refreshGames: refreshWomensMCBB,
  } = useBasketballGames(
    selectedDate,
    "wcbb",
    50, // All Division I teams
    requestOptions("wcbb"),
  );

  const {
    games: wnbaGames,
    loading: wnbaLoading,
    refreshGames: refreshWNBA,
  } = useBasketballGames(
    selectedDate,
    "wnba",
    undefined,
    requestOptions("wnba"),
  );

  const {
    games: mmaGames,
    loading: mmaLoading,
    error: mmaError,
    refreshGames: refreshMMAGames,
  } = useMMAEvents({
    date: selectedDate,
    league: "ufc",
    ...requestOptions("ufc"),
  });

  const {
    matches: atpMatches,
    loading: atpLoading,
    refreshMatches: refreshATPMatches,
  } = useTennisMatches(selectedDate, "atp", undefined, requestOptions("atp"));

  const {
    matches: wtaMatches,
    loading: wtaLoading,
    refreshMatches: refreshWTAMatches,
  } = useTennisMatches(selectedDate, "wta", undefined, requestOptions("wta"));

  const {
    games: mlsGames,
    loading: mlsLoading,
    refreshGames: refreshMLSGames,
  } = useSoccerGames(selectedDate, "mls", undefined, requestOptions("mls"));

  const {
    games: leaguesCupGames,
    loading: leaguesCupLoading,
    refreshGames: refreshLeaguesCupGames,
  } = useSoccerGames(
    selectedDate,
    "leaguescup",
    undefined,
    requestOptions("leaguescup"),
  );

  const {
    games: fifaGames,
    loading: fifaLoading,
    refreshGames: refreshFIFAGames,
  } = useSoccerGames(selectedDate, "fifa", undefined, requestOptions("fifa"));

  const fifaw = useSoccerGames(
    selectedDate,
    "fifaw",
    undefined,
    requestOptions("fifaw"),
  );

  const {
    games: eplGames,
    loading: eplLoading,
    refreshGames: refreshEPLGames,
  } = useSoccerGames(selectedDate, "epl", undefined, requestOptions("epl"));

  const {
    games: championsGames,
    loading: championsLoading,
    refreshGames: refreshChampionsGames,
  } = useSoccerGames(
    selectedDate,
    "champions",
    undefined,
    requestOptions("champions"),
  );

  const {
    games: europaGames,
    loading: europaLoading,
    refreshGames: refreshEuropaGames,
  } = useSoccerGames(
    selectedDate,
    "europa",
    undefined,
    requestOptions("europa"),
  );

  const {
    games: bundesligaGames,
    loading: bundesligaLoading,
    refreshGames: refreshBundesligaGames,
  } = useSoccerGames(
    selectedDate,
    "bundesliga",
    undefined,
    requestOptions("bundesliga"),
  );

  const {
    games: laligaGames,
    loading: laligaLoading,
    refreshGames: refreshLaligaGames,
  } = useSoccerGames(
    selectedDate,
    "laliga",
    undefined,
    requestOptions("laliga"),
  );

  const {
    games: ligue1Games,
    loading: ligue1Loading,
    refreshGames: refreshLigue1Games,
  } = useSoccerGames(
    selectedDate,
    "ligue1",
    undefined,
    requestOptions("ligue1"),
  );

  const {
    games: ligue2Games,
    loading: ligue2Loading,
    refreshGames: refreshLigue2Games,
  } = useSoccerGames(
    selectedDate,
    "ligue2",
    undefined,
    requestOptions("ligue2"),
  );

  const {
    games: msocGames,
    loading: msocLoading,
    refreshGames: refreshMensSoccerGames,
  } = useSoccerGames(selectedDate, "msoc", undefined, requestOptions("msoc"));

  const {
    games: wsocGames,
    loading: wsocLoading,
    refreshGames: refreshWomensSoccerGames,
  } = useSoccerGames(selectedDate, "wsoc", undefined, requestOptions("wsoc"));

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
    () => normalizeGames(nbaGames, "nba"),
    [nbaGames],
  );
  const normalizedNFL = useMemo(
    () => normalizeGames(nflGames, "nfl"),
    [nflGames],
  );
  const normalizedUFL = useMemo(
    () => normalizeGames(uflGames, "ufl"),
    [uflGames],
  );
  const normalizedMLB = useMemo(
    () => normalizeGames(mlbGames, "mlb"),
    [mlbGames],
  );
  const normalizedCB = useMemo(() => normalizeGames(cbGames, "cb"), [cbGames]);
  const normalizedSB = useMemo(() => normalizeGames(sbGames, "sb"), [sbGames]);
  const normalizedNHL = useMemo(
    () => normalizeGames(nhlGames, "nhl"),
    [nhlGames],
  );

  const normalizedMCH = useMemo(
    () => normalizeGames(mchGames, "mch"),
    [mchGames],
  );

  const normalizedWCH = useMemo(
    () => normalizeGames(wchGames, "wch"),
    [wchGames],
  );
  const normalizedCFB = useMemo(
    () => normalizeGames(cfbGames, "cfb"),
    [cfbGames],
  );
  const normalizedMensMCBB = useMemo(
    () => normalizeGames(mensBasketballGames, "mcbb"),
    [mensBasketballGames],
  );
  const normalizedWomensMCBB = useMemo(
    () => normalizeGames(womensBasketballGames, "wcbb"),
    [womensBasketballGames],
  );
  const normalizedWNBA = useMemo(
    () => normalizeGames(wnbaGames, "wnba"),
    [wnbaGames],
  );
  const normalizedMLS = useMemo(
    () => normalizeGames(mlsGames, "mls"),
    [mlsGames],
  );
  const normalizedLeaguesCup = useMemo(
    () => normalizeGames(leaguesCupGames, "leaguescup"),
    [leaguesCupGames],
  );
  const normalizedFIFA = useMemo(
    () => normalizeGames(fifaGames, "fifa"),
    [fifaGames],
  );
  const normalizedEuropa = useMemo(
    () => normalizeGames(europaGames, "europa"),
    [europaGames],
  );
  const normalizedChampions = useMemo(
    () => normalizeGames(championsGames, "champions"),
    [championsGames],
  );
  const normalizedEPL = useMemo(
    () => normalizeGames(eplGames, "epl"),
    [eplGames],
  );
  const normalizedBundesliga = useMemo(
    () => normalizeGames(bundesligaGames, "bundesliga"),
    [bundesligaGames],
  );
  const normalizedLaliga = useMemo(
    () => normalizeGames(laligaGames, "laliga"),
    [laligaGames],
  );
  const normalizedLigue1 = useMemo(
    () => normalizeGames(ligue1Games, "ligue1"),
    [ligue1Games],
  );
  const normalizedLigue2 = useMemo(
    () => normalizeGames(ligue2Games, "ligue2"),
    [ligue2Games],
  );
  const normalizedMensSoccer = useMemo(
    () => normalizeGames(msocGames, "msoc"),
    [msocGames],
  );
  const normalizedWomensSoccer = useMemo(
    () => normalizeGames(wsocGames, "wsoc"),
    [wsocGames],
  );
  const normalizedMMA = useMemo(
    () => normalizeGames(mmaGames, "ufc"),
    [mmaGames],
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
      atp: atpMatches,
      wta: wtaMatches,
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
    atpMatches,
    wtaMatches,
    filteredF1,
    filteredNASCAR,
  ]);

  const homeGameSections = useMemo(
    () =>
      buildHomeGameSections({
        sources: homeLeagueSources,
        favoriteTeams: favorites,
        favoriteSports,
        favoriteSportsReady: favoriteOrderReady,
        generalSampleSeed,
      }),
    [
      favoriteSports,
      favoriteOrderReady,
      favorites,
      generalSampleSeed,
      homeLeagueSources,
    ],
  );

  const handleRefresh = async () => {
    if (refreshInFlightRef.current) return;
    refreshInFlightRef.current = true;
    if (selectedTab === "scores") {
      setRefreshSnapshot({
        userId,
        leagueKey: requiredLeagueKey,
        sections: homeGameSections,
        loading: scoresLoading,
      });
    }
    setRefreshing(true);

    try {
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
        setGeneralSampleSeed(getGeneralSampleSeed());
        await Promise.allSettled([
          refreshFavorites(),
          loadFavoriteSports(true),
          ...(dateRefresh
            ? [dateRefresh]
            : [
                mcvb.refreshGames(),
                wcvb.refreshGames(),
                refreshNBAGames(),
                gleague.refreshGames(),
                refreshMLBGames(),
                refreshCBGames(),
                refreshSBGames(),
                refreshNHLGames(),
                refreshMCHGames(),
                refreshWCHGames(),
                refreshNFLGames(),
                refreshUFLGames(),
                refreshCFBGames(),
                refreshMensMCBB(),
                refreshWomensMCBB(),
                refreshWNBA(),
                refreshMensSoccerGames(),
                refreshWomensSoccerGames(),
                refreshMLSGames(),
                refreshLeaguesCupGames(),
                refreshEPLGames(),
                refreshFIFAGames(),
                fifaw.refreshGames(),
                refreshChampionsGames(),
                refreshEuropaGames(),
                refreshBundesligaGames(),
                refreshLaligaGames(),
                refreshLigue1Games(),
                refreshLigue2Games(),
                refreshMMAGames(),
                refreshATPMatches(),
                refreshWTAMatches(),
                f1.refreshGames(),
                nascar.refreshGames(),
              ]),
        ]);
      } else {
        await forYouFeed.refresh();
      }
    } finally {
      refreshInFlightRef.current = false;
      setRefreshing(false);
      setRefreshSnapshot(null);
    }
  };

  // Keep the list behind its loading state until every source that affects its
  // contents and personalized order has settled. Otherwise the first completed
  // request renders a partial list that visibly moves as later requests finish.
  const scoresLoading =
    !favoriteOrderReady ||
    mcvb.loading ||
    wcvb.loading ||
    nbaLoading ||
    gleague.loading ||
    mlbLoading ||
    cbLoading ||
    sbLoading ||
    nhlLoading ||
    mchLoading ||
    wchLoading ||
    nflLoading ||
    uflLoading ||
    cfbLoading ||
    mensMCBBLoading ||
    womensMCBBLoading ||
    wnbaLoading ||
    msocLoading ||
    wsocLoading ||
    mlsLoading ||
    leaguesCupLoading ||
    fifaLoading ||
    fifaw.loading ||
    eplLoading ||
    europaLoading ||
    bundesligaLoading ||
    laligaLoading ||
    ligue1Loading ||
    ligue2Loading ||
    championsLoading ||
    mmaLoading ||
    atpLoading ||
    wtaLoading ||
    f1.loading ||
    nascar.loading;

  const searchingUpcoming =
    isGeneralHome &&
    !refreshing &&
    !scoresLoading &&
    homeGameSections.length === 0 &&
    dayjs(selectedDate).diff(dayjs(getStartOfToday()), "day") < 7;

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

  useEffect(() => {
    if (selectedTab !== "scores" || !searchingUpcoming) return;
    const timer = setTimeout(
      () => setSelectedDate((date) => dayjs(date).add(1, "day").toDate()),
      250,
    );
    return () => clearTimeout(timer);
  }, [selectedTab, searchingUpcoming, selectedDate]);

  return {
    isGeneralHome,
    selectedDate,
    setSelectedDate,
    currentUserId: userId,
    favorites,
    refreshing,
    handleRefresh,
    homeGameSections:
      refreshing &&
      selectedTab === "scores" &&
      refreshSnapshot?.userId === userId &&
      refreshSnapshot.leagueKey === requiredLeagueKey
        ? refreshSnapshot.sections
        : homeGameSections,
    forYouError: forYouFeed.error,
    errorFights: mmaError,
    forYouLoading: forYouFeed.loading,
    forYouArticles: forYouFeed.articles,
    forYouPosts: forYouFeed.posts,
    forYouPredictions: forYouFeed.predictions,
    favoriteLeagues: forYouFeed.favoriteLeagues,
    loading:
      selectedTab === "scores"
        ? refreshing &&
          selectedTab === "scores" &&
          refreshSnapshot?.userId === userId &&
          refreshSnapshot.leagueKey === requiredLeagueKey
          ? refreshSnapshot.loading
          : scoresLoading || searchingUpcoming
        : forYouFeed.loading,
  };
}
