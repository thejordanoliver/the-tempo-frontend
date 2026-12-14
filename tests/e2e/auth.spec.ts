import { expect, test, type Page } from "@playwright/test";

const profileId = 7;
const loginUser = {
  id: profileId,
  username: "tempo-fan",
  fullName: "Cached Tempo Fan",
};
const profilePath = `/api/users/id/${profileId}`;
const teamFavoritesPath = "/api/users/me/favorites";
const sportFavoritesPath = "/api/users/me/favorite-sports";

type ProfileFixture = { json: unknown; status?: number };

async function prepareProfileLogin(
  page: Page,
  responses: Record<string, ProfileFixture | Promise<ProfileFixture>>,
) {
  await page.routeWebSocket(/.*/, (socket) => socket.close());
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === "http://127.0.0.1:4173") {
      await route.continue();
      return;
    }
    if (url.pathname === "/api/login") {
      await route.fulfill({
        json: {
          accessToken: "tempo-e2e-access",
          refreshToken: "tempo-e2e-refresh",
          user: loginUser,
        },
      });
      return;
    }

    await route.fulfill(await (responses[url.pathname] ?? { json: {} }));
  });

  await page.goto("/login");
  await page
    .getByRole("textbox", { name: "Username", exact: true })
    .fill(loginUser.username);
  await page.getByLabel("Password", { exact: true }).fill("test-password");
}

test("sign-in waits to reveal the profile until its data and favorites are ready", async ({
  page,
}) => {
  const profile = Promise.withResolvers<ProfileFixture>();
  const teams = Promise.withResolvers<ProfileFixture>();
  const sports = Promise.withResolvers<ProfileFixture>();
  const requests: string[] = [];
  page.on("request", (request) =>
    requests.push(new URL(request.url()).pathname),
  );
  await prepareProfileLogin(page, {
    [profilePath]: profile.promise,
    [teamFavoritesPath]: teams.promise,
    [sportFavoritesPath]: sports.promise,
  });

  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  const skeleton = page.getByTestId("skeleton-profile-screen");
  const actions = page.getByRole("button", { name: "Profile actions" });
  await expect(skeleton).toBeVisible();
  await expect(actions).toHaveCount(0);

  profile.resolve({
    json: { ...loginUser, fullName: "Tempo Fan", followersCount: 12 },
  });
  await page.waitForFunction(
    () => localStorage.getItem("fullName") === "Tempo Fan",
  );
  teams.resolve({ json: { favoriteTeamIds: ["nba:2"] } });
  await page.waitForFunction(
    () => localStorage.getItem("favoriteTeams:v6:7") === '["nba:2"]',
  );
  await expect(skeleton).toBeVisible();
  await expect(actions).toHaveCount(0);

  sports.resolve({ json: { favoriteSports: ["nba"] } });
  await expect(skeleton).toHaveCount(0);
  await expect(actions).toBeVisible();
  await expect(page.getByText("Tempo Fan", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "12 Followers" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Open NBA" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Celtics" })).toBeVisible();
  expect(requests.filter((path) => path === profilePath)).toHaveLength(1);
  expect(requests.filter((path) => path === teamFavoritesPath)).toHaveLength(1);
});

test("sign-in can display the cached profile when its requests fail", async ({
  page,
}) => {
  const unavailable = { status: 503, json: { error: "Unavailable" } };
  await prepareProfileLogin(page, {
    [profilePath]: unavailable,
    [teamFavoritesPath]: unavailable,
    [sportFavoritesPath]: unavailable,
  });

  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(
    page.getByText(loginUser.fullName, { exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("skeleton-profile-screen")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Profile actions" }),
  ).toBeVisible();
});

test("profiles show the known follow state and keep it across visits", async ({
  page,
}) => {
  const user = {
    id: 12,
    username: "tempo-rival",
    full_name: "Tempo Rival",
    followers_count: 8,
    profileImageUrl: null,
    type: "user",
  };
  const profile = Promise.withResolvers<ProfileFixture>();
  const preload = page.waitForResponse(`**/api/follows/${profileId}/following`);
  await prepareProfileLogin(page, {
    [`/api/follows/${profileId}/following`]: { json: [{ id: user.id }] },
    "/api/explore/search": { json: { results: [user] } },
    [`/api/users/id/${user.id}`]: profile.promise,
  });

  const failedUnfollow = Promise.withResolvers<ProfileFixture>();
  let mutations = 0;
  await page.route("**/api/follows/toggle", async (route) => {
    expect(route.request().postDataJSON()).toEqual({
      followeeId: String(user.id),
      isFollowing: false,
    });
    mutations += 1;
    await route.fulfill(
      mutations === 1
        ? await failedUnfollow.promise
        : { json: { isFollowing: false } },
    );
  });

  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await preload;
  await page.getByRole("tab", { name: "Go to Explore tab" }).click();
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByRole("textbox").fill(user.username);
  const openProfile = page.getByRole("button", {
    name: `Open ${user.username}`,
  });
  await openProfile.click();

  const following = page.getByRole("button", { name: "Unfollow", exact: true });
  const follow = page.getByRole("button", { name: "Follow", exact: true });
  await expect(following).toBeEnabled();
  await expect(following).toHaveText("Following");

  await following.click();
  await expect(page.getByRole("button", { name: "7 Followers" })).toBeVisible();
  await expect(follow).toBeDisabled();
  const fullName = "Updated Tempo Rival";
  profile.resolve({
    json: { ...user, fullName, followersCount: 8, isFollowing: true },
  });
  await expect(page.getByText(fullName, { exact: true })).toBeVisible();
  await expect(follow).toBeDisabled();
  failedUnfollow.resolve({ status: 503, json: { error: "Unavailable" } });
  await expect(following).toBeEnabled();
  await expect(page.getByRole("button", { name: "8 Followers" })).toBeVisible();

  await following.click();
  await expect(follow).toBeEnabled();
  const reopenedProfile = Promise.withResolvers<ProfileFixture>();
  await page.route(`**/api/users/id/${user.id}`, async (route) => {
    await route.fulfill(await reopenedProfile.promise);
  });
  await page.goBack();
  await openProfile.click();
  await expect(follow).toBeEnabled();
  reopenedProfile.resolve({
    json: { ...user, followersCount: 7, isFollowing: false },
  });
  await expect(page.getByRole("button", { name: "7 Followers" })).toBeVisible();
});

test("wrong-password alert keeps its error text while closing", async ({
  page,
}) => {
  const message = "Incorrect password";
  await page.route("**/api/login", (route) =>
    route.fulfill({ status: 401, json: { error: message } }),
  );
  await page.goto("/login");
  await page
    .getByRole("textbox", { name: "Username", exact: true })
    .fill("tester");
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();

  const modal = page.getByRole("dialog", { name: "Login failed" });
  await expect(modal).toHaveAccessibleDescription(message);
  await expect(modal.getByText(message)).toBeVisible();
  const ok = modal.getByRole("button", { name: "OK" });
  await expect(ok).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(ok).toBeFocused();
  // Capture transient renders that a single assertion after the click could miss.
  const displayedText = await modal.evaluateHandle((element) => {
    const seen = new Set([element.textContent]);
    new MutationObserver(() => {
      if (element.isConnected) seen.add(element.textContent);
    }).observe(element, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    return seen;
  });
  await page.keyboard.press("Escape");
  await expect(modal).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Sign In", exact: true }),
  ).toBeFocused();
  for (const text of await displayedText.evaluate((seen) => [...seen])) {
    expect(text).toContain("Login failed");
    expect(text).toContain(message);
  }
});

test("auth tabs work on mobile web and validate empty submissions", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/login");
  await expect(
    page.getByRole("textbox", { name: "Username", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(
    page.getByText("Please enter your username.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await page
    .getByRole("tab", { name: "Switch to sign up tab", exact: true })
    .click();
  await expect(page.getByPlaceholder("Display name")).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(
    page.getByText("Display name is required.", { exact: true }),
  ).toBeVisible();
  await expect(page.getByPlaceholder("Display name")).toBeVisible();
  await expect(page.getByPlaceholder("johndoe@example.com")).not.toBeVisible();
  await page
    .getByRole("tab", { name: "Switch to sign in tab", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Username", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("sign-up requires agreement before submitting the registration", async ({
  page,
}) => {
  let signupRequests = 0;
  await page.route("**/api/signup/check-availability", (route) =>
    route.fulfill({ json: { available: true } }),
  );
  await page.route("**/api/signup", (route) => {
    signupRequests += 1;
    return route.fulfill({
      status: 503,
      json: { error: "Test registration response" },
    });
  });

  await page.goto("/login");
  await page.getByRole("tab", { name: "Switch to sign up tab" }).click();
  await page.getByPlaceholder("Display name").fill("Tempo Fan");
  await page
    .getByPlaceholder("Username", { exact: true })
    .last()
    .fill("tempo.fan");

  const next = page.getByRole("button", { name: "Next", exact: true });
  await next.click();
  await page.getByPlaceholder("johndoe@example.com").fill("fan@example.com");
  await page
    .getByPlaceholder("Password", { exact: true })
    .last()
    .fill("TempoFan123!");
  await page.getByPlaceholder("Confirm Password").fill("TempoFan123!");
  await next.click();
  await expect(
    page.getByText("Select Favorites", { exact: true }),
  ).toBeVisible();
  await next.click();
  await expect(page.getByText("Upload Images", { exact: true })).toBeVisible();
  await next.click();

  const agreement = page.getByRole("checkbox", {
    name: "I agree to the Terms & Privacy Policy",
  });
  const signup = page.getByRole("button", { name: "Sign Up", exact: true });
  const error = page.getByText(
    "Agree to the Terms & Privacy Policy to continue.",
  );
  await expect(agreement).toBeVisible();
  await expect(agreement).not.toBeChecked();
  await expect(
    page.getByRole("link", { name: "Privacy Policy" }),
  ).toHaveAttribute("href", "https://thetemposports.com/privacy/");

  await signup.click();
  await expect(error).toBeVisible();
  expect(signupRequests).toBe(0);

  await agreement.press("Space");
  await expect(agreement).toBeChecked();
  await expect(error).toBeHidden();
  await agreement.click();
  await expect(agreement).not.toBeChecked();
  await signup.click();
  await expect(error).toBeVisible();
  expect(signupRequests).toBe(0);

  await agreement.click();
  await signup.click();
  await expect(page.getByText("Test registration response")).toBeVisible();
  expect(signupRequests).toBe(1);
});

test("password recovery opens from sign in without an account", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/login");
  await page
    .getByRole("button", { name: "Forgot Password?", exact: true })
    .click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await expect(page.getByPlaceholder("Email", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("profile drag-to-reorder saves teams and sports independently", async ({
  page,
}) => {
  let teams = ["nba:1", "nba:2"];
  let sports = ["nba", "mlb", "nfl", "nhl"];
  let teamSaves = 0;
  let sportSaves = 0;
  await prepareProfileLogin(page, {
    [profilePath]: { json: loginUser },
    "/api/notification-subscriptions/teams": { json: { subscriptions: [] } },
  });
  await page.route("**/api/users/me/favorites", async (route) => {
    if (route.request().method() === "PATCH") {
      teamSaves += 1;
      teams = route.request().postDataJSON().favoriteTeams;
    }
    await route.fulfill({
      json: { favoriteTeamIds: teams, teamNotificationSubscriptions: [] },
    });
  });
  await page.route("**/api/users/me/favorite-sports", async (route) => {
    if (route.request().method() === "PUT") {
      sportSaves += 1;
      sports = route.request().postDataJSON().favoriteSports;
    }
    await route.fulfill({ json: { favoriteSports: sports } });
  });

  const touch = await page.context().newCDPSession(page);
  async function dragFavorite(from: string, to: string) {
    const source = page.getByText(from, { exact: true });
    const target = page.getByText(to, { exact: true });
    await target.scrollIntoViewIfNeeded();
    await source.scrollIntoViewIfNeeded();
    const start = await source.boundingBox();
    const end = await target.boundingBox();
    if (!start || !end) throw new Error("Expected visible favorite cards");

    const origin = {
      x: start.x + start.width / 2,
      y: start.y + start.height / 2,
    };
    const destination = { x: end.x + end.width / 2, y: end.y + end.height / 2 };
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [origin],
    });
    // Wait for the long-press gesture to lift the card before moving it.
    await expect(source.locator("../..").locator("..")).toHaveCSS(
      "z-index",
      "1000",
    );
    for (let step = 1; step <= 12; step += 1) {
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [
          {
            x: origin.x + ((destination.x - origin.x) * step) / 12,
            y: origin.y + ((destination.y - origin.y) * step) / 12,
          },
        ],
      });
    }
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  }

  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  const editOrder = page.getByRole("button", { name: "Reorder favorites" });
  await expect(editOrder).toHaveCount(1);
  await editOrder.click();
  const finish = page.getByRole("button", {
    name: "Finish reordering favorites",
  });

  await dragFavorite("NHL", "NFL");
  await dragFavorite("Celtics", "Hawks");
  expect(teamSaves).toBe(0);
  expect(sportSaves).toBe(0);
  await finish.click();
  await expect(editOrder).toBeVisible();
  expect(teamSaves).toBe(1);
  expect(sportSaves).toBe(1);
  expect(teams).toEqual(["nba:2", "nba:1"]);
  expect(sports).toEqual(["nba", "mlb", "nhl", "nfl"]);

  await page.reload();
  await expect(page.getByRole("button", { name: "Celtics" })).toBeVisible();
  const teamsOnScreen = page.getByRole("button", { name: /^(Celtics|Hawks)$/ });
  const sportsOnScreen = page.getByRole("button", {
    name: /^Open (NBA|MLB|NHL|NFL)$/,
  });
  await expect(teamsOnScreen).toHaveText(["Celtics", "Hawks"]);
  await expect(sportsOnScreen).toHaveText(["NBA", "MLB", "NHL", "NFL"]);
});
