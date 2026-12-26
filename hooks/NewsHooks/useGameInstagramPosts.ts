import { useEffect, useState } from "react";
import { useScreenActivity } from "hooks/useScreenActivity";
import type { InstagramResponse } from "types/instagram";
import type { Team } from "types/team";
import { apiClient } from "utils/apiClient";
import {
  mergeGameInstagramPosts,
  selectGameInstagramPosts,
  type GameInstagramPost,
} from "./gameInstagramPost";

const LIVE_REFRESH_MS = 60_000;
const EMPTY_POSTS: GameInstagramPost[] = [];

interface Options {
  league: string;
  gameId: number;
  startDate?: string;
  home: Team;
  away: Team;
  enabled: boolean;
  isLive: boolean;
}

export function useGameInstagramPosts({
  league,
  gameId,
  startDate,
  home,
  away,
  enabled,
  isLive,
}: Options) {
  const { active, activeRef } = useScreenActivity();
  const kickoff = Date.parse(startDate ?? "");
  const {
    id: homeId,
    code: homeCode,
    name: homeName,
    fullName: homeFullName,
  } = home;
  const {
    id: awayId,
    code: awayCode,
    name: awayName,
    fullName: awayFullName,
  } = away;
  const scope = `${league}:${gameId}:${homeId}:${awayId}:${kickoff}`;
  const [feed, setFeed] = useState<{
    scope: string;
    posts: GameInstagramPost[];
  } | null>(null);

  useEffect(() => {
    if (
      !enabled ||
      !active ||
      (league !== "nfl" && league !== "cfb") ||
      gameId <= 0 ||
      homeId <= 0 ||
      awayId <= 0 ||
      !Number.isFinite(kickoff)
    ) {
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const feeds: { path: string; teamId?: number }[] = [
      {
        path: `/api/instagram/${league}/teams/${homeId}/posts`,
        teamId: homeId,
      },
      {
        path: `/api/instagram/${league}/teams/${awayId}/posts`,
        teamId: awayId,
      },
    ];
    if (league === "nfl") feeds.push({ path: "/api/instagram/nfl/posts" });

    const refresh = async () => {
      if (signal.aborted || !activeRef.current) return;

      const responses = await Promise.allSettled(
        feeds.map(async ({ path, teamId }) => {
          const { data } = await apiClient.get<InstagramResponse>(path, {
            params: { limit: 25 },
            signal,
          });
          return { ...data, teamId };
        }),
      );
      if (signal.aborted || !activeRef.current) return;

      const available = responses.flatMap((response) => {
        if (response.status !== "fulfilled") return [];
        const feed = response.value;
        return typeof feed.username === "string" && Array.isArray(feed.posts)
          ? [feed]
          : [];
      });
      const posts = selectGameInstagramPosts(
        available,
        { id: homeId, code: homeCode, name: homeName, fullName: homeFullName },
        { id: awayId, code: awayCode, name: awayName, fullName: awayFullName },
        kickoff,
      );
      if (posts.length > 0) {
        // Keep posts we already showed if one source fails or its recent feed rolls over.
        setFeed((current) => ({
          scope,
          posts:
            current?.scope === scope
              ? mergeGameInstagramPosts([...posts, ...current.posts])
              : posts,
        }));
      }

      if (isLive) timer = setTimeout(() => void refresh(), LIVE_REFRESH_MS);
    };

    void refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [
    active,
    activeRef,
    awayCode,
    awayFullName,
    awayId,
    awayName,
    enabled,
    gameId,
    homeCode,
    homeFullName,
    homeId,
    homeName,
    isLive,
    kickoff,
    league,
    scope,
  ]);

  return enabled && feed?.scope === scope ? feed.posts : EMPTY_POSTS;
}
