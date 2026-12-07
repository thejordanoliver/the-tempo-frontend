import { useEffect, useState } from "react";
import { apiClient } from "utils/apiClient";
import { getErrorMessage } from "utils/games/fanPredictionVotes";

export type PollResult = {
  team_id: string | number;
  votes: number;
};

export type VoteResponse = {
  votes: PollResult[];
  userVote: string | number | null;
};

export const fetchVoteResults = async (
  gameId: number,
  options: { signal?: AbortSignal } = {},
): Promise<VoteResponse> => {
  const res = await apiClient.get(`/api/votes/${gameId}`, {
    signal: options.signal,
  });
  return {
    votes: Array.isArray(res.data.votes) ? res.data.votes : [],
    userVote: res.data.userVote ?? null,
  };
};

export function useGameVoteResults(gameId: number, enabled: boolean) {
  const canLoad = enabled && Number.isSafeInteger(gameId) && gameId > 0;
  const [result, setResult] = useState<{
    gameId: number;
    initialState: VoteResponse | null;
    loadError?: string;
  } | null>(null);
  const current = result?.gameId === gameId ? result : null;

  useEffect(() => {
    if (!canLoad) return;
    const controller = new AbortController();

    async function loadVotes() {
      try {
        const initialState = await fetchVoteResults(gameId, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setResult({ gameId, initialState });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.warn("Vote fetch error", error);
        setResult({
          gameId,
          initialState: null,
          loadError: getErrorMessage(error, "We couldn't load this poll."),
        });
      }
    }

    void loadVotes();
    return () => controller.abort();
  }, [canLoad, gameId]);

  return {
    initialState: current?.initialState ?? null,
    loadError:
      enabled && !canLoad ? "We couldn't load this poll." : current?.loadError,
    votesLoading: canLoad && !current,
  };
}
