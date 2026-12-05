import assert from "node:assert/strict";
import test from "node:test";
import { sportsHookHarness } from "./helpers/sportsHookHarness.mjs";

function positionLabels(node) {
  if (Array.isArray(node)) return Array.from(node).flatMap(positionLabels);
  if (!node?.props) return [];
  if (node.type === "Text" && node.props.style === "position") {
    return [node.props.children];
  }
  return positionLabels(node.props.children);
}

test("On The Court renders string and object positions as text", () => {
  const h = sportsHookHarness();
  const element = (type, props) => ({ type, props });
  h.modules["react/jsx-runtime"] = { jsx: element, jsxs: element };
  h.modules["react-native"] = {
    Image: "Image",
    ScrollView: "ScrollView",
    Text: "Text",
    TouchableOpacity: "TouchableOpacity",
    View: "View",
    Platform: { OS: "ios" },
  };
  h.modules["@/components/TabBars/HomeAwayTabBar"] = "HomeAwayTabBar";
  h.modules["components/Headings/HeadingTwo"] = "HeadingTwo";
  h.modules["hooks/useScopedRouter"] = { useScopedRouter: () => ({}) };
  h.modules["@/styles/GameDetailStyles/OnTheCourtStyles"] = {
    OnTheCourtStyles: () => ({ posistion: "position" }),
  };

  const positions = [
    { abbreviation: "PG", displayName: "Point Guard", name: "point-guard" },
    { abbreviation: "", displayName: "Forward", name: "forward" },
    { name: "Guard" },
    "C",
    null,
    {},
  ];
  const athletes = positions.map((position, index) => ({
    id: index + 1,
    active: true,
    shortName: `Player ${index + 1}`,
    position,
  }));
  const OnTheCourt = h.load(
    "components/Sports/Basketball/GameDetails/OnTheCourt.tsx",
  ).default;
  h.start(OnTheCourt, [
    {
      awayId: 1,
      homeId: 2,
      playerStats: [{ team: { id: 1 }, athletes }],
      league: "nba",
      state: "in",
    },
  ]);
  assert.deepEqual(positionLabels(h.state), ["PG", "Forward", "Guard", "C"]);
  h.stop();
});
