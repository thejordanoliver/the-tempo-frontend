import assert from "node:assert/strict";
import test from "node:test";
import {
  deferred,
  flush,
  sportsHookHarness,
} from "./helpers/sportsHookHarness.mjs";

test("loads NFL and CFB matchup history and ignores the previous league's response", async () => {
  const h = sportsHookHarness();
  const requests = [];
  h.modules.axios = { isAxiosError: () => false };
  h.modules["utils/apiClient"] = {
    apiClient: {
      get(url, options) {
        const request = deferred();
        requests.push({ url, ...options, ...request });
        return request.promise;
      },
    },
  };
  const { useFootballMatchupHistory } = h.load(
    "hooks/FootballHooks/useFootballMatchupHistory.ts",
  );
  const matchup = { teamId: 9, opponentId: 3 };
  const away = {
    id: 3,
    code: "AWY",
    name: "Away",
    fullName: "Away Team",
    score: 21,
    winner: true,
  };
  const home = {
    id: 9,
    code: "HME",
    name: "Home",
    fullName: "Home Team",
    score: 17,
    winner: false,
  };

  try {
    h.start(useFootballMatchupHistory, [{ ...matchup, league: "nfl" }]);
    await flush();
    assert.equal(requests[0].url, "/api/games/football/nfl/matchup-history");

    h.update([{ ...matchup, league: "cfb" }]);
    await flush();
    assert.equal(requests[0].signal.aborted, true);
    assert.equal(requests[1].url, "/api/games/football/cfb/matchup-history");
    assert.equal(requests[1].params.teamId, 9);
    assert.equal(requests[1].params.opponentId, 3);

    requests[1].resolve({ data: { games: [{ game_id: "cfb", away, home }] } });
    await flush();
    requests[0].resolve({ data: { games: [{ game_id: "nfl", away, home }] } });
    await flush();
    assert.equal(h.state.games[0].game_id, "cfb");
    assert.equal(h.state.games[0].away.winner, true);
    assert.equal(h.state.games[0].home.winner, false);
    assert.equal(h.state.teamInfo.code, "HME");
    assert.equal(h.state.opponentInfo.code, "AWY");

    h.update([{ ...matchup, league: "nfl" }]);
    await flush();
    requests[2].resolve({
      data: {
        games: [
          {
            game_id: "nfl-tie",
            away: { ...away, score: 7, winner: false },
            home: { ...home, score: 7, winner: false },
          },
        ],
      },
    });
    await flush();
    assert.equal(h.state.games[0].game_id, "nfl-tie");
    assert.equal(h.state.games[0].away.winner, false);
    assert.equal(h.state.games[0].home.winner, false);

    const refresh = h.state.refresh();
    requests[3].resolve({ data: { games: [{ game_id: "missing-teams" }] } });
    await refresh;
    await flush();
    assert.equal(h.state.error, "Unable to load matchup history.");
    assert.equal(h.state.games[0].game_id, "nfl-tie");

    const refreshEmpty = h.state.refresh();
    requests[4].resolve({
      data: {
        games: [],
        team: { id: 9, code: "HME", name: "Home", fullName: "Home Team" },
        opponent: { id: 3, code: "AWY", name: "Away", fullName: "Away Team" },
        series_record: {
          team_wins: 0,
          opponent_wins: 0,
          ties: 0,
          total_games: 0,
        },
        next_offset: null,
      },
    });
    await refreshEmpty;
    await flush();
    assert.equal(h.state.games.length, 0);
    assert.equal(h.state.teamInfo.code, "HME");
    assert.equal(h.state.opponentInfo.fullName, "Away Team");
    assert.equal(h.state.seriesRecord.total_games, 0);
  } finally {
    h.stop();
  }
});
