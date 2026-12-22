import assert from "node:assert/strict";
import test from "node:test";
import { canShowFanPrediction } from "../utils/games/predictionAvailability";

const matchup = {
  awayId: "12",
  homeId: 34,
  initialState: { votes: [], userVote: null },
  scoring: { pointsValue: 1, bonusReason: null } as const,
  state: "pre",
};

test("hides fan predictions when votes or pregame scoring are unavailable", () => {
  assert.equal(
    canShowFanPrediction({ ...matchup, loadError: "Votes unavailable" }),
    false,
  );
  assert.equal(canShowFanPrediction({ ...matchup, scoring: null }), false);
  assert.equal(canShowFanPrediction(matchup), true);

  for (const state of ["in", "post"]) {
    assert.equal(
      canShowFanPrediction({ ...matchup, state, scoring: null }),
      true,
    );
  }
});

test("hides fan predictions for placeholders and duplicate participants", () => {
  for (const awayId of [0, -1, NaN, "", "TBD", "34"]) {
    assert.equal(canShowFanPrediction({ ...matchup, awayId }), false);
  }
  assert.equal(canShowFanPrediction({ ...matchup, homeId: -2 }), false);
});

test("accepts a saved pick only when it matches a matchup participant", () => {
  for (const userVote of [12, "34", "56"]) {
    assert.equal(
      canShowFanPrediction({
        ...matchup,
        initialState: { votes: [], userVote },
      }),
      userVote !== "56",
    );
  }
});
