import assert from "node:assert/strict";
import test from "node:test";
import { isAxiosError } from "axios";
import {
  deferred,
  flush,
  sportsHookHarness,
} from "./helpers/sportsHookHarness.mjs";

function setup(teamId, enabled) {
  const harness = sportsHookHarness();
  const requests = [];
  harness.modules.axios = { isAxiosError };
  harness.modules["utils/apiClient"] = {
    apiClient: {
      get(path, { signal }) {
        const response = deferred();
        requests.push({ path, signal, ...response });
        return response.promise;
      },
    },
  };
  const { useHockeyTeamStats } = harness.load(
    "hooks/HockeyHooks/useTeamStats.ts",
  );
  harness.start(useHockeyTeamStats, [teamId, enabled]);
  return { harness, requests };
}

function statsResponse(goals) {
  return {
    data: {
      team: { recordSummary: "20-11-3" },
      season: { displayName: "2026-27 Regular Season" },
      stats: {
        offense: {
          name: "Offense",
          stats: [
            { name: "goals", displayName: "Goals", value: goals },
            {
              displayName: "Power Play %",
              displayValue: "21.4%",
              value: 0.214,
            },
            { displayName: "Shorthanded Goals", value: 0 },
            { displayName: "Unavailable", value: null },
          ],
        },
        defense: { name: "Defense", stats: [] },
      },
    },
  };
}

test("NHL team stats load on demand and preserve display values and zeroes", async (t) => {
  const { harness, requests } = setup(6, false);
  t.after(harness.stop);
  assert.equal(requests.length, 0);
  assert.equal(harness.state.loading, false);

  harness.update([6, true]);
  assert.equal(harness.state.loading, true);
  assert.equal(requests[0].path, "/api/team/stats/nhl/6");
  requests[0].resolve(statsResponse(99));
  await flush();

  assert.equal(harness.state.loading, false);
  const [summary, offense] = harness.state.sections;
  assert.equal(harness.state.sections.length, 2);
  assert.equal(summary.rows[0].value, "20-11-3");
  assert.equal(summary.rows[1].value, "2026-27 Regular Season");
  assert.equal(offense.title, "Offense");
  assert.equal(
    Array.from(offense.rows, (row) => row.value).join(","),
    "99,21.4%,0",
  );
});

test("hockey stats discard a previous team's response and distinguish refresh errors from missing stats", async (t) => {
  const { harness, requests } = setup(6, true);
  t.after(harness.stop);

  harness.update([7, true]);
  assert.equal(requests[0].signal.aborted, true);
  assert.equal(harness.state.sections.length, 0);
  requests[1].resolve(statsResponse(65));
  requests[0].resolve(statsResponse(99));
  await flush();
  assert.equal(harness.state.sections[1].rows[0].value, "65");

  harness.state.refresh();
  await flush();
  assert.equal(harness.state.refreshing, true);
  requests[2].reject(new Error("Network failure"));
  await flush();
  assert.equal(harness.state.error, true);
  assert.equal(harness.state.sections[1].rows[0].value, "65");

  harness.state.refresh();
  await flush();
  requests[3].reject({ isAxiosError: true, response: { status: 404 } });
  await flush();
  assert.equal(harness.state.error, false);
  assert.equal(harness.state.refreshing, false);
  assert.equal(harness.state.sections.length, 0);
});
