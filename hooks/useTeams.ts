import { TeamDetails } from "@/types/team";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiClient } from "utils/apiClient";

type TeamDetailsResponse = {
  success: boolean;
  count?: number;
  league: string;
  team: TeamDetails;
};

type TeamsResponse = {
  success: boolean;
  count: number;
  league: string;
  teams: TeamDetails[];
};

type ErrorResponse = {
  success?: boolean;
  error?: string;
  details?: string;
};

type UseTeamDetailsResult = {
  teamDetails: TeamDetails | null;
  teamCount: number;
  leagueName: string | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

export default function useTeams(
  league: string,
  teamId?: string | number,
): UseTeamDetailsResult {
  const [teamDetails, setTeamDetails] = useState<TeamDetails | null>(null);
  const [teamCount, setTeamCount] = useState(0);
  const [leagueName, setLeagueName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Track active requests.
  const requestIdRef = useRef(0);

  // Invalidate pending requests without accessing the ref
  // directly inside the effect cleanup.
  const invalidateRequests = useCallback(() => {
    requestIdRef.current += 1;
  }, []);

  const fetchTeamDetails = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (!league) {
      setTeamDetails(null);
      setTeamCount(0);
      setLeagueName(null);
      setError(null);
      setLoading(false);
      return;
    }

    const hasTeamId = teamId !== undefined && teamId !== null && teamId !== "";

    const encodedLeague = encodeURIComponent(league);

    try {
      setLoading(true);
      setError(null);

      if (hasTeamId) {
        // Fetch individual team details.
        const { data } = await apiClient.get<TeamDetailsResponse>(
          `api/teams/${encodedLeague}/${encodeURIComponent(teamId)}`,
        );

        if (requestId !== requestIdRef.current) {
          return;
        }

        setTeamDetails(data.team ?? null);
        setTeamCount(data.count ?? 0);
        setLeagueName(data.league ?? null);
      } else {
        // Fetch league-level team count.
        const { data } = await apiClient.get<TeamsResponse>(
          `api/teams/${encodedLeague}`,
        );

        if (requestId !== requestIdRef.current) {
          return;
        }

        setTeamDetails(null);
        setTeamCount(data.count ?? data.teams?.length ?? 0);
        setLeagueName(data.league ?? null);
      }
    } catch (requestError: unknown) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      const axiosLikeError = requestError as {
        message?: string;
        response?: {
          status?: number;
          data?: ErrorResponse;
        };
      };

      setTeamDetails(null);
      setTeamCount(0);
      setLeagueName(null);

      if (axiosLikeError.response?.status === 404) {
        setError(null);
        return;
      }

      const responseData = axiosLikeError.response?.data;

      const message =
        responseData?.error ||
        responseData?.details ||
        axiosLikeError.message ||
        "Failed to fetch team details";

      setError(message);

      console.error(
        `Error fetching ${league}${hasTeamId ? ` team ${teamId}` : " teams"}:`,
        requestError,
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [league, teamId]);

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (!cancelled) {
        return fetchTeamDetails();
      }
    });

    return () => {
      cancelled = true;
      invalidateRequests();
    };
  }, [fetchTeamDetails, invalidateRequests]);

  return {
    teamDetails,
    teamCount,
    leagueName,
    loading,
    error,
    refetch: fetchTeamDetails,
  };
}
