import assert from "node:assert/strict";
import test from "node:test";
import { sportsHookHarness } from "./helpers/sportsHookHarness.mjs";

function renderCoaches(overrides = {}) {
  const h = sportsHookHarness();
  const jsx = (type, props) => ({ type, props });
  Object.assign(h.modules, {
    "react/jsx-runtime": { jsx, jsxs: jsx },
    "react-native": {
      StyleSheet: { create: (styles) => styles, hairlineWidth: 1 },
      Image: "Image",
      Text: "Text",
      View: "View",
    },
    "@/components/Headings/HeadingTwo": "HeadingTwo",
    "@/constants/styles": { Colors: {}, Fonts: {}, gameDetailTeamLogo: {} },
    "@/utils/common/dateUtils": { calculateAge: () => null },
  });
  const HeadCoaches = h.load(
    "components/Sports/Basketball/GameDetails/HeadCoaches.tsx",
  ).default;
  return HeadCoaches({
    state: "pre",
    awayId: "12",
    homeId: 34,
    awayCoach: { teamId: 12, firstName: "Riley", lastName: "Moss" },
    homeCoach: { teamId: 34, firstName: "Avery", lastName: "Lee" },
    awayCode: "AWY",
    homeCode: "HME",
    isDark: false,
    ...overrides,
  });
}

test("shows head coaches for a valid matchup with both coaches", () => {
  const section = renderCoaches();
  assert.equal(section.props.children[0].props.children, "Head Coaches");
});

test("hides the coach comparison when a coach is missing or unnamed", () => {
  assert.equal(renderCoaches({ homeCoach: undefined }), null);
  assert.equal(renderCoaches({ awayCoach: null }), null);
  assert.equal(
    renderCoaches({ homeCoach: { teamId: 34, firstName: " ", lastName: "" } }),
    null,
  );
});

test("hides the coach comparison for placeholder teams and stale coach data", () => {
  assert.equal(renderCoaches({ homeId: -1 }), null);
  assert.equal(renderCoaches({ awayId: 0 }), null);
  assert.equal(renderCoaches({ awayId: "34" }), null);
  assert.equal(renderCoaches({ homeId: 56 }), null);
});

test("hides the coach comparison after the game", () => {
  assert.equal(renderCoaches({ state: "post" }), null);
});
