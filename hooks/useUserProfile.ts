import { useFavoriteTeamsContext } from "contexts/FavoriteTeamsContext";
import { isFavoriteSportId, type FavoriteSportId } from "constants/leagues";
import { teams } from "constants/teams";
import { cbTeams } from "constants/teamsCB";
import { cfbTeams } from "constants/teamsCFB";
import { mcbbTeams } from "constants/teamsMCBB";
import { mlbTeams } from "constants/teamsMLB";
import { nflTeams } from "constants/teamsNFL";
import { sbTeams } from "constants/teamsSB";
import { soccerTeams } from "constants/teamsSOCC";
import { wcbbTeams } from "constants/teamsWCBB";
import { wnbaTeams } from "constants/teamsWNBA";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated } from "react-native";
import { rememberFollowStatuses, toggleUserFollow } from "services/followsApi";
import { useFollowStatusStore } from "store/followStatusStore";
import { useFollowersStore } from "store/followersStore";
import type { FavoriteLeague, FavoriteTeamKey } from "types/favorites";
import { isFavoriteLeague, normalizeFavoriteTeamKeys } from "types/favorites";
import type { Team as TeamConfig } from "types/team";
import type { Team } from "types/types";
import { apiClient } from "utils/apiClient";
import { isAuthSessionCurrent } from "utils/auth/authSessionLifecycle";
import {
  clearExpiredUserProfileCache,
  getCachedUserProfile,
  setCachedUserProfile,
  USER_PROFILE_CACHE_VERSION,
  type CachedUserProfilePayload,
  type UserProfileCacheState,
} from "utils/profile/userProfileCache";

type TeamLookupItem = TeamConfig;

type UserProfileResponse = {
  id?: number | string | null;
  username?: string | null;
  fullName?: string | null;
  full_name?: string | null;
  bio?: string | null;
  instagramHandle?: string | null;
  profileImage?: string | null;
  profile_image?: string | null;
  bannerImage?: string | null;
  banner_image?: string | null;
  followersCount?: number | null;
  followingCount?: number | null;
  favoriteTeams?: unknown;
  favoriteSports?: unknown;
  isFollowing?: boolean | null;
  isBlockedByViewer?: boolean | null;
  hasBlockedViewer?: boolean | null;
  canInteract?: boolean | null;
  updatedAt?: string | null;
  updated_at?: string | null;
};

type DisplayProfile = {
  id: string;
  username: string | null;
  fullName: string | null;
  bio: string | null;
  instagramHandle: string | null;
  profileImage: string | null;
  bannerImage: string | null;
  favoriteTeams: FavoriteTeamKey[];
  favoriteSports: FavoriteSportId[];
  updatedAt: string | null;
};

const createTeamLookup = <T extends TeamLookupItem>(teamList: readonly T[]) => {
  const lookup = new Map<string, T>();

  teamList.forEach((team) => {
    const id = team.id;
    if (id !== undefined && id !== null) {
      lookup.set(String(id), team);
    }
  });

  return lookup;
};

function parseString(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  if (!trimmed || trimmed === "null" || trimmed === "undefined") return null;

  return value;
}

function parseImageUrl(url: unknown): string | null {
  const parsed = parseString(url);
  if (!parsed?.startsWith("http")) return null;
  return parsed;
}

function normalizeFavoriteTeams(value: unknown): FavoriteTeamKey[] {
  return normalizeFavoriteTeamKeys(value);
}

function normalizeFavoriteSports(value: unknown): FavoriteSportId[] {
  if (!Array.isArray(value)) return [];

  return Array.from(new Set(value.filter(isFavoriteSportId)));
}

function parseProfileId(value: unknown, fallback: string): string {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return parseString(value) ?? fallback;
}

function parseCount(value: number | null | undefined): number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : 0;
}

function parseUpdatedAt(data: UserProfileResponse): string | null {
  return parseString(data.updatedAt ?? data.updated_at);
}

function normalizeDisplayProfile(
  data: UserProfileResponse,
  fallbackUserId: string,
): DisplayProfile {
  return {
    id: parseProfileId(data.id, fallbackUserId),
    username: parseString(data.username),
    fullName: parseString(data.fullName ?? data.full_name),
    bio: parseString(data.bio),
    instagramHandle: parseString(data.instagramHandle),
    profileImage: parseImageUrl(data.profileImage ?? data.profile_image),
    bannerImage: parseImageUrl(data.bannerImage ?? data.banner_image),
    favoriteTeams: normalizeFavoriteTeams(data.favoriteTeams),
    favoriteSports: normalizeFavoriteSports(data.favoriteSports),
    updatedAt: parseUpdatedAt(data),
  };
}

function buildCachedProfilePayload(
  profile: DisplayProfile,
): CachedUserProfilePayload {
  return {
    id: profile.id,
    username: profile.username,
    fullName: profile.fullName,
    bio: profile.bio,
    instagramHandle: profile.instagramHandle,
    profileImage: profile.profileImage,
    bannerImage: profile.bannerImage,
    favoriteTeams: profile.favoriteTeams,
    favoriteSports: profile.favoriteSports,
    updatedAt: profile.updatedAt,
    cachedAt: Date.now(),
    version: USER_PROFILE_CACHE_VERSION,
  };
}

function getUpdatedAtTime(value?: string | null): number | null {
  if (!value) return null;

  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function shouldPreferCachedDisplay(
  cachedProfile: CachedUserProfilePayload | null,
  freshProfile: DisplayProfile,
) {
  const cachedUpdatedAt = getUpdatedAtTime(cachedProfile?.updatedAt);
  const freshUpdatedAt = getUpdatedAtTime(freshProfile.updatedAt);

  return (
    cachedUpdatedAt !== null &&
    freshUpdatedAt !== null &&
    cachedUpdatedAt > freshUpdatedAt
  );
}

export type UseUserProfileOptions = {
  initialProfile?: Partial<
    Pick<
      DisplayProfile,
      "username" | "fullName" | "bio" | "profileImage" | "bannerImage"
    >
  >;
  initialIsFollowing?: boolean;
  initialFollowersCount?: number;
  initialFollowingCount?: number;
};

export function useUserProfile(
  userId?: string,
  options: UseUserProfileOptions = {},
) {
  const [initialCounts] = useState(() => ({
    followers: {
      count: options.initialFollowersCount,
      isFollowing: options.initialIsFollowing,
    },
    following: parseCount(options.initialFollowingCount),
  }));
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasCachedProfile, setHasCachedProfile] = useState(false);
  const [cacheState, setCacheState] = useState<UserProfileCacheState>("none");
  const viewerId = useFollowStatusStore((state) => state.viewerId);
  const sessionVersion = useFollowStatusStore((state) => state.sessionVersion);
  const followStatus = useFollowStatusStore((state) =>
    userId ? state.statuses.get(userId) : undefined,
  );
  const isInFollowingList = useFollowStatusStore((state) =>
    userId ? state.followingIds?.has(userId) : undefined,
  );
  const currentUserId = viewerId ? Number(viewerId) : null;
  const isFollowing = viewerId
    ? (followStatus?.isFollowing ??
      isInFollowingList ??
      options.initialIsFollowing ??
      null)
    : null;

  const [initialProfile] = useState(() =>
    normalizeDisplayProfile(options.initialProfile ?? {}, userId ?? ""),
  );
  const [username, setUsername] = useState<string | null>(
    initialProfile.username,
  );
  const [fullName, setFullName] = useState<string | null>(
    initialProfile.fullName,
  );
  const [bio, setBio] = useState<string | null>(initialProfile.bio);
  const [instagramHandle, setInstagramHandle] = useState(initialProfile.instagramHandle);
  const [profileImage, setProfileImage] = useState<string | null>(
    initialProfile.profileImage,
  );
  const [bannerImage, setBannerImage] = useState<string | null>(
    initialProfile.bannerImage,
  );

  const [followerSnapshot, setFollowerSnapshot] = useState(
    initialCounts.followers,
  );
  const [followingCount, setFollowingCount] = useState(initialCounts.following);
  const [favoriteTeams, setFavoriteTeams] = useState<FavoriteTeamKey[]>([]);
  const [favoriteSports, setFavoriteSports] = useState<FavoriteSportId[]>([]);

  const [isBlockedByViewer, setIsBlockedByViewer] = useState(false);
  const [hasBlockedViewer, setHasBlockedViewer] = useState(false);
  const canInteract = !isBlockedByViewer && !hasBlockedViewer;
  const followersCount = Math.max(
    (followerSnapshot.count ?? 0) +
      (followerSnapshot.isFollowing === undefined || isFollowing === null
        ? 0
        : Number(isFollowing) - Number(followerSnapshot.isFollowing)),
    0,
  );

  const [fadeAnim] = useState(() => new Animated.Value(1));
  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const activeProfileKeyRef = useRef<string | null>(null);
  const lastLoadedProfileKeyRef = useRef<string | null>(null);

  const { shouldRestore, targetUserId, type, openModal, clearRestore } =
    useFollowersStore();

  const { allTeams } = useFavoriteTeamsContext();
  const teamLookups = useMemo<
    Record<FavoriteLeague, Map<string, TeamLookupItem>>
  >(
    () => ({
      nba: createTeamLookup(teams),
      wnba: createTeamLookup(wnbaTeams),
      nfl: createTeamLookup(nflTeams),
      cfb: createTeamLookup(cfbTeams),
      mcbb: createTeamLookup(mcbbTeams),
      wcbb: createTeamLookup(wcbbTeams),
      mlb: createTeamLookup(mlbTeams),
      cb: createTeamLookup(cbTeams),
      sb: createTeamLookup(sbTeams),
      nhl: createTeamLookup(allTeams.filter((team) => team.league === "nhl")),
      mch: createTeamLookup(allTeams.filter((team) => team.league === "mch")),
      wch: createTeamLookup(allTeams.filter((team) => team.league === "wch")),
      socc: createTeamLookup(soccerTeams),
      mcvb: createTeamLookup(allTeams.filter((team) => team.league === "mcvb")),
      wcvb: createTeamLookup(allTeams.filter((team) => team.league === "wcvb")),
    }),
    [allTeams],
  );

  const activeProfileKey =
    userId && sessionVersion !== null
      ? `${sessionVersion}:${viewerId ?? "guest"}:${userId}`
      : null;

  useEffect(() => {
    activeProfileKeyRef.current = activeProfileKey;
  }, [activeProfileKey]);

  const resetProfileState = useCallback(() => {
    setUsername(userId === initialProfile.id ? initialProfile.username : null);
    setFullName(userId === initialProfile.id ? initialProfile.fullName : null);
    setBio(userId === initialProfile.id ? initialProfile.bio : null);
    setInstagramHandle(userId === initialProfile.id ? initialProfile.instagramHandle : null);
    setProfileImage(
      userId === initialProfile.id ? initialProfile.profileImage : null,
    );
    setBannerImage(
      userId === initialProfile.id ? initialProfile.bannerImage : null,
    );
    setFollowerSnapshot(initialCounts.followers);
    setFollowingCount(initialCounts.following);
    setFavoriteTeams([]);
    setFavoriteSports([]);
    setIsBlockedByViewer(false);
    setHasBlockedViewer(false);
  }, [initialCounts, initialProfile, userId]);

  const applyDisplayProfile = useCallback(
    (profile: DisplayProfile | CachedUserProfilePayload) => {
      setUsername(profile.username);
      setFullName(profile.fullName);
      setBio(profile.bio);
      setInstagramHandle(profile.instagramHandle);
      setProfileImage(profile.profileImage);
      setBannerImage(profile.bannerImage);
      setFavoriteTeams(profile.favoriteTeams);
      setFavoriteSports(profile.favoriteSports);
    },
    [],
  );

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    void clearExpiredUserProfileCache();
  }, []);

  const fetchUserData = useCallback(
    async (options?: { hydrateCache?: boolean }) => {
      if (!userId) {
        requestIdRef.current += 1;
        lastLoadedProfileKeyRef.current = null;
        resetProfileState();
        setHasCachedProfile(false);
        setCacheState("none");
        setIsRefreshing(false);
        setIsLoading(false);
        return;
      }

      if (!activeProfileKey || sessionVersion === null) return;

      const requestId = ++requestIdRef.current;
      const profileKey = activeProfileKey;
      const isCurrentRequest = () =>
        isMountedRef.current &&
        requestId === requestIdRef.current &&
        activeProfileKeyRef.current === profileKey &&
        isAuthSessionCurrent(sessionVersion);
      const shouldShowInitialLoading =
        lastLoadedProfileKeyRef.current !== profileKey;
      let cachedProfile: CachedUserProfilePayload | null = null;
      let didHydrateCache = false;

      if (shouldShowInitialLoading) {
        resetProfileState();
        setHasCachedProfile(false);
        setCacheState("none");
        setIsRefreshing(false);
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }

      if (options?.hydrateCache !== false) {
        const cachedResult = await getCachedUserProfile(userId);

        if (!isCurrentRequest()) return;

        if (cachedResult) {
          cachedProfile = cachedResult.profile;
          didHydrateCache = true;
          applyDisplayProfile(cachedResult.profile);
          setHasCachedProfile(true);
          setCacheState(cachedResult.cacheState);
          setIsLoading(false);
          setIsRefreshing(true);
          lastLoadedProfileKeyRef.current = profileKey;
        }
      }

      try {
        const followSnapshot = useFollowStatusStore.getState();
        const { data } = await apiClient.get<UserProfileResponse>(
          `/api/users/id/${encodeURIComponent(userId)}`,
        );

        if (!isCurrentRequest()) return;

        const freshProfile = normalizeDisplayProfile(data, userId);
        const displayProfile =
          cachedProfile &&
          shouldPreferCachedDisplay(cachedProfile, freshProfile)
            ? cachedProfile
            : freshProfile;

        applyDisplayProfile(displayProfile);
        setFollowerSnapshot({
          count: parseCount(data.followersCount),
          isFollowing: data.isFollowing ?? undefined,
        });
        setFollowingCount(parseCount(data.followingCount));
        rememberFollowStatuses(followSnapshot, [
          { id: userId, isFollowing: data.isFollowing },
        ]);
        setIsBlockedByViewer(Boolean(data.isBlockedByViewer));
        setHasBlockedViewer(Boolean(data.hasBlockedViewer));
        setHasCachedProfile(true);
        if (displayProfile !== cachedProfile) {
          setCacheState("fresh");
        }
        lastLoadedProfileKeyRef.current = profileKey;

        await setCachedUserProfile(
          userId,
          buildCachedProfilePayload(freshProfile),
        );
      } catch (error) {
        if (!isCurrentRequest()) return;

        console.warn("Failed to load user profile", error);

        if (shouldShowInitialLoading && !didHydrateCache) {
          resetProfileState();
          setHasCachedProfile(false);
          setCacheState("none");
          lastLoadedProfileKeyRef.current = null;
        }
      } finally {
        if (isCurrentRequest()) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [
      activeProfileKey,
      applyDisplayProfile,
      resetProfileState,
      sessionVersion,
      userId,
    ],
  );

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      if (
        activeProfileKey &&
        lastLoadedProfileKeyRef.current === activeProfileKey
      )
        return;
      void fetchUserData();
    });

    return () => {
      cancelled = true;
    };
  }, [activeProfileKey, fetchUserData]);

  useFocusEffect(
    useCallback(() => {
      if (shouldRestore && targetUserId) {
        clearRestore();
        openModal(type, targetUserId, currentUserId?.toString());
      }
    }, [
      shouldRestore,
      targetUserId,
      type,
      currentUserId,
      openModal,
      clearRestore,
    ]),
  );

  const toggleFollow = useCallback(() => {
    if (viewerId && userId && isFollowing !== null && canInteract) {
      setFollowerSnapshot((snapshot) =>
        snapshot.count !== undefined && snapshot.isFollowing === undefined
          ? { ...snapshot, isFollowing }
          : snapshot,
      );
      void toggleUserFollow(viewerId, userId, isFollowing);
    }
  }, [canInteract, isFollowing, userId, viewerId]);

  const favoriteTeamsWithLeague = useMemo<Team[]>(
    () =>
      favoriteTeams
        .map((favorite): Team | null => {
          const [league, id] = favorite.split(":");
          if (!league || !id || !isFavoriteLeague(league)) {
            return null;
          }

          const team = teamLookups[league].get(id);
          return team
            ? {
                ...team,
                city: team.city ?? undefined,
                location: team.location ?? undefined,
                league,
              }
            : null;
        })
        .filter((team): team is Team => team !== null),
    [favoriteTeams, teamLookups],
  );

  const refreshProfile = useCallback(
    () => fetchUserData({ hydrateCache: false }),
    [fetchUserData],
  );

  return {
    isLoading,
    isRefreshing,
    hasCachedProfile,
    cacheState,
    username,
    fullName,
    bio,
    instagramHandle,
    profileImage,
    bannerImage,
    followersCount,
    followingCount,
    isFollowing,
    isBlockedByViewer,
    hasBlockedViewer,
    canInteract,
    followLoading: followStatus?.pending ?? false,
    favoriteTeamsWithLeague,
    favoriteSports,
    favoriteSportsLoading: isLoading,
    favoriteSportsReady: hasCachedProfile,
    fadeAnim,
    currentUserId,

    toggleFollow,
    refreshProfile,
    fetchUserData,
  };
}
