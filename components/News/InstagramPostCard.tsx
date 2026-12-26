import {
  activeOpacity,
  Colors,
  Fonts,
  globalStyles,
  MIN_TOUCH_TARGET,
} from "@/constants/styles";
import {
  Image,
  type ImageSourcePropType,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import type {
  InstagramMedia,
  InstagramPost,
  InstagramVideoSelection,
} from "@/types/instagram";
import { openInstagram } from "utils/openInstagram";
import { Ionicons } from "@expo/vector-icons";
import { formatDistanceToNowStrict } from "date-fns/formatDistanceToNowStrict";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import AppVideo from "components/AppVideo";

const CAPTION_PREVIEW_LENGTH = 160;

interface MediaItemProps {
  styles: ReturnType<typeof instagramPostCardStyles>;
  colors: typeof Colors.dark | typeof Colors.light;
  media: InstagramMedia;
  width: number;
  compact: boolean;
  permalink: string;
  onPlay?: (video: InstagramVideoSelection) => void;
  showVideoPlayer?: boolean;
  onPlayInCard?: () => void;
}

const MediaItem = memo(function MediaItem({
  media,
  width,
  compact,
  permalink,
  styles,
  colors,
  onPlay,
  showVideoPlayer,
  onPlayInCard,
}: MediaItemProps) {
  const [imageError, setImageError] = useState(false);
  const [failedVideoUrl, setFailedVideoUrl] = useState<string>();

  const isVideo = media.mediaType === "VIDEO";

  const imageUrl = isVideo
    ? media.thumbnailUrl
    : (media.mediaUrl ?? media.thumbnailUrl);

  useEffect(() => {
    setImageError(false);
  }, [imageUrl]);

  const handlePress = useCallback(() => {
    if (isVideo && compact) {
      if (media.mediaUrl && onPlayInCard) {
        setFailedVideoUrl(undefined);
        onPlayInCard();
      }
      return;
    }

    if (isVideo && media.mediaUrl && onPlay) {
      onPlay({
        url: media.mediaUrl,
        permalink,
      });

      return;
    }

    void openInstagram(permalink);
  }, [compact, isVideo, media, permalink, onPlay, onPlayInCard]);

  const height = compact ? width / 2.1 : width * 1.1;
  if (
    isVideo &&
    showVideoPlayer &&
    media.mediaUrl &&
    failedVideoUrl !== media.mediaUrl
  ) {
    const uri = media.mediaUrl;
    return (
      <AppVideo
        key={uri}
        uri={uri}
        style={{ width, height }}
        autoPlay
        playsInline
        fullscreen={false}
        surfaceType="textureView"
        onError={() => setFailedVideoUrl(uri)}
      />
    );
  }

  return (
    <TouchableOpacity
      disabled={isVideo && compact && (!media.mediaUrl || !onPlayInCard)}
      activeOpacity={activeOpacity}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={isVideo ? "Watch video" : "View image"}
      style={[
        styles.mediaContainer,
        {
          width,
          height,
        },
      ]}
    >
      {imageUrl && !imageError ? (
        <Image
          source={{ uri: imageUrl }}
          style={styles.mediaImage}
          resizeMode="cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <Ionicons
          name={isVideo ? "videocam-outline" : "image-outline"}
          size={40}
          color={colors.icon}
        />
      )}

      {isVideo && (!compact || (media.mediaUrl && onPlayInCard)) && (
        <>
          <View style={styles.playButton}>
            <Ionicons name="play" size={26} color={Colors.white} />
          </View>

          {!compact && (
            <View style={styles.videoBadge}>
              <Ionicons
                name="videocam-outline"
                size={14}
                color={Colors.white}
              />

              <Text style={styles.badgeText}>Video</Text>
            </View>
          )}
        </>
      )}
    </TouchableOpacity>
  );
});

// ----------------------------------------
// Instagram Post Card
// ----------------------------------------

interface InstagramPostCardProps {
  isDark: boolean;
  post: InstagramPost;
  username: string;
  profileImage?: string | ImageSourcePropType | null;
  compact?: boolean;
  onPlay?: (video: InstagramVideoSelection) => void;
  showVideoPlayer?: boolean;
  onPlayInCard?: () => void;
}

const InstagramPostCard = memo(function InstagramPostCard({
  post,
  username,
  profileImage,
  compact = false,
  isDark,
  onPlay,
  showVideoPlayer,
  onPlayInCard,
}: InstagramPostCardProps) {
  const colors = isDark ? Colors.dark : Colors.light;
  const styles = useMemo(() => instagramPostCardStyles(isDark), [isDark]);
  const linkColor = compact ? colors.linkText : colors.blue;
  const globals = useMemo(() => globalStyles(isDark), [isDark]);

  const [width, setWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [failedProfileImage, setFailedProfileImage] =
    useState<typeof profileImage>();

  const isCarousel = post.mediaType === "CAROUSEL_ALBUM";

  const media = useMemo<InstagramMedia[]>(() => {
    if (isCarousel && post.children?.length) {
      return post.children;
    }

    return [post];
  }, [isCarousel, post]);

  const preview =
    media.find((item) => item.mediaType === "VIDEO" && item.mediaUrl) ??
    media.find((item) => item.mediaType === "VIDEO") ??
    media[0];
  const displayedMedia = compact ? [preview] : media;
  const hasMultipleMedia = displayedMedia.length > 1;

  const caption = post.caption ?? "";
  const hasLongCaption = !compact && caption.length > CAPTION_PREVIEW_LENGTH;

  const displayedCaption =
    expanded || !hasLongCaption
      ? caption
      : `${caption.slice(0, CAPTION_PREVIEW_LENGTH).trimEnd()}...`;

  useEffect(() => {
    setActiveIndex(0);
  }, [post.id, width, media.length]);

  useEffect(() => {
    setExpanded(false);
  }, [post.id]);

  const date = new Date(post.publishedAt);
  const publishedDate = Number.isNaN(date.getTime())
    ? ""
    : compact
      ? formatDistanceToNowStrict(date, { addSuffix: true })
      : date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        });

  const handleOpenPost = useCallback(() => {
    void openInstagram(post.permalink);
  }, [post.permalink]);

  const mediaItems =
    width > 0
      ? displayedMedia.map((item) => (
          <MediaItem
            key={item.id}
            media={item}
            width={width}
            compact={compact}
            permalink={post.permalink}
            styles={styles}
            colors={colors}
            onPlay={onPlay}
            showVideoPlayer={showVideoPlayer}
            onPlayInCard={onPlayInCard}
          />
        ))
      : null;

  return (
    <View style={[styles.card, compact && styles.compactCard]}>
      {/* Post Header */}

      <View style={[styles.header, compact && styles.compactHeader]}>
        <View style={[styles.avatar, compact && styles.compactAvatar]}>
          {profileImage && profileImage !== failedProfileImage ? (
            <Image
              source={
                typeof profileImage === "string"
                  ? { uri: profileImage }
                  : profileImage
              }
              style={[styles.avatarImage, compact && styles.compactAvatarImage]}
              onError={() => setFailedProfileImage(profileImage)}
            />
          ) : (
            <Ionicons name="logo-instagram" size={24} color={colors.text} />
          )}
        </View>

        <View style={styles.accountInfo}>
          <Text
            style={[globals.subtitle, compact && globals.subtitle]}
            numberOfLines={1}
          >
            @{username}
          </Text>

          {!compact && <Text style={globals.caption}>Instagram</Text>}
        </View>

        {compact ? (
          <Text style={[globals.caption, styles.timestamp]}>
            {publishedDate}
          </Text>
        ) : (
          <TouchableOpacity
            activeOpacity={activeOpacity}
            onPress={handleOpenPost}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Open Instagram post"
          >
            <Ionicons name="open-outline" size={20} color={colors.icon} />
          </TouchableOpacity>
        )}
      </View>

      {/* Media Carousel */}

      <View
        style={[styles.mediaWrapper, compact && styles.compactMediaWrapper]}
        onLayout={(event) => {
          const nextWidth = event.nativeEvent.layout.width;

          setWidth(nextWidth);
        }}
      >
        {hasMultipleMedia ? (
          <ScrollView
            key={`${post.id}-${width}-${media.length}`}
            horizontal
            pagingEnabled
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            onMomentumScrollEnd={(event) => {
              const offset = event.nativeEvent.contentOffset.x;

              const index = Math.round(offset / width);

              setActiveIndex(Math.max(0, Math.min(index, media.length - 1)));
            }}
          >
            {mediaItems}
          </ScrollView>
        ) : (
          mediaItems
        )}

        {hasMultipleMedia && (
          <View pointerEvents="none" style={styles.carouselCounter}>
            <Text style={styles.badgeText}>
              {activeIndex + 1}/{media.length}
            </Text>
          </View>
        )}
      </View>

      {/* Carousel Pagination */}

      {hasMultipleMedia && (
        <View style={styles.pagination}>
          {media.map((item, index) => (
            <View
              key={item.id}
              style={[styles.dot, index === activeIndex && styles.activeDot]}
            />
          ))}
        </View>
      )}

      {/* Post Content */}

      <View style={[styles.content, compact && styles.compactContent]}>
        {/* Caption */}

        {!!caption && (
          <View>
            <Text
              style={compact ? globals.secondaryText : globals.text}
              numberOfLines={compact ? 2 : undefined}
            >
              {!compact && (
                <Text style={styles.captionUsername}>{username} </Text>
              )}

              {displayedCaption}
            </Text>

            {hasLongCaption && (
              <TouchableOpacity
                activeOpacity={activeOpacity}
                accessibilityRole="button"
                accessibilityState={{
                  expanded,
                }}
                onPress={() => setExpanded((previous) => !previous)}
              >
                <Text style={styles.moreText}>
                  {expanded ? "Show less" : "Read more"}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Published Date */}

        {!compact && !!publishedDate && (
          <Text style={globals.caption}>{publishedDate}</Text>
        )}

        {/* Instagram Link */}

        <TouchableOpacity
          activeOpacity={activeOpacity}
          onPress={handleOpenPost}
          style={[styles.instagramLink, compact && styles.compactInstagramLink]}
          accessibilityRole="link"
        >
          <Text style={[styles.linkText, { color: linkColor }]}>
            View on Instagram
          </Text>

          <Ionicons name="open-outline" size={15} color={linkColor} />
        </TouchableOpacity>
      </View>
    </View>
  );
});

const instagramPostCardStyles = (isDark: boolean) => {
  const colors = isDark ? Colors.dark : Colors.light;

  return StyleSheet.create({
    card: {
      backgroundColor: colors.itemBackground,
      borderRadius: 8,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: isDark ? Colors.darkGray : Colors.lightGray,
    },

    compactCard: {
      flex: 1,
      backgroundColor: "transparent",
    },

    // Header

    header: {
      flexDirection: "row",
      alignItems: "center",
      padding: 12,
      gap: 10,
    },

    compactHeader: {
      padding: 8,
      gap: 8,
    },

    avatar: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },

    compactAvatar: {
      width: 32,
      height: 32,
      borderRadius: 999,
    },

    avatarImage: {
      width: 42,
      height: 42,
    },

    compactAvatarImage: {
      width: 32,
      height: 32,
    },

    accountInfo: {
      flex: 1,
      gap: 2,
    },

    timestamp: {
      flexShrink: 1,
      textAlign: "right",
    },

    iconButton: {
      minWidth: MIN_TOUCH_TARGET,
      minHeight: MIN_TOUCH_TARGET,
      alignItems: "center",
      justifyContent: "center",
    },

    // Media

    mediaWrapper: {
      width: "100%",
      position: "relative",
      backgroundColor: colors.background,
    },

    compactMediaWrapper: {
      width: "auto",
      marginHorizontal: 8,
      borderRadius: 8,
      overflow: "hidden",
    },

    mediaContainer: {
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
      backgroundColor: colors.transparentGray,
    },

    mediaImage: {
      ...StyleSheet.absoluteFill,
      width: "100%",
      height: "100%",
    },

    playButton: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: Colors.transparentBlack,
      alignItems: "center",
      justifyContent: "center",
    },

    videoBadge: {
      position: "absolute",
      bottom: 10,
      left: 10,
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 10,
      paddingVertical: 5,
      backgroundColor: Colors.transparentBlack,
      borderRadius: 6,
      gap: 5,
    },

    badgeText: {
      fontFamily: Fonts.MEDIUM,
      fontSize: 12,
      color: Colors.white,
    },

    carouselCounter: {
      position: "absolute",
      top: 10,
      right: 10,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 12,
      backgroundColor: Colors.transparentBlack,
    },

    pagination: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingTop: 10,
      gap: 5,
    },

    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.gray,
    },

    activeDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.blue,
    },

    // Content

    content: {
      padding: 12,
      gap: 8,
    },

    compactContent: {
      flex: 1,
      paddingHorizontal: 8,
      paddingVertical: 4,
      gap: 4,
    },

    mediaType: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },

    captionUsername: {
      fontFamily: Fonts.BOLD,
      color: colors.text,
    },

    moreText: {
      fontFamily: Fonts.MEDIUM,
      fontSize: 14,
      color: colors.secondaryText,
      marginTop: 4,
    },

    instagramLink: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.transparentGray,
      paddingTop: 10,
      minHeight: MIN_TOUCH_TARGET,
      gap: 6,
    },

    compactInstagramLink: {
      justifyContent: "flex-start",
      borderTopWidth: 0,
      paddingTop: 0,
      marginTop: "auto",
    },

    linkText: {
      fontFamily: Fonts.MEDIUM,
      fontSize: 14,
    },
  });
};

export default InstagramPostCard;
