import type { UserFollowCounts } from "types/user";

import { rememberFollowStatuses, toggleUserFollow } from "services/followsApi";
import { useFollowStatusStore } from "store/followStatusStore";
import { apiClient } from "utils/apiClient";
import { isAuthSessionCurrent } from "utils/auth/authSessionLifecycle";
import { useCallback, useEffect, useMemo, useState } from "react";

export type User = UserFollowCounts & {
  id: number | string;
  username: string;
  profile_image: string;
  full_name: string;
  banner_image: string;
  bio?: string | null;
  isFollowing: boolean;
  followsYou?: boolean;
};

type FollowListType = "followers" | "following";

const followersCache = new Map<string, User[]>();
const emptyUsers: User[] = [];
let cacheSessionVersion: number | null = null;

const getErrorMessage = (error: unknown) => {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof error.response === "object" &&
    error.response !== null &&
    "data" in error.response &&
    typeof error.response.data === "object" &&
    error.response.data !== null &&
    "error" in error.response.data &&
    typeof error.response.data.error === "string"
  ) {
    return error.response.data.error;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Error fetching users";
};

const isCanceledRequest = (error: unknown) => {
  if (typeof error !== "object" || error === null) return false;

  return (
    ("code" in error && error.code === "ERR_CANCELED") ||
    ("name" in error && error.name === "CanceledError")
  );
};

export function useFollowers(targetUserId: string, type: FollowListType) {
  const currentUserId = useFollowStatusStore((state) => state.viewerId) ?? "";
  const sessionVersion = useFollowStatusStore((state) => state.sessionVersion);
  const statuses = useFollowStatusStore((state) => state.statuses);
  const mutationVersion = useFollowStatusStore(
    (state) => state.mutationVersion,
  );
  const cacheKey = `${sessionVersion}:${currentUserId}:${targetUserId}:${type}`;

  const [list, setList] = useState(() => ({
    key: cacheKey,
    users: followersCache.get(cacheKey) ?? emptyUsers,
  }));
  const users = list.key === cacheKey ? list.users : emptyUsers;

  const [loading, setLoading] = useState(() => {
    return Boolean(targetUserId) && !followersCache.has(cacheKey);
  });

  const [error, setError] = useState<string | null>(null);

  const isOwnFollowingList =
    type === "following" && targetUserId === currentUserId;
  const { visibleUsers, loadingIds } = useMemo(() => {
    const visibleUsers: User[] = [];
    const loadingIds: string[] = [];

    for (const user of users) {
      const id = String(user.id);
      const status = statuses.get(id);
      if (status?.pending) loadingIds.push(id);
      if (
        isOwnFollowingList &&
        status?.isFollowing === false &&
        !status.pending
      ) {
        continue;
      }
      visibleUsers.push(
        status ? { ...user, isFollowing: status.isFollowing } : user,
      );
    }
    return { visibleUsers, loadingIds };
  }, [isOwnFollowingList, statuses, users]);

  // Show cached users while refreshing in the background.
  useEffect(() => {
    let isActive = true;
    const controller = new AbortController();
    void Promise.resolve().then(() => {
      if (
        !isActive ||
        sessionVersion === null ||
        !isAuthSessionCurrent(sessionVersion)
      )
        return;
      if (cacheSessionVersion !== sessionVersion) {
        followersCache.clear();
        cacheSessionVersion = sessionVersion;
      }
      if (!targetUserId) {
        setList({ key: cacheKey, users: emptyUsers });
        setLoading(false);
        setError(null);
        return;
      }

      const cachedUsers = followersCache.get(cacheKey);
      setList({ key: cacheKey, users: cachedUsers ?? emptyUsers });
      setLoading(!cachedUsers);
      setError(null);

      const snapshot = useFollowStatusStore.getState();
      void apiClient
        .get<User[]>(
          `/api/follows/${encodeURIComponent(targetUserId)}/${type}`,
          { signal: controller.signal },
        )
        .then((res) => {
          if (!isActive || !isAuthSessionCurrent(sessionVersion)) return;
          const nextUsers = Array.isArray(res.data) ? res.data : [];
          rememberFollowStatuses(snapshot, nextUsers);
          followersCache.set(cacheKey, nextUsers);
          setList({ key: cacheKey, users: nextUsers });
        })
        .catch((err) => {
          if (!isActive || isCanceledRequest(err)) return;
          setError(getErrorMessage(err));
        })
        .finally(() => {
          if (!isActive) return;
          setLoading(false);
        });
    });

    return () => {
      isActive = false;
      controller.abort();
    };
  }, [cacheKey, mutationVersion, sessionVersion, targetUserId, type]);

  const toggleFollow = useCallback(
    (followeeId: string) => {
      const user = visibleUsers.find(({ id }) => String(id) === followeeId);
      if (currentUserId && user && typeof user.isFollowing === "boolean") {
        void toggleUserFollow(currentUserId, followeeId, user.isFollowing);
      }
    },
    [currentUserId, visibleUsers],
  );

  return {
    users: visibleUsers,
    currentUserId,
    loadingIds,
    loading,
    error,
    toggleFollow,
  };
}
