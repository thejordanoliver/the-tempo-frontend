import { getPredictionGameHref } from "utils/navigation/predictionGameNavigation";
import BadgePreviewSection from "@/components/Badges/ProfileBadgeSection";
import ProfilePredictions from "@/components/FanPrediction/ProfilePredictions";
import ProfileFavoritesSection from "@/components/Favorites/ProfileFavoritesSection";
import TabBar from "@/components/TabBars/TabBar";
import { useBadges } from "@/hooks/ForumHooks/useBadges";
import { useBookmarkedPosts } from "@/hooks/ForumHooks/useBookmarkedPosts";
import { useUserPosts } from "@/hooks/UserHooks/useUserPosts";
import AsyncStorage from "@react-native-async-storage/async-storage";
import ConfirmModal from "components/ConfirmModal";
import { CustomHeader } from "components/CustomHeader";
import Forum from "components/Forum/Forum";
import BioSection from "components/Profile/BioSection";
import FollowStats from "components/Profile/FollowStats";
import ProfileBanner from "components/Profile/ProfileBanner";
import ProfileHeader from "components/Profile/ProfileHeader";
import { SkeletonProfileScreen } from "components/Skeletons/SkeletonProfileScreen";
import { useFavoriteTeamsContext } from "contexts/FavoriteTeamsContext";
import { usePreferences } from "contexts/PreferencesContext";
import { useFocusEffect, useNavigation } from "expo-router";
import { useNavigationBarContentStyle } from "hooks/useNavigationBarContentStyle";
import { useProfilePredictions } from "hooks/useProfilePredictions";
import { useAuth } from "hooks/UserHooks/useAuth";
import { useProfile } from "hooks/UserHooks/useProfile";
import { useScopedRouter } from "hooks/useScopedRouter";
import {
  cloneElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from "react";
import {
  Animated,
  ScrollView,
  useWindowDimensions,
  View,
  type ScrollViewProps,
} from "react-native";
import { useFollowersStore } from "store/followersStore";
import { useProfileRefreshStore } from "store/profileRefreshStore";
import { useSettingsModalStore } from "store/settingsModalStore";
import { profileStyles } from "styles/ProfileStyles/ProfileScreenStyles";
import type { ForumPost } from "types/forum";
import type { LeagueType, Team } from "types/types";
import { subscribeAuthSession } from "utils/apiClient";
import {
  getAuthSessionVersion,
  isAuthSessionCurrent,
} from "utils/auth/authSessionLifecycle";

type CachedUser = {
  id?: number;
  username?: string;
  fullName?: string;
  profileImage?: string;
};

type LogoutPreview = {
  content: ReactElement<ScrollViewProps>;
  title: string;
  sessionVersion: number;
};

export type ProfileTab =
  | "favorites"
  | "badges"
  | "posts"
  | "bookmarks"
  | "predictions";

const normalizeCachedString = (value?: string | null) => {
  const trimmed = value?.trim() ?? "";

  if (trimmed === "null" || trimmed === "undefined") {
    return "";
  }

  return trimmed;
};

export default function ProfileScreen() {
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const navigationContentStyle = useNavigationBarContentStyle();
  const styles = useMemo(() => profileStyles(isDark), [isDark]);
  const {
    favorites,
    favoriteSports,
    favoriteSportsLoading,
    favoriteSportsReady,
    loadFavorites,
    allTeams,
  } = useFavoriteTeamsContext();
  const { width: screenWidth } = useWindowDimensions();
  const numColumns = 3;
  const horizontalPadding = 24;
  const columnGap = 8;
  const totalGap = columnGap * (numColumns - 1);
  const availableWidth = screenWidth - horizontalPadding - totalGap;
  const itemWidth = availableWidth / numColumns;
  const { logout } = useAuth();
  const navigation = useNavigation();
  const router = useScopedRouter();
  const [fadeAnim] = useState(() => new Animated.Value(1));
  const hasLoadedProfileRef = useRef(false);
  const lastLoadedUserIdRef = useRef<number | null>(null);

  const [showSignOutModal, setShowSignOutModal] = useState(false);
  const signOutPendingRef = useRef(false);
  const [logoutPreview, setLogoutPreview] = useState<LogoutPreview | null>(
    null,
  );
  const [cachedUser, setCachedUser] = useState<CachedUser | null>(null);
  const [selectedTab, setSelectedTab] = useState<ProfileTab>("favorites");

  const { shouldRefreshProfile, clearProfileRefresh } =
    useProfileRefreshStore();

  const {
    isLoading,
    currentUserId,
    username,
    fullName,
    bio,
    profileImage,
    bannerImage,
    followersCount,
    followingCount,
    loadProfile,
  } = useProfile();

  const { type, targetUserId, openModal, shouldRestore, clearRestore } =
    useFollowersStore();

  const { showOnReturn, setShowOnReturn, setShowSettingsModal } =
    useSettingsModalStore();

  const viewedUserId = currentUserId;

  const {
    featuredBadges,
    summary,
    loading: badgesLoading,
    error: badgesError,
    refresh: refreshBadges,
  } = useBadges({
    enabled: Boolean(currentUserId),
  });

  const {
    posts: userPosts,
    loading: userPostsLoading,
    refreshing: userPostsRefreshing,
    error: userPostsError,
    hasMore: hasMoreUserPosts,
    refresh: refreshUserPosts,
    loadMore: loadMoreUserPosts,
    updatePost: updateUserPost,
    deletePost: deleteUserPost,
    editPost: editUserPost,
  } = useUserPosts({
    userId: currentUserId,
    enabled: selectedTab === "posts" && Boolean(currentUserId),
  });

  const {
    posts: bookmarkedPosts,
    loading: bookmarksLoading,
    refreshing: bookmarksRefreshing,
    error: bookmarksError,
    hasMore: hasMoreBookmarks,
    refresh: refreshBookmarks,
    loadMore: loadMoreBookmarks,
    updatePost: updateBookmarkedPost,
    removePost: removeBookmarkedPost,
    deletePost: deleteBookmarkedPost,
    editPost: editBookmarkedPost,
  } = useBookmarkedPosts({
    userId: currentUserId,
    enabled: selectedTab === "bookmarks" && Boolean(currentUserId),
  });

  const predictions = useProfilePredictions(currentUserId);

  const handleTabPress = useCallback((tab: ProfileTab) => {
    setSelectedTab(tab);
  }, []);

  const handleBookmarkedImagePress = useCallback(() => {}, []);

  const handleUserPostBookmarkChange = useCallback(
    (post: ForumPost, bookmarked: boolean) => {
      updateUserPost({
        ...post,
        bookmarked,
      });
    },
    [updateUserPost],
  );

  const handleBookmarkedBookmarkChange = useCallback(
    (post: ForumPost, bookmarked: boolean) => {
      if (bookmarked) {
        updateBookmarkedPost(post);
        return;
      }

      removeBookmarkedPost(post.id);
    },
    [removeBookmarkedPost, updateBookmarkedPost],
  );

  useEffect(() => {
    // The outgoing route can stay mounted during the navigation animation.
    const unsubscribeFocus = navigation.addListener("focus", () => {
      setLogoutPreview(null);
    });
    const unsubscribeAuth = subscribeAuthSession(({ accessToken }) => {
      if (!accessToken) return;

      setLogoutPreview((preview) =>
        preview && !isAuthSessionCurrent(preview.sessionVersion)
          ? null
          : preview,
      );
    });

    return () => {
      unsubscribeFocus();
      unsubscribeAuth();
    };
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      if (logoutPreview) return;

      let isActive = true;

      const initialize = async () => {
        try {
          const storedUser = await AsyncStorage.getItem("authUser");

          if (storedUser && isActive) {
            const parsedUser = JSON.parse(storedUser) as CachedUser | null;

            setCachedUser({
              id: parsedUser?.id,
              username: normalizeCachedString(parsedUser?.username),
              fullName: normalizeCachedString(parsedUser?.fullName),
              profileImage: normalizeCachedString(parsedUser?.profileImage),
            });
          } else if (isActive) {
            setCachedUser(null);
          }
        } catch (error) {
          console.warn("Failed to read cached authentication user:", error);

          try {
            await AsyncStorage.removeItem("authUser");
          } catch (removeError) {
            console.warn(
              "Failed to clear invalid cached auth user:",
              removeError,
            );
          }

          if (isActive) {
            setCachedUser(null);
          }
        }

        if (!isActive) return;

        let loadedUserId = currentUserId;

        const shouldLoadProfile =
          !hasLoadedProfileRef.current || shouldRefreshProfile;

        if (shouldLoadProfile) {
          loadedUserId = await loadProfile();

          if (shouldRefreshProfile) {
            clearProfileRefresh();
          }
        }

        if (!isActive) {
          return;
        }

        const activeUserId = loadedUserId ?? currentUserId;

        hasLoadedProfileRef.current = Boolean(activeUserId);

        if (activeUserId && activeUserId !== lastLoadedUserIdRef.current) {
          await loadFavorites(activeUserId);

          if (!isActive) {
            return;
          }

          lastLoadedUserIdRef.current = activeUserId;
        }

        if (shouldRestore && targetUserId) {
          clearRestore();

          openModal(
            type,
            targetUserId,
            activeUserId ? String(activeUserId) : undefined,
          );
        }

        if (showOnReturn) {
          setShowSettingsModal(true);
          setShowOnReturn(false);
        }
      };

      initialize();

      return () => {
        isActive = false;
      };
    }, [
      currentUserId,
      loadProfile,
      loadFavorites,
      shouldRestore,
      targetUserId,
      type,
      openModal,
      clearRestore,
      showOnReturn,
      setShowSettingsModal,
      setShowOnReturn,
      shouldRefreshProfile,
      clearProfileRefresh,
      logoutPreview,
    ]),
  );

  const safeUsername =
    normalizeCachedString(username) ||
    normalizeCachedString(cachedUser?.username);
  const headerTitle = safeUsername ? `@${safeUsername}` : "Profile";

  useLayoutEffect(() => {
    const messageUserId = currentUserId ?? cachedUser?.id;

    navigation.setOptions({
      header: () => (
        <CustomHeader
          title={logoutPreview?.title ?? headerTitle}
          tabName="Profile"
          onLogout={() => {
            if (logoutPreview) return;
            setShowSignOutModal(true);
          }}
          onSettings={() => {
            if (logoutPreview) return;
            router.push("/settings");
          }}
          onMessages={() => {
            if (logoutPreview) return;
            router.push({
              pathname: "/messages",
              params: {
                userId: messageUserId ? String(messageUserId) : "",
                username: username ?? cachedUser?.username ?? "",
                fullName: fullName ?? cachedUser?.fullName ?? "",
                profileImage: profileImage ?? cachedUser?.profileImage ?? "",
              },
            });
          }}
          onEdit={() => {
            if (logoutPreview) return;
            router.push("/edit-profile");
          }}
        />
      ),
    });
  }, [
    navigation,
    router,
    username,
    cachedUser,
    currentUserId,
    fullName,
    profileImage,
    headerTitle,
    logoutPreview,
  ]);

  const favoriteTeamsWithLeague = useMemo<Team[]>(() => {
    return favorites
      .map((favorite): Team | null => {
        const [league, id] = favorite.split(":");

        const team = allTeams.find(
          (item) => item.league === league && String(item.id) === id,
        );

        if (!team) {
          return null;
        }

        return {
          ...team,
          city: team.city ?? undefined,
          location: team.location ?? undefined,
          league: league as LeagueType,
        };
      })
      .filter((team): team is Team => team !== null);
  }, [allTeams, favorites]);

  const onFollowersPress = useCallback(() => {
    if (!currentUserId) {
      return;
    }

    router.push({
      pathname: "/followers",
      params: {
        type: "followers",
        currentUserId: String(currentUserId),
        targetUserId: String(currentUserId),
      },
    });
  }, [currentUserId, router]);

  const onFollowingPress = useCallback(() => {
    if (!currentUserId) {
      return;
    }

    router.push({
      pathname: "/followers",
      params: {
        type: "following",
        currentUserId: String(currentUserId),
        targetUserId: String(currentUserId),
      },
    });
  }, [currentUserId, router]);

  if (isLoading && !logoutPreview) {
    return (
      <SkeletonProfileScreen
        isDark={isDark}
        fullName={fullName ?? cachedUser?.fullName ?? undefined}
        username={username ?? cachedUser?.username ?? undefined}
        bio={bio}
      />
    );
  }

  const content = logoutPreview?.content ?? (
    <ScrollView
      contentContainerStyle={navigationContentStyle(styles.container)}
      contentInsetAdjustmentBehavior="never"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <ProfileBanner
        bannerImage={bannerImage}
        profileImage={profileImage}
        isDark={isDark}
      />

      <FollowStats
        followersCount={followersCount}
        followingCount={followingCount}
        isDark={isDark}
        currentUserId={currentUserId ? String(currentUserId) : ""}
        targetUserId={currentUserId ? String(currentUserId) : ""}
        onFollowersPress={onFollowersPress}
        onFollowingPress={onFollowingPress}
      />

      <ProfileHeader
        fullName={fullName}
        username={username}
        isDark={isDark}
        isCurrentUser
        onEditPress={() => {
          router.push("/edit-profile");
        }}
      />

      <BioSection bio={bio} isDark={isDark} />

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <TabBar
          tabs={
            [
              "favorites",
              "badges",
              "predictions",
              "posts",
              "bookmarks",
            ] as const
          }
          selected={selectedTab}
          onTabPress={handleTabPress}
          isDark={isDark}
        />
      </ScrollView>

      {selectedTab === "favorites" && (
        <View style={styles.contentContainer}>
          <ProfileFavoritesSection
            favoriteTeams={favoriteTeamsWithLeague}
            favoriteSports={favoriteSports}
            favoriteSportsLoading={favoriteSportsLoading}
            favoriteSportsReady={favoriteSportsReady}
            fadeAnim={fadeAnim}
            itemWidth={itemWidth}
            isCurrentUser={currentUserId === viewedUserId}
          />
        </View>
      )}
      {selectedTab === "badges" && (
        <View style={styles.contentContainer}>
          <BadgePreviewSection
            badges={featuredBadges}
            earnedCount={summary.earnedCount}
            totalCount={summary.totalCount}
            isDark={isDark}
            itemWidth={itemWidth}
            loading={badgesLoading}
            error={badgesError}
            onRetry={refreshBadges}
            onPressSeeAll={() => {
              router.push("/badges");
            }}
          />
        </View>
      )}
      {selectedTab === "predictions" && Boolean(currentUserId) && (
        <View style={styles.contentContainer}>
          <ProfilePredictions
            isDark={isDark}
            itemWidth={itemWidth}
            record={predictions.record}
            picks={predictions.picks}
            onPick={(pick) => router.push(getPredictionGameHref(pick))}
            loading={predictions.loading}
            error={predictions.error}
            onRetry={predictions.refresh}
            onPredictions={() => router.push("/fan-prediction-rankings")}
          />
        </View>
      )}
      {selectedTab === "posts" && (
        <View style={styles.forumContainer}>
          <Forum
            posts={userPosts}
            currentUserId={currentUserId}
            isDark={isDark}
            loading={userPostsLoading}
            refreshing={userPostsRefreshing}
            error={userPostsError}
            hasMore={hasMoreUserPosts}
            onRetry={refreshUserPosts}
            onLoadMore={loadMoreUserPosts}
            onBookmarkChange={handleUserPostBookmarkChange}
            onDeletePost={deleteUserPost}
            onEditPost={editUserPost}
            onImagePress={handleBookmarkedImagePress}
            showCreateButton={false}
            emptyTitle="No posts yet"
            emptyMessage="Posts you create will appear here."
            emptyIcon="chatbubble-outline"
            scrollEnabled={false}
            loadMoreMode="button"
            skeletonCount={3}
          />
        </View>
      )}

      {selectedTab === "bookmarks" && (
        <View style={styles.forumContainer}>
          <Forum
            posts={bookmarkedPosts}
            currentUserId={currentUserId}
            isDark={isDark}
            loading={bookmarksLoading}
            refreshing={bookmarksRefreshing}
            error={bookmarksError}
            hasMore={hasMoreBookmarks}
            onRetry={refreshBookmarks}
            onLoadMore={loadMoreBookmarks}
            onBookmarkChange={handleBookmarkedBookmarkChange}
            onDeletePost={deleteBookmarkedPost}
            onEditPost={editBookmarkedPost}
            onImagePress={handleBookmarkedImagePress}
            showCreateButton={false}
            emptyTitle="No bookmarks yet"
            emptyMessage="Saved forum posts will appear here."
            emptyIcon="bookmark-outline"
            scrollEnabled={false}
            loadMoreMode="button"
            skeletonCount={3}
          />
        </View>
      )}
    </ScrollView>
  );

  return (
    <>
      {content}
      <ConfirmModal
        visible={showSignOutModal}
        title="Log Out?"
        message="You will need to log in again to access your account."
        confirmText="Log out"
        cancelText="Cancel"
        variant="danger"
        onConfirm={() => {
          signOutPendingRef.current = true;
          setShowSignOutModal(false);
        }}
        onDismiss={() => {
          if (!signOutPendingRef.current) return;
          signOutPendingRef.current = false;

          // Keep the rendered profile until navigation takes it off screen.
          // The auth session and its caches can still clear immediately.
          setLogoutPreview({
            content: cloneElement(content, {
              pointerEvents: "none",
              accessibilityElementsHidden: true,
              importantForAccessibility: "no-hide-descendants",
            }),
            title: headerTitle,
            sessionVersion: getAuthSessionVersion(),
          });
          setCachedUser(null);
          hasLoadedProfileRef.current = false;
          lastLoadedUserIdRef.current = null;

          void logout().catch((error) => {
            setLogoutPreview(null);
            console.warn("Failed to sign out:", error);
          });
        }}
        onCancel={() => {
          setShowSignOutModal(false);
        }}
      />
    </>
  );
}
