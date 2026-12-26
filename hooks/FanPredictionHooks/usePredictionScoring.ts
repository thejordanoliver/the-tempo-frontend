import { useScreenActivity } from "../useScreenActivity";
import { useCallback, useEffect, useState } from "react";
import { fetchPredictionScoring } from "services/fanPredictionsApi";
import type {
  FanPredictionScoring,
  RankedPredictionContext,
} from "types/fanPredictions";

export function usePredictionScoring(
  gameId: number,
  context?: RankedPredictionContext,
) {
  const { active, activeRef } = useScreenActivity();
  const sport = context?.sport;
  const league = context?.league;

  const date = sport === "mma" ? context?.date : undefined;
  const state = context?.state;
  const enabled = Boolean(
    sport &&
      league &&
      Number.isSafeInteger(gameId) &&
      gameId > 0 &&
      (state == null || state === "pre") &&
      (sport !== "mma" || date),
  );
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([gameId, sport, league, date]);
  const [result, setResult] = useState<{
    key: string;
    scoring: FanPredictionScoring | null;
    error: boolean;
  } | null>(null);
  useEffect(() => {
    if (!active || !enabled || !sport || !league) return;
    const controller = new AbortController();
    let pending = false;
    const refresh = async () => {
      if (pending || !activeRef.current) return;
      pending = true;
      try {
        const scoring = await fetchPredictionScoring(
          gameId,
          { sport, league, date },
          controller.signal,
        );
        if (!controller.signal.aborted && activeRef.current)
          setResult({ key, scoring, error: false });
      } catch {
        if (!controller.signal.aborted && activeRef.current)
          setResult((previous) => ({
            key,
            scoring: previous?.key === key ? previous.scoring : null,
            error: true,
          }));
      } finally {
        pending = false;
      }
    };
    void refresh();
    const timer = setInterval(() => {
      void refresh();
    }, 60_000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [gameId, sport, league, date, enabled, key, attempt, active, activeRef]);
  const retryScoring = useCallback(() => setAttempt((value) => value + 1), []);
  return {
    scoring: result?.key === key ? result.scoring : null,
    scoringError: result?.key === key && result.error,
    scoringLoading: enabled && result?.key !== key,
    retryScoring,
  };
}
