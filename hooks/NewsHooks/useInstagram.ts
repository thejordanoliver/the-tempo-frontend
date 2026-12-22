import type {
  InstagramResponse,
  InstagramPost,
  UseInstagramResult,
} from "@/types/instagram";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiClient } from "utils/apiClient";

interface InstagramState {
  account: string;
  data: InstagramResponse | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
}

const EMPTY_POSTS: InstagramPost[] = [];

export default function useInstagram(
  username?: string | null,
  enabled = true,
): UseInstagramResult {
  const normalizedUsername = (username ?? "")
    .trim()
    .replace(/^@/, "")
    .toLowerCase();

  const canFetch = enabled && !!normalizedUsername;

  const [state, setState] = useState<InstagramState>({
    account: normalizedUsername,
    data: null,
    loading: canFetch,
    refreshing: false,
    error: null,
  });

  const controllerRef = useRef<AbortController | null>(null);

  const fetchPosts = useCallback(async (): Promise<void> => {
    controllerRef.current?.abort();

    if (!canFetch) {
      setState({
        account: normalizedUsername,
        data: null,
        loading: false,
        refreshing: false,
        error: null,
      });

      return;
    }

    const controller = new AbortController();
    controllerRef.current = controller;

    setState((previous) => {
      const existingData =
        previous.account === normalizedUsername ? previous.data : null;

      return {
        account: normalizedUsername,
        data: existingData,
        loading: !existingData,
        refreshing: !!existingData,
        error: null,
      };
    });

    try {
      const response = await apiClient.get<InstagramResponse>(
        `/api/instagram/${encodeURIComponent(normalizedUsername)}/posts`,
        {
          signal: controller.signal,
        },
      );

      if (controller.signal.aborted) return;

      const data = response.data;

      if (!Array.isArray(data?.posts)) {
        throw new Error("Invalid Instagram response.");
      }

      // Remove duplicate posts.
      const uniquePosts = Array.from(
        new Map(data.posts.map((post) => [post.id, post])).values(),
      );

      // Sort newest posts first.
      const sortedPosts = uniquePosts.sort(
        (a, b) =>
          new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
      );

      setState({
        account: normalizedUsername,
        data: {
          username: data.username,
          profilePictureUrl: data.profilePictureUrl,
          posts: sortedPosts,
        },
        loading: false,
        refreshing: false,
        error: null,
      });
    } catch (error: unknown) {
      if (controller.signal.aborted) return;

      const message =
        error instanceof Error
          ? error.message
          : "Failed to fetch Instagram posts.";

      setState((previous) => ({
        ...previous,
        loading: false,
        refreshing: false,
        error: message,
      }));
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
    }
  }, [normalizedUsername, canFetch]);

  useEffect(() => {
    let active = true;

    queueMicrotask(() => {
      if (active) void fetchPosts();
    });

    return () => {
      active = false;
      controllerRef.current?.abort();
    };
  }, [fetchPosts]);

  const isCurrentAccount = state.account === normalizedUsername;

  const data = canFetch && isCurrentAccount ? state.data : null;

  const posts = data?.posts ?? EMPTY_POSTS;

  return {
    username: data?.username ?? null,
    profilePictureUrl: data?.profilePictureUrl ?? null,
    posts,
    count: posts.length,
    loading: canFetch && (!isCurrentAccount || state.loading),
    refreshing: canFetch && isCurrentAccount && state.refreshing,
    error: canFetch && isCurrentAccount ? state.error : null,
    refetch: fetchPosts,
  };
}
