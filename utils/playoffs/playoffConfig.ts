import type { PlayoffLeague } from "types/playoffs";

export const PLAYOFF_ENDPOINTS: Record<PlayoffLeague, string> = {
  cfb: "/api/games/football/cfb/playoffs",
  mlb: "/api/games/baseball/playoffs",
  nba: "/api/games/basketball/nba/playoffs",
  wnba: "/api/games/basketball/wnba/playoffs",
  nfl: "/api/games/football/nfl/playoffs",
  nhl: "/api/games/hockey/nhl/playoffs",
  mcvb: "/api/games/volleyball/mcvb/playoffs",
  wcvb: "/api/games/volleyball/wcvb/playoffs",
};
