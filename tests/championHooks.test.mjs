import assert from "node:assert/strict";
import test from "node:test";
import {
  deferred,
  flush,
  sportsHookHarness,
} from "./helpers/sportsHookHarness.mjs";

test("championship history and team rankings load and refresh together", async () => {
  const h = sportsHookHarness();
  const requests = [];
  const champion = {
    id: 122,
    season: 2026,
    team: {
      id: 8,
      name: "Milwaukee Brewers",
      shortName: "Brewers",
      logo: "light.png",
      logoDark: "dark.png",
    },
  };
  const ranked = [8, 9, 10, 11].map((id) => ({
    team: { ...champion.team, id },
    totalChampionships: 12 - id,
  }));
  h.modules["utils/apiClient"] = {
    apiClient: {
      async get(url, { params }) {
        requests.push({ url, ...params });
        return {
          data: {
            seasons: [champion],
            champions: ranked,
            topChampions: [ranked[0]],
          },
        };
      },
    },
  };
  const { useChampions } = h.load("hooks/LeagueHooks/useChampions.ts");
  const options = { league: "mlb", season: "2026", refreshToken: 42 };
  h.start(useChampions, [options]);
  try {
    await flush();
    const expected = { url: "api/champions/mlb", season: "2026", _refresh: 42 };
    assert.deepEqual(requests, [expected]);
    assert.deepEqual(h.state.seasons, [champion]);
    assert.deepEqual(h.state.champions, ranked);
    assert.deepEqual(h.state.topChampions, [ranked[0]]);
    assert.equal(h.state.seasons[0].team.logoDark, "dark.png");
    assert.equal(h.state.loading, false);

    await h.state.refetch();
    assert.deepEqual(requests, [expected, expected]);
  } finally {
    h.stop();
  }
});

test("championships discard a stale league response", async () => {
  const h = sportsHookHarness();
  const oldResponse = deferred();
  const requests = new Map();
  const newSeason = { season: 2026, team: { id: 2 } };
  h.modules["utils/apiClient"] = {
    apiClient: {
      async get(url, { signal }) {
        requests.set(url, signal);
        if (url === "api/champions/nba") return oldResponse.promise;
        return {
          data: { seasons: [newSeason], champions: [], topChampions: [] },
        };
      },
    },
  };
  const { useChampions } = h.load("hooks/LeagueHooks/useChampions.ts");
  h.start(useChampions, [{ league: "nba" }]);
  try {
    await flush();
    h.update([{ league: "wnba" }]);
    assert.equal(h.state.loading, true);
    await flush();
    assert.equal(requests.get("api/champions/nba").aborted, true);

    oldResponse.resolve({ data: { seasons: [{ season: 2025 }] } });
    await flush();
    assert.equal(h.state.seasons[0], newSeason);
    assert.equal(h.state.loading, false);
  } finally {
    h.stop();
  }
});

test("award winners read grouped and list responses with camelCase fields", async () => {
  const h = sportsHookHarness();
  const requests = [];
  const winner = {
    awardType: "mvp",
    playerName: "Award winner",
    awardTeam: { name: "Team", shortName: "T1" },
  };
  h.modules["utils/apiClient"] = {
    apiClient: {
      async get(url, { params }) {
        requests.push({ url, ...params });
        return {
          data:
            url === "api/nba/award-seasons"
              ? { mvp: [winner] }
              : { success: true, data: [winner] },
        };
      },
    },
  };
  const { useAwardSeasons } = h.load("hooks/LeagueHooks/useAwardSeasons.ts");
  h.start(useAwardSeasons, [
    { league: "nba", playerId: "44", category: "mvp" },
  ]);
  try {
    await flush();
    assert.deepEqual(requests[0], {
      url: "api/nba/award-seasons",
      type: "mvp",
      playerId: "44",
    });
    assert.equal(h.state.data[0], winner);

    h.update([{ league: "mlb" }]);
    await flush();
    assert.equal(h.state.data.length, 1);
    assert.equal(h.state.data[0], winner);
  } finally {
    h.stop();
  }
});

test("team award filters keep the newest category when requests finish out of order", async () => {
  const h = sportsHookHarness();
  const heisman = deferred();
  const maxwell = deferred();
  const requests = new Map();
  h.modules["utils/apiClient"] = {
    apiClient: {
      get(_url, { params, signal }) {
        requests.set(params.type, signal);
        return params.type === "heisman" ? heisman.promise : maxwell.promise;
      },
    },
  };

  const { useAwardSchools } = h.load("hooks/LeagueHooks/useAwardSchools.ts");
  h.start(useAwardSchools, [{ league: "cfb", category: "heisman" }]);
  try {
    await flush();
    h.update([{ league: "cfb", category: "maxwell" }]);
    assert.equal(h.state.loading, true);
    await flush();
    assert.equal(requests.get("heisman").aborted, true);

    maxwell.resolve({
      data: [{ team: { id: 2 }, totalAwards: 3, uniquePlayers: 2 }],
    });
    await flush();
    heisman.resolve({
      data: [{ team: { id: 1 }, totalAwards: 8, uniquePlayers: 7 }],
    });
    await flush();

    assert.equal(h.state.data[0].team.id, 2);
    assert.equal(h.state.data[0].totalAwards, 3);
    assert.equal(h.state.data[0].uniquePlayers, 2);
    assert.equal(h.state.loading, false);
  } finally {
    h.stop();
  }
});
