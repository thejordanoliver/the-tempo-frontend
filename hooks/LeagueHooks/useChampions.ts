import { useCallback, useEffect, useRef, useState } from "react";
import { apiClient } from "utils/apiClient";

export type ChampionSeason = {
  id: number;
  season: string | number;
  selector?: string | null;
  champion?: string | null;
  era?: string | null;
  league?: string | null;
  team: {
    id: number;
    code: string;
    name: string;
    shortName?: string;
    color?: string;
    logo?: string;
    logoDark?: string;
  } | null;
  notes?: string | null;
};

export type ChampionTeam = {
  team: {
    id: number;
    code: string;
    name: string;
    shortName?: string;
    logo: string | null;
    logoDark: string | null;
    color?: string;
  };
  totalChampionships: number;
};

type Championships = {
  seasons: ChampionSeason[];
  champions: ChampionTeam[];
  topChampions: ChampionTeam[];
};

const emptyChampionships: Championships = {
  seasons: [],
  champions: [],
  topChampions: [],
};

type Options = {
  enabled?: boolean;
  refreshToken?: number;
  league: string;
  season?: string;
};

export function useChampions({
  league,
  enabled = true,
  refreshToken,
  season,
}: Options) {
  const key = `${league}:${season ?? ""}`;
  const request = useRef<AbortController | null>(null);
  const [snapshot, setSnapshot] = useState<{
    key: string;
    data: Championships;
    loading: boolean;
    error: string | null;
  } | null>(null);

  const fetchChampions = useCallback(async () => {
    if (!enabled) return;

    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setSnapshot((previous) => ({
      key,
      data: previous?.key === key ? previous.data : emptyChampionships,
      loading: true,
      error: null,
    }));

    try {
      const { data } = await apiClient.get<Championships>(
        `api/champions/${encodeURIComponent(league)}`,
        {
          signal: controller.signal,
          params: {
            ...(season ? { season } : {}),
            _refresh: refreshToken ?? Date.now(),
          },
        },
      );
      if (controller.signal.aborted) return;

      const champions = Array.isArray(data?.champions) ? data.champions : [];
      setSnapshot({
        key,
        data: {
          seasons: Array.isArray(data?.seasons) ? data.seasons : [],
          champions,
          topChampions: Array.isArray(data?.topChampions)
            ? data.topChampions
            : champions.slice(0, 3),
        },
        loading: false,
        error: null,
      });
    } catch (err) {
      if (controller.signal.aborted) return;
      console.error(`❌ Failed to fetch ${league} champions`, err);
      setSnapshot({
        key,
        data: emptyChampionships,
        loading: false,
        error: `Failed to load ${league} championships`,
      });
    } finally {
      if (request.current === controller) request.current = null;
    }
  }, [league, enabled, refreshToken, season, key]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) return fetchChampions();
    });
    return () => {
      active = false;
      request.current?.abort();
    };
  }, [fetchChampions]);

  const current = snapshot?.key === key ? snapshot : null;
  return {
    ...(current?.data ?? emptyChampionships),
    loading: enabled && (!current || current.loading),
    error: current?.error ?? null,
    refetch: fetchChampions,
  };
}
