import { useFavoritesDragScroll } from "hooks/useFavoritesDragScroll";
import { getPredictionGameHref } from "utils/navigation/predictionGameNavigation";
import BadgePreviewSection from "@/components/Badges/ProfileBadgeSection";
import { CustomHeader } from "@/components/CustomHeader";
import ProfilePredictions from "@/components/FanPrediction/ProfilePredictions";
import FavoritesSection from "@/components/Favorites/ProfileFavoritesSection";
import Forum from "@/components/Forum/Forum";
import SafetyActionsModal from "@/components/SafetyActionsModal";
import TabBar from "@/components/TabBars/TabBar";
import { Colors, globalStyles } from "@/constants/styles";
import { useBadges } from "@/hooks/ForumHooks/useBadges";
import { useUserPosts } from "@/hooks/UserHooks/useUserPosts";
import { Ionicons } from "@expo/vector-icons";
import type { ProfileTab } from "app/(tabs)/(profile)/profile";
import BioSection from "components/Profile/BioSection";
import FollowStats from "components/Profile/FollowStats";
import ProfileBanner from "components/Profile/ProfileBanner";
import ProfileHeader from "components/Profile/ProfileHeader";
import { SkeletonProfileScreen } from "components/Skeletons/SkeletonProfileScreen";
import { usePreferences } from "contexts/PreferencesContext";
import { useLocalSearchParams, useNavigation } from "expo-router";
import { useNavigationBarContentStyle } from "hooks/useNavigationBarContentStyle";
import { useProfilePredictions } from "hooks/useProfilePredictions";
import { useSafetyActions } from "hooks/useSafetyActions";
import { useScopedRouter } from "hooks/useScopedRouter";
import { useUserProfile } from "hooks/useUserProfile";
import { useCallback, useLayoutEffect, useMemo, useState } from "react";
import {
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { profileStyles } from "styles/ProfileStyles/ProfileScreenStyles";
import type { ForumPost } from "types/forum";
import { parseProfileCountParam } from "utils/profile/userProfileCounts";

type RouteParam = string | string[] | undefined;

const normalizeRouteParam = (param: RouteParam) => {
  if (Array.isArray(param)) return param[0] ?? "";
  return param ?? "";
};

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id?: RouteParam }>();
  return <UserProfileContent key={normalizeRouteParam(id)} />;
}

function UserProfileContent() {
  const { scrollProps, dragScroll } = useFavoritesDragScroll();
  const navigationContentStyle = useNavigationBarContentStyle();
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const navigation = useNavigation();
  const router = useScopedRouter();
  const { width: screenWidth } = useWindowDimensions();
  const numColumns = 3;
  const horizontalPadding = 24;
  const columnGap = 8;
  const totalGap = columnGap * (numColumns - 1);
  const availableWidth = screenWidth - horizontalPadding - totalGap;
  const itemWidth = availableWidth / numColumns;

  const params = useLocalSearchParams<{
    id?: RouteParam;
    username?: RouteParam;
    followers?: RouteParam;
    following?: RouteParam;
    isFollowing?: RouteParam;
    fullName?: RouteParam;
    bio?: RouteParam;
    profileImage?: RouteParam;
    bannerImage?: RouteParam;
  }>();
  const userId = useMemo(() => normalizeRouteParam(params.id), [params.id]);
  const routeUsername = useMemo(
    () => normalizeRouteParam(params.username),
    [params.username],
  );
  const initialFollowersCount = parseProfileCountParam(params.followers);
  const initialFollowingCount = parseProfileCountParam(params.following);

  const styles = useMemo(() => profileStyles(isDark), [isDark]);
  const global = useMemo(() => globalStyles(isDark), [isDark]);
  const [selectedTab, setSelectedTab] = useState<ProfileTab>("favorites");

  const {
    isLoading,
    isRefreshing,
    hasCachedProfile,
    fullName,
    username,
    bio,
    instagramHandle,
    profileImage,
    bannerImage,
    followersCount,
    followingCount,
    isFollowing,
    followLoading,
    favoriteTeamsWithLeague,
    favoriteSports,
    favoriteSportsLoading,
    favoriteSportsReady,
    fadeAnim,
    currentUserId,
    toggleFollow,
    isBlockedByViewer,
    canInteract,
    refreshProfile,
  } = useUserProfile(userId, {
    initialFollowersCount,
    initialFollowingCount,
    initialProfile: {
      username: routeUsername,
      fullName: normalizeRouteParam(params.fullName),
      bio: normalizeRouteParam(params.bio),
      profileImage: normalizeRouteParam(params.profileImage),
      bannerImage: normalizeRouteParam(params.bannerImage),
    },
    initialIsFollowing:
      normalizeRouteParam(params.isFollowing) === "true"
        ? true
        : normalizeRouteParam(params.isFollowing) === "false"
          ? false
          : undefined,
  });

  const {
    featuredBadges,
    summary,
    loading: badgesLoading,
    error: badgesError,
    refresh: refreshBadges,
  } = useBadges({
    userId,
    enabled: Boolean(userId),
  });

  const {
    posts,
    loading: postsLoading,
    refreshing: postsRefreshing,
    error: postsError,
    hasMore: hasMorePosts,
    refresh: refreshPosts,
    loadMore: loadMorePosts,
    updatePost,
    deletePost,
  } = useUserPosts({
    userId,
    enabled: selectedTab === "posts" && Boolean(userId),
  });

  const predictions = useProfilePredictions(Number(userId));

  const currentUserIdString = useMemo(
    () => (currentUserId ? String(currentUserId) : ""),
    [currentUserId],
  );

  const isCurrentUser = useMemo(
    () =>
      Boolean(currentUserIdString && userId && currentUserIdString === userId),
    [currentUserIdString, userId],
  );

  const handleTabPress = useCallback((tab: ProfileTab) => {
    setSelectedTab(tab);
  }, []);

  const handlePostBookmarkChange = useCallback(
    (post: ForumPost, bookmarked: boolean) => {
      updatePost({
        ...post,
        bookmarked,
      });
    },
    [updatePost],
  );

  const headerTitle = useMemo(() => {
    if (routeUsername || username) return `@${routeUsername || username}`;

    return isCurrentUser ? "Profile" : "User";
  }, [isCurrentUser, routeUsername, username]);

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const safety = useSafetyActions({
    userId,
    username: routeUsername,
    targetType: "user",
    targetId: userId,
    isBlocked: isBlockedByViewer,
    onBlockChanged: refreshProfile,
  });

  useLayoutEffect(() => {
    navigation.setOptions({
      header: () => (
        <CustomHeader
          title={headerTitle}
          tabName="User"
          onBack={handleBack}
          rightAction={
            !isCurrentUser ? (
              <TouchableOpacity
                accessibilityState={{ disabled: safety.pending }}
                onPress={safety.open}
                disabled={safety.pending}
                accessibilityRole="button"
                accessibilityLabel="User safety actions"
                hitSlop={8}
              >
                <Ionicons
                  name="ellipsis-horizontal"
                  size={24}
                  color={isDark ? Colors.white : Colors.black}
                />
              </TouchableOpacity>
            ) : undefined
          }
        />
      ),
    });
  }, [
    navigation,
    headerTitle,
    handleBack,
    safety.open,
    safety.pending,
    isCurrentUser,
    isDark,
  ]);

  const onFollowersPress = useCallback(() => {
    if (!currentUserIdString || !userId) return;

    router.push({
      pathname: "/followers",
      params: {
        type: "followers",
        currentUserId: currentUserIdString,
        targetUserId: userId,
        username: routeUsername,
      },
    });
  }, [currentUserIdString, routeUsername, router, userId]);

  const onFollowingPress = useCallback(() => {
    if (!currentUserIdString || !userId) return;

    router.push({
      pathname: "/followers",
      params: {
        type: "following",
        currentUserId: currentUserIdString,
        targetUserId: userId,
        username: routeUsername,
      },
    });
  }, [currentUserIdString, routeUsername, router, userId]);

  const handleToggleFollow = useCallback(() => {
    if (isCurrentUser || !userId || !currentUserIdString || followLoading) {
      return;
    }

    toggleFollow();
  }, [currentUserIdString, followLoading, isCurrentUser, toggleFollow, userId]);

  const handleEditPress = useCallback(() => {
    router.push("/edit-profile");
  }, [router]);

  if (!userId) {
    return (
      <View style={global.emptyContainer}>
        <Text style={global.emptyText}>User not found.</Text>
      </View>
    );
  }

  if (
    isLoading &&
    !hasCachedProfile &&
    initialFollowersCount === undefined &&
    initialFollowingCount === undefined &&
    !routeUsername
  ) {
    return (
      <SkeletonProfileScreen
        isDark={isDark}
        isCurrentUser={isCurrentUser}
        showBookmarks={false}
        fullName={fullName ?? undefined}
        username={username ?? (routeUsername || undefined)}
        bio={bio}
      />
    );
  }

  return (
    <>
      <ScrollView
        {...scrollProps}
        contentContainerStyle={navigationContentStyle()}
        style={styles.container}
        contentInsetAdjustmentBehavior="never"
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
          currentUserId={currentUserIdString}
          targetUserId={userId}
          onFollowersPress={onFollowersPress}
          onFollowingPress={onFollowingPress}
        />

        <ProfileHeader
          fullName={fullName}
          username={username ?? routeUsername}
          isDark={isDark}
          isCurrentUser={isCurrentUser}
          isFollowing={isFollowing}
          loading={followLoading}
          onToggleFollow={
            canInteract &&
            currentUserIdString &&
            (isFollowing !== null || isLoading || isRefreshing)
              ? handleToggleFollow
              : undefined
          }
          onEditPress={isCurrentUser ? handleEditPress : undefined}
        />

        <BioSection bio={bio} instagramHandle={instagramHandle} isDark={isDark} />

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TabBar
            tabs={["favorites", "badges", "predictions", "posts"]}
            selected={selectedTab}
            onTabPress={handleTabPress}
            isDark={isDark}
          />
        </ScrollView>

        <View
          style={[
            styles.contentContainer,
            selectedTab !== "favorites" && { display: "none" },
          ]}
        >
          <FavoritesSection
            favoriteTeams={favoriteTeamsWithLeague}
            dragScroll={dragScroll}
            favoriteSports={favoriteSports}
            favoriteSportsLoading={favoriteSportsLoading}
            favoriteSportsReady={favoriteSportsReady}
            fadeAnim={fadeAnim}
            itemWidth={itemWidth}
            isCurrentUser={isCurrentUser}
          />
        </View>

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
            />
          </View>
        )}

        {selectedTab === "predictions" && Boolean(Number(userId)) && (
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
              onPredictions={() =>
                router.push({
                  pathname: "/fan-prediction-picks",
                  params: { userId: String(Number(userId)) },
                })
              }
              onAnalysis={
                isCurrentUser
                  ? () =>
                      router.push({
                        pathname: "/fan-prediction-rankings",
                        params: { tab: "Analysis" },
                      })
                  : undefined
              }
            />
          </View>
        )}

        {selectedTab === "posts" && (
          <View style={styles.forumContainer}>
            <Forum
              posts={posts}
              currentUserId={currentUserId}
              isDark={isDark}
              loading={postsLoading}
              refreshing={postsRefreshing}
              error={postsError}
              hasMore={hasMorePosts}
              onRetry={refreshPosts}
              onLoadMore={loadMorePosts}
              onBookmarkChange={handlePostBookmarkChange}
              onDeletePost={deletePost}
              showCreateButton={false}
              emptyTitle="No posts yet"
              emptyMessage="Posts from this user will appear here."
              emptyIcon="chatbubble-outline"
              scrollEnabled={false}
              loadMoreMode="button"
              skeletonCount={3}
            />
          </View>
        )}
      </ScrollView>
      <SafetyActionsModal {...safety.modalProps} />
    </>
  );
}
