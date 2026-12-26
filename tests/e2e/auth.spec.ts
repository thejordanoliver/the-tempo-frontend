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

    await route.fulfill(
      await (responses[url.pathname] ?? {
        json: url.pathname === profilePath ? loginUser : {},
      }),
    );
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

  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const loading = page.getByText(
    "Just a moment while we get things ready for you.",
  );
  const skeleton = page.getByTestId("skeleton-profile-screen");
  const actions = page.getByRole("button", { name: "Profile actions" });
  await expect(page).toHaveURL(/\/profile-loading$/);
  await expect(loading).toBeVisible();
  await expect(skeleton).toHaveCount(0);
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
  await expect(page).toHaveURL(/\/profile-loading$/);
  await expect(loading).toBeVisible();
  await expect(skeleton).toHaveCount(0);
  await expect(actions).toHaveCount(0);

  sports.resolve({ json: { favoriteSports: ["nba"] } });
  await expect(page).toHaveURL(/\/profile$/);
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

test("fast sign-in shows the profile loader for about a second", async ({
  page,
}) => {
  const routeTimes = new Map<string, number>();
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) {
      routeTimes.set(new URL(frame.url()).pathname, performance.now());
    }
  });
  await prepareProfileLogin(page, {});

  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByText("Just a moment while we get things ready for you."),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/profile$/);

  const timeShown =
    (routeTimes.get("/profile") ?? NaN) -
    (routeTimes.get("/profile-loading") ?? NaN);
  expect(timeShown).toBeGreaterThanOrEqual(900);
});

test("a restored session loads the profile before the tab is opened", async ({
  page,
}) => {
  const responses: Record<string, ProfileFixture | Promise<ProfileFixture>> = {
    [profilePath]: { json: { ...loginUser, followersCount: 12 } },
  };
  await prepareProfileLogin(page, responses);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);

  const refresh = Promise.withResolvers<ProfileFixture>();
  responses[profilePath] = refresh.promise;
  const profileRequest = page.waitForRequest(
    (request) => new URL(request.url()).pathname === profilePath,
  );
  try {
    await page.goto("/");
    await profileRequest;
    await page.getByRole("tab", { name: "Go to Profile tab" }).click();

    await expect(page.getByTestId("skeleton-profile-screen")).toHaveCount(0);
    await expect(
      page.getByText(loginUser.fullName, { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "12 Followers" }),
    ).toBeVisible();
  } finally {
    refresh.resolve({
      json: {
        ...loginUser,
        fullName: "Refreshed Tempo Fan",
        followersCount: 13,
      },
    });
  }
  await expect(
    page.getByText("Refreshed Tempo Fan", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "13 Followers" }),
  ).toBeVisible();
});

test("a failed profile request can be retried without signing in again", async ({
  page,
}) => {
  let signInRequests = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/login") signInRequests += 1;
  });
  await prepareProfileLogin(page, {
    [profilePath]: { status: 503, json: { error: "Unavailable" } },
  });

  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("Couldn’t load your profile.")).toBeVisible();
  await expect(page).toHaveURL(/\/profile-loading$/);
  await expect(
    page.getByRole("button", { name: "Profile actions" }),
  ).toHaveCount(0);

  await page.route(`**${profilePath}`, async (route) => {
    await route.fulfill({
      json: { ...loginUser, fullName: "Ready Tempo Fan" },
    });
  });
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(
    page.getByText("Ready Tempo Fan", { exact: true }),
  ).toBeVisible();
  expect(signInRequests).toBe(1);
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

  await page.getByRole("button", { name: "Sign in", exact: true }).click();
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

test("sign-in shows errors in the form and clears them when the password changes", async ({
  page,
}) => {
  await page.route("**/api/login", (route) =>
    route.fulfill({ status: 401, json: { error: "Incorrect password" } }),
  );
  await page.goto("/login");
  await page.getByRole("textbox", { name: "Username" }).fill("tester");
  const password = page.getByLabel("Password", { exact: true });
  await password.fill("wrong-password");
  await password.press("Enter");

  const error = page
    .getByRole("alert")
    .filter({ hasText: "Incorrect password" });
  await expect(error).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await password.fill("another-password");
  await expect(error).toHaveCount(0);
});

test("remember me restores the username and can be turned off", async ({
  page,
}) => {
  await prepareProfileLogin(page, {});
  const remember = page.getByRole("checkbox", { name: "Remember me" });
  await expect(remember).not.toBeChecked();
  await remember.press("Space");
  await expect(remember).toBeChecked();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);

  await page.goto("/login");
  const username = page.getByRole("textbox", { name: "Username", exact: true });
  const password = page.getByLabel("Password", { exact: true });
  await expect(username).toHaveValue(loginUser.username);
  await expect(password).toHaveValue("");
  await expect(remember).toBeChecked();
  await remember.click();
  await password.fill("test-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);

  await page.goto("/login");
  await expect(username).toHaveValue("");
  await expect(remember).not.toBeChecked();
});

test("sign-in and sign-up use inline links and validate empty submissions", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/login");

  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  await expect(page.getByRole("tab")).toHaveCount(0);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByText("Enter your username.", { exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Sign up", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Create your account" }),
  ).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Email" })).toBeVisible();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(
    page.getByText("Display name is required.", { exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

async function completeRegistrationFields(page: Page) {
  await page.goto("/login");
  await page.getByRole("button", { name: "Sign up", exact: true }).click();
  await page.getByRole("textbox", { name: "Display name" }).fill("Tempo Fan");
  await page
    .getByRole("textbox", { name: "Username", exact: true })
    .fill("tempo.fan");
  await page.getByRole("textbox", { name: "Email" }).fill("fan@example.com");
  await page.getByLabel("Password", { exact: true }).fill("TempoFan123!");
}

test("sign-up requires agreement before submitting the registration", async ({
  page,
}) => {
  let signupRequests = 0;
  await page.route("**/api/signup", (route) => {
    signupRequests += 1;
    return route.fulfill({
      status: 503,
      json: { error: "Test registration response" },
    });
  });

  await completeRegistrationFields(page);
  const agreement = page.getByRole("checkbox", {
    name: "I agree to the Terms and Privacy Policy",
  });
  const signup = page.getByRole("button", { name: "Create account" });
  const error = page.getByText(
    "Agree to the Terms and Privacy Policy to continue.",
  );
  await expect(agreement).not.toBeChecked();
  await expect(
    page.getByRole("link", { name: "Terms and Privacy Policy" }),
  ).toHaveAttribute("href", "https://thetemposports.com/privacy/");

  await signup.click();
  await expect(error).toBeVisible();
  expect(signupRequests).toBe(0);
  await agreement.press("Space");
  await expect(agreement).toBeChecked();
  await expect(error).toBeHidden();
  await signup.click();
  await expect(page.getByText("Test registration response")).toBeVisible();
  expect(signupRequests).toBe(1);
});

for (const action of ["skip", "save"] as const) {
  test(`sign-up lets a new user ${action} optional favorites before opening their profile`, async ({
    page,
  }) => {
    await page.routeWebSocket(/.*/, (socket) => socket.close());
    const profile = Promise.withResolvers<ProfileFixture>();
    let teamWrites = 0;
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin === "http://127.0.0.1:4173") return route.continue();

      if (url.pathname === "/api/signup") {
        const body = route.request().postData() ?? "";
        expect(body).toContain('name="email"');
        expect(body).not.toMatch(
          /name="(favoriteTeams|favoriteSports|profileImage|bannerImage)"/,
        );
        return route.fulfill({
          json: {
            accessToken: "tempo-e2e-access",
            refreshToken: "tempo-e2e-refresh",
            user: loginUser,
          },
        });
      }

      if (url.pathname === profilePath) {
        return route.fulfill(await profile.promise);
      }

      if (url.pathname === teamFavoritesPath) {
        const selecting = route.request().method() === "PATCH";
        if (selecting) teamWrites += 1;
        return route.fulfill({
          json: {
            favoriteTeamIds: selecting
              ? route.request().postDataJSON().favoriteTeams
              : [],
          },
        });
      }

      return route.fulfill({
        json: url.pathname === sportFavoritesPath ? { favoriteSports: [] } : {},
      });
    });

    await completeRegistrationFields(page);
    await page
      .getByRole("checkbox", {
        name: "I agree to the Terms and Privacy Policy",
      })
      .click();
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(
      page.getByRole("heading", { name: "Pick your favorites" }),
    ).toBeVisible();

    const save = page.getByRole("button", { name: "Save", exact: true });
    await expect(save).toBeVisible();
    await expect(save).toBeDisabled();

    if (action === "save") {
      const team = page.getByRole("checkbox", { name: /Celtics/ });
      await team.click();
      await expect(save).toBeEnabled();
      await team.click();
      await expect(save).toBeVisible();
      await expect(save).toBeDisabled();
      await team.click();
      await save.click();
    } else {
      await page.getByRole("button", { name: "Skip for now" }).click();
    }

    await expect(page).toHaveURL(/\/profile-loading$/);
    await expect(
      page.getByText("Just a moment while we get things ready for you."),
    ).toBeVisible();
    await expect(page.getByTestId("skeleton-profile-screen")).toHaveCount(0);
    profile.resolve({ json: { ...loginUser, fullName: "New Tempo Fan" } });
    await expect(page).toHaveURL(/\/profile$/);
    await expect(
      page.getByText("New Tempo Fan", { exact: true }),
    ).toBeVisible();
    expect(teamWrites).toBe(action === "save" ? 1 : 0);
  });
}

test("password recovery verifies an email code and returns to sign in", async ({
  page,
}) => {
  await page.route("**/api/forgot-password", (route) =>
    route.fulfill({ json: {} }),
  );
  await page.route("**/api/verify-reset-code", (route) =>
    route.fulfill({ json: {} }),
  );
  await page.route("**/api/reset-password", (route) =>
    route.fulfill({ json: {} }),
  );
  await page.goto("/login");
  await page
    .getByRole("button", { name: "Forgot password?", exact: true })
    .click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await page.getByRole("textbox", { name: "Email" }).fill("fan@example.com");
  await page.getByRole("button", { name: "Send reset code" }).click();
  await page.getByRole("textbox", { name: "Reset code" }).fill("246810");
  await page.getByRole("button", { name: "Verify code" }).click();
  await page
    .getByLabel("New password", { exact: true })
    .fill("NewPassword123!");
  await page
    .getByLabel("Confirm new password", { exact: true })
    .fill("NewPassword123!");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(
    page.getByRole("heading", { name: "Password updated" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back to sign in" }).click();
  await expect(page).toHaveURL(/\/login$/);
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

  await page.getByRole("button", { name: "Sign in", exact: true }).click();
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
