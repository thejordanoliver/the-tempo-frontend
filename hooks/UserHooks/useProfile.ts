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

type PreparedProfile = {
  version: number;
  profile: ProfileSnapshot;
};

// This hands the loaded data to the next Profile screen without another fetch.
let preparedProfile: PreparedProfile | null = null;

function currentPreparation(preparation: PreparedProfile | null) {
  return preparation && isAuthSessionCurrent(preparation.version)
    ? preparation
    : null;
}

export function useProfile({ prepareForNavigation = false } = {}) {
  const [initialPreparation] = useState(() =>
    prepareForNavigation ? null : currentPreparation(preparedProfile),
  );
  const [isLoading, setIsLoading] = useState(!initialPreparation);
  const [profile, setProfile] = useState(
    initialPreparation?.profile ?? emptyProfile,
  );
  const requestRef = useRef<ProfileRequest | null>(null);
  const appliedPreparation = useRef(initialPreparation);
  const mounted = useRef(true);

  const resetProfile = useCallback(() => {
    requestRef.current?.controller.abort();
    requestRef.current = null;
    appliedPreparation.current = null;
    setIsLoading(false);
    setProfile(emptyProfile);
  }, []);

  useEffect(() => {
    mounted.current = true;
    const unsubscribe = subscribeAuthSession(({ accessToken }) => {
      if (!accessToken) {
        preparedProfile = null;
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
    async ({ refresh = false } = {}) => {
      requestRef.current?.controller.abort();
      requestRef.current = null;

      if (!prepareForNavigation) {
        const preparation =
          currentPreparation(preparedProfile) ??
          (refresh ? null : currentPreparation(appliedPreparation.current));
        if (preparation) {
          if (preparedProfile === preparation) preparedProfile = null;
          appliedPreparation.current = preparation;
          setProfile(preparation.profile);
          setIsLoading(false);
          return preparation.profile.currentUserId;
        }
      }

      preparedProfile = null;
      appliedPreparation.current = null;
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
        ]);
        if (!isCurrent()) return null;
        const cached = Object.fromEntries(values);
        userId = cached.userId ? Number(cached.userId) : null;
        if (!userId || !Number.isSafeInteger(userId) || userId < 1) {
          resetProfile();
          return null;
        }

        if (!prepareForNavigation) {
          setProfile((previous) => ({
            ...previous,
            currentUserId: userId,
            username: parseString(cached.username),
            fullName: parseString(cached.fullName),
            bio: parseString(cached.bio),
            instagramHandle: parseString(cached.instagramHandle),
            profileImage: parseImageUrl(cached.profileImage),
            bannerImage: parseImageUrl(cached.bannerImage),
          }));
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
        if (prepareForNavigation && !nextProfile.username) {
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

        if (prepareForNavigation) {
          preparedProfile = { version: request.version, profile: nextProfile };
        }
        setProfile(nextProfile);
        return userId;
      } catch (error) {
        if (!isCurrent()) return null;
        console.warn("[useProfile] Load failed:", error);
        return prepareForNavigation ? null : userId;
      } finally {
        if (isCurrent()) setIsLoading(false);
      }
    },
    [prepareForNavigation, resetProfile],
  );

  return { isLoading, ...profile, loadProfile, resetProfile };
}
