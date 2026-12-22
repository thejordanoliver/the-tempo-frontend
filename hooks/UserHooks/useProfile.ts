import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiClient, subscribeAuthSession } from "utils/apiClient";
import {
  getAuthSessionVersion,
  isAuthSessionCurrent,
  withAuthStorageLock,
} from "utils/auth/authSessionLifecycle";

function parseImageUrl(url: string | null | undefined): string | null {
  if (!url || url === "null" || url === "undefined") return null;
  if (!url.startsWith("http")) return null;
  return url;
}

function parseString(value: string | null | undefined): string | null {
  if (!value || value === "null" || value === "undefined") return null;
  return value;
}

type ProfileResponse = {
  id: number;
  username: string;
  fullName?: string;
  full_name?: string;
  bio?: string | null;
  instagramHandle?: string | null;
  profileImage?: string | null;
  profile_image?: string | null;
  bannerImage?: string | null;
  banner_image?: string | null;
  followersCount?: number;
  followingCount?: number;
};

type ProfileSnapshot = {
  currentUserId: number | null;
  username: string | null;
  fullName: string | null;
  bio: string | null;
  instagramHandle: string | null;
  profileImage: string | null;
  bannerImage: string | null;
  followersCount: number;
  followingCount: number;
};

const emptyProfile: ProfileSnapshot = {
  currentUserId: null,
  username: null,
  fullName: null,
  bio: null,
  instagramHandle: null,
  profileImage: null,
  bannerImage: null,
  followersCount: 0,
  followingCount: 0,
};

type ProfileRequest = {
  version: number;
  controller: AbortController;
};

export function useProfile() {
  const [isLoading, setIsLoading] = useState(true);
  const [profile, setProfile] = useState(emptyProfile);
  const [profileSessionVersion, setProfileSessionVersion] = useState<
    number | null
  >(null);
  const requestRef = useRef<ProfileRequest | null>(null);
  const mounted = useRef(true);

  const resetProfile = useCallback(() => {
    requestRef.current?.controller.abort();
    requestRef.current = null;
    setIsLoading(false);
    setProfile(emptyProfile);
    setProfileSessionVersion(null);
  }, []);

  useEffect(() => {
    mounted.current = true;
    const unsubscribe = subscribeAuthSession(({ accessToken }) => {
      if (!accessToken) {
        resetProfile();
      }
    });
    return () => {
      mounted.current = false;
      requestRef.current?.controller.abort();
      requestRef.current = null;
      unsubscribe();
    };
  }, [resetProfile]);

  const loadProfile = useCallback(
    async ({ requireFresh = false } = {}) => {
      requestRef.current?.controller.abort();
      const request: ProfileRequest = {
        version: getAuthSessionVersion(),
        controller: new AbortController(),
      };
      requestRef.current = request;
      const isCurrent = () =>
        mounted.current &&
        requestRef.current === request &&
        isAuthSessionCurrent(request.version);
      setIsLoading(true);
      let userId: number | null = null;

      try {
        const values = await AsyncStorage.multiGet([
          "userId",
          "username",
          "fullName",
          "bio",
          "instagramHandle",
          "profileImage",
          "bannerImage",
          "followersCount",
          "followingCount",
        ]);
        if (!isCurrent()) return null;
        const cached = Object.fromEntries(values);
        userId = cached.userId ? Number(cached.userId) : null;
        if (!userId || !Number.isSafeInteger(userId) || userId < 1) {
          resetProfile();
          return null;
        }

        const cachedUsername = parseString(cached.username);
        if (!requireFresh && cachedUsername) {
          setProfile({
            currentUserId: userId,
            username: cachedUsername,
            fullName: parseString(cached.fullName),
            bio: parseString(cached.bio),
            instagramHandle: parseString(cached.instagramHandle),
            profileImage: parseImageUrl(cached.profileImage),
            bannerImage: parseImageUrl(cached.bannerImage),
            followersCount: Number(cached.followersCount) || 0,
            followingCount: Number(cached.followingCount) || 0,
          });
          setProfileSessionVersion(request.version);
          setIsLoading(false);
        }

        const { data } = await apiClient.get<ProfileResponse>(
          `/api/users/id/${userId}`,
          { signal: request.controller.signal },
        );
        if (!isCurrent()) return null;
        if (Number(data.id) !== userId) {
          throw new Error("Profile identity mismatch");
        }
        const nextProfile = {
          currentUserId: userId,
          username: parseString(data.username),
          fullName: parseString(data.fullName ?? data.full_name),
          bio: parseString(data.bio),
          instagramHandle: parseString(data.instagramHandle),
          profileImage: parseImageUrl(data.profileImage ?? data.profile_image),
          bannerImage: parseImageUrl(data.bannerImage ?? data.banner_image),
          followersCount: data.followersCount ?? 0,
          followingCount: data.followingCount ?? 0,
        };
        if (requireFresh && !nextProfile.username) {
          throw new Error("Profile is missing a username");
        }

        await withAuthStorageLock(async () => {
          if (!isCurrent()) return;
          try {
            // Authentication owns userId. Only update presentation fields.
            await AsyncStorage.multiSet([
              ["username", nextProfile.username ?? ""],
              ["fullName", nextProfile.fullName ?? ""],
              ["bio", nextProfile.bio ?? ""],
              ["instagramHandle", nextProfile.instagramHandle ?? ""],
              ["profileImage", nextProfile.profileImage ?? ""],
              ["bannerImage", nextProfile.bannerImage ?? ""],
              ["followersCount", String(nextProfile.followersCount)],
              ["followingCount", String(nextProfile.followingCount)],
              [
                "authUser",
                JSON.stringify({
                  id: userId,
                  username: nextProfile.username ?? "",
                  fullName: nextProfile.fullName ?? "",
                  profileImage: nextProfile.profileImage ?? "",
                }),
              ],
            ]);
          } catch (error) {
            console.warn("[useProfile] Cache save failed:", error);
          }
        });
        if (!isCurrent()) return null;

        setProfile(nextProfile);
        setProfileSessionVersion(request.version);
        return userId;
      } catch (error) {
        if (!isCurrent()) return null;
        console.warn("[useProfile] Load failed:", error);
        return requireFresh ? null : userId;
      } finally {
        if (isCurrent()) setIsLoading(false);
      }
    },
    [resetProfile],
  );

  return {
    isLoading,
    ...profile,
    profileSessionVersion,
    loadProfile,
    resetProfile,
  };
}
