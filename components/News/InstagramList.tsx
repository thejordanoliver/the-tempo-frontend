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
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";

import useInstagram from "@/hooks/NewsHooks/useInstagram";
import type { InstagramPost, InstagramVideoSelection } from "@/types/instagram";
import { Ionicons } from "@expo/vector-icons";
import { useEvent } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback, useMemo, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { openInstagram } from "utils/openInstagram";
import InstagramPostCard from "./InstagramPostCard";

interface InstagramListProps {
  username?: string | null;
  enabled?: boolean;
  profileImage?: string | null;
  isDark?: boolean;
}

type InstagramStyles = ReturnType<typeof InstagramListStyles>;

interface InstagramVideoPlayerProps {
  video: InstagramVideoSelection;
  styles: InstagramStyles;
  onClose: () => void;
}

function InstagramVideoPlayer({
  video,
  styles,
  onClose,
}: InstagramVideoPlayerProps) {
  const player = useVideoPlayer(video.url, (instance) => {
    instance.loop = false;
    instance.play();
  });

  const { status } = useEvent(player, "statusChange", {
    status: player.status,
  });

  const handleOpenInstagram = useCallback(() => {
    player.pause();

    void openInstagram(video.permalink);
  }, [player, video.permalink]);

  return (
    <Modal
      visible
      animationType="fade"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.videoModal}>
        <View style={styles.videoHeader}>
          <Text style={styles.videoTitle}>Instagram Video</Text>

          <TouchableOpacity
            activeOpacity={activeOpacity}
            onPress={onClose}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Close video"
          >
            <Ionicons name="close" size={28} color={Colors.white} />
          </TouchableOpacity>
        </View>

        {status === "error" ? (
          <View style={styles.videoError}>
            <Ionicons
              name="alert-circle-outline"
              size={40}
              color={Colors.white}
            />

            <Text style={styles.videoErrorText}>
              This video is currently unavailable.
            </Text>

            <TouchableOpacity
              activeOpacity={activeOpacity}
              onPress={handleOpenInstagram}
              style={styles.retryButton}
            >
              <Text style={styles.retryText}>Watch on Instagram</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.videoPlayerContainer}>
            <VideoView
              player={player}
              style={styles.videoPlayer}
              nativeControls
              contentFit="contain"
            />

            {status === "loading" && (
              <View pointerEvents="none" style={styles.videoLoading}>
                <ActivityIndicator size="large" color={Colors.white} />
              </View>
            )}
          </View>
        )}

        <TouchableOpacity
          activeOpacity={activeOpacity}
          onPress={handleOpenInstagram}
          style={styles.videoFooter}
        >
          <Ionicons name="logo-instagram" size={20} color={Colors.white} />

          <Text style={styles.videoFooterText}>View Original Post</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </Modal>
  );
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
        profileImage={profileImage}
        isDark={isDark}
        onPlay={handlePlayVideo}
      />
    ),
    [
      accountUsername,
      normalizedUsername,
      profileImage,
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
          styles={styles}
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

    iconButton: {
      minWidth: MIN_TOUCH_TARGET,
      minHeight: MIN_TOUCH_TARGET,
      alignItems: "center",
      justifyContent: "center",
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

    // Video modal

    videoModal: {
      flex: 1,
      backgroundColor: Colors.black,
    },

    videoHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingVertical: 12,
    },

    videoTitle: {
      fontFamily: Fonts.BOLD,
      fontSize: 18,
      color: Colors.white,
    },

    videoPlayerContainer: {
      flex: 1,
      justifyContent: "center",
      backgroundColor: Colors.black,
    },

    videoPlayer: {
      width: "100%",
      height: "100%",
    },

    videoLoading: {
      ...StyleSheet.absoluteFill,
      alignItems: "center",
      justifyContent: "center",
    },

    videoFooter: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      padding: 16,
      minHeight: MIN_TOUCH_TARGET,
    },

    videoFooterText: {
      fontFamily: Fonts.MEDIUM,
      fontSize: 14,
      color: Colors.white,
    },

    videoError: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
      gap: 12,
    },

    videoErrorText: {
      fontFamily: Fonts.REGULAR,
      fontSize: 16,
      color: Colors.white,
      textAlign: "center",
    },
  });
};
