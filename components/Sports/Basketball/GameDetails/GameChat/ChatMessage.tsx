import ConfirmModal from "components/ConfirmModal";
import {
  Colors,
  Fonts,
  activeOpacity,
  MIN_TOUCH_TARGET,
} from "constants/styles";

import { memo, useMemo, useState } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafetyActions } from "hooks/useSafetyActions";
import SafetyActionsModal from "components/SafetyActionsModal";
import type { ChatMessageItem } from "types/chat";

interface Props {
  currentUserId?: number;
  onRetry: (id: string) => void;
  onDelete: (id: string) => void;
  item: ChatMessageItem;
  userName: string;
  isDark: boolean;
  emojis: string[];
  onReaction: (messageId: string, emoji: string) => void;
  onBlockedUser: (userId: number) => void;
}

const profilePlaceholder =
  "https://res.cloudinary.com/dm3qtdhag/image/upload/v1776393764/BannerPlaceholder_som0xw.png";

function ChatMessage({
  currentUserId,
  onRetry,
  onDelete,
  item,
  isDark,
  emojis,
  onReaction,
  onBlockedUser,
}: Props) {
  const styles = useMemo(() => ChatMessageStyles(isDark), [isDark]);
  const [deleteVisible, setDeleteVisible] = useState(false);

  const time = new Date(item.time).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  const hasText = Boolean(item.message?.trim());
  const gifUrl = item.gif_url;
  const hasGif = Boolean(gifUrl);

  const isCurrentUser =
    item.senderId != null && item.senderId === currentUserId;
  const safety = useSafetyActions({
    userId: item.senderId,
    username: item.user,
    targetType: "game_chat_message",
    targetId: item.id,
    onBlocked: item.senderId ? () => onBlockedUser(item.senderId!) : undefined,
  });
  const profileImage = item.profile_image ?? profilePlaceholder;

  const canDelete = isCurrentUser && item.delivery === "sent";
  const openMessageActions = canDelete
    ? () => setDeleteVisible(true)
    : isCurrentUser
      ? undefined
      : safety.open;

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessible={false}
        focusable={false}
        onLongPress={openMessageActions}
        delayLongPress={350}
        accessibilityHint={
          isCurrentUser ? undefined : "Long press for safety actions"
        }
        style={[
          styles.messageContainer,
          isCurrentUser
            ? styles.currentUserContainer
            : styles.otherUserContainer,
        ]}
      >
        <View
          style={[
            styles.userWrapper,
            isCurrentUser && styles.currentUserWrapper,
          ]}
        >
          <Image source={{ uri: profileImage }} style={styles.image} />

          <Text style={styles.user} numberOfLines={1}>
            {item.user}
          </Text>
        </View>

        <View
          style={[
            styles.messageWrapper,
            isCurrentUser && styles.currentUserMessageWrapper,
            hasGif && !hasText && styles.gifOnlyMessageWrapper,
          ]}
        >
          {hasGif && gifUrl && (
            <Image
              source={{ uri: gifUrl }}
              style={styles.gif}
              resizeMode="cover"
            />
          )}

          {hasText && (
            <Text
              style={[styles.message, isCurrentUser && styles.currentUserText]}
            >
              {item.message}
            </Text>
          )}

          <Text style={[styles.time, isCurrentUser && styles.currentUserTime]}>
            {time}
            {item.delivery === "pending" ? " · Sending…" : ""}
          </Text>
        </View>

        {item.delivery === "failed" && (
          <TouchableOpacity
            onPress={() => onRetry(item.id)}
            accessibilityRole="button"
          >
            <Text style={styles.message}>
              {item.error ?? "Message failed"} · Retry
            </Text>
          </TouchableOpacity>
        )}
        <View
          style={[
            styles.reactionContainer,
            isCurrentUser && styles.currentUserReactionContainer,
          ]}
        >
          {emojis.map((emoji) => {
            const count = item.reactions?.[emoji]?.length ?? 0;
            const selected =
              item.reactions?.[emoji]?.includes(String(currentUserId)) ?? false;

            return (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{
                  disabled: item.delivery !== "sent",
                  selected,
                }}
                accessibilityLabel={`${emoji} reaction, ${count} ${count === 1 ? "person" : "people"}`}
                key={emoji}
                activeOpacity={activeOpacity}
                disabled={item.delivery !== "sent"}
                onPress={() => onReaction(item.id, emoji)}
                style={[
                  styles.reactionButtonWrapper,
                  selected && styles.reactionButtonSelected,
                ]}
              >
                <Text
                  style={[
                    styles.reactionButtonText,
                    selected && styles.reactionButtonTextSelected,
                  ]}
                >
                  {emoji} {count}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Pressable>
      {openMessageActions && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Message options for ${item.user}: ${item.message || "GIF"}`}
          onPress={openMessageActions}
          style={styles.optionsButton}
        >
          <Text style={styles.message}>Message options</Text>
        </TouchableOpacity>
      )}
      <ConfirmModal
        visible={canDelete && deleteVisible}
        title="Delete message?"
        message="This removes the message for everyone."
        confirmText="Delete"
        variant="danger"
        onCancel={() => setDeleteVisible(false)}
        onConfirm={() => {
          setDeleteVisible(false);
          onDelete(item.id);
        }}
      />
      <SafetyActionsModal {...safety.modalProps} />
    </>
  );
}

export default memo(
  ChatMessage,
  (prevProps, nextProps) =>
    prevProps.item === nextProps.item &&
    prevProps.currentUserId === nextProps.currentUserId &&
    prevProps.onRetry === nextProps.onRetry &&
    prevProps.onDelete === nextProps.onDelete &&
    prevProps.userName === nextProps.userName &&
    prevProps.isDark === nextProps.isDark &&
    prevProps.emojis === nextProps.emojis &&
    prevProps.onReaction === nextProps.onReaction &&
    prevProps.onBlockedUser === nextProps.onBlockedUser,
);

const ChatMessageStyles = (isDark: boolean) =>
  StyleSheet.create({
    optionsButton: {
      minHeight: MIN_TOUCH_TARGET,
      minWidth: MIN_TOUCH_TARGET,
      justifyContent: "center",
      alignSelf: "flex-start",
      paddingHorizontal: 12,
    },
    messageContainer: {
      width: "100%",
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    currentUserContainer: {
      alignItems: "flex-end",
    },
    otherUserContainer: {
      alignItems: "flex-start",
    },
    userWrapper: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      maxWidth: "86%",
      marginBottom: 5,
    },
    currentUserWrapper: {
      flexDirection: "row-reverse",
    },
    user: {
      flexShrink: 1,
      fontFamily: Fonts.REGULAR,
      fontSize: 12,
      color: isDark ? Colors.white : Colors.black,
    },
    image: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: isDark ? Colors.darkGray : Colors.lightGray,
    },
    messageWrapper: {
      maxWidth: "86%",
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: isDark ? Colors.darkGray : Colors.lightGray,
      borderRadius: 18,
      backgroundColor: isDark
        ? Colors.dark.itemBackground
        : Colors.light.itemBackground,
    },
    currentUserMessageWrapper: {
      alignSelf: "flex-end",
      borderColor: isDark ? Colors.white : Colors.black,
      backgroundColor: isDark
        ? Colors.dark.itemBackground
        : Colors.light.itemBackground,
    },
    gifOnlyMessageWrapper: {
      padding: 6,
    },
    message: {
      flexShrink: 1,
      fontFamily: Fonts.REGULAR,
      fontSize: 14,
      lineHeight: 19,
      color: isDark ? Colors.white : Colors.black,
    },
    currentUserText: {
      color: isDark ? Colors.white : Colors.black,
    },
    gif: {
      width: 220,
      height: 180,
      marginBottom: 6,
      borderRadius: 14,
      backgroundColor: isDark ? Colors.black : Colors.lightGray,
    },
    time: {
      alignSelf: "flex-end",
      marginTop: 6,
      fontFamily: Fonts.REGULAR,
      fontSize: 11,
      color: isDark ? Colors.lightGray : Colors.darkGray,
    },
    currentUserTime: {
      color: isDark ? Colors.lightGray : Colors.darkGray,
    },
    reactionContainer: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 7,
      maxWidth: "86%",
      marginTop: 6,
    },
    currentUserReactionContainer: {
      alignSelf: "flex-end",
      justifyContent: "flex-end",
    },
    reactionButtonWrapper: {
      paddingVertical: 5,
      paddingHorizontal: 10,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: isDark ? Colors.darkGray : Colors.lightGray,
      borderRadius: 999,
      backgroundColor: isDark
        ? Colors.dark.itemBackground
        : Colors.light.itemBackground,
    },
    reactionButtonSelected: {
      borderColor: isDark ? Colors.white : Colors.black,
      backgroundColor: isDark ? Colors.white : Colors.black,
    },
    reactionButtonText: {
      fontFamily: Fonts.REGULAR,
      fontSize: 12,
      color: isDark ? Colors.white : Colors.black,
    },
    reactionButtonTextSelected: {
      color: isDark ? Colors.black : Colors.white,
    },
  });
