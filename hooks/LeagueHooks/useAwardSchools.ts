import { useCallback, useEffect, useRef, useState } from "react";
import { apiClient } from "utils/apiClient";

export type AwardSchool = {
  team: {
    id: number;
    code: string;
    name: string;
    shortName?: string | null;
    conference?: string;
    color?: string;
    logo: string | null;
    logoDark: string | null;
  };
  totalAwards: number;
  uniquePlayers: number;
};
type AwardSchoolsLeague = "cfb" | "mcbb" | "wcbb";

type Options = {
  league?: AwardSchoolsLeague;
  category?: string;
  enabled?: boolean;
  refreshToken?: number;
};

export function useAwardSchools(options: Options = {}) {
  const {
    league = "cfb",
    category = "all",
    enabled = true,
    refreshToken,
  } = options;

  const key = `${league}:${category}`;
  const request = useRef<AbortController | null>(null);
  const [snapshot, setSnapshot] = useState<{
    key: string;
    data: AwardSchool[];
    loading: boolean;
    error: string | null;
  } | null>(null);

  const fetchSchools = useCallback(async () => {
    if (!enabled) return;

    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setSnapshot((previous) => ({
      key,
      data: previous?.key === key ? previous.data : [],
      loading: true,
      error: null,
    }));

    try {
      const res = await apiClient.get<AwardSchool[]>(
        `api/${league}/award-seasons/schools`,
        {
          signal: controller.signal,
          params: {
            type: category,
            _refresh: refreshToken ?? Date.now(),
          },
        },
      );

      if (!controller.signal.aborted) {
        setSnapshot({
          key,
          data: Array.isArray(res.data) ? res.data : [],
          loading: false,
          error: null,
        });
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      console.error(
        `❌ Failed to fetch ${league.toUpperCase()} award schools`,
        err,
      );
      setSnapshot({
        key,
        data: [],
        loading: false,
        error: "Failed to load award schools",
      });
    } finally {
      if (request.current === controller) request.current = null;
    }
  }, [league, category, enabled, refreshToken, key]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) return fetchSchools();
    });
    return () => {
      active = false;
      request.current?.abort();
    };
  }, [fetchSchools]);

  const current = snapshot?.key === key ? snapshot : null;
  return {
    data: current?.data ?? [],
    loading: enabled && (!current || current.loading),
    error: current?.error ?? null,
    refetch: fetchSchools,
  };
}
