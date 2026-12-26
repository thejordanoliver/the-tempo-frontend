import AppVideo from "components/AppVideo";
import { globalStyles, MIN_TOUCH_TARGET } from "constants/styles";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { getInstagramEmbedUrl } from "utils/instagramEmbed";
import InstagramVideoEmbed from "./InstagramVideoEmbed";

interface Props {
  mediaUrl: string | null;
  permalink: string;
  width: number;
  isDark: boolean;
  onClose: () => void;
}

export default function InstagramInlineVideo({
  mediaUrl,
  permalink,
  width,
  isDark,
  onClose,
}: Props) {
  const [directFailed, setDirectFailed] = useState(false);
  const [embedFailed, setEmbedFailed] = useState(false);
  const embedUrl = getInstagramEmbedUrl(permalink);
  const globals = globalStyles(isDark);

  return (
    <View style={{ width }}>
      <Pressable
        accessibilityRole="button"
        onPress={onClose}
        style={styles.close}
      >
        <Text style={globals.secondaryText}>Close video</Text>
      </Pressable>
      {mediaUrl && !directFailed ? (
        <AppVideo
          uri={mediaUrl}
          style={{ width, height: (width * 9) / 16 }}
          surfaceType="textureView"
          autoPlay
          playsInline
          onError={() => setDirectFailed(true)}
        />
      ) : embedUrl && !embedFailed ? (
        <View style={{ width, height: Math.min(720, (width * 16) / 9 + 60) }}>
          <InstagramVideoEmbed
            uri={embedUrl}
            onError={() => setEmbedFailed(true)}
          />
        </View>
      ) : (
        <Text
          accessibilityLiveRegion="polite"
          style={[globals.secondaryText, styles.unavailable]}
        >
          This video is unavailable here.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  close: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
    alignSelf: "flex-end",
    paddingHorizontal: 8,
  },
  unavailable: {
    textAlign: "center",
    padding: 20,
  },
});
