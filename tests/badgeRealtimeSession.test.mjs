import assert from "node:assert/strict";
import test from "node:test";
import { isAxiosError, isCancel } from "axios";
import {
  authSessionHarness,
  httpError,
} from "./helpers/authSessionHarness.mjs";
import {
  deferred,
  flush,
  sportsHookHarness,
} from "./helpers/sportsHookHarness.mjs";

function setup() {
  const pending = deferred();
  const auth = authSessionHarness({ transport: () => pending.promise });
  const warnings = [];
  const enqueued = [];
  const hook = sportsHookHarness({
    globals: {
      __DEV__: true,
      console: { warn: (...args) => warnings.push(args) },
    },
  });
  const notifications = { initializeNotifications: async () => true };
  const badgeStore = {
    clearBadgeNotifications() {},
    consumeReadRetryNotificationIds: () => [],
    enqueueNotifications: (badges) => enqueued.push(...badges),
  };
  Object.assign(hook.modules, {
    axios: { isAxiosError, isCancel },
    "services/predictionUpdates": { notifyPredictionPicksChanged() {} },
    "react-native": {
      AppState: {
        currentState: "active",
        addEventListener: () => ({ remove() {} }),
      },
    },
    "expo-router": { usePathname: () => "/profile" },
    "@/services/notificationSocket": {
      getNotificationSocket: () => ({ connected: true, on() {}, off() {} }),
      disconnectNotificationSocket() {},
    },
    "@/contexts/NotificationContext": { useNotifications: () => notifications },
    "@/store/badgeNotificationStore": {
      useBadgeNotificationStore: { getState: () => badgeStore },
    },
    "@/utils/apiClient": auth.api,
  });
  hook.modules["@/services/badgeApi"] = hook.load("services/badgeApi.ts");
  hook.start(
    hook.load("hooks/ForumHooks/useBadgeRealtimeNotifications.ts")
      .useBadgeRealtimeNotifications,
    [{ token: "access-A", userId: 7 }],
  );
  return { auth, hook, pending, warnings, enqueued };
}

test("badge recovery handles an unauthorized response after the session changes", async () => {
  const { auth, hook, pending, warnings, enqueued } = setup();
  try {
    await flush();
    const [request] = auth.requests;
    assert.equal(request.url, "/api/badges/notifications/pending");

    await auth.switchAccount();
    pending.reject(httpError(request, 401));
    await flush();

    assert.deepEqual(warnings, []);
    assert.deepEqual(enqueued, []);
    assert.equal(auth.refreshes.length, 0);
  } finally {
    hook.stop();
  }
});

test("badge recovery reports an unexpected request failure", async () => {
  const { auth, hook, pending, warnings } = setup();
  try {
    await flush();
    const error = httpError(auth.requests[0], 500);
    pending.reject(error);
    await flush();

    assert.deepEqual(warnings, [
      ["[Notifications] Realtime synchronization failed", error],
    ]);
  } finally {
    hook.stop();
  }
});
