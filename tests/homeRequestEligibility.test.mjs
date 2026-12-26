import assert from "node:assert/strict";
import test from "node:test";
import {
  sportsHookHarness,
  deferred,
  flush,
} from "./helpers/sportsHookHarness.mjs";

const game = (id = "game") => ({
  id,
  date: new Date().toISOString(),
  status: { state: "pre" },
  home: { id: 1 },
  away: { id: 2 },
});
const response = (id) => ({
  data: { games: [game(id)], events: [game(id)], matches: [game(id)] },
});
const { BROWSEABLE_LEAGUES, LEAGUE_CONFIG } = sportsHookHarness().load(
  "constants/leagues.ts",
);
const homeScoresUrl = "/api/home/scores";
function generalResponse(id, date = "2026-12-11", unavailableLeagues = []) {
  return {
    data: {
      date,
      unavailableLeagues,
      sections: [
        {
          id: "general-upcoming",
          title: "Upcoming",
          data: [{ key: `nba:${id}`, league: "nba", game: game(id) }],
        },
      ],
    },
  };
}
const requestLeague = ({ url }) => url.split("/").at(-1);

function setup(
  preferences = {},
  tab = "scores",
  source = "hooks/useHomeData.ts",
) {
  const h = sportsHookHarness();
  const requests = [],
    subscriptions = [],
    liveSubscriptions = [];
  let refreshes = 0;
  const favorites = {
    favorites: [],
    favoriteSports: [],
    favoriteSportsReady: true,
    favoriteSportsError: null,
    ready: true,
    userId: 1,
    refreshFavorites: async () => {
      refreshes++;
    },
    loadFavoriteSports: async () => {
      refreshes++;
    },
    ...preferences,
  };
  Object.assign(h.modules, {
    "contexts/FavoriteTeamsContext": {
      useFavoriteTeamsContext: () => favorites,
    },
    "./useForYouFeed": {
      useForYouFeed: () => ({ loading: false, refresh: async () => {} }),
    },
    "utils/games/games": {
      normalizeGames: (games) => games,
      isGameLive: (game) => game.status?.state === "in",
    },
    "utils/volleyball": { volleyballDirectoryTeam: (team) => team },
    "utils/apiClient": {
      apiClient: {
        get(url, config) {
          const pending = deferred();
          requests.push({ url, config, ...pending });
          return pending.promise;
        },
      },
    },
    "expo-router": {
      useFocusEffect(effect) {
        h.react.useEffect(effect, [effect]);
      },
    },
    "services/liveSportsSocket": {
      subscribeSportsLive(options) {
        const subscription = { ...options, active: true };
        liveSubscriptions.push(subscription);
        return () => {
          subscription.active = false;
        };
      },
    },
    "hooks/useLiveSportsSubscription": {
      useLiveSportsSubscription(options) {
        const record = h.react.useRef(null);
        if (!record.current) subscriptions.push(record);
        record.current = options;
      },
    },
  });
  h.start(h.load(source).useHomeData, [tab]);
  return Object.assign(h, {
    requests,
    favorites,
    subscriptions,
    liveSubscriptions,
    getRefreshCount: () => refreshes,
    settle(id = "game") {
      requests.forEach((request) =>
        request.resolve(
          request.url === homeScoresUrl ? generalResponse(id) : response(id),
        ),
      );
    },
    activeLeagues: () =>
      subscriptions
        .filter((record) => record.current.enabled)
        .map((record) => record.current.payload.league)
        .sort(),
  });
}

for (const [name, preferences, expected, general] of [
  ["general Home", {}, 1, true],
  [
    "guest waiting for authenticated-only sports preferences",
    { userId: null, favoriteSportsReady: false },
    1,
    true,
  ],
  ["one favorite team", { favorites: ["nba:1"] }, 1],
  [
    "teams and sports share league requests",
    { favorites: ["nba:1", "nba:2", "nfl:1"], favoriteSports: ["nba", "epl"] },
    3,
  ],
  ["preferences loading", { favoriteSportsReady: false }, 0],
  ["favorite teams loading", { ready: false }, 0],
  ["loaded empty favorites", { favorites: [], favoriteSports: [] }, 1, true],
  [
    "preference failure falls back without a permanent loader",
    { favoriteSportsReady: false, favoriteSportsError: "offline" },
    1,
    true,
  ],
]) {
  test(`${name}: makes ${expected} score requests without rerender duplicates`, async () => {
    const h = setup(preferences);
    try {
      await flush();
      assert.equal(h.requests.length, expected);
      h.update();
      await flush();
      assert.equal(h.requests.length, expected);
      if (!expected) assert.deepEqual(h.activeLeagues(), []);
      h.settle();
      await flush();
      if (expected) assert.equal(h.state.loading, false);
      if (general) {
        assert.equal(h.requests[0].url, homeScoresUrl);
        assert.deepEqual(h.activeLeagues(), []);
        assert.equal(
          h.liveSubscriptions.filter(({ active }) => active).length,
          1,
        );
      }
    } finally {
      h.stop();
    }
  });
}

test("soccer team favorites retain all existing Home soccer competitions", async () => {
  const h = setup({ favorites: ["socc:1"] });
  try {
    await flush();
    assert.ok(h.requests.every(({ url }) => url.includes("/soccer/")));
    const soccerLeagues = Array.from(BROWSEABLE_LEAGUES).filter(
      (league) => LEAGUE_CONFIG[league].route === "/league/soccer",
    );
    assert.deepEqual(
      h.requests.map(requestLeague).sort(),
      soccerLeagues.sort(),
    );
  } finally {
    h.stop();
  }
});

test("For You suppresses score requests and subscriptions, then Scores loads only needed leagues", async () => {
  const h = setup({ favoriteSports: ["nba", "nfl", "atp"] }, "for you");
  try {
    await flush();
    assert.equal(h.requests.length, 0);
    assert.deepEqual(h.activeLeagues(), []);
    h.update(["scores"]);
    await flush();
    assert.equal(h.requests.length, 3);
    h.settle();
    await flush();
    assert.deepEqual(h.activeLeagues(), ["atp", "nba", "nfl"]);
    h.update(["for you"]);
    await flush();
    assert.deepEqual(h.activeLeagues(), []);
    assert.equal(h.requests.length, 3);
    h.update(["scores"]);
    assert.ok(
      h.state.homeGameSections.length,
      "retained same-account results render immediately",
    );
    assert.equal(h.state.loading, false);
    await flush();
    assert.equal(h.requests.length, 6, "one revalidation per eligible league");
  } finally {
    h.stop();
  }
});

test("preferences hydrate before deciding to load all leagues", async () => {
  const h = setup({ ready: false, favoriteSportsReady: false });
  try {
    await flush();
    assert.equal(h.requests.length, 0);
    assert.equal(h.state.loading, true);
    Object.assign(h.favorites, {
      ready: true,
      favoriteSportsReady: true,
      favorites: ["nhl:1"],
    });
    h.update();
    await flush();
    assert.equal(h.requests.length, 1);
    assert.ok(h.requests[0].url.includes("hockey"));
  } finally {
    h.stop();
  }
});

test("eligibility changes abort requests and ignore late results, including clients that ignore abort", async () => {
  const h = setup({ favoriteSports: ["nba", "nfl"] });
  try {
    await flush();
    const obsolete = [...h.requests];
    h.favorites.favoriteSports = ["mlb"];
    h.update();
    await flush();
    assert.ok(obsolete.every(({ config }) => config.signal.aborted));
    assert.equal(h.requests.length, 3);
    h.requests[2].resolve(response("new"));
    await flush();
    const displayed = JSON.stringify(h.state.homeGameSections);
    obsolete.forEach((request) => request.resolve(response("obsolete")));
    await flush();
    assert.equal(JSON.stringify(h.state.homeGameSections), displayed);
    assert.equal(h.state.loading, false);
    assert.deepEqual(h.activeLeagues(), ["mlb"]);
  } finally {
    h.stop();
  }
});

for (const league of ["nba", "f1"]) {
  test(`${league}: account switch masks retained results immediately and isolates late refresh responses`, async () => {
    const h = setup({ favoriteSports: [league] });
    try {
      await flush();
      h.settle("account-one");
      await flush();
      const pending = h.state.handleRefresh();
      await flush();
      const oldRefresh = h.requests.at(-1);
      h.favorites.userId = 2;
      h.update();
      assert.equal(h.state.homeGameSections.length, 0);
      await flush();
      assert.equal(oldRefresh.config.signal.aborted, true);
      h.requests.at(-1).resolve(response("account-two"));
      await flush();
      oldRefresh.resolve(response("account-one-late"));
      await pending;
      await flush();
      assert.ok(
        JSON.stringify(h.state.homeGameSections).includes("account-two"),
      );
      assert.ok(
        !JSON.stringify(h.state.homeGameSections).includes("account-one"),
      );
    } finally {
      h.stop();
    }
  });
}

test("pull-to-refresh preserves content and refreshes only required feeds once", async () => {
  const h = setup({ favorites: ["nba:1"], favoriteSports: ["nfl"] });
  try {
    await flush();
    h.settle();
    await flush();
    const sections = h.state.homeGameSections;
    const refresh = h.state.handleRefresh();
    await flush();
    assert.equal(h.requests.length, 4);
    assert.equal(h.getRefreshCount(), 2);
    assert.equal(h.state.homeGameSections, sections);
    await h.state.handleRefresh();
    assert.equal(h.requests.length, 4);
    h.settle();
    await refresh;
    await flush();
    assert.equal(h.state.refreshing, false);
  } finally {
    h.stop();
  }
});

test("date navigation and refresh date reset issue one request per eligible league", async () => {
  const h = setup({ favoriteSports: ["nba"] });
  try {
    await flush();
    h.settle();
    await flush();
    h.state.setSelectedDate(new Date(2026, 0, 1));
    await flush();
    assert.equal(h.requests.length, 2);
    h.requests[1].resolve(response("historical"));
    await flush();
    const refresh = h.state.handleRefresh();
    await flush();
    assert.equal(h.requests.length, 3);
    h.requests[2].resolve(response("today"));
    await refresh;
    await flush();
    assert.equal(h.state.refreshing, false);
  } finally {
    h.stop();
  }
});

// Optional local comparison against the preserved pre-edit working tree. No network calls.
if (process.env.TEMPO_HOME_BASELINE) {
  test("measured baseline: personalized Home formerly requested all 26 feeds", async () => {
    const h = setup(
      { favoriteSports: ["nba", "nfl", "atp"] },
      "scores",
      process.env.TEMPO_HOME_BASELINE,
    );
    try {
      await flush();
      assert.equal(h.requests.length, 26);
    } finally {
      h.stop();
    }
  });
}

test("personalized empty results settle without starting an all-league fallback", async () => {
  const h = setup({ favoriteSports: ["nba"] });
  try {
    await flush();
    h.requests[0].resolve({ data: { games: [] } });
    await flush();
    assert.equal(h.state.loading, false);
    assert.equal(h.state.homeGameSections.length, 0);
    assert.equal(h.requests.length, 1);
  } finally {
    h.stop();
  }
});

test("general Home displays the server's next available date in one request", async () => {
  const h = setup();
  try {
    await flush();
    assert.equal(h.requests.length, 1);
    assert.equal(h.requests[0].url, homeScoresUrl);
    h.requests[0].resolve(generalResponse("next-game", "2026-12-12"));
    await flush();
    assert.equal(h.state.selectedDate.getDate(), 12);
    assert.equal(h.state.homeGameSections[0].data[0].game.id, "next-game");
    assert.equal(h.state.loading, false);
    assert.equal(h.requests.length, 1);
  } finally {
    h.stop();
  }
});

test("general Home retains partial scores on retry and moves games live", async () => {
  const h = setup();
  try {
    await flush();
    const first = h.requests[0];
    first.resolve(generalResponse("sample", "2026-12-11", ["nfl"]));
    await flush();
    assert.equal(h.state.scoresError, true);
    const retry = h.state.retryScores();
    assert.equal(h.requests.length, 2);
    assert.equal(h.requests[1].url, homeScoresUrl);
    assert.equal(h.requests[1].config.params.seed, first.config.params.seed);
    assert.equal(h.state.homeGameSections[0].data[0].game.id, "sample");
    const live = h.liveSubscriptions.find(({ active }) => active);
    assert.equal(live.payload.date, "20261211");
    live.listener({
      payload: {
        games: [
          { ...game("sample"), status: { state: "in" } },
          game("unselected"),
        ],
      },
    });
    h.requests[1].resolve(generalResponse("sample"));
    await retry;
    await flush();
    assert.equal(h.state.scoresError, false);
    assert.equal(h.state.homeGameSections[0].id, "general-live");
    assert.equal(h.state.homeGameSections[0].data.length, 1);
    assert.equal(h.requests.length, 2);
  } finally {
    h.stop();
  }
});

test("general Home cancels its request when favorites become available", async () => {
  const h = setup();
  try {
    await flush();
    const general = h.requests[0];
    h.favorites.favoriteSports = ["nfl"];
    h.update();
    await flush();
    assert.equal(general.config.signal.aborted, true);
    assert.equal(h.requests[1].url, "/api/games/football/nfl");
    general.resolve(generalResponse("obsolete"));
    h.requests[1].resolve(response("favorite"));
    await flush();
    assert.match(JSON.stringify(h.state.homeGameSections), /favorite/);
    assert.doesNotMatch(JSON.stringify(h.state.homeGameSections), /obsolete/);
  } finally {
    h.stop();
  }
});

if (process.env.TEMPO_HOME_BASELINE) {
  for (const tab of ["scores", "for you"]) {
    test(`measured baseline: general Home ${tab} previously requested 26 feeds`, async () => {
      const h = setup({}, tab, process.env.TEMPO_HOME_BASELINE);
      try {
        await flush();
        assert.equal(h.requests.length, 26);
      } finally {
        h.stop();
      }
    });
  }
}

for (const league of ["cb", "sb"]) {
  test(`Home requests and displays the selected ${league} feed`, async () => {
    const h = setup({ favoriteSports: [league] });
    try {
      await flush();
      assert.equal(h.requests.length, 1);
      assert.ok(h.requests[0].url.endsWith(`/baseball/${league}`));
      h.settle(`${league}-game`);
      await flush();
      assert.equal(h.state.loading, false);
      assert.ok(
        JSON.stringify(h.state.homeGameSections).includes(`${league}-game`),
      );
      assert.deepEqual(h.activeLeagues(), [league]);
    } finally {
      h.stop();
    }
  });
}

test("Home fetches, displays, and refreshes its newly supported leagues", async () => {
  const leagues = ["gleague", "fifaw", "f1", "nascarpremier"];
  const routes = [
    "api/games/basketball/gleague",
    "api/games/soccer/fifaw",
    "api/games/racing/f1",
    "api/games/racing/nascarpremier",
  ].sort();
  const h = setup({ favoriteSports: leagues });
  const sessionDate = (dayOffset) => {
    const date = new Date(h.state.selectedDate);
    date.setDate(date.getDate() + dayOffset);
    date.setHours(12, 0, 0, 0);
    return date.toISOString();
  };

  const fulfill = (request, suffix) => {
    const league = requestLeague(request);
    const id = `${league}-${suffix}`;
    if (request.url.includes("/racing/")) {
      request.resolve({
        data: {
          events: [
            {
              id: `${league}-weekend`,
              name: `${league} weekend`,
              competitions: [
                {
                  id,
                  type: { text: "Race" },
                  startDate: sessionDate(0),
                  status: { state: "pre" },
                  drivers: [],
                },
                {
                  id: `${id}-tomorrow`,
                  type: { text: "Practice" },
                  startDate: sessionDate(1),
                  status: { state: "pre" },
                  drivers: [],
                },
              ],
            },
          ],
        },
      });
    } else {
      request.resolve(response(id));
    }
  };

  try {
    await flush();
    assert.deepEqual(
      h.requests.map(({ url }) => url.replace(/^\//, "")).sort(),
      routes,
    );
    const { selectedDate } = h.state;
    const dateParam = [
      selectedDate.getFullYear(),
      String(selectedDate.getMonth() + 1).padStart(2, "0"),
      String(selectedDate.getDate()).padStart(2, "0"),
    ].join("");
    for (const { config } of h.requests.filter(({ url }) =>
      url.includes("/racing/"),
    )) {
      assert.equal(config.params.date, dateParam);
    }
    assert.equal(h.state.loading, true);
    h.requests.slice(0, -1).forEach((request) => fulfill(request, "initial"));
    await flush();
    assert.equal(h.state.loading, true);
    fulfill(h.requests.at(-1), "initial");
    await flush();
    assert.equal(h.state.loading, false);
    assert.deepEqual(h.activeLeagues(), [...leagues].sort());

    function assertSections(suffix) {
      const sections = Array.from(h.state.homeGameSections, (section) => [
        section.id,
        Array.from(section.data, ({ game }) => game.id),
      ]);
      assert.deepEqual(
        sections,
        leagues.map((league) => [league, [`${league}-${suffix}`]]),
      );
    }

    assertSections("initial");
    const refresh = h.state.handleRefresh();
    await flush();
    const refreshRequests = h.requests.slice(routes.length);
    assert.deepEqual(
      refreshRequests.map(({ url }) => url.replace(/^\//, "")).sort(),
      routes,
    );
    assertSections("initial");
    refreshRequests.forEach((request) => fulfill(request, "refresh"));
    await refresh;
    await flush();
    assertSections("refresh");
  } finally {
    h.stop();
  }
});
