import ionicons from "@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json";
import { expect, test } from "@playwright/test";

test("favoriting a team fills its bell and a stale read cannot clear it", async ({
  page,
}) => {
  const user = { id: 7, username: "tempo-fan", fullName: "Tempo Fan" };
  const teamSubscriptionsPath = "/api/notification-subscriptions/teams";
  const staleRead = Promise.withResolvers<void>();
  const delayedResponse = Promise.withResolvers<void>();
  const teamPath = "/team/basketball/2";

  await page.addInitScript((account) => {
    localStorage.setItem("accessToken", "tempo-e2e-access");
    localStorage.setItem("refreshToken", "tempo-e2e-refresh");
    localStorage.setItem("userId", String(account.id));
    localStorage.setItem("username", account.username);
    localStorage.setItem("fullName", account.fullName);
  }, user);
  await page.routeWebSocket(/.*/, (socket) => socket.close());
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === "http://127.0.0.1:4173") {
      if (url.pathname === teamPath && route.request().isNavigationRequest()) {
        const template = new URL("/team/%5Bsport%5D/%5BteamId%5D.html", url);
        await route.fulfill({
          response: await route.fetch({ url: template.href }),
        });
        return;
      }
      await route.continue();
      return;
    }
    switch (url.pathname) {
      case "/api/users/me/favorites":
        if (route.request().method() === "PATCH") {
          expect(route.request().postDataJSON()).toEqual({
            favoriteTeams: ["nba:2"],
          });
          return route.fulfill({
            json: {
              favoriteTeamIds: ["nba:2"],
              teamNotificationSubscriptions: [
                {
                  sport: "basketball",
                  league: "nba",
                  teamId: "2",
                  gameStartEnabled: true,
                  finalScoreEnabled: true,
                },
              ],
            },
          });
        }
        return route.fulfill({ json: { favoriteTeamIds: [] } });
      case teamSubscriptionsPath:
        staleRead.resolve();
        await delayedResponse.promise;
        return route.fulfill({ json: { subscriptions: [] } });
      case "/api/notification-subscriptions/games":
      case "/api/notification-subscriptions/leagues":
        return route.fulfill({ json: { subscriptions: [] } });
      case "/api/notifications":
        return route.fulfill({
          json: {
            notifications: [],
            nextCursor: null,
            hasMore: false,
            unreadCount: 0,
          },
        });
      case "/api/users/id/7":
        return route.fulfill({ json: user });
      case "/api/users/me/favorite-sports":
        return route.fulfill({ json: { favoriteSports: [] } });
      default:
        return route.fulfill({ json: {} });
    }
  });

  await page.goto(teamPath + "?league=nba");
  const bell = page.getByRole("button", {
    name: "Open team notification settings",
  });
  await expect(bell).toHaveText(
    String.fromCodePoint(ionicons["notifications-outline"]),
  );
  await staleRead.promise;

  try {
    await page.getByRole("button", { name: "Add to favorites" }).click();
    await expect(bell).toHaveText(String.fromCodePoint(ionicons.notifications));
    const response = page.waitForResponse(
      (result) => new URL(result.url()).pathname === teamSubscriptionsPath,
    );
    delayedResponse.resolve();
    await (await response).finished();
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    await expect(bell).toHaveText(String.fromCodePoint(ionicons.notifications));
  } finally {
    delayedResponse.resolve();
  }
});
