import { expect, test } from "@playwright/test";

const schedules = [
  ["baseball", "mlb", "/api/games/baseball", "games", "list", "light"],
  ["basketball", "nba", "/api/games/basketball/nba", "games", "grid", "dark"],
  ["football", "nfl", "/api/games/football/nfl", "games", "grid", "light"],
  ["football", "cfb", "/api/games/football/cfb", "games", "list", "dark"],
  ["football", "ufl", "/api/games/football/ufl", "games", "stacked", "light"],
  ["hockey", "nhl", "/api/games/hockey/nhl", "games", "stacked", "dark"],
  ["mma", "ufc", "/api/games/mma/ufc", "fights", "grid", "light"],
  ["racing", "f1", "/api/games/racing/f1", "racing events", "stacked", "dark"],
  ["soccer", "mls", "/api/games/soccer/mls", "matches", "list", "dark"],
  ["tennis", "atp", "/api/games/tennis/atp", "matches", "grid", "light"],
  [
    "volleyball",
    "mcvb",
    "/api/games/volleyball/mcvb",
    "matches",
    "list",
    "light",
  ],
  [
    "volleyball",
    "wcvb",
    "/api/games/volleyball/wcvb",
    "matches",
    "stacked",
    "dark",
  ],
] as const;

for (const [
  sport,
  league,
  endpoint,
  items,
  gameCardLayout,
  colorScheme,
] of schedules) {
  test(`${league} schedule shows a retry and then its empty state in ${gameCardLayout}`, async ({
    page,
    baseURL,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.addInitScript(() => {
      localStorage.setItem("accessToken", "tempo-e2e-token");
      localStorage.setItem("userId", "1");
      localStorage.setItem("username", "tempo-e2e");
      localStorage.setItem("@color_scheme_preference", "system");
    });

    let recover = false;
    await page.routeWebSocket(/.*/, (socket) => socket.close());
    await page.route("**/*", (route) => {
      const { origin, pathname } = new URL(route.request().url());
      if (origin === baseURL) return route.continue();
      if (!pathname.startsWith("/api/")) return route.abort();
      if (pathname === "/api/users/me/game-card-layout") {
        return route.fulfill({ json: { gameCardLayout } });
      }
      if (pathname === endpoint && !recover) {
        return route.fulfill({ status: 503, json: {} });
      }
      return route.fulfill({
        json: {
          games: [],
          matches: [],
          events: [],
          calendar: [],
          groups: [],
          teams: [],
          items: [],
          unreadCount: 0,
        },
      });
    });

    await page.goto(`/league/${sport}?league=${league}`);
    const error = page
      .getByRole("alert")
      .filter({ hasText: `Unable to load ${items}` });
    const empty = page.getByText(`No ${items} to show`, { exact: true });
    await expect(error).toBeVisible();
    await expect(empty).toHaveCount(0);
    recover = true;
    await page
      .getByRole("button", { name: `Try again to load ${items}` })
      .click();
    await expect(empty).toBeVisible();
    await expect(error).toHaveCount(0);
  });
}
