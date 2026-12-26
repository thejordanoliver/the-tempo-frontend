import { isAxiosError } from "axios";
import { useTeamMonthSelector } from "hooks/LeagueHooks/useMonthSelector";
import { useVolleyballSchedule } from "hooks/VolleyballHooks/useVolleyball";
import { useMemo } from "react";
import type { VolleyballLeagueKey } from "types/volleyball/volleyball";
import { getFirstSeasonGame } from "utils/games/seasonGames";
import {
  buildScheduleMonthOptions,
  getScheduleGamesForMonth,
  isScheduleOpeningMonth,
} from "utils/teams/teamSchedule";

export function useVolleyballTeamSchedule(
  league: VolleyballLeagueKey,
  teamId: string,
) {
  const schedule = useVolleyballSchedule(league, teamId);
  const { data, error } = schedule;
  const months = useMemo(() => {
    const groups = data?.months ?? [];
    const options = buildScheduleMonthOptions(groups);
    const undated = groups.find((group) => group.key === "unknown");
    if (undated) {
      options.push({
        key: undated.key,
        label: "TBD",
        count: undated.games.length,
      });
    }
    return options;
  }, [data?.months]);
  const { selectedMonthKey, selectMonth } = useTeamMonthSelector({
    months,
    scheduleIdentity: `${league}:${teamId}`,
  });
  const games = useMemo(
    () =>
      selectedMonthKey
        ? getScheduleGamesForMonth(data?.months ?? [], selectedMonthKey)
        : (data?.games ?? []),
    [data, selectedMonthKey],
  );
  const firstSeasonGame = useMemo(
    () => getFirstSeasonGame(data?.games),
    [data?.games],
  );

  return {
    ...schedule,
    team: data?.team ?? null,
    notFound: isAxiosError(error) && error.response?.status === 404,
    games,
    months,
    selectedMonthKey,
    selectMonth,
    firstSeasonGame,
    showCountdown: isScheduleOpeningMonth(firstSeasonGame, selectedMonthKey),
  };
}
