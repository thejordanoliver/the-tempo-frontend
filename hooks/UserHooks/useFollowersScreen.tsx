import { getUserProfileParams } from "utils/navigation/userProfileNavigation";
import { CustomHeader } from "@/components/CustomHeader";
import { usePreferences } from "contexts/PreferencesContext";
import { useLocalSearchParams, useNavigation } from "expo-router";
import { useFollowers, type User } from "hooks/UserHooks/useFollowers";
import { useScopedRouter } from "hooks/useScopedRouter";
import { useCallback, useLayoutEffect, useMemo, useState } from "react";
import { followersListStyles } from "styles/ProfileStyles/FollowersListStyles";
import { Mode } from "types/user";
type RouteParam = string | string[] | undefined;

export type FollowerUser = Omit<User, "id" | "full_name" | "profile_image"> & {
  id: string;
  username: string;
  full_name: string;
  fullName?: string | null;
  profile_image: string;
  profileImage?: string | null;
  isFollowing: boolean;
};

const normalizeRouteParam = (param: RouteParam) => {
  if (Array.isArray(param)) return param[0] ?? "";
  return param ?? "";
};

const normalizeFollowerUser = (
  user: User & {
    fullName?: string | null;
    profileImage?: string | null;
  },
): FollowerUser => {
  const fullName = user.fullName ?? user.full_name ?? "";
  const profileImage = user.profileImage ?? user.profile_image ?? "";

  return {
    ...user,
    id: String(user.id),
    username: user.username ?? "",
    full_name: fullName,
    fullName: user.fullName,
    profile_image: profileImage,
    profileImage: user.profileImage,
  };
};

export function useFollowersScreen() {
  const router = useScopedRouter();
  const navigation = useNavigation();
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const styles = useMemo(() => followersListStyles(isDark), [isDark]);
  const { type, targetUserId } = useLocalSearchParams<{
    type?: Mode | string[];
    targetUserId?: string | string[];
  }>();

  const mode = useMemo<Mode>(() => {
    const normalizedType = normalizeRouteParam(type);
    return normalizedType === "following" ? "following" : "followers";
  }, [type]);

  const normalizedTargetUserId = useMemo(
    () => normalizeRouteParam(targetUserId),
    [targetUserId],
  );

  const headerTitle = useMemo(
    () => (mode === "followers" ? "Followers" : "Following"),
    [mode],
  );

  const [search, setSearch] = useState("");
  const {
    users: usersFromHook,
    currentUserId: normalizedCurrentUserId,
    loadingIds,
    loading,
    error,
    toggleFollow: handleToggleFollow,
  } = useFollowers(normalizedTargetUserId, mode);

  const users = useMemo(
    () => usersFromHook.map(normalizeFollowerUser),
    [usersFromHook],
  );

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  useLayoutEffect(() => {
    navigation.setOptions({
      header: () => (
        <CustomHeader title={headerTitle} tabName="User" onBack={handleBack} />
      ),
    });
  }, [navigation, headerTitle, handleBack]);

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
  }, []);

  const handleUserPress = useCallback(
    (user: User) => {
      router.push({
        pathname: "/user/[id]",
        params: getUserProfileParams(user.id, user),
      });
    },
    [router],
  );
  const filteredUsers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    if (!normalizedSearch) return users;

    return users.filter((user) => {
      const username = user.username.toLowerCase();
      const fullName = user.full_name.toLowerCase();
      const displayName = user.fullName?.toLowerCase() ?? "";

      return (
        username.includes(normalizedSearch) ||
        fullName.includes(normalizedSearch) ||
        displayName.includes(normalizedSearch)
      );
    });
  }, [users, search]);

  return {
    styles,
    search,
    filteredUsers,
    loading,
    loadingIds,
    error,
    normalizedCurrentUserId,
    handleSearchChange,
    handleUserPress,
    handleToggleFollow,
  };
}
