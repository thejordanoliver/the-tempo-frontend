import assert from "node:assert/strict";
import test from "node:test";
import {
  deferred,
  sportsHookHarness,
  flush,
} from "./helpers/sportsHookHarness.mjs";

const FanPrediction = "FanPrediction";
const points = { pointsValue: 1, bonusReason: null };

function findPrediction(node) {
  if (!node || typeof node !== "object") return null;
  if (node.type === FanPrediction) return node.props;
  const children = node.props?.children;
  return (Array.isArray(children) ? children : [children])
    .map(findPrediction)
    .find(Boolean);
}

const cases = [
  ...[401234567, "401234567"].flatMap((id) =>
    [false, true].map((fromRoute) => ({
      name: `UFC screen waits for votes and points with a ${typeof id} fight ID from ${fromRoute ? "route data" : "props"}`,
      id,
      fromRoute,
    })),
  ),
  { name: "UFC screen opens after prediction requests fail", fail: true },
  { name: "Final UFC fight waits only for votes", state: "post" },
  { name: "Canceled UFC fight opens without predictions", canceled: true },
];

for (const {
  name,
  id = 401234567,
  fromRoute = false,
  state = "pre",
  fail = false,
  canceled = false,
} of cases) {
  test(name, async () => {
    const h = sportsHookHarness();
    const requests = [];
    const voteRequests = [];
    const pointsRequest = deferred();
    const votesRequest = deferred();
    const votes = { votes: [{ team_id: "1", votes: 3 }], userVote: "1" };
    const activeRef = { current: true };
    const game = {
      id,
      date: "2026-11-01T00:00:00Z",
      ...(fromRoute ? { parentEvent: { date: "2026-10-31T21:00:00Z" } } : {}),
      league: { code: "ufc" },
      status: { state, description: canceled ? "Canceled" : undefined },
      competitors: [{ id: "1" }, { id: "2" }],
    };
    const jsx = (type, props) => ({ type, props });
    h.react.useLayoutEffect = h.react.useEffect;
    Object.assign(h.modules, {
      "react/jsx-runtime": { jsx, jsxs: jsx, Fragment: "Fragment" },
      "react-native": { ScrollView: "ScrollView", View: "View" },
      "expo-router": {
        useNavigation: () => ({ setOptions() {} }),
        useLocalSearchParams: () =>
          fromRoute
            ? {
                game: String(id),
                data: encodeURIComponent(JSON.stringify(game)),
              }
            : {},
      },
      "components/Sports/Basketball/GameDetails/Odds": { default: "Odds" },
      "@/components/CustomHeader": { CustomHeader: "CustomHeader" },
      "components/CustomHeader/GameHeaderPlaceholder": {
        GameHeaderPlaceholder: "Placeholder",
      },
      "@/components/Sports/Basketball/GameDetails": {
        FanPrediction,
        GameLiveChatOverlay: "GameLiveChatOverlay",
        Venue: "Venue",
      },
      "@/hooks/useWeather": { useWeather: () => ({}) },
      "@/utils/common/dateUtils": {
        safeDate: (date) => new Date(date),
        formatDate: () => "Oct 31",
        formatTime: () => "7 PM",
        getHolidayLabel: () => null,
      },
      "components/CustomActivityIndicator": "Loading",
      "components/Sports/MMA/GameDetails/GameHeader": { default: "Header" },
      "components/Sports/MMA/GameDetails/MatchupComparison": {
        default: "Matchup",
      },
      "contexts/PreferencesContext": {
        usePreferences: () => ({ resolvedColorScheme: "dark" }),
      },
      "hooks/useGameChatAvailability": {
        useGameChatAvailability: () => false,
      },
      "hooks/useNavigationBarContentStyle": {
        useNavigationBarContentStyle: () => (style) => style,
      },
      "hooks/useScrollFade": { useScrollFade: () => ({}) },
      "styles/GameDetailStyles/GameDetailsScreenStyles": {
        gameDetailsScreenStyles: {},
      },
      "utils/games/games": {
        formatPeriod: () => "",
        formatVenueAddress: () => "",
        getBroadcastDisplay: () => "",
      },
      "../useScreenActivity": {
        useScreenActivity: () => ({ active: true, activeRef }),
      },
      "services/fanPredictionsApi": {
        async fetchPredictionScoring(gameId, context) {
          requests.push({ gameId, context });
          return pointsRequest.promise;
        },
      },
      "utils/apiClient": {
        getAccessToken: async () => null,
        apiClient: {
          get(url) {
            voteRequests.push(url);
            return votesRequest.promise;
          },
        },
      },
      "utils/apiConfig": { getSocketNamespaceUrl: () => "/votes" },
      "socket.io-client": {},
    });
    try {
      h.start(h.load("app/(tabs)/(home)/game/mma/[game].tsx").default, [
        fromRoute ? {} : { game },
      ]);
      if (!canceled) assert.equal(h.state.props.children.type, "Loading");
      await flush();
      if (canceled) {
        assert.equal(h.state.type, "Fragment");
        assert.equal(findPrediction(h.state), undefined);
        assert.equal(voteRequests.length, 0);
        assert.equal(requests.length, 0);
        return;
      }
      assert.deepEqual(voteRequests, [`/api/votes/${id}`]);
      if (state === "post") {
        assert.equal(requests.length, 0);
        votesRequest.resolve({ data: votes });
        await flush();
        assert.deepEqual({ ...findPrediction(h.state).initialState }, votes);
        return;
      }
      assert.equal(requests.length, 1, "prediction points must be requested");
      assert.equal(requests[0].gameId, Number(id));
      assert.equal(requests[0].context.sport, "mma");
      assert.equal(requests[0].context.league, "ufc");
      assert.equal(
        requests[0].context.date,
        game.parentEvent?.date ?? game.date,
      );

      if (fail) {
        votesRequest.reject(new Error("Votes unavailable"));
        await flush();
        assert.equal(h.state.props.children.type, "Loading");
        pointsRequest.reject(new Error("Points unavailable"));
        await flush();
        const prediction = findPrediction(h.state);
        assert.equal(prediction.loadError, "Votes unavailable");
        assert.equal(prediction.scoringError, true);
        return;
      }

      if (fromRoute) pointsRequest.resolve(points);
      else votesRequest.resolve({ data: votes });
      await flush();
      assert.equal(h.state.props.children.type, "Loading");

      if (fromRoute) votesRequest.resolve({ data: votes });
      else pointsRequest.resolve(points);
      await flush();
      const prediction = findPrediction(h.state);
      assert.equal(prediction.gameId, Number(id));
      assert.equal(prediction.state, "pre");
      assert.deepEqual(prediction.scoring, points);
      assert.deepEqual({ ...prediction.initialState }, votes);
      assert.equal(voteRequests.length, 1);
    } finally {
      h.stop();
    }
  });
}
