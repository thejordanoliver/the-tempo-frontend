import {
  activeOpacity,
  Colors,
  Fonts,
  globalStyles,
  MIN_TOUCH_TARGET,
} from "@/constants/styles";
import {
  Image,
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
import { memo, useCallback, useEffect, useMemo, useState } from "react";

const CAPTION_PREVIEW_LENGTH = 160;

interface MediaItemProps {
  styles: ReturnType<typeof instagramPostCardStyles>;
  colors: typeof Colors.dark | typeof Colors.light;
  media: InstagramMedia;
  width: number;
  permalink: string;
  onPlay: (video: InstagramVideoSelection) => void;
}

const MediaItem = memo(function MediaItem({
  media,
  width,
  permalink,
  styles,
  colors,
  onPlay,
}: MediaItemProps) {
  const [imageError, setImageError] = useState(false);

  const isVideo = media.mediaType === "VIDEO";

  const imageUrl = isVideo
    ? media.thumbnailUrl
    : (media.mediaUrl ?? media.thumbnailUrl);

  useEffect(() => {
    setImageError(false);
  }, [imageUrl]);

  const handlePress = useCallback(() => {
    if (isVideo && media.mediaUrl) {
      onPlay({
        url: media.mediaUrl,
        permalink,
      });

      return;
    }

    void openInstagram(permalink);
  }, [isVideo, media.mediaUrl, permalink, onPlay]);

  return (
    <TouchableOpacity
      activeOpacity={activeOpacity}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={isVideo ? "Watch video" : "View image"}
      style={[
        styles.mediaContainer,
        {
          width,
          height: width * 1.1,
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

      {isVideo && (
        <>
          <View style={styles.playButton}>
            <Ionicons name="play" size={26} color={Colors.white} />
          </View>

          <View style={styles.videoBadge}>
            <Ionicons name="videocam-outline" size={14} color={Colors.white} />

            <Text style={styles.badgeText}>Video</Text>
          </View>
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
  profileImage?: string | null;
  onPlay: (video: InstagramVideoSelection) => void;
}

const InstagramPostCard = memo(function InstagramPostCard({
  post,
  username,
  profileImage,
  isDark,
  onPlay,
}: InstagramPostCardProps) {
  const colors = isDark ? Colors.dark : Colors.light;
  const styles = useMemo(() => instagramPostCardStyles(isDark), [isDark]);
  const globals = useMemo(() => globalStyles(isDark), [isDark]);

  const [width, setWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [profileError, setProfileError] = useState(false);

  const isCarousel = post.mediaType === "CAROUSEL_ALBUM";

  const media = useMemo<InstagramMedia[]>(() => {
    if (isCarousel && post.children?.length) {
      return post.children;
    }

    return [post];
  }, [isCarousel, post]);

  const hasMultipleMedia = media.length > 1;

  const caption = post.caption ?? "";

  const hasLongCaption = caption.length > CAPTION_PREVIEW_LENGTH;

  const displayedCaption =
    expanded || !hasLongCaption
      ? caption
      : `${caption.slice(0, CAPTION_PREVIEW_LENGTH).trimEnd()}...`;

  useEffect(() => {
    setProfileError(false);
  }, [profileImage]);

  useEffect(() => {
    setActiveIndex(0);
  }, [post.id, width, media.length]);

  useEffect(() => {
    setExpanded(false);
  }, [post.id]);

  const publishedDate = useMemo(() => {
    const date = new Date(post.publishedAt);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }, [post.publishedAt]);

  const handleOpenPost = useCallback(() => {
    void openInstagram(post.permalink);
  }, [post.permalink]);

  return (
    <View style={styles.card}>
      {/* Post Header */}

      <View style={styles.header}>
        <View style={styles.avatar}>
          {profileImage && !profileError ? (
            <Image
              source={{ uri: profileImage }}
              style={styles.avatarImage}
              onError={() => setProfileError(true)}
            />
          ) : (
            <Ionicons name="logo-instagram" size={24} color={colors.text} />
          )}
        </View>

        <View style={styles.accountInfo}>
          <Text style={globals.subtitle} numberOfLines={1}>
            @{username}
          </Text>

          <Text style={globals.caption}>Instagram</Text>
        </View>

        <TouchableOpacity
          activeOpacity={activeOpacity}
          onPress={handleOpenPost}
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel="Open Instagram post"
        >
          <Ionicons name="open-outline" size={20} color={colors.icon} />
        </TouchableOpacity>
      </View>

      {/* Media Carousel */}

      <View
        style={styles.mediaWrapper}
        onLayout={(event) => {
          const nextWidth = event.nativeEvent.layout.width;

          setWidth(nextWidth);
        }}
      >
        {width > 0 && (
          <ScrollView
            key={`${post.id}-${width}-${media.length}`}
            horizontal
            pagingEnabled
            nestedScrollEnabled
            scrollEnabled={hasMultipleMedia}
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            onMomentumScrollEnd={(event) => {
              const offset = event.nativeEvent.contentOffset.x;

              const index = Math.round(offset / width);

              setActiveIndex(Math.max(0, Math.min(index, media.length - 1)));
            }}
          >
            {media.map((item) => (
              <MediaItem
                key={item.id}
                media={item}
                width={width}
                permalink={post.permalink}
                styles={styles}
                colors={colors}
                onPlay={onPlay}
              />
            ))}
          </ScrollView>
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

      <View style={styles.content}>
        <View style={styles.actions}>



        </View>

        {/* Caption */}

        {!!caption && (
          <View>
            <Text style={globals.text}>
              <Text style={styles.captionUsername}>{username} </Text>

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

        {!!publishedDate && (
          <Text style={globals.caption}>{publishedDate}</Text>
        )}

        {/* Instagram Link */}

        <TouchableOpacity
          activeOpacity={activeOpacity}
          onPress={handleOpenPost}
          style={styles.instagramLink}
          accessibilityRole="button"
        >
          <Text style={styles.linkText}>View on Instagram</Text>

          <Ionicons name="open-outline" size={15} color={colors.blue} />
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

    // Header

    header: {
      flexDirection: "row",
      alignItems: "center",
      padding: 12,
      gap: 10,
    },

    avatar: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.background,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },

    avatarImage: {
      width: 32,
      height: 32,
      resizeMode: "contain",
    },

    accountInfo: {
      flex: 1,
      gap: 2,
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

    actions: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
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

    linkText: {
      fontFamily: Fonts.MEDIUM,
      fontSize: 14,
      color: colors.blue,
    },
  });
};

export default InstagramPostCard;
