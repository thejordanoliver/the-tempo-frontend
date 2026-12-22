import { Ionicons } from "@expo/vector-icons";
import {
  activeOpacity,
  Colors,
  Fonts,
  MIN_TOUCH_TARGET,
} from "constants/styles";
import { useEvent } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback } from "react";
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { InstagramVideoSelection } from "types/instagram";
import { openInstagram } from "utils/openInstagram";

interface InstagramVideoPlayerProps {
  video: InstagramVideoSelection;
  onClose: () => void;
}

export default function InstagramVideoPlayer({
  video,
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

const styles = StyleSheet.create({
  iconButton: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },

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

  retryButton: {
    backgroundColor: Colors.light.blue,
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
});
