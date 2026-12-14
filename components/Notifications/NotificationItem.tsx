import { GameNotificationTeamLogos } from "@/components/Notifications/GameNotificationTeamLogos";
import { useNotificationTimeAgo } from "@/components/Notifications/notificationClock";
import { Colors, PLACEHOLDER_AVATAR } from "@/constants/styles";
import { NotificationsCenterStyles } from "@/styles/NotificationCenterStyles";
import type { AppNotification, NotificationType } from "@/types/notifications";
import { getNotificationGameTeams } from "@/utils/notifications/notification-team-presentation";
import {
  getNotificationActorProfileImage,
  getNotificationCenterHref,
  getNotificationLeagueLabel,
  shouldShowNotificationActorProfileImage,
} from "@/utils/notifications/notificationCenter";
import { parseImageUrl } from "@/utils/ui/imageUtils";
import { Ionicons } from "@expo/vector-icons";
import { memo, useRef, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";

import ReanimatedSwipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import Animated, { Easing, FadeOutLeft } from "react-native-reanimated";

const rowExit = FadeOutLeft.duration(220).easing(Easing.inOut(Easing.quad));

const getNotificationIcon = (
  type: NotificationType,
): React.ComponentProps<typeof Ionicons>["name"] => {
  switch (type) {
    case "game_starting":
    case "game_touchdown":
    case "game_quarter_end":
    case "game_halftime":
    case "game_close":
    case "game_final":
      return "trophy-outline";

    case "post_like":
      return "heart-outline";

    case "post_comment":
    case "comment_reply":
      return "chatbubble-ellipses-outline";

    case "message":
      return "chatbubbles-outline";

    case "recruit_commitment":
      return "school-outline";

    case "badge":
      return "ribbon-outline";

    case "new_follower":
      return "people-outline";

    default:
      return "notifications-outline";
  }
};

type NotificationItemProps = {
  notification: AppNotification;
  isDark: boolean;
  reduceMotion: boolean;
  onPress: (notification: AppNotification) => void;
  isEditing: boolean;
  isSelected: boolean;
  onToggleSelection: (id: string) => void;
  onDelete: (id: string) => void;
  onSwipeableOpen: (id: string, close: () => void) => void;
};

export const NotificationItem = memo(function NotificationItem({
  notification,
  isDark,
  reduceMotion,
  onPress,
  isEditing,
  isSelected,
  onToggleSelection,
  onDelete,
  onSwipeableOpen,
}: NotificationItemProps) {
  const swipeable = useRef<SwipeableMethods>(null);
  const [isSwipeOpen, setIsSwipeOpen] = useState(false);
  const styles = NotificationsCenterStyles(isDark);
  const timeAgo = useNotificationTimeAgo(notification.createdAt);

  const { title, body, type, readAt } = notification;

  if (!title && !body) {
    return null;
  }

  const iconName = getNotificationIcon(type);
  const href = getNotificationCenterHref(notification);
  const leagueLabel = getNotificationLeagueLabel(notification);
  const gameTeams = getNotificationGameTeams(notification, isDark);
  const actorProfileImage = shouldShowNotificationActorProfileImage(
    notification,
  )
    ? (parseImageUrl(getNotificationActorProfileImage(notification)) ??
      PLACEHOLDER_AVATAR)
    : null;
  const isPressable = href !== null;
  const isUnread = !readAt;
  const accessibilityLabel = [
    isUnread ? "Unread" : null,
    leagueLabel,
    title,
    gameTeams?.matchup === body ? null : gameTeams?.matchup,
    body,
    timeAgo,
  ]
    .filter(Boolean)
    .join(". ");

  const row = (
    <Pressable
      disabled={!isEditing && !isPressable}
      onPress={() =>
        isEditing ? onToggleSelection(notification.id) : onPress(notification)
      }
      accessibilityRole={
        isEditing ? "checkbox" : isPressable ? "button" : undefined
      }
      accessible
      accessibilityLabel={accessibilityLabel}
      accessibilityActions={
        isEditing
          ? undefined
          : [{ name: "delete", label: "Delete notification" }]
      }
      onAccessibilityAction={({ nativeEvent }) => {
        if (!isEditing && nativeEvent.actionName === "delete")
          onDelete(notification.id);
      }}
      aria-checked={isEditing ? isSelected : undefined}
      accessibilityHint={
        isEditing
          ? isSelected
            ? "Double tap to deselect this notification."
            : "Double tap to select this notification for deletion."
          : isPressable
            ? "Opens the related notification."
            : undefined
      }
      style={({ pressed }) => [
        styles.notificationRow,
        isEditing && isSelected && styles.notificationRowSelected,
        pressed && (isEditing || isPressable) && styles.notificationRowPressed,
      ]}
    >
      {isEditing && (
        <View
          style={[
            styles.selectionCircle,
            isSelected && styles.selectionCircleSelected,
          ]}
        >
          {isSelected && (
            <Ionicons name="checkmark" size={15} color={Colors.white} />
          )}
        </View>
      )}

      <View
        style={[styles.iconWrapper, gameTeams && styles.gameTeamLogoWrapper]}
      >
        {gameTeams ? (
          <GameNotificationTeamLogos
            teams={gameTeams}
            isDark={isDark}
            size={25}
          />
        ) : actorProfileImage ? (
          <Image
            source={{ uri: actorProfileImage }}
            style={styles.profileImage}
            resizeMode="cover"
            fadeDuration={150}
          />
        ) : (
          <Ionicons
            name={iconName}
            size={20}
            color={isDark ? Colors.white : Colors.black}
          />
        )}
        {isUnread && <View style={styles.unreadDot} />}
      </View>

      <View style={styles.textContainer}>
        {!!title && <Text style={styles.notificationHeader}>{title}</Text>}
        {!!body && <Text style={styles.notificationText}>{body}</Text>}
      </View>

      {(leagueLabel || timeAgo) && (
        <View style={styles.rowDetails}>
          {leagueLabel && (
            <View style={[styles.leagueBadge]}>
              <Text style={[styles.leagueLabel]} numberOfLines={1}>
                {leagueLabel}
              </Text>
            </View>
          )}
          {timeAgo && (
            <View style={styles.timestampContainer}>
              <Text style={styles.notificationTime}>{timeAgo}</Text>
            </View>
          )}
        </View>
      )}
    </Pressable>
  );

  const swipeableRow = (
    <ReanimatedSwipeable
      ref={swipeable}
      enabled={!isEditing}
      containerStyle={[styles.swipeContainer]}
      overshootRight={false}
      friction={2}
      rightThreshold={42}
      onSwipeableWillOpen={() => {
        setIsSwipeOpen(true);
        onSwipeableOpen(notification.id, () => swipeable.current?.close());
      }}
      onSwipeableWillClose={() => setIsSwipeOpen(false)}
      renderRightActions={() => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Delete notification"
          aria-hidden={!isSwipeOpen}
          importantForAccessibility={
            isSwipeOpen ? "auto" : "no-hide-descendants"
          }
          tabIndex={isSwipeOpen ? 0 : -1}
          disabled={!isSwipeOpen}
          onPress={() => onDelete(notification.id)}
          style={({ pressed }) => [
            styles.swipeDelete,
            pressed && styles.swipeActionPressed,
          ]}
        >
          <Ionicons name="trash-outline" size={22} color={Colors.white} />
          <Text style={styles.swipeActionText}>Delete</Text>
        </Pressable>
      )}
    >
      {row}
    </ReanimatedSwipeable>
  );

  return (
    <Animated.View
      collapsable={false}
      exiting={reduceMotion ? undefined : rowExit}
    >
      {swipeableRow}
    </Animated.View>
  );
});
