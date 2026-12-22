import HeadingTwo from "components/Headings/HeadingTwo";
import InstagramPostCard from "components/News/InstagramPostCard";
import { useFocusEffect } from "expo-router";
import type { GameInstagramPost } from "hooks/NewsHooks/gameInstagramPost";
import { useReducedMotion } from "hooks/useReducedMotion";
import { useCallback, useRef, useState } from "react";
import { AppState, FlatList, StyleSheet, View } from "react-native";

const CARD_GAP = 12;
const MAX_CARD_WIDTH = 272;

interface Props {
  posts: GameInstagramPost[];
  isDark: boolean;
}

export default function GameInstagramSection({ posts, isDark }: Props) {
  const listRef = useRef<FlatList<GameInstagramPost>>(null);
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [playing, setPlaying] = useState<{
    postId: string;
    mediaId: string;
  } | null>(null);
  const cardWidth = Math.max(1, Math.min(MAX_CARD_WIDTH, width - 40));

  useFocusEffect(
    useCallback(() => {
      const subscription = AppState.addEventListener("change", (state) => {
        if (state !== "active") setPlaying(null);
      });
      return () => {
        subscription.remove();
        setPlaying(null);
      };
    }, []),
  );

  if (posts.length === 0) return null;

  return (
    <View onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      <HeadingTwo isDark={isDark}>Social</HeadingTwo>
      {width > 0 && (
        <FlatList
          ref={listRef}
          horizontal
          accessibilityLabel="Instagram posts for this game"
          contentContainerStyle={playing ? styles.playingRow : undefined}
          data={posts}
          keyExtractor={({ post }) => post.id}
          getItemLayout={(_, index) => ({
            index,
            length: cardWidth,
            offset: index * (cardWidth + CARD_GAP),
          })}
          snapToInterval={cardWidth + CARD_GAP}
          decelerationRate="fast"
          ItemSeparatorComponent={CardSeparator}
          renderItem={({
            index,
            item: { post, profilePictureUrl, username },
          }) => (
            <View style={{ width: cardWidth }}>
              <InstagramPostCard
                compact
                isDark={isDark}
                post={post}
                username={username}
                profileImage={profilePictureUrl ?? undefined}
                onPlayInline={(media) => {
                  listRef.current?.scrollToIndex({
                    index,
                    animated: !reduceMotion,
                  });
                  setPlaying({ postId: post.id, mediaId: media.id });
                }}
                inlineVideo={
                  playing?.postId === post.id
                    ? {
                        mediaId: playing.mediaId,
                        onClose: () => setPlaying(null),
                      }
                    : undefined
                }
              />
            </View>
          )}
        />
      )}
    </View>
  );
}

function CardSeparator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  separator: {
    width: CARD_GAP,
  },
  playingRow: {
    alignItems: "flex-start",
  },
});
