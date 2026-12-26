import { emptyHomeTeam } from "types/team";
import type { Team } from "types/basketball/basketball";
import { resolveImage } from "utils/customheader/utils";

export function getEyblTeamLogo(team: Team, isDark: boolean) {
  const logo = isDark ? team?.logoDark || team?.logo : team?.logo;
  return resolveImage(logo) ?? emptyHomeTeam.logo;
}
