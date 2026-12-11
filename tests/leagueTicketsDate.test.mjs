import assert from "node:assert/strict";
import test from "node:test";
import timezone from "dayjs/plugin/timezone.js";
import utc from "dayjs/plugin/utc.js";
import { flush, sportsHookHarness } from "./helpers/sportsHookHarness.mjs";

test("league tickets cover the local day when localized dates cannot be parsed", async (t) => {
  const originalTimeZone = process.env.TZ;
  process.env.TZ = "Europe/London";
  t.after(() => {
    if (originalTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimeZone;
  });
  // Hermes on iOS can reject the localized date string returned for this zone.
  t.mock.method(Date.prototype, "toLocaleString", () => "Unparseable date");

  const events = [
    ["previous-day", "2030-03-30T23:59:59Z"],
    ["first", "2030-03-31T00:00:00Z"],
    ["last", "2030-03-31T22:59:59Z"],
    ["next-day", "2030-03-31T23:00:00Z"],
  ].map(([id, startsAt]) => ({
    id,
    provider: "Ticketmaster",
    startsAt: Date.parse(startsAt),
  }));
  const requests = [];
  const harness = sportsHookHarness({
    globals: { Date: { now: () => Date.parse("2030-03-30T12:00:00Z") } },
  });
  const activity = { active: true, activeRef: { current: true } };
  Object.assign(harness.modules, {
    "dayjs/plugin/timezone": timezone,
    "dayjs/plugin/utc": utc,
    "hooks/useScreenActivity": { useScreenActivity: () => activity },
    "utils/apiClient": {
      apiClient: {
        async get(path, { params }) {
          requests.push([path, params.date]);
          return { data: { events, partial: false } };
        },
      },
    },
  });

  t.after(() => harness.stop());
  const { useLeagueTickets } = harness.load(
    "hooks/TicketHooks/useLeagueTickets.ts",
  );
  harness.start(useLeagueTickets, ["nba", "2030-03-31", true]);
  await flush();
  assert.deepEqual(requests, [["api/tickets/nba", "2030-03-30"]]);
  assert.deepEqual(
    harness.state.events.map(({ id }) => id),
    ["first", "last"],
  );

  harness.update(["nba", "2030-04-01", true]);
  assert.equal(harness.state.loading, true);
  await flush();
  assert.deepEqual(
    harness.state.events.map(({ id }) => id),
    ["next-day"],
  );
});
