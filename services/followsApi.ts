import {
  useFollowStatusStore,
  type FollowStatus,
  type FollowStatusState,
} from "store/followStatusStore";
import { useProfileRefreshStore } from "store/profileRefreshStore";
import { apiClient } from "utils/apiClient";
import { isAuthSessionCurrent } from "utils/auth/authSessionLifecycle";

type FollowSnapshot = {
  id: string | number;
  isFollowing?: boolean | null;
};

function isSameViewer(state: FollowStatusState, snapshot: FollowStatusState) {
  return (
    state.viewerId !== null &&
    state.viewerId === snapshot.viewerId &&
    state.sessionVersion === snapshot.sessionVersion &&
    state.sessionVersion !== null &&
    isAuthSessionCurrent(state.sessionVersion)
  );
}

export async function preloadFollowing(
  viewerId: string | null,
  sessionVersion: number,
  signal: AbortSignal,
) {
  if (!isAuthSessionCurrent(sessionVersion)) return;
  const previous = useFollowStatusStore.getState();
  if (
    viewerId !== previous.viewerId ||
    sessionVersion !== previous.sessionVersion
  ) {
    useFollowStatusStore.setState({
      viewerId,
      sessionVersion,
      followingIds: null,
      statuses: new Map(),
      mutationVersion: 0,
    });
  }
  if (!viewerId || useFollowStatusStore.getState().followingIds !== null)
    return;

  const snapshot = useFollowStatusStore.getState();
  try {
    const { data } = await apiClient.get<FollowSnapshot[]>(
      `/api/follows/${encodeURIComponent(viewerId)}/following`,
      { signal },
    );
    if (
      signal.aborted ||
      !isSameViewer(useFollowStatusStore.getState(), snapshot) ||
      !Array.isArray(data)
    ) {
      return;
    }
    useFollowStatusStore.setState({
      followingIds: new Set(data.map((user) => String(user.id))),
    });
  } catch {
    // Profiles and follower lists can still load their own follow status.
  }
}

export function rememberFollowStatuses(
  snapshot: FollowStatusState,
  users: readonly FollowSnapshot[],
) {
  const current = useFollowStatusStore.getState();
  if (!isSameViewer(current, snapshot)) return;

  let statuses: Map<string, FollowStatus> | undefined;
  for (const { id, isFollowing } of users) {
    const key = String(id);
    const status = current.statuses.get(key);

    // A read started before or during a mutation can return the old state.
    if (
      status !== snapshot.statuses.get(key) ||
      status?.pending ||
      typeof isFollowing !== "boolean" ||
      status?.isFollowing === isFollowing
    ) {
      continue;
    }
    statuses ??= new Map(current.statuses);
    statuses.set(key, { isFollowing, pending: false });
  }

  if (statuses) useFollowStatusStore.setState({ statuses });
}

export async function toggleUserFollow(
  viewerId: string,
  targetId: string,
  fallbackIsFollowing: boolean,
) {
  const snapshot = useFollowStatusStore.getState();
  const status = snapshot.statuses.get(targetId);
  if (
    snapshot.viewerId !== viewerId ||
    snapshot.sessionVersion === null ||
    !isAuthSessionCurrent(snapshot.sessionVersion) ||
    viewerId === targetId ||
    status?.pending
  ) {
    return;
  }

  const previous = status?.isFollowing ?? fallbackIsFollowing;
  const optimistic = { isFollowing: !previous, pending: true };
  useFollowStatusStore.setState({
    statuses: new Map(snapshot.statuses).set(targetId, optimistic),
  });

  let isFollowing = previous;
  let saved = false;
  try {
    const { data } = await apiClient.post<{ isFollowing: boolean }>(
      "/api/follows/toggle",
      { followeeId: targetId, isFollowing: optimistic.isFollowing },
    );
    if (typeof data.isFollowing === "boolean") {
      isFollowing = data.isFollowing;
      saved = isFollowing !== previous;
    }
  } catch (error) {
    if (isSameViewer(useFollowStatusStore.getState(), snapshot)) {
      console.warn("Failed to update follow status", error);
    }
  }

  const current = useFollowStatusStore.getState();
  if (!isSameViewer(current, snapshot)) return;

  useFollowStatusStore.setState({
    statuses: new Map(current.statuses).set(targetId, {
      isFollowing,
      pending: false,
    }),
    mutationVersion: current.mutationVersion + Number(saved),
  });
  if (saved) useProfileRefreshStore.getState().requestProfileRefresh();
}
