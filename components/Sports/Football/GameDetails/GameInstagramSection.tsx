import HeadingTwo from "components/Headings/HeadingTwo";
import InstagramPostCard from "components/News/InstagramPostCard";
import type { GameInstagramPost } from "hooks/NewsHooks/gameInstagramPost";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AppState, FlatList, StyleSheet, View } from "react-native";

const CARD_GAP = 12;
const MAX_CARD_WIDTH = 272;

interface Props {
  posts: GameInstagramPost[];
  isDark: boolean;
}

export default function GameInstagramSection({ posts, isDark }: Props) {
  const [width, setWidth] = useState(0);
  const [playingPostId, setPlayingPostId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      const subscription = AppState.addEventListener("change", (state) => {
        if (state !== "active") setPlayingPostId(null);
      });

      return () => {
        subscription.remove();
        setPlayingPostId(null);
      };
    }, []),
  );

  const cardWidth = Math.max(1, Math.min(MAX_CARD_WIDTH, width - 40));

  if (posts.length === 0) return null;

  return (
    <View onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      <HeadingTwo isDark={isDark}>Social</HeadingTwo>
      {width > 0 && (
        <FlatList
          horizontal
          accessibilityLabel="Instagram posts for this game"
          onScrollBeginDrag={() => setPlayingPostId(null)}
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
          renderItem={({ item: { post, profilePictureUrl, username } }) => (
            <View style={{ width: cardWidth }}>
              <InstagramPostCard
                compact
                isDark={isDark}
                post={post}
                username={username}
                profileImage={profilePictureUrl ?? undefined}
                showVideoPlayer={playingPostId === post.id}
                onPlayInCard={() => setPlayingPostId(post.id)}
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
});
