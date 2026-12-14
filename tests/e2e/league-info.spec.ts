import { expect, test } from "@playwright/test";

const leagues = [
  { sport: "basketball", id: "nba", year: "1946", theme: "light", bell: true, showTeams: true },
  { sport: "volleyball", id: "wcvb", year: "1981", theme: "dark", bell: false, showTeams: true },
  { sport: "mma", id: "ufc", year: "1993", theme: "light", bell: false, showTeams: false },
  { sport: "racing", id: "f1", year: "1950", theme: "dark", bell: false, showTeams: false },
] as const;

for (const { sport, id, year, theme, bell, showTeams } of leagues) {
  test(`${id} shows its established year in the league information sheet`, async ({
    page,
    baseURL,
  }) => {
    await page.addInitScript((preference) => {
      localStorage.setItem("accessToken", "tempo-e2e-token");
      localStorage.setItem("userId", "1");
      localStorage.setItem("username", "tempo-e2e");
      localStorage.setItem("@color_scheme_preference", preference);
    }, theme);
    await page.routeWebSocket(/.*/, (socket) => socket.close());
    let teamsRequested = false;
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === `/api/teams/${id}`) teamsRequested = true;
      if (url.origin === baseURL && !url.pathname.startsWith("/api/")) {
        return route.continue();
      }
      return route.fulfill({
        json: {
          games: [],
          calendar: [],
          items: [],
          notifications: [],
          subscriptions: [],
          unreadCount: 0,
          favoriteTeams: [],
          favoriteSports: [],
          standings: [],
          groups: [],
          teams: [],
          conversations: [],
        },
      });
    });

    await page.goto(`/league/${sport}?league=${id}`);
    await expect(
      page.getByRole("button", { name: "Open league notification settings" }),
    ).toHaveCount(bell ? 1 : 0);
    await expect(
      page.getByRole("button", { name: "Add to favorites" }),
    ).toBeVisible();

    const info = page.getByRole("button", { name: "League information" });
    const establishedYear = page.getByText(year, { exact: true });
    await info.click();
    await expect(page.getByText("Established", { exact: true })).toBeVisible();
    await expect(page.getByText("Teams", { exact: true })).toHaveCount(
      showTeams ? 1 : 0,
    );
    if (showTeams) await expect.poll(() => teamsRequested).toBe(true);
    else expect(teamsRequested).toBe(false);
    await expect(establishedYear).toBeVisible();
    await expect(page.getByText("Championships", { exact: true })).toHaveCount(
      0,
    );

    await page.getByRole("button", { name: "Bottom sheet backdrop" }).click();
    await expect(establishedYear).toHaveCount(0);
    await info.click();
    await expect(establishedYear).toBeVisible();
  });
}
