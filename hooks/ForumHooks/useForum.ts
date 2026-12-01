import { useBadgeNotifications } from "@/hooks/ForumHooks/useBadgeNotifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type {
  ForumPost,
  ForumPostsResponse,
  UseForumOptions,
} from "types/forum";
import { apiClient } from "utils/apiClient";

const EMPTY_POSTS: ForumPost[] = [];

export function useForum({ teamId, league }: UseForumOptions) {
  const endpoint = league
    ? teamId
      ? `/api/forum/team/${league}/${teamId}`
      : `/api/forum/league/${league}`
    : null;
  const [dataEndpoint, setDataEndpoint] = useState(endpoint);
  const [posts, setPosts] = useState(EMPTY_POSTS);
  const [loading, setLoading] = useState(endpoint !== null);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const activeEndpointRef = useRef(endpoint);
  const nextPageRef = useRef<number | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  const { requestBadgeDataRefresh } = useBadgeNotifications();

  const sameForum = dataEndpoint === endpoint;
  if (!sameForum) {
    setDataEndpoint(endpoint);
    setPosts(EMPTY_POSTS);
    setLoading(endpoint !== null);
    setRefreshing(false);
    setHasMore(false);
    setError(null);
  }

  useEffect(() => {
    AsyncStorage.getItem("userId")
      .then((id) => setCurrentUserId(id ? parseInt(id, 10) : null))
      .catch(() => setCurrentUserId(null));
  }, []);

  useLayoutEffect(() => {
    activeEndpointRef.current = endpoint;
    nextPageRef.current = null;

    return () => {
      activeEndpointRef.current = null;
      requestRef.current?.abort();
      requestRef.current = null;
    };
  }, [endpoint]);

  const fetchPosts = useCallback(
    async (pageNumber = 1, isRefresh = false) => {
      if (
        !endpoint ||
        endpoint !== activeEndpointRef.current ||
        (pageNumber > 1 && requestRef.current)
      ) {
        return;
      }

      // Reloading page one supersedes any pending pagination.
      requestRef.current?.abort();
      const request = new AbortController();
      requestRef.current = request;

      setRefreshing(isRefresh);
      setLoading(pageNumber === 1 && !isRefresh);
      setError(null);

      try {
        const res = await apiClient.get<ForumPostsResponse>(endpoint, {
          signal: request.signal,
          params: { page: pageNumber, limit: 10 },
        });
        if (requestRef.current !== request) return;

        const data = res.data;
        const nextPosts = Array.isArray(data?.posts) ? data.posts : [];

        setPosts((prev) => {
          const currentPosts = pageNumber === 1 ? [] : prev;
          const postIds = new Set(currentPosts.map((post) => String(post.id)));
          const uniquePosts = nextPosts.filter((post) => {
            const id = String(post.id);
            if (postIds.has(id)) return false;
            postIds.add(id);
            return true;
          });
          return [...currentPosts, ...uniquePosts];
        });

        const totalPages = Number(data?.pagination?.totalPages) || 1;
        const canLoadMore = pageNumber < totalPages;
        nextPageRef.current = canLoadMore ? pageNumber + 1 : null;
        setHasMore(canLoadMore);
      } catch (err: any) {
        if (requestRef.current !== request) return;
        console.error("Fetch posts error:", err);
        setError(
          err.response?.data?.error ?? err.message ?? "Error loading posts",
        );
      } finally {
        if (requestRef.current === request) {
          requestRef.current = null;
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [endpoint],
  );

  const refresh = useCallback(() => {
    fetchPosts(1, true);
  }, [fetchPosts]);

  const loadMore = useCallback(() => {
    const nextPage = nextPageRef.current;
    if (nextPage !== null) {
      fetchPosts(nextPage);
    }
  }, [fetchPosts]);

  const deletePost = useCallback(
    async (postId: string) => {
      try {
        await apiClient.delete(`/api/forum/post/${postId}`);
        setPosts((prev) => prev.filter((p) => String(p.id) !== postId));
        requestBadgeDataRefresh();
      } catch (err: any) {
        const message =
          err.response?.data?.error ?? err.message ?? "Failed to delete post";
        console.error("Delete post error:", message);
        throw new Error(message);
      }
    },
    [requestBadgeDataRefresh],
  );

  const prependPost = useCallback((newPost: ForumPost) => {
    setPosts((prev) => [newPost, ...prev]);
  }, []);

  const updatePost = useCallback((updatedPost: ForumPost) => {
    setPosts((prev) =>
      prev.map((post) =>
        String(post.id) === String(updatedPost.id)
          ? { ...post, ...updatedPost }
          : post,
      ),
    );
  }, []);

  return {
    posts: sameForum ? posts : EMPTY_POSTS,
    loading: endpoint !== null && (!sameForum || loading),
    refreshing: sameForum && refreshing,
    error: sameForum ? error : null,
    currentUserId,
    hasMore: sameForum && hasMore,
    fetchPosts,
    refresh,
    loadMore,
    deletePost,
    prependPost,
    updatePost,
  };
}
