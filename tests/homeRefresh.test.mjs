import assert from "node:assert/strict";
import test from "node:test";
import { CanceledError, isCancel } from "axios";
import dayjs from "dayjs";
import {
  sportsHookHarness,
  deferred,
  flush,
} from "./helpers/sportsHookHarness.mjs";

function harness(options) {
  const h = sportsHookHarness(options);
  h.modules["hooks/useScreenActivity"] = {
    useScreenActivity: () => ({ active: true, activeRef: { current: true } }),
  };
  return h;
}

function homeHarness(tab = "scores") {
  const h = harness(),
    requests = [];
  const request = (kind) => {
    const pending = deferred();
    requests.push({ kind, ...pending });
    return pending.promise;
  };
  h.modules["contexts/FavoriteTeamsContext"] = {
    useFavoriteTeamsContext: () => ({
      favorites: [],
      favoriteSports: h.modules["constants/leagues"].BROWSEABLE_LEAGUES,
      favoriteSportsReady: true,
      favoriteSportsError: null,
      ready: true,
      userId: 1,
      refreshFavorites: () => request("teams"),
      loadFavoriteSports: (force) => {
        assert.equal(force, true);
        return request("sports");
      },
    }),
  };
  h.modules["./useForYouFeed"] = {
    useForYouFeed: () => ({ loading: false, refresh: () => request("feed") }),
  };
  h.modules["./useGeneralHomeScores"] = {
    useGeneralHomeScores: () => ({ sections: [], loading: false }),
  };
  h.modules["constants/leagues"] = h.load("constants/leagues.ts");
  h.modules["@/utils/common/dateUtils"] = { filterByDate: (games) => games };
  h.modules["utils/games/games"] = { normalizeGames: (games) => games };
  h.modules["utils/games/homeGames"] = {
    ...h.load("utils/games/homeGames.ts"),
    buildHomeGameSections: ({ sources }) =>
      sources.map(({ id, games }) => ({ id, data: games })),
  };
  function gameHook(date, league) {
    const [loading, setLoading] = h.react.useState(false);
    const initialDate = h.react.useRef(date);
    h.react.useEffect(() => {
      if (initialDate.current === date) return;
      initialDate.current = date;
      // Match game hooks' deferred automatic date fetch.
      void Promise.resolve().then(() => {
        setLoading(true);
        void request(`date:${league}`).finally(() => setLoading(false));
      });
    }, [date]);
    const games = h.react.useMemo(
      () => [{ id: `${league}:${dayjs(date).format("YYYYMMDD")}` }],
      [date, league],
    );
    return {
      games,
      matches: games,
      loading,
      refreshGames: () => request(league),
      refreshMatches: () => request(league),
    };
  }
  for (const sport of ["Basketball", "Baseball", "Hockey", "Soccer"]) {
    h.modules[`./${sport}Hooks/use${sport}Games`] = {
      [`use${sport}Games`]: gameHook,
    };
  }
  h.modules["./FootballHooks/useFootballGames"] = {
    useFootballGames: ({ date, league }) => gameHook(date, league),
  };
  h.modules["./MMAHooks/useMMAEvents"] = {
    useMMAEvents: ({ date, league }) => gameHook(date, league),
  };
  h.modules["./RacingHooks/useRacingEvents"] = {
    useRacingEvents: ({ date, league }) => gameHook(date, league),
  };
  h.modules["./TennisHooks/useTennisMatches"] = { useTennisMatches: gameHook };
  h.modules["./VolleyballHooks/useVolleyball"] = {
    useVolleyballGames: gameHook,
  };
  h.start(h.load("hooks/useHomeData.ts").useHomeData, [tab]);
  return Object.assign(h, { requests });
}

test("home sources retain games for every browseable league using canonical IDs", () => {
  const h = homeHarness();
  try {
    const { BROWSEABLE_LEAGUES, LEAGUE_CONFIG } =
      h.modules["constants/leagues"];
    for (const [key, config] of Object.entries(LEAGUE_CONFIG)) {
      assert.equal(config.id, key);
    }
    for (const league of BROWSEABLE_LEAGUES) {
      const section = h.state.homeGameSections.find(({ id }) => id === league);
      assert.ok(section, `${league} must be included in home sources`);
      assert.equal(section.data.length, 1);
      assert.ok(section.data[0].id.startsWith(`${league}:`));
    }
    assert.ok(
      h.state.homeGameSections.every(({ data }) => Array.isArray(data)),
    );
  } finally {
    h.stop();
  }
});

test("Scores refresh starts favorites and all leagues together, keeps content, and waits for the last request", async () => {
  const h = homeHarness();
  const requestCount =
    h.modules["constants/leagues"].BROWSEABLE_LEAGUES.length + 2;
  try {
    const sections = h.state.homeGameSections;
    const pending = h.state.handleRefresh();
    await flush();
    assert.equal(h.requests.length, requestCount);
    assert.equal(
      new Set(h.requests.map(({ kind }) => kind)).size,
      requestCount,
    );
    assert.equal(h.state.refreshing, true);
    assert.equal(h.state.loading, false);
    assert.equal(h.state.homeGameSections, sections);
    await h.state.handleRefresh();
    assert.equal(h.requests.length, requestCount);
    h.requests.slice(1).forEach((r) => r.resolve());
    await flush();
    assert.equal(h.state.refreshing, true, "favorite teams are still pending");
    h.requests[0].reject(new Error("offline"));
    await pending;
    await flush();
    assert.equal(h.state.refreshing, false);
    assert.equal(h.state.loading, false);
  } finally {
    h.stop();
  }
});

test("a date reset uses automatic date requests and waits for all of them", async () => {
  const h = homeHarness();
  const leagueCount = h.modules["constants/leagues"].BROWSEABLE_LEAGUES.length;
  try {
    h.state.setSelectedDate(dayjs().subtract(1, "day").startOf("day").toDate());
    await flush();
    h.requests.forEach((r) => r.resolve());
    await flush();
    h.requests.length = 0;
    const sections = h.state.homeGameSections;
    const pending = h.state.handleRefresh();
    await flush();
    assert.equal(h.requests.length, leagueCount + 2);
    assert.equal(
      h.requests.filter(({ kind }) => kind.startsWith("date:")).length,
      leagueCount,
    );
    assert.equal(h.state.homeGameSections, sections);
    assert.equal(h.state.loading, false);
    h.requests.slice(0, -1).forEach((r) => r.resolve());
    await flush();
    assert.equal(h.state.refreshing, true);
    h.requests.at(-1).resolve();
    await pending;
    await flush();
    assert.equal(h.state.refreshing, false);
    assert.equal(dayjs(h.state.selectedDate).isSame(dayjs(), "day"), true);
  } finally {
    h.stop();
  }
});

test("For You refresh remains scoped to its feed", async () => {
  const h = homeHarness("for you");
  try {
    const pending = h.state.handleRefresh();
    assert.deepEqual(
      h.requests.map(({ kind }) => kind),
      ["feed"],
    );
    h.requests[0].resolve();
    await pending;
    await flush();
    assert.equal(h.state.refreshing, false);
  } finally {
    h.stop();
  }
});

function favoritesHarness() {
  const warnings = [];
  const h = harness({
      globals: {
        console: { error() {}, warn: (...args) => warnings.push(args) },
      },
    }),
    requests = [],
    reads = [],
    writes = [];
  const directoryRequests = [];
  const activeTeam = { isActive: true, isNational: false, isAllStar: false };
  const request = (kind) => {
    const pending = deferred();
    requests.push({ kind, ...pending });
    return pending.promise;
  };
  h.modules["services/usersApi"] = {
    getFavoriteTeams: () => request("teams"),
    getFavoriteSports: () => request("sports"),
  };
  h.modules.axios = { isCancel };
  h.modules["@react-native-async-storage/async-storage"] = {
    getItem: async (key) => {
      reads.push(key);
      return key === "userId" ? "1" : JSON.stringify(["nba:cached"]);
    },
    setItem: async (key, value) => {
      writes.push({ key, value });
    },
    removeItem: async () => {},
  };
  h.modules["hooks/useScopedRouter"] = { useScopedRouter: () => ({}) };
  h.modules["contexts/NotificationContext"] = { useNotifications: () => ({}) };
  h.modules["utils/apiClient"] = {
    subscribeAuthSession: () => () => {},
    apiClient: {
      get: async (path, { params }) => {
        directoryRequests.push([path, params.page]);
        if (path === "/api/teams/nhl" && params.page === 2) {
          return {
            data: {
              teams: [{ ...activeTeam, id: 3, name: "Another hockey team" }],
              pagination: { totalPages: 2 },
            },
          };
        }
        return {
          data: {
            pagination:
              path === "/api/teams/nhl" ? { totalPages: 2 } : undefined,
            teams:
              path === "/api/teams/nhl"
                ? [
                    { ...activeTeam, id: 1, name: "Active hockey team" },
                    {
                      ...activeTeam,
                      id: 2,
                      name: "Inactive hockey team",
                      isActive: false,
                    },
                  ]
                : [],
          },
        };
      },
    },
  };
  h.modules["utils/profile/userProfileCache"] = {};
  h.modules["hooks/VolleyballHooks/useVolleyball"] = {
    useVolleyballDirectory: () => ({
      teams: [],
      loading: false,
      error: null,
      refresh: async () => {},
    }),
  };
  h.modules["utils/favorites/favoriteTeamEligibility"] = h.load(
    "utils/favorites/favoriteTeamEligibility.ts",
  );
  h.modules["utils/favorites/favoriteSports"] = {};
  h.modules["types/favorites"] = { normalizeFavoriteTeamKeys: (keys) => keys };
  h.modules["react-native"] = { Animated: { Value: class {} } };
  h.modules["expo-haptics"] = {};
  for (const [path, name] of [
    ["constants/teamsCB", "cbTeams"],
    ["constants/teamsMCBB", "mcbbTeams"],
    ["@/constants/teamsWCBB", "wcbbTeams"],
    ["constants/teamsCFB", "cfbTeams"],
    ["constants/teamsMLB", "mlbTeams"],
    ["constants/teamsNFL", "nflTeams"],
    ["constants/teamsNHL", "nhlTeams"],
    ["@/constants/teamsSOCC", "soccerTeams"],
    ["constants/teamsSB", "sbTeams"],
    ["constants/teamsWNBA", "wnbaTeams"],
  ])
    h.modules[path] = { [name]: [] };
  h.modules["constants/teams"] = {
    teams: [
      { ...activeTeam, id: 1, league: "nba" },
      { ...activeTeam, id: 2, league: "nba", isActive: false },
    ],
  };
  h.modules["./useFavoriteSports"] = h.load(
    "hooks/UserHooks/useFavoriteSports.ts",
  );
  h.start(h.load("hooks/UserHooks/useFavoriteTeams.ts").useFavoriteTeams);
  return Object.assign(h, {
    requests,
    reads,
    writes,
    warnings,
    directoryRequests,
  });
}

test("favorite teams uses directory and bundled eligibility without a separate status request", async () => {
  const h = favoritesHarness();
  try {
    await flush();
    assert.equal(h.state.directoryLoading, false);
    assert.equal(h.state.directoryError, null);
    assert.deepEqual(h.directoryRequests, [
      ["/api/teams/nhl", 1],
      ["/api/teams/mch", 1],
      ["/api/teams/wch", 1],
      ["/api/teams/nhl", 2],
    ]);
    assert.deepEqual(
      Array.from(h.state.filteredTeams, ({ league, id }) => `${league}:${id}`),
      ["nba:1", "nhl:1", "nhl:3"],
    );
    assert.equal(h.state.allTeams.length, 5);
  } finally {
    h.stop();
  }
});

test("league info reads the team total from the pagination metadata", async () => {
  const h = harness();
  try {
    h.modules["utils/apiClient"] = {
      apiClient: {
        get: async (path, options) => {
          assert.equal(path, "/api/teams/cfb");
          assert.equal(options.params.limit, 1);
          return {
            data: {
              teams: [{ id: 1 }],
              count: 1,
              league: "CFB",
              pagination: { total: 134 },
            },
          };
        },
      },
    };
    h.start(h.load("hooks/useTeams.ts").default, ["cfb"]);
    await flush();
    assert.equal(h.state.teamCount, 134);
    assert.equal(h.state.leagueName, "CFB");
    assert.equal(h.state.error, null);
  } finally {
    h.stop();
  }
});

test("favorite teams treats session cancellations as expected and reports real refresh failures", async () => {
  const h = favoritesHarness();
  try {
    await flush();
    const canceled = new CanceledError("Authentication session changed");
    h.requests.find(({ kind }) => kind === "teams").reject(canceled);
    h.requests.find(({ kind }) => kind === "sports").resolve(["nba"]);
    await flush();
    assert.deepEqual(Array.from(h.state.favorites), ["nba:cached"]);
    assert.equal(h.state.teamFavoritesLoading, false);
    assert.equal(h.state.teamFavoritesError, false);
    assert.equal(h.state.ready, true);
    assert.equal(h.warnings.length, 0);

    const canceledRefresh = h.state.refreshFavorites();
    h.requests.at(-1).reject(canceled);
    await canceledRefresh;
    assert.equal(h.state.teamFavoritesError, false);
    assert.equal(h.warnings.length, 0);

    const failedRefresh = h.state.refreshFavorites();
    const failure = new Error("offline");
    h.requests.at(-1).reject(failure);
    await failedRefresh;
    await flush();
    assert.equal(h.state.teamFavoritesError, true);
    assert.deepEqual(h.warnings, [
      ["Failed to refresh favorite teams:", failure],
    ]);
    assert.deepEqual(Array.from(h.state.favorites), ["nba:cached"]);
    assert.equal(h.writes.length, 0);
  } finally {
    h.stop();
  }
});

test("favorites refresh bypasses same-user hydration and cache without hiding or clearing existing favorites", async () => {
  const h = favoritesHarness();
  try {
    await flush();
    h.requests.find(({ kind }) => kind === "teams").resolve(["nba:server"]);
    h.requests.find(({ kind }) => kind === "sports").resolve(["nba"]);
    await flush();
    assert.deepEqual(h.state.favorites, ["nba:server"]);
    const requestCount = h.requests.length;
    await h.state.loadFavorites();
    assert.equal(
      h.requests.length,
      requestCount,
      "ordinary hydration still skips the loaded user",
    );
    const readCount = h.reads.length;
    const teams = h.state.refreshFavorites();
    const sports = h.state.loadFavoriteSports(true);
    await flush();
    assert.equal(h.requests.length, requestCount + 2);
    assert.equal(
      h.reads.length,
      readCount,
      "refresh goes directly to the backend",
    );
    assert.equal(h.state.isLoading, false);
    assert.equal(h.state.ready, true);
    assert.equal(h.state.favoriteSportsReady, true);
    assert.deepEqual(h.state.favorites, ["nba:server"]);
    h.requests.slice(-2).forEach((r) => r.reject(new Error("offline")));
    await Promise.all([teams, sports]);
    await flush();
    assert.deepEqual(h.state.favorites, ["nba:server"]);
    assert.deepEqual(h.state.favoriteSports, ["nba"]);
    const next = h.state.refreshFavorites();
    h.requests.at(-1).resolve(["mlb:new"]);
    await next;
    await flush();
    assert.equal(h.state.teamFavoritesError, false);
    assert.deepEqual(h.state.favorites, ["mlb:new"]);
    assert.equal(h.writes.at(-1).value, JSON.stringify(["mlb:new"]));
  } finally {
    h.stop();
  }
});

test("a favorite teams refresh cannot restore a signed-out user's favorites", async () => {
  const h = favoritesHarness();
  try {
    await flush();
    h.requests.find(({ kind }) => kind === "teams").resolve(["nba:server"]);
    h.requests.find(({ kind }) => kind === "sports").resolve(["nba"]);
    await flush();
    const pending = h.state.refreshFavorites();
    const lateRequest = h.requests.at(-1);
    h.state.clearFavorites();
    await flush();
    lateRequest.resolve(["mlb:old-account"]);
    await pending;
    await flush();
    assert.equal(h.state.userId, null);
    assert.equal(h.state.favorites.length, 0);
    assert.equal(
      h.writes.some(({ value }) => value.includes("old-account")),
      false,
    );
  } finally {
    h.stop();
  }
});

for (const [sport, hookName, args, response] of [
  [
    "Basketball",
    "useBasketballGames",
    [new Date(), "nba"],
    { games: [{ id: "game" }] },
  ],
  [
    "Baseball",
    "useBaseballGames",
    [new Date(), "mlb"],
    { games: [{ id: "game" }] },
  ],
  [
    "Hockey",
    "useHockeyGames",
    [new Date(), "nhl"],
    { games: [{ id: "game" }] },
  ],
  [
    "Football",
    "useFootballGames",
    [{ date: new Date(), league: "nfl" }],
    { games: [{ id: "game" }] },
  ],
  [
    "Soccer",
    "useSoccerGames",
    [new Date(), "epl"],
    { games: [{ id: "game" }] },
  ],
  [
    "MMA",
    "useMMAEvents",
    [{ date: new Date(), league: "ufc" }],
    { events: [{ id: "game" }] },
  ],
  [
    "Racing",
    "useRacingEvents",
    [{ date: new Date(), league: "f1" }],
    { events: [{ id: "game" }] },
  ],
  [
    "Tennis",
    "useTennisMatches",
    [new Date(), "atp"],
    { matches: [{ id: "game", status: { state: "pre" } }] },
  ],
]) {
  test(`${sport} preserves loaded results after a failed pull-to-refresh`, async () => {
    const h = harness(),
      requests = [];
    h.modules["utils/apiClient"] = {
      apiClient: {
        get: () => {
          const pending = deferred();
          requests.push(pending);
          return pending.promise;
        },
      },
    };
    try {
      h.start(h.load(`hooks/${sport}Hooks/${hookName}.ts`)[hookName], args);
      await flush();
      requests[0].resolve({ data: response });
      await flush();
      const games = h.state.games ?? h.state.matches;
      assert.equal(games.length, 1);
      const pending = (h.state.refreshGames ?? h.state.refreshMatches)();
      await flush();
      assert.equal(h.state.loading, false);
      requests[1].reject(new Error("offline"));
      await pending;
      await flush();
      assert.equal(h.state.games ?? h.state.matches, games);
      assert.ok(h.state.error);
    } finally {
      h.stop();
    }
  });

  test(`${sport} observes kickoff without manual refresh and stops after final`, async () => {
    const h = harness(),
      pending = deferred();
    h.modules["utils/apiClient"] = {
      apiClient: { get: () => pending.promise },
    };
    const field = sport === "Tennis" ? "matches" : "games";
    const responseField =
      sport === "MMA" || sport === "Racing" ? "events" : field;
    const game = (state) => ({ id: "game", status: { state } });
    try {
      h.start(h.load(`hooks/${sport}Hooks/${hookName}.ts`)[hookName], args);
      await flush();
      assert.equal(h.subscription.enabled, false);
      pending.resolve({ data: { [responseField]: [game("pre")] } });
      await flush();
      assert.equal(h.subscription.enabled, true, "must listen before kickoff");
      h.subscription.onUpdate({ [responseField]: [game("in")] });
      await flush();
      assert.equal(h.state[field][0].status.state, "in");
      assert.equal(h.subscription.enabled, true);
      h.subscription.onUpdate({ [responseField]: [game("post")] });
      await flush();
      assert.equal(h.state[field][0].status.state, "post");
      assert.equal(h.subscription.enabled, false);
    } finally {
      h.stop();
    }
  });
}

for (const [sport, league] of [
  ["Basketball", "nba"],
  ["Baseball", "mlb"],
  ["Football", "nfl"],
  ["Hockey", "nhl"],
  ["Soccer", "epl"],
]) {
  test(`${sport} details opened before kickoff receive live scores and final`, async () => {
    const h = harness(),
      pending = deferred();
    h.modules["utils/apiClient"] = {
      apiClient: { get: () => pending.promise },
    };
    const response = (state) => ({
      score: {
        gameId: "401",
        lastUpdated: Date.now(),
        status: { state },
        playerStats: [],
      },
      details: {},
    });
    try {
      const name = `use${sport}GameDetails`;
      h.start(h.load(`hooks/${sport}Hooks/${name}.ts`)[name], [league, "401"]);
      await flush();
      assert.equal(h.subscription.enabled, false);
      pending.resolve({ data: response("pre") });
      await flush();
      assert.equal(h.subscription.enabled, true);
      assert.equal(h.state.isLive, false);
      h.subscription.onUpdate(response("in"));
      await flush();
      assert.equal(h.state.isLive, true);
      assert.equal(h.state.score.status.state, "in");
      h.subscription.onUpdate(response("post"));
      await flush();
      assert.equal(h.state.score.status.state, "post");
      assert.equal(h.state.isLive, false);
      assert.equal(h.subscription.enabled, false);
    } finally {
      h.stop();
    }
  });
}

test("favorite-game widgets keep final scores and continue watching the team's schedule", async () => {
  const h = harness(),
    subscriptions = [];
  const game = (state) => ({
    id: "401",
    status: { state },
    home: {},
    away: {},
  });
  let cache = {
    key: "widgets",
    response: {
      games: [
        {
          sport: "football",
          league: "nfl",
          key: "football:nfl:401",
          gameId: "401",
          favoriteTeamKeys: ["nfl:1"],
          game: game("pre"),
        },
      ],
    },
  };
  h.modules["services/liveSportsSocket"] = {
    subscribeSportsLive(options) {
      const record = { ...options, active: true };
      subscriptions.push(record);
      return () => {
        record.active = false;
      };
    },
  };
  const options = {
    cache,
    dataKey: "widgets",
    relevantFavoriteKeySet: new Set(["nfl:1"]),
    userId: 1,
    setCache(update) {
      cache = update(cache);
      h.update([{ ...options, cache }]);
    },
  };
  try {
    h.start(
      h.load("hooks/ExploreHooks/useExploreWidgetLiveUpdates.ts")
        .useExploreWidgetLiveUpdates,
      [options],
    );
    assert.equal(subscriptions.length, 1);
    assert.equal(subscriptions[0].active, true);
    subscriptions[0].listener({ payload: { games: [game("in")] } });
    assert.equal(cache.response.games[0].game.status.state, "in");
    assert.equal(subscriptions.length, 1);
    subscriptions[0].listener({ payload: { games: [game("post")] } });
    assert.equal(cache.response.games[0].game.status.state, "post");
    await flush();
    // Full schedules remain subscribed so the widget can select the next game.
    assert.equal(subscriptions[0].active, true);
  } finally {
    h.stop();
    assert.equal(subscriptions[0].active, false);
  }
});
