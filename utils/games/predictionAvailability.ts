import type { FanPredictionInput } from "hooks/FanPredictionHooks/useFanPrediction";
import type { FanPredictionPick } from "types/fanPredictions";
import { isSameTeamId } from "./fanPredictionVotes";
import { hasValidGameTeamIds } from "./gameTeamIdentity";

export function canShowFanPrediction({
  awayId,
  homeId,
  initialState,
  loadError,
  scoring,
  state,
}: Pick<
  FanPredictionInput,
  "awayId" | "homeId" | "initialState" | "loadError" | "scoring" | "state"
>) {
  const savedPick = initialState?.userVote;
  return (
    !loadError &&
    (state !== "pre" || scoring != null) &&
    hasValidGameTeamIds(awayId, homeId) &&
    (savedPick == null ||
      isSameTeamId(savedPick, awayId) ||
      isSameTeamId(savedPick, homeId))
  );
}

export function isUnavailablePrediction(
  pick: Pick<FanPredictionPick, "statusDescription">,
) {
  return /postponed|cancelled|canceled|abandoned|no contest/i.test(
    pick.statusDescription ?? "",
  );
}
