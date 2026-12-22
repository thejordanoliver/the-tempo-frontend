import { create } from "zustand";

export type FollowStatus = {
  isFollowing: boolean;
  pending: boolean;
};

export type FollowStatusState = {
  viewerId: string | null;
  sessionVersion: number | null;
  followingIds: ReadonlySet<string> | null;
  statuses: ReadonlyMap<string, FollowStatus>;
  mutationVersion: number;
};

export const useFollowStatusStore = create<FollowStatusState>(() => ({
  viewerId: null,
  sessionVersion: null,
  followingIds: null,
  statuses: new Map(),
  mutationVersion: 0,
}));
