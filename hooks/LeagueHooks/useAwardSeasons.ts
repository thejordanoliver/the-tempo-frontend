import { useCallback, useEffect, useState } from "react";
import type { AwardCategory, AwardSeason } from "types/types";
import { apiClient } from "utils/apiClient";

type Options = {
  category?: AwardCategory;
  league?: string;
  playerId?: string; // NBA only
  season?: string;
  enabled?: boolean;
};

type AwardSeasonsResponse =
  | Partial<Record<Exclude<AwardCategory, "all">, AwardSeason[]>>
  | { success: true; data: AwardSeason[] };

export function useAwardSeasons(options: Options = {}) {
  const {
    league = "nba",
    category = "all",
    playerId,
    season,
    enabled = true,
  } = options;

  const [data, setData] = useState<AwardSeason[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAwards = useCallback(async () => {
    if (!enabled) return;

    try {
      setLoading(true);
      setError(null);

      const params: Record<string, string | number> = {
        type: category,
      };

      if (league === "nba" && playerId) {
        params.playerId = playerId;
      }

      if (season) {
        params.season = season;
      }

      const { data: payload } = await apiClient.get<AwardSeasonsResponse>(
        `api/${league}/award-seasons`,
        { params },
      );

      const normalized =
        "success" in payload
          ? payload.data
          : category === "all"
            ? Object.values(payload).flat()
            : (payload[category] ?? []);

      setData(normalized);
    } catch (err) {
      console.error("❌ Failed to fetch award seasons", err);
      setError("Failed to load award seasons");
    } finally {
      setLoading(false);
    }
  }, [league, category, playerId, season, enabled]);

  useEffect(() => {
    void Promise.resolve().then(() => fetchAwards());
  }, [fetchAwards]);

  return {
    data,
    loading,
    error,
    refetch: fetchAwards,
  };
}
