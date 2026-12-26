import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { isGameFinalStatus } from "../utils/games/gameStatus";

const { outputText } = ts.transpileModule(
  readFileSync("hooks/useLastFiveGames.ts", "utf8"),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  },
);

function loadHook(data) {
  const exports = {};
  const requests = [];
  let result = null;
  let effect;
  const modules = {
    react: {
      useEffect: (callback) => {
        effect = callback;
      },
      useState: () => [
        result,
        (next) => {
          result = next;
        },
      ],
    },
    "utils/apiClient": {
      apiClient: {
        get: async (path, options) => {
          requests.push({ path, ...options });
          return { data };
        },
      },
    },
    "utils/common/dateUtils": { formatDate: (date) => date },
    "utils/customheader/utils": { resolveImage: (logo) => logo },
    "utils/games/gameStatus": { isGameFinalStatus },
  };
  runInNewContext(outputText, {
    exports,
    require: (name) => modules[name],
    AbortController,
    console,
  });
  return {
    render: exports.useMatchupLastFiveGames,
    runEffect: () => effect(),
    requests,
  };
}

test("a matchup fetches both lists with a single request", async () => {
  const homeGames = [{ id: 1, isHome: true }];
  const awayGames = [{ id: 2, isHome: false }];
  const { render, runEffect, requests } = loadHook({ homeGames, awayGames });

  render(7, 8, "basketball", "nba", { state: "pre" });
  const cleanup = runEffect();
  await new Promise(setImmediate);

  assert.equal(requests.length, 1);
  assert.equal(
    requests[0].path,
    "/api/games/matchup/last-five/basketball/nba?homeId=7&awayId=8",
  );
  const result = render(7, 8, "basketball", "nba", { state: "in" });
  assert.equal(result.homeGames[0], homeGames[0]);
  assert.equal(result.awayGames[0], awayGames[0]);

  cleanup();
  assert.ok(requests[0].signal.aborted);
  assert.equal(
    render(7, 8, "basketball", "nba", { completed: true }).homeGames.length,
    0,
  );
  runEffect();
  assert.equal(requests.length, 1);
});

test("skips final games and waits for both team IDs and a status", () => {
  const { render, runEffect, requests } = loadHook({});
  for (const [awayId, status] of [
    [8, { state: "post" }],
    [8, { name: "STATUS_FINAL" }],
    [8, undefined],
    [0, { state: "pre" }],
  ]) {
    render(7, awayId, "soccer", "epl", status);
    runEffect();
  }
  assert.equal(requests.length, 0);
});

test("volleyball results use each requested team's perspective and set scores", async () => {
  const game = {
    id: "10",
    date: "2026-12-20",
    home: { id: 8, code: "AWAY", setsWon: 2 },
    away: { id: 7, code: "HOME", setsWon: 3 },
  };
  const { render, runEffect } = loadHook({
    homeGames: [game],
    awayGames: [game],
  });

  render(7, 8, "volleyball", "wcvb", { state: "pre" });
  runEffect();
  await new Promise(setImmediate);

  const { homeGames, awayGames } = render(7, 8, "volleyball", "wcvb", {
    state: "pre",
  });
  assert.equal(homeGames[0].won, true);
  assert.equal(homeGames[0].isHome, false);
  assert.equal(homeGames[0].opponentId, 8);
  assert.equal(awayGames[0].won, false);
  assert.equal(awayGames[0].isHome, true);
  assert.equal(awayGames[0].opponentId, 7);
  assert.equal(homeGames[0].awayScore, 3);
});
