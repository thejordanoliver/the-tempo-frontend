# Universal playoff bracket

The NBA, WNBA, MLB, NFL, and NHL league screens include a Playoffs tab. Each lazily mounts the same `LeaguePlayoffs` container, which fetches only normalized backend data through `apiClient`.

For a ready-to-use league view:

```tsx
import LeaguePlayoffs from "components/League/Playoffs/LeaguePlayoffs";

<LeaguePlayoffs league="nhl" active={selectedTab === "playoffs"} />;
```

For a presentational bracket with data supplied by a parent:

```tsx
import PlayoffBracket from "components/League/Playoffs/PlayoffBracket";

<PlayoffBracket
  data={bracket}
  onTeamPress={openTeam}
  onMatchupPress={openMatchup}
/>;
```

Types live in `types/playoffs.ts`. `PlayoffBracket` renders ordered rounds and explicit `nextSeriesId` connections. It supports TBD team slots, unknown logos, NFL bye cards, winner highlighting, light/dark logos, and accessibility labels. Single-game brackets show points; series brackets show series wins. Team navigation uses Tempo IDs, never provider IDs. Callbacks are optional; the presentation component owns no network logic.

The league container adds a season picker, pull to refresh, loading skeletons and team navigation. While the bracket is visible, it refreshes silently every 30 seconds during live games and near scheduled starts. Requests and timers are canceled on season or league changes, unmount, or inactivity. The refresh spinner appears only for a manual pull. Bracket swipes stay within the board.

Season values follow the backend providers: NBA uses the starting year (2025 → 2025–26), NHL the ending year (2026 → 2025–26), NFL the football season year, MLB the calendar year. The NBA and NFL defaults select the most recent playoff season rather than an upcoming season's bracket. The backend supplies picker choices and decides which empty or unavailable seasons receive TBD slots.

Verification:

```sh
node --import tsx --test tests/playoffBracketLayout.test.ts
npx playwright test tests/e2e/playoffs.spec.ts
npm run lint
npx tsc --noEmit
```

The browser tests use synthetic account/API data and the standard exported-web preview configured in `playwright.config.ts`.

## Reading the implementation

- `PlayoffBracket.tsx` composes the board, round headings, connections, and cards.
- `BracketMatchupCard.tsx` renders a matchup or bye with a headline above team rows and a separate status column.
- `BracketTeamRow.tsx` handles a team row, its logo fallback, and team selection.
- `BracketConnections.tsx` draws the lines between linked cards.
- `utils/playoffs/bracketLayout.ts` creates columns, connects adjacent rounds, then positions cards.
- `utils/playoffs/bracketPresentation.ts` supplies score values, code labels, accessibility descriptions, and status text.

The layout dimensions and data contracts are unchanged by this separation.

`PlayoffBracketSkeleton.tsx` uses the shared skeleton primitives to preview the four connected rounds, including NFL bye cards. Its decorative geometry lives in `bracketSkeletonLayout.ts`; it uses the same card dimensions as the loaded bracket and respects reduced-motion preferences through the skeleton primitives.

## Undecided playoffs

Empty current or upcoming seasons render permanent TBD cards with the team's placeholder logo instead of an empty-state message. The backend defines each league's rounds, formats, conference slots, connections, and first-round byes. These are schematic placeholders, not predictions; NFL pairings remain subject to reseeding. Any real backend matchup data takes precedence. Historical empty seasons retain the empty-state message.

The season picker includes next year. If a current or upcoming year's provider request fails, a placeholder bracket still appears without an error banner. Pull to refresh to load pairings when available.

## Two-sided layout

Conference/league branches face inward: AL/AFC/East on the left, NL/NFC/West on the right, with the championship centered between them. Known advancement links identify branch membership when a reference has no conference label, including bye teams. Unknown unlinked slots split evenly between sides.

Each branch is positioned independently and vertically centered. Right-side connectors leave the left edge of their cards and enter the right edge of the next matchup. Round headings are centered over each column and repeated on both sides; the championship heading appears once. Skeletons share the league templates and layout function with the loaded bracket.

## WNBA

WNBA has a Playoffs tab using the same two-sided bracket, centered Finals, loading skeleton, and TBD templates. Its seeded format uses three rounds (four First Round series, two Semifinals, one Finals) without East/West labels. The season picker supports 2022 onward, matching the backend's supported seeded format. WNBA uses calendar-year labels, and team links use `/team/wnba/[teamId]` with canonical Tempo IDs.

WNBA team enrichment is supplied by the backend using `wnba_teams.alt_id`. The frontend consumes `alt_id`, `code`, names, and logo URLs directly from that response. The local WNBA catalog also includes the official provider IDs; guest and all-star teams have null provider IDs. Team navigation and favorites continue to use canonical Tempo `id` values.

College football has a Playoffs tab using `/api/games/football/cfb/playoffs` through the shared API client. Seasons are football season years (the January championship belongs to the previous year), with selection from 2014 onward. The current 12-team TBD bracket and skeleton have four first-round games, four byes feeding separate quarterfinals, two semifinals, and a centered championship. The loaded bracket uses backend advancement links and bye teams directly. NCAA slugs in `alt_id` match game scores; team navigation uses Tempo `id` with the CFB league.

CFB seasons 2014–2023 use the four-team layout: two semifinals feeding a centered championship, with no first round, quarterfinals, or byes. The selected season also controls the loading skeleton and placeholder geometry. The 12-team layout starts with the 2024 football season.

ESPN CFB game headlines are displayed above the matchup rows, with up to two visible lines and the full headline available to accessibility tools.

CFB team rows show the overall record below the team code and game points in the score column. The backend supplies per-matchup `record` and `score`; scheduled games keep a null score, and missing records are omitted.

CFB games inside each matchup use the full regular-football API shape. Bracket score lookup accepts both that game shape and the compact series-game shape used by other leagues. Single-game pregame scores remain a dash.

NFL now uses the ESPN-backed endpoint and the full football game payload, like CFB. It includes per-game scores, records, and headlines. Bye cards carry their conference independently of advancement links; unconfirmed reseeded divisional pairings are not drawn as fixed paths. NFL provider tokens are no longer needed.

NBA, WNBA, NHL and MLB playoff games now use their full backend-normalized sport
scoreboard types alongside football. Series cards continue to display series wins;
single-game MLB Wild Card cards use the game's score. Historical MLB placeholder
formats include the expanded 2020 field and earlier single-game Wild Cards. WNBA
placeholder Finals use best-of-five before 2025 and best-of-seven thereafter.

## Backend-owned bracket rules

The playoff endpoint owns season defaults and picker labels (`defaultSeason`,
`seasons`), historical formats, byes, TBD slots, and per-team single-game `score`.
`?template=true` returns the selected season's schematic bracket immediately,
without querying a provider. The hook uses this response for the loading skeleton,
then requests the populated bracket. Provider failures for current/upcoming seasons
return TBD brackets from the backend; historical provider failures remain errors.

Frontend code handles requests/cancellation, loading state, navigation, accessibility,
formatting and board geometry. It never infers points from game participants or
constructs league playoff formats. `BracketByeCard` renders one team with a BYE
label; `BracketMatchupCard` renders two opponents and a matchup action. Both reuse
`BracketCardStyles` to keep the connection geometry consistent.

Matchup cards render `currentGame` supplied by the backend. The info column shows
the game number and the regular square-card status layout: local date/time
before play, a LIVE label and period/clock during play, and final status/date afterward. Baseball
uses the shared bases indicator, and football includes down and distance.
No-game slots show TBD. Series team rows continue to show series wins. The
frontend never chooses an event from the game history.
