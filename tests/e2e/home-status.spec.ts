import { expect, test } from "@playwright/test";

for (const [colorScheme, gameCardLayout, hasGames] of [
  ["light", "list", true],
  ["dark", "grid", true],
  ["dark", "stacked", true],
  ["light", "list", false],
] as const) {
  test(`Home retries ${hasGames ? "partial" : "total"} scores failure in ${colorScheme} ${gameCardLayout}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.emulateMedia({ colorScheme });
    await page.addInitScript(() => {
      localStorage.setItem("accessToken", "tempo-e2e-token");
      localStorage.setItem("userId", "1");
      localStorage.setItem("username", "tempo-e2e");
      localStorage.setItem("@color_scheme_preference", "system");
    });

    const attempts = { nba: 0, nfl: 0, sports: 0 };
    const initialTeams = Promise.withResolvers<void>();
    const initialSports = Promise.withResolvers<void>();
    const favoriteRetry = Promise.withResolvers<void>();
    const scoreRetry = Promise.withResolvers<void>();
    const nbaGame = {
      id: "test-game",
      league: { id: "nba" },
      date: new Date().toISOString(),
      home: { id: 1, shortName: "Hawks", name: "Atlanta Hawks" },
      away: { id: 2, shortName: "Celtics", name: "Boston Celtics" },
      status: {
        state: "pre",
        description: "Scheduled",
        shortDetail: "7:00 PM",
      },
    };

    await page.routeWebSocket(/.*/, (socket) => socket.close());
    await page.route("**/*", async (route) => {
      const { origin, pathname } = new URL(route.request().url());
      if (origin === "http://127.0.0.1:4173") return route.continue();
      if (!pathname.startsWith("/api/")) return route.abort();
      switch (pathname) {
        case "/api/users/me/favorite-sports":
          if (++attempts.sports === 1) {
            await initialSports.promise;
            return route.fulfill({ status: 503, json: {} });
          }
          await favoriteRetry.promise;
          return route.fulfill({ json: { favoriteSports: ["nba", "nfl"] } });
        case "/api/users/me/favorites":
          await initialTeams.promise;
          return route.fulfill({
            json: { favoriteTeamIds: ["nba:1", "nfl:1"] },
          });
        case "/api/users/me/game-card-layout":
          return route.fulfill({ json: { gameCardLayout } });
        case "/api/games/basketball/nba":
          attempts.nba++;
          if (hasGames) return route.fulfill({ json: { games: [nbaGame] } });
          if (attempts.nba === 1)
            return route.fulfill({ status: 503, json: {} });
          return route.fulfill({ json: { games: [] } });
        case "/api/games/football/nfl":
          if (++attempts.nfl === 1) {
            return route.fulfill({ status: 503, json: {} });
          }
          await scoreRetry.promise;
          return route.fulfill({ json: { games: [] } });
        default:
          return route.fulfill({
            json: { teams: [], keys: [], items: [], unreadCount: 0 },
          });
      }
    });

    await page.goto("/");
    const favoriteError = page.getByText("Favorite sports are unavailable");
    const scoreError = page.getByText(
      hasGames ? "Some scores are unavailable" : "Scores are unavailable",
      { exact: true },
    );
    const favorite = page.getByRole("button", {
      name: "Open Hawks",
      exact: true,
    });
    const game = page.getByRole("button", {
      name: /Boston Celtics.*Atlanta Hawks/,
    });
    const retryFavorites = page.getByRole("button", {
      name: "Try again to load favorites",
    });
    const retryScores = page.getByRole("button", {
      name: "Try again to load scores",
    });

    const favoritesLoading = page.getByRole("progressbar", {
      name: "Loading favorites",
    });
    await expect(favoritesLoading).toBeVisible();
    await expect(
      page.getByRole("progressbar", { name: "Loading scores" }),
    ).toBeVisible();
    initialTeams.resolve();
    await page.waitForFunction(
      () => localStorage.getItem("favoriteTeams:v6:1") === '["nba:1","nfl:1"]',
    );
    await expect(favoritesLoading).toBeVisible();
    await expect(favorite).toHaveCount(0);
    initialSports.resolve();
    await expect(favoriteError).toBeVisible();
    await expect(scoreError).toBeVisible();
    await expect(favorite).toBeVisible();
    if (hasGames) await expect(game).toBeVisible();
    if (!hasGames) {
      await page.addStyleTag({
        content: `[role="alert"], [aria-label^="Try again to load"] > * {
          font-size: 28px !important;
          line-height: 1.35 !important;
        }`,
      });
      await expect(retryFavorites).toBeInViewport({ ratio: 1 });
      await expect(retryScores).toBeInViewport({ ratio: 1 });
    }
    await retryFavorites.click();
    await expect(retryFavorites).toBeDisabled();
    await expect(favorite).toBeVisible();
    if (hasGames) await expect(game).toBeVisible();
    favoriteRetry.resolve();
    await expect(favoriteError).toHaveCount(0);

    await retryScores.click();
    await expect(retryScores).toBeDisabled();
    if (hasGames) await expect(game).toBeVisible();
    scoreRetry.resolve();
    await expect(scoreError).toHaveCount(0);
    if (!hasGames)
      await expect(page.getByText("No games to show")).toBeVisible();
    expect(attempts).toEqual({ nba: hasGames ? 1 : 2, nfl: 2, sports: 2 });
  });
}
