import assert from "node:assert/strict";
import test from "node:test";
import type { PlayoffLeague, PlayoffBracketData } from "../types/playoffs";
import templates from "./fixtures/playoffTemplates.json";
import {
  BRACKET_CARD_HEIGHT,
  BRACKET_CARD_WIDTH,
  BRACKET_HEADER_HEIGHT,
} from "../utils/playoffs/bracketLayout";
import { getBracketSkeletonLayout } from "../utils/playoffs/bracketSkeletonLayout";

for (const league of [
  "cfb",
  "mlb",
  "nba",
  "wnba",
  "nfl",
  "nhl",
] as PlayoffLeague[]) {
  test(`${league} skeleton has connected rounds, correct bye cards, and no overlapping placeholders`, () => {
    const layout = getBracketSkeletonLayout(
      (templates[league] as PlayoffBracketData).rounds,
    );
    const expected = league === "wnba" ? [4, 2, 1] : [8, 4, 2, 1];
    const nodesByKey = new Map(layout.nodes.map((node) => [node.key, node]));
    assert.equal(layout.roundCount, expected.length);
    assert.equal(
      layout.nodes.filter((node) => node.isBye).length,
      league === "mlb" || league === "cfb" ? 4 : league === "nfl" ? 2 : 0,
    );
    expected.forEach((count, roundIndex) => {
      const column = layout.nodes
        .filter((node) => node.roundIndex === roundIndex)
        .sort((a, b) => a.x - b.x || a.y - b.y);
      assert.equal(column.length, count);
      column.forEach((node, index) => {
        assert.ok(node.y >= 0);
        assert.ok(node.x + BRACKET_CARD_WIDTH <= layout.width);
        assert.ok(
          node.y + BRACKET_HEADER_HEIGHT + BRACKET_CARD_HEIGHT <= layout.height,
        );
        const previous = column
          .slice(0, index)
          .filter((other) => other.x === node.x)
          .at(-1);
        if (previous) assert.ok(node.y >= previous.y + BRACKET_CARD_HEIGHT);
        if (roundIndex < expected.length - 1) {
          assert.equal(
            nodesByKey.get(node.nextKey!)?.roundIndex,
            roundIndex + 1,
          );
        } else assert.equal(node.nextKey, null);
      });
    });
  });
}

test("four-team CFB skeleton follows the selected historical season", () => {
  const layout = getBracketSkeletonLayout(
    (templates.legacyCfb as PlayoffBracketData).rounds,
  );
  assert.equal(layout.roundCount, 2);
  assert.equal(layout.nodes.length, 3);
  assert.ok(layout.nodes.every((node) => !node.isBye));
  assert.deepEqual(
    layout.rounds.map((round) => round.name),
    ["Semifinals", "Championship"],
  );
});
