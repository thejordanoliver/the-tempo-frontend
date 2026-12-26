import {
  activeOpacity,
  Colors,
  Fonts,
  globalStyles,
  MIN_TOUCH_TARGET,
} from "@/constants/styles";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";

import useInstagram from "@/hooks/NewsHooks/useInstagram";
import type { InstagramPost, InstagramVideoSelection } from "@/types/instagram";
import { Ionicons } from "@expo/vector-icons";
import { useCallback, useMemo, useState } from "react";
import InstagramPostCard from "./InstagramPostCard";
import InstagramVideoPlayer from "./InstagramVideoPlayer";

interface InstagramListProps {
  username?: string | null;
  enabled?: boolean;
  profileImage?: string | null;
  isDark?: boolean;
}

// ----------------------------------------
// Instagram Feed
// ----------------------------------------

export default function InstagramList({
  username,
  enabled = true,
  profileImage,
  isDark: isDarkProp,
}: InstagramListProps) {
  const colorScheme = useColorScheme();

  const isDark = isDarkProp ?? colorScheme === "dark";

  const colors = isDark ? Colors.dark : Colors.light;

  const styles = useMemo(() => InstagramListStyles(isDark), [isDark]);

  const globals = useMemo(() => globalStyles(isDark), [isDark]);

  const {
    username: accountUsername,
    profilePictureUrl,
    posts,
    loading,
    refreshing,
    error,
    refetch,
  } = useInstagram(username, enabled);

  const [selectedVideo, setSelectedVideo] =
    useState<InstagramVideoSelection | null>(null);

  const normalizedUsername = (username ?? "")
    .trim()
    .replace(/^@/, "")
    .toLowerCase();

  const [videoScope, setVideoScope] = useState({ normalizedUsername, enabled });

  if (
    videoScope.normalizedUsername !== normalizedUsername ||
    videoScope.enabled !== enabled
  ) {
    setVideoScope({ normalizedUsername, enabled });
    setSelectedVideo(null);
  }

  const handlePlayVideo = useCallback((video: InstagramVideoSelection) => {
    setSelectedVideo(video);
  }, []);

  const handleCloseVideo = useCallback(() => {
    setSelectedVideo(null);
  }, []);

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: InstagramPost }) => (
      <InstagramPostCard
        post={item}
        username={accountUsername ?? normalizedUsername}
        profileImage={profilePictureUrl ?? profileImage}
        isDark={isDark}
        onPlay={handlePlayVideo}
      />
    ),
    [
      accountUsername,
      normalizedUsername,
      profileImage,
      profilePictureUrl,
      isDark,
      handlePlayVideo,
    ],
  );

  const keyExtractor = useCallback((item: InstagramPost) => item.id, []);

  const renderEmptyState = useCallback(
    () => (
      <View style={globals.emptyContainer}>
        <View style={globals.emptyIconContainer}>
          <Ionicons name="logo-instagram" size={36} color={colors.icon} />
        </View>

        <Text style={globals.emptyTitle}>No Instagram Posts</Text>

        <Text style={globals.emptyText}>Check back later for new updates.</Text>
      </View>
    ),
    [globals, colors],
  );

  if (!enabled) {
    return null;
  }

  // No Instagram account

  if (!normalizedUsername) {
    return (
      <View style={globals.emptyContainer}>
        <View style={globals.emptyIconContainer}>
          <Ionicons name="logo-instagram" size={36} color={colors.icon} />
        </View>

        <Text style={globals.emptyTitle}>Instagram Unavailable</Text>

        <Text style={globals.emptyText}>
          No Instagram account is available.
        </Text>
      </View>
    );
  }

  // Initial Loading State

  if (loading && posts.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.icon} />

        <Text style={globals.secondaryText}>Loading Instagram posts...</Text>
      </View>
    );
  }

  // Error State

  if (error && posts.length === 0) {
    return (
      <View style={globals.emptyContainer}>
        <View style={globals.emptyIconContainer}>
          <Ionicons
            name="cloud-offline-outline"
            size={36}
            color={colors.icon}
          />
        </View>

        <Text style={globals.emptyTitle}>Unable to Load Instagram</Text>

        <Text style={globals.errorText}>{error}</Text>

        <TouchableOpacity
          activeOpacity={activeOpacity}
          onPress={handleRefresh}
          style={styles.retryButton}
        >
          <Text style={styles.retryText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Feed

  return (
    <View style={styles.container}>
      <FlatList
        data={posts}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.feedContent}
        initialNumToRender={3}
        maxToRenderPerBatch={3}
        windowSize={5}
        ListEmptyComponent={renderEmptyState}
        ListHeaderComponent={
          error ? (
            <TouchableOpacity
              activeOpacity={activeOpacity}
              onPress={handleRefresh}
              style={styles.refreshError}
            >
              <Text style={globals.errorText}>
                Refresh failed. Tap to retry.
              </Text>
            </TouchableOpacity>
          ) : undefined
        }
      />

      {selectedVideo && (
        <InstagramVideoPlayer
          key={selectedVideo.url}
          video={selectedVideo}
          onClose={handleCloseVideo}
        />
      )}
    </View>
  );
}

const InstagramListStyles = (isDark: boolean) => {
  const colors = isDark ? Colors.dark : Colors.light;

  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: 12,
    },

    feedContent: {
      flexGrow: 1,
      paddingBottom: 120,
      gap: 16,
    },

    // Loading and error states

    loadingContainer: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
      gap: 10,
    },

    retryButton: {
      backgroundColor: colors.blue,
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderRadius: 8,
      minHeight: MIN_TOUCH_TARGET,
      justifyContent: "center",
      alignItems: "center",
      marginTop: 8,
    },

    retryText: {
      fontFamily: Fonts.MEDIUM,
      fontSize: 14,
      color: Colors.white,
    },

    refreshError: {
      backgroundColor: colors.errorBackground,
      borderRadius: 8,
      padding: 12,
      marginBottom: 12,
    },
  });
};
