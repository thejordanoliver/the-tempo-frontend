import { expect, test } from "@playwright/test";
import type { VolleyballGame } from "../../types/volleyball/volleyball";

for (const league of ["mcvb", "wcvb"] as const) {
  test(`${league} league standings switch from rankings to the selected conference`, async ({
    page,
  }) => {
    const isMen = league === "mcvb";
    const title = isMen
      ? "Men's College Volleyball"
      : "Women's College Volleyball";
    const conference = isMen
      ? {
          id: "35",
          shortName: "MPSF",
          name: "Mountain Pacific Sports Federation",
        }
      : { id: "54", shortName: "Big Ten", name: "Big Ten Conference" };
    const team = {
      id: 221,
      name: "Pittsburgh Panthers",
      shortName: "Pitt",
      code: "PITT",
    };
    const conferenceStandings = {
      ...conference,
      divisions: [
        { name: "Overall", teams: [{ ...team, rank: 1, overall: "18-1" }] },
      ],
    };
    const requestedGroups: (string | null)[] = [];
    await page.addInitScript(() => {
      localStorage.setItem("accessToken", "tempo-e2e-token");
      localStorage.setItem("userId", "1");
      localStorage.setItem("username", "tempo-e2e");
    });
    await page.routeWebSocket(/.*/, (socket) => socket.close());
    await page.route("**/api/**", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === `/api/standings/${league}/conference`) {
        const group = url.searchParams.get("group");
        requestedGroups.push(group);
        const selected = group === conference.id ? conferenceStandings : null;
        await route.fulfill({
          json: {
            group,
            conference: selected,
            conferences: selected ? [selected] : [],
          },
        });
      } else if (url.pathname === `/api/standings/${league}/rankings`) {
        await route.fulfill({
          json: {
            rankings: {
              all: [
                {
                  type: "coaches",
                  name: "AVCA",
                  ranks: [{ team, current: 4, recordSummary: "19-3" }],
                },
                {
                  type: "tournament",
                  name: "NCAA Tournament Seedings",
                  ranks: [{ team, current: 2, recordSummary: "20-3" }],
                },
              ],
            },
          },
        });
      } else {
        await route.fulfill({
          json: {
            games: [],
            calendar: [],
            items: [],
            unreadCount: 0,
            favorites: [],
            favoriteTeams: [],
            favoriteSports: [],
          },
        });
      }
    });

    await page.goto(`/league/volleyball?league=${league}`);
    await page.getByRole("tab", { name: "Switch to standings tab" }).click();
    await expect(page.getByText("19-3", { exact: true })).toBeVisible();
    await expect(page.getByText("18-1", { exact: true })).toBeHidden();
    await expect(
      page.getByRole("tab", { name: "Switch to rankings tab" }),
    ).toHaveCount(0);
    expect(requestedGroups).toEqual([]);
    await page.getByRole("button", { name: title, exact: true }).click();
    await page
      .getByRole("button", { name: conference.shortName, exact: true })
      .click();
    await expect(page.getByText("18-1", { exact: true })).toBeVisible();
    await expect(page.getByText("19-3", { exact: true })).toBeHidden();
    expect(requestedGroups).toEqual([conference.id]);
    const rankings = page.getByRole("button", {
      name: "Rankings",
      exact: true,
    });
    await expect(rankings).toBeHidden();
    await page
      .getByRole("button", { name: conference.shortName, exact: true })
      .click();
    await rankings.click();
    await expect(page.getByText("19-3", { exact: true })).toBeVisible();
    await expect(page.getByText("18-1", { exact: true })).toBeHidden();
    await expect(
      page.getByRole("button", { name: title, exact: true }),
    ).toBeVisible();
    expect(requestedGroups).toEqual([conference.id]);
    await page.getByRole("button", { name: "Select rankings poll" }).click();
    await page.getByRole("button", { name: "Tournament Seedings", exact: true }).click();
    await expect(page.getByText("20-3", { exact: true })).toBeVisible();
  });

  test(`${league} league tables and team schedule use volleyball data`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.emulateMedia({
      colorScheme: league === "mcvb" ? "light" : "dark",
    });
    // Synthetic account and API fixtures; this test never signs into a real account.
    await page.addInitScript(() => {
      localStorage.setItem("accessToken", "tempo-e2e-token");
      localStorage.setItem("userId", "1");
      localStorage.setItem("username", "tempo-e2e");
    });
    const team = {
      id: 221,
      name: "Pittsburgh Panthers",
      shortName: "Pitt",
      fullName: "Pittsburgh Panthers",
      code: "PITT",
      league,
      primaryColor: "#003594",
      secondaryColor: null,
      logo: null,
      logoDark: null,
    };
    const teamPath = "/team/volleyball/221";
    const season = { year: 2025, type: 2, slug: "regular-season" };
    const final: VolleyballGame = {
      id: "900001",
      league: {
        id: league === "mcvb" ? 401 : 402,
        code: league,
        uid: league,
        name: league,
        slug: league,
      },
      season,
      name: "Pitt vs Stanford",
      shortName: "STAN at PITT",
      date: "2025-01-15T20:00:00Z",
      startDate: "2025-01-15T20:00:00Z",
      timestamp: Date.parse("2025-01-15T20:00:00Z"),
      state: "post",
      status: {
        state: "post",
        completed: true,
        period: 4,
        description: "Final",
        detail: "Final",
        shortDetail: "Final",
        name: "STATUS_FINAL",
      },
      home: { ...team, setsWon: 3, score: 3, winner: true },
      away: {
        ...team,
        id: 24,
        name: "Stanford Cardinal",
        shortName: "Stanford",
        code: "STAN",
        setsWon: 1,
        score: 1,
        winner: false,
      },
      sets: [],
      bestOf: 5,
      venue: null,
      neutralSite: false,
      broadcasts: [],
      headline: null,
    };
    const postponed: VolleyballGame = {
      ...final,
      id: "900002",
      season: { ...season, slug: null },
      date: "2025-02-12T20:00:00Z",
      startDate: "2025-02-12T20:00:00Z",
      timestamp: Date.parse("2025-02-12T20:00:00Z"),
      state: "pre",
      status: {
        ...final.status,
        state: "pre",
        completed: false,
        period: 0,
        description: "Postponed",
        detail: "Postponed",
        shortDetail: "Postponed",
        name: "STATUS_POSTPONED",
      },
    };
    let scheduleRequests = 0;
    await page.routeWebSocket(/.*/, (socket) => socket.close());
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin === "http://127.0.0.1:4173") {
        if (
          url.pathname === teamPath &&
          route.request().isNavigationRequest()
        ) {
          const template = new URL("/team/%5Bsport%5D/%5BteamId%5D.html", url);
          await route.fulfill({
            response: await route.fetch({ url: template.href }),
          });
          return;
        }
        await route.continue();
        return;
      }
      const path = url.pathname;
      let body: unknown = {
        games: [],
        calendar: [],
        items: [],
        notifications: [],
        subscriptions: [],
        unreadCount: 0,
        favorites: [],
        favoriteTeams: [],
        favoriteSports: [],
        teams: [],
        conversations: [],
      };
      if (path === `/api/standings/${league}/conference`)
        body = {
          league,
          group: null,
          conference: null,
          conferences: [
            {
              id: "55",
              name: "Big West Conference",
              divisions: [
                {
                  name: "Overall",
                  teams: [{ ...team, overall: "15-2", rank: 1 }],
                },
              ],
            },
          ],
        };
      if (path === `/api/standings/${league}/rankings`)
        body = {
          available: true,
          rankings: {
            all: [
              {
                id: "avca",
                name: "AVCA",
                date: null,
                ranks: [
                  { current: 4, previous: 5, recordSummary: "15-2", team },
                ],
              },
            ],
          },
        };
      if (path === `/api/games/volleyball/${league}/playoffs`) {
        const year = Number(url.searchParams.get("season") ?? 2025);
        body = {
          season: year,
          seasons: [
            { value: "2025", label: "2025" },
            { value: "2024", label: "2024" },
          ],
          rounds:
            year === 2024
              ? []
              : [
                  {
                    id: "final",
                    name: "Championship",
                    order: 1,
                    matchups: [
                      {
                        id: final.id,
                        name: "Championship",
                        headline: "NCAA Championship Match",
                        bestOf: 1,
                        status: "complete",
                        teams: [
                          { ...team, score: 3, wins: 1, isWinner: true },
                          null,
                        ],
                        games: [final],
                      },
                    ],
                  },
                ],
        };
      }
      if (path === `/api/games/volleyball/team/${league}/221`) {
        if (++scheduleRequests === 1) {
          await route.fulfill({ status: 503, json: {} });
          return;
        }
        body = {
          league,
          team,
          games: [final, postponed],
          months: [
            {
              key: "2025-01",
              label: "January 2025",
              month: 1,
              year: 2025,
              games: [final],
            },
            {
              key: "2025-02",
              label: "February 2025",
              month: 2,
              year: 2025,
              games: [postponed],
            },
          ],
          season,
        };
      }
      if (path === `/api/teams/${league}/221`)
        body = { success: true, league, team: { ...team, isActive: true } };
      if (path === `/api/news/team/${league}/221`)
        body = { success: true, articles: [] };
      if (path === "/api/volleyball/details")
        return route.fulfill({ status: 503, json: {} });
      await route.fulfill({ json: body });
    });
    await page.goto(`/league/volleyball?league=${league}`);
    await page
      .getByRole("tab", { name: "Switch to standings tab", exact: true })
      .click();
    await expect(page.getByText("PITT", { exact: true })).toBeVisible();
    await expect(page.getByText("AVCA", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Open Pitt", exact: true }),
    ).toHaveCount(0);
    await expect(page).toHaveURL(new RegExp("/league/volleyball"));
    await page.getByRole("tab", { name: "Switch to tournament tab" }).click();
    await expect(page.getByText("NCAA Championship Match")).toBeVisible();
    await page.getByRole("button", { name: "Tournament season" }).click();
    await page.getByText("2024", { exact: true }).click();
    await expect(
      page.getByText("No tournament matches for this season."),
    ).toBeVisible();

    await page.goto(`${teamPath}?league=${league}`);
    await expect(
      page.getByRole("button", { name: "Team information" }),
    ).toBeVisible();
    await expect(page.getByText("Unable to load matches")).toBeVisible();
    await page
      .getByRole("button", { name: "Try again to load matches" })
      .click();
    await expect(
      page.getByRole("tab", { name: "Jan, 1 Game" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Final", { exact: true })).toBeVisible();
    const february = page.getByRole("tab", { name: "Feb, 1 Game" });
    await february.click();
    await expect(february).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Postponed", { exact: true })).toBeVisible();
    await expect(page.getByText("Final", { exact: true })).toHaveCount(0);

    await page.getByRole("tab", { name: "Switch to standings tab" }).click();
    await expect(
      page.getByText("Pitt", { exact: true }).filter({ visible: true }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Switch to rankings tab" }).click();
    await expect(page.getByText("AVCA", { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "Switch to news tab" }).click();
    await expect(page.getByText("No news available")).toBeVisible();
    const forum = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === `/api/forum/team/${league}/221`,
    );
    await page.getByRole("tab", { name: "Switch to forum tab" }).click();
    expect((await forum).ok()).toBe(true);
    await page.getByRole("tab", { name: "Switch to schedule tab" }).click();
    await expect(february).toHaveAttribute("aria-selected", "true");
    await page.getByText("Postponed", { exact: true }).click();
    await expect(page).toHaveURL(/\/game\/volleyball\/900002/);
    await page.getByRole("button", { name: "Open PITT team details" }).click();
    await expect(page).toHaveURL(`/team/volleyball/221?league=${league}`);
    expect(errors).toEqual([]);
  });
}
