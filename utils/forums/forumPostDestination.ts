import { FORUM_LEAGUES, LEAGUE_CONFIG } from "constants/leagues";
import type { ForumLeague, ForumPostDestination } from "types/forum";
import type { Team } from "types/team";

type RouteParam = string | string[] | undefined;

const selectableLeagueSet = new Set<string>(FORUM_LEAGUES);

const firstRouteParam = (value: RouteParam) =>
  Array.isArray(value) ? value[0] : value;

export function normalizeForumPostLeague(
  value: RouteParam,
): ForumLeague | null {
  const normalized = firstRouteParam(value)?.trim().toLowerCase();

  return normalized && selectableLeagueSet.has(normalized)
    ? (normalized as ForumLeague)
    : null;
}

export function parseForumPostDestinationParams({
  league,
  teamId,
}: {
  league?: RouteParam;
  teamId?: RouteParam;
}): ForumPostDestination | null {
  const normalizedLeague = normalizeForumPostLeague(league);

  if (!normalizedLeague) return null;

  const normalizedTeamId = firstRouteParam(teamId)?.trim();

  if (!normalizedTeamId) {
    return { kind: "league", league: normalizedLeague };
  }

  if (/^[1-9]\d*$/.test(normalizedTeamId)) {
    return {
      kind: "team",
      league: normalizedLeague,
      teamId: normalizedTeamId,
    };
  }

  return null;
}

export function getForumPostCreateEndpoint(destination: ForumPostDestination) {
  return destination.kind === "team"
    ? `/api/forum/team/${encodeURIComponent(destination.teamId)}`
    : `/api/forum/league/${encodeURIComponent(destination.league)}`;
}

export function getForumPostDestinationLabel(
  destination: ForumPostDestination | null,
  teams: readonly Pick<Team, "id" | "league" | "name" | "fullName">[],
): string {
  if (!destination) return "Choose destination";

  const league = LEAGUE_CONFIG[destination.league];
  if (destination.kind === "league") return league.shortName;

  const team = teams.find((candidate) => {
    if (String(candidate.id) !== destination.teamId) return false;

    return (
      normalizeForumPostLeague(candidate.league) === destination.league ||
      (league.route === "/league/soccer" &&
        candidate.league.trim().toLowerCase() === "socc")
    );
  });

  return team?.fullName ?? team?.name ?? `${league.shortName} team`;
}
