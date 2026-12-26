export type GameTeamId = string | number | null | undefined;

export function gameTeamIdsMatch(
  first: GameTeamId,
  second: GameTeamId,
): boolean {
  const firstId = String(first ?? "").trim();
  const secondId = String(second ?? "").trim();
  return firstId !== "" && secondId !== "" && firstId === secondId;
}

export function hasValidGameTeamIds(awayId: GameTeamId, homeId: GameTeamId) {
  return (
    /^[1-9]\d*$/.test(String(awayId)) &&
    /^[1-9]\d*$/.test(String(homeId)) &&
    !gameTeamIdsMatch(awayId, homeId)
  );
}

/** Match normalized backend team IDs without consulting provider aliases or array order. */
export function resolveGameTeamGroups<T extends { team: { id?: GameTeamId } }>(
  groups: readonly T[],
  awayId: GameTeamId,
  homeId: GameTeamId,
): { away: T | undefined; home: T | undefined } {
  const away = groups.find((group) => gameTeamIdsMatch(group.team.id, awayId));
  const home = groups.find(
    (group) => group !== away && gameTeamIdsMatch(group.team.id, homeId),
  );
  return { away, home };
}
