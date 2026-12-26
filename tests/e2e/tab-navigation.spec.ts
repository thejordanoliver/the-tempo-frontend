import { expect, test } from "@playwright/test";

const profileImage = "https://tempo-avatar.invalid/profile.png";

test.beforeEach(async ({ page }) => {
  // Synthetic session and API fixtures; no real account or backend is used.
  await page.addInitScript((imageUri) => {
    localStorage.setItem("accessToken", "tempo-e2e-token");
    localStorage.setItem("userId", "1");
    localStorage.setItem("username", "tempo-e2e");
    localStorage.setItem("profileImage", imageUri);
  }, profileImage);
  await page.routeWebSocket(/.*/, (socket) => socket.close());
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.href === profileImage) {
      await route.fulfill({
        path: "assets/Placeholders/ProfilePlaceholder.png",
      });
      return;
    }
    if (url.origin === "http://127.0.0.1:4173") {
      await route.continue();
      return;
    }
    let body: unknown = {
      games: [],
      calendar: [],
      items: [],
      notifications: [],
      subscriptions: [],
      unreadCount: 0,
      favorites: [],
      favoriteTeams: [],
      favoriteSports: ["wcvb"],
      teams: [],
      conversations: [],
      groups: [],
      standings: [],
    };
    if (url.pathname === "/api/users/id/1") {
      body = { id: 1, username: "tempo-e2e", profileImage };
    }
    await route.fulfill({ json: body });
  });
});

test("direct league links open in the Leagues tab and return to the league list", async ({
  page,
}) => {
  await page.goto("/league/volleyball?league=wcvb");

  const leaguesTab = page.getByRole("tab", { name: "Go to Leagues tab" });
  await expect(leaguesTab).toBeVisible();
  await expect(leaguesTab).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/\/league\/volleyball\?league=wcvb$/);
  await expect(
    page.getByRole("button", { name: "League information" }),
  ).toBeVisible();

  const back = page.getByRole("button", { name: "Go back", exact: true });
  await expect(back).toBeVisible();
  await back.click();
  await expect(page).toHaveURL(/\/league$/);
  await expect(leaguesTab).toHaveAttribute("aria-selected", "true");
});

test("Home preserves its stack across tab switches and returns to its root on reselect", async ({
  page,
}) => {
  await page.goto("/");
  const homeTab = page.getByRole("tab", {
    name: "Go to Home tab",
    exact: true,
  });
  const profileTab = page.getByRole("tab", {
    name: "Go to Profile tab",
    exact: true,
  });
  await expect(homeTab).toBeVisible();
  const avatar = profileTab.locator(`img[src="${profileImage}"]`);
  await expect(avatar.locator("..")).toHaveCSS("opacity", "1");
  const homeUrl = page.url();
  await page
    .getByRole("button", { name: "Open W. College Volleyball", exact: true })
    .click();
  await expect(page).toHaveURL(/\/league\/volleyball\?/);
  const leagueUrl = page.url();
  const standingsTab = page.getByRole("tab", {
    name: "Switch to standings tab",
    exact: true,
  });
  await standingsTab.click();
  const standings = page.getByRole("button", { name: "Select rankings poll" });
  await expect(standings).toBeVisible();

  // Repeat to catch stack resets as well as loss of the league's local UI state.
  for (let visit = 0; visit < 2; visit += 1) {
    await profileTab.click();
    await expect(page).toHaveURL(/\/profile$/);
    await homeTab.click();
    await expect(page).toHaveURL(leagueUrl);
    await expect(standings).toBeVisible();
    await expect(avatar.locator("..")).toHaveCSS("opacity", "1");
  }

  await homeTab.click();
  await expect(page).toHaveURL(homeUrl);
  await expect(
    page.getByRole("tab", { name: "Switch to scores tab", exact: true }),
  ).toBeVisible();

  // Reselecting the root is safe and future tab switches keep that root active.
  await homeTab.click();
  await expect(page).toHaveURL(homeUrl);
  await profileTab.click();
  await expect(page).toHaveURL(/\/profile$/);
  await homeTab.click();
  await expect(page).toHaveURL(homeUrl);
});
