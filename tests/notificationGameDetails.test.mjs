import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import * as gameRouteParams from "../utils/navigation/gameRouteParams";
import { getNotificationCenterHref } from "../utils/notifications/notificationCenter";

const gameId = 401234567;
const date = "2026-12-19T20:00:00Z";
const teams = {
  home: { id: "1", code: "HOME", name: "Home", score: 3 },
  away: { id: "2", code: "AWAY", name: "Away", score: 1 },
};

function loadGameScreen(sport, league) {
  const href = getNotificationCenterHref({
    type: "game_final",
    data: { sport, league },
    entityId: String(gameId),
  });
  assert.ok(href);
  const url = new URL(href, "https://tempo.example");
  const params = {
    ...Object.fromEntries(url.searchParams),
    game: url.pathname.split("/").at(-1),
  };

  const exports = {};
  const navigation = { setOptions() {}, goBack() {} };
  const jsx = (type, props) => ({ type, props });
  const sportName = sport[0].toUpperCase() + sport.slice(1);
  let gameDetails = {};
  const modules = {
    "expo-router": {
      useLocalSearchParams: () => params,
      useNavigation: () => navigation,
    },
    react: { useMemo: (compute) => compute(), useLayoutEffect: () => {} },
    "react/jsx-runtime": { jsx, jsxs: jsx, Fragment: "Fragment" },
    "react-native": { View: "View", ScrollView: "ScrollView" },
    "components/CustomActivityIndicator": "LoadingIndicator",
    "constants/styles": { Colors: { midTone: "#888" } },
    "contexts/NotificationContext": {
      useNotifications: () => ({ isGameNotified: () => false }),
    },
    "contexts/PreferencesContext": {
      usePreferences: () => ({ resolvedColorScheme: "light" }),
    },
    [`hooks/${sportName}Hooks/use${sportName}GameDetails`]: {
      [`use${sportName}GameDetails`]: (...args) => {
        assert.deepEqual(args, [league, gameId]);
        return gameDetails;
      },
    },
    "hooks/BasketballHooks/useBasketballSummary": {
      useBasketballSummary: () => ({}),
    },
    "hooks/FanPredictionHooks/useLiveVotes": { useLiveVotes: () => ({}) },
    "hooks/NewsHooks/useGameInstagramPosts": { useGameInstagramPosts: () => [] },
    "hooks/useLastFiveGames": {
      useMatchupLastFiveGames: () => ({ homeGames: [], awayGames: [] }),
    },
    "hooks/useNavigationBarContentStyle": {
      useNavigationBarContentStyle: () => (style) => style,
    },
    "hooks/useScrollFade": { useScrollFade: () => ({}) },
    "hooks/useTeams": () => ({}),
    "hooks/useWeather": { useWeather: () => ({}) },
    "styles/GameDetailStyles/GameDetailsScreenStyles": {
      gameDetailsScreenStyles: {},
    },
    "types/team": { emptyHomeTeam: { id: 0 }, emptyAwayTeam: { id: 0 } },
    "utils/common/dateUtils": {
      safeDate: (value) => value,
      formatDate: (value) => value,
      formatTime: () => "",
      getHolidayLabel: () => null,
    },
    "utils/games/games": {
      formatPeriod: () => "",
      formatVenueAddress: () => "",
      getBroadcastDisplay: () => "",
    },
    "utils/games/gameStatus": { isGameFinalStatus: () => true },
    "utils/navigation/gameRouteParams": gameRouteParams,
  };
  const source = readFileSync(
    `app/(tabs)/(home)/game/${sport}/[game].tsx`,
    "utf8",
  );
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  });
  runInNewContext(outputText, {
    exports,
    require(name) {
      const path = name.replace(/^@\//, "");
      if (path in modules) return modules[path];
      if (path.startsWith("components/")) {
        return new Proxy(
          { __esModule: true, default: path.split("/").at(-1) },
          {
            get: (component, key) => component[key] ?? key,
          },
        );
      }
      if (path.startsWith("constants/teams"))
        return new Proxy({}, { get: () => () => null });
      assert.fail(`Unexpected import: ${name}`);
    },
  });

  return (details) => {
    gameDetails = details;
    return exports.default();
  };
}

for (const [sport, league] of Object.entries({
  basketball: "mcbb",
  football: "cfb",
  soccer: "eng.1",
})) {
  test(`${sport} opens a game from a notification containing only its ID and league`, () => {
    const render = loadGameScreen(sport, league);
    assert.equal(render({}).props.children.type, "LoadingIndicator");

    const score = { ...teams, date, status: { state: "post" } };
    const screen = render({ score, details: {} });
    const scrollView = screen.props.children[0];
    assert.equal(scrollView?.type, "ScrollView");
    const header = scrollView.props.children[0];
    assert.equal(header.type, "GameHeader");
    assert.equal(header.props.homeId, 1);
    assert.equal(header.props.awayId, 2);
    assert.equal(header.props.homeName, "HOME");
    assert.equal(header.props.awayName, "AWAY");
    assert.equal(header.props.date, date);
  });
}
