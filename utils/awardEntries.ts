import { getNBATeamLogo } from "constants/teams";
import { getCFBTeamLogo } from "constants/teamsCFB";
import { getMCBBTeamLogo } from "constants/teamsMCBB";
import { getMCHTeamLogo } from "constants/teamsMCH";
import { getMLBTeamLogo } from "constants/teamsMLB";
import { getNFLTeamLogo } from "constants/teamsNFL";
import { getNHLTeamLogo } from "constants/teamsNHL";
import { getWCBBTeamLogo } from "constants/teamsWCBB";
import { getWCHTeamLogo } from "constants/teamsWCH";
import { getWNBATeamLogo } from "constants/teamsWNBA";
import type { AwardSchool } from "hooks/LeagueHooks/useAwardSchools";
import type { ChampionSeason } from "hooks/LeagueHooks/useChampions";
import type { ImageSourcePropType } from "react-native";
import type { AwardSeason } from "types/types";

const leagueLogos: Record<
  string,
  (id: number, isDark: boolean) => ImageSourcePropType | null | undefined
> = {
  nba: getNBATeamLogo,
  wnba: getWNBATeamLogo,
  nfl: getNFLTeamLogo,
  cfb: getCFBTeamLogo,
  mcbb: getMCBBTeamLogo,
  wcbb: getWCBBTeamLogo,
  mlb: getMLBTeamLogo,
  nhl: getNHLTeamLogo,
  mch: getMCHTeamLogo,
  wch: getWCHTeamLogo,
};

export function getAwardTeamLogo(
  league: string,
  id: number | null | undefined,
  isDark: boolean,
): ImageSourcePropType | undefined {
  return id && Object.hasOwn(leagueLogos, league)
    ? (leagueLogos[league](id, isDark) ?? undefined)
    : undefined;
}

export function getAwardSchoolLogo(
  league: string,
  team: AwardSchool["team"],
  isDark: boolean,
) {
  return league === "wcbb" && team.logo
    ? { uri: team.logo }
    : getAwardTeamLogo(league, team.id, isDark);
}

export function rankAwardSchools(data: AwardSchool[]) {
  const schools = new Map<string, AwardSchool>();

  for (const row of data) {
    if (!row?.team?.id) continue;
    const key = String(row.team.id);
    const previous = schools.get(key);
    schools.set(key, {
      team: {
        ...previous?.team,
        ...row.team,
        name: previous?.team.name ?? row.team.name,
        shortName: previous?.team.shortName ?? row.team.shortName,
      },
      totalAwards: Math.max(
        previous?.totalAwards ?? 0,
        Number(row.totalAwards ?? 0),
      ),
      uniquePlayers: Math.max(
        previous?.uniquePlayers ?? 0,
        Number(row.uniquePlayers ?? 0),
      ),
    });
  }

  return [...schools.values()].sort(
    (a, b) =>
      b.totalAwards - a.totalAwards ||
      (a.team.name ?? a.team.shortName ?? "").localeCompare(
        b.team.name ?? b.team.shortName ?? "",
      ),
  );
}

export function awardWinnerEntry(row: AwardSeason, index: number) {
  return {
    key: `${row.id}-${row.season}-${index}`,
    name: row.playerName || row.coach || "Unknown winner",
    detail: row.awardTeam?.name || row.team?.name || row.school,
    value: String(row.season ?? "—"),
  };
}

export function championEntry(
  row: ChampionSeason,
  league: string,
  isDark: boolean,
) {
  return {
    key: `${row.season}-${row.id}-${row.selector}`,
    name: row.team?.name || row.champion || "Unknown team",
    detail:
      league === "nfl" && row.notes ? `Super Bowl ${row.notes}` : row.selector,
    value: String(row.season ?? "—"),
  };
}
