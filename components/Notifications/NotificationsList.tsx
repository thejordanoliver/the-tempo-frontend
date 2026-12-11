import CustomActivityIndicator from "@/components/CustomActivityIndicator";
import { NotificationItem } from "@/components/Notifications/NotificationItem";
import {
  SkeletonBlock,
  SkeletonCircle,
} from "@/components/Skeletons/primitives";
import { Colors, globalStyles } from "@/constants/styles";
import { usePreferences } from "@/contexts/PreferencesContext";
import { NotificationsCenterStyles } from "@/styles/NotificationCenterStyles";
import type { AppNotification } from "@/types/notifications";
import { Ionicons } from "@expo/vector-icons";
import { NavigationBarInsetContext } from "contexts/NavigationBarInsetContext";
import { differenceInCalendarDays } from "date-fns/differenceInCalendarDays";
import { formatDistance } from "date-fns/formatDistance";
import { useNavigationBarContentStyle } from "hooks/useNavigationBarContentStyle";
import { useReducedMotion } from "hooks/useReducedMotion";
import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  type ListRenderItem,
  Pressable,
  RefreshControl,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  FadeOutDown,
  FadeOutLeft,
  LinearTransition,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type NotificationsListProps = {
  notifications: AppNotification[];
  loading: boolean;
  refreshing: boolean;
  loadingMore: boolean;
  error: string | null;
  isSelectionMode: boolean;
  isAllSelected: boolean;
  selectedIds: ReadonlySet<string>;
  selectedCount: number;
  suppressEmptyState: boolean;
  onNotificationPress: (notification: AppNotification) => void;
  onDeleteNotification: (id: string) => void;
  onSwipeableOpen: (id: string, close: () => void) => void;
  onToggleSelection: (id: string) => void;
  onToggleSelectAll: () => void;
  onDeleteSelected: () => void;
  onRefresh: () => Promise<void>;
  onLoadMore: (() => void) | undefined;
};

type NotificationListEntry =
  | { key: string; heading: string }
  | { key: string; notification: AppNotification };

const rowExit = FadeOutLeft.duration(220).easing(Easing.inOut(Easing.quad));
const rowLayout = LinearTransition.duration(260).easing(
  Easing.out(Easing.cubic),
);
const entryKey = (entry: NotificationListEntry) => entry.key;

function getRecencyLabel(createdAt: string, now: number) {
  const daysAgo = differenceInCalendarDays(now, Date.parse(createdAt));
  if (daysAgo <= 0) return "Today";
  if (daysAgo === 1) return "Yesterday";
  return "Earlier";
}

export function NotificationsList({
  notifications,
  loading,
  refreshing,
  loadingMore,
  error,
  isSelectionMode,
  isAllSelected,
  selectedIds,
  selectedCount,
  suppressEmptyState,
  onNotificationPress,
  onDeleteNotification,
  onSwipeableOpen,
  onToggleSelection,
  onToggleSelectAll,
  onDeleteSelected,
  onRefresh,
  onLoadMore,
}: NotificationsListProps) {
  const reduceMotion = useReducedMotion();
  const navigationContentStyle = useNavigationBarContentStyle();
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const styles = NotificationsCenterStyles(isDark);
  const global = useMemo(() => globalStyles(isDark), [isDark]);
  const insets = useSafeAreaInsets();
  const navigationBarInset = useContext(NavigationBarInsetContext);
  const bottomInset = navigationBarInset > 0 ? 0 : insets.bottom;
  const [relativeTimeNow, setRelativeTimeNow] = useState(() => Date.now());

  useEffect(() => {
    const intervalId = setInterval(() => {
      setRelativeTimeNow(Date.now());
    }, 60_000);

    return () => clearInterval(intervalId);
  }, []);

  const entries = useMemo(() => {
    const result: NotificationListEntry[] = [];
    const groupCounts = new Map<string, number>();
    let previousHeading: string | undefined;

    for (const notification of notifications) {
      const heading = getRecencyLabel(notification.createdAt, relativeTimeNow);
      if (heading !== previousHeading) {
        const count = (groupCounts.get(heading) ?? 0) + 1;
        groupCounts.set(heading, count);
        result.push({ key: `heading-${heading}-${count}`, heading });
        previousHeading = heading;
      }
      result.push({ key: `notification-${notification.id}`, notification });
    }

    return result;
  }, [notifications, relativeTimeNow]);

  const renderNotificationItem = useCallback<
    ListRenderItem<NotificationListEntry>
  >(
    ({ item }) => {
      if ("heading" in item) {
        return (
          <Text
            accessibilityRole="header"
            style={[global.label, styles.groupLabel]}
          >
            {item.heading}
          </Text>
        );
      }

      const { notification } = item;
      const createdAt = Date.parse(notification.createdAt);
      const timeAgo = Number.isNaN(createdAt)
        ? null
        : formatDistance(createdAt, relativeTimeNow, {
            addSuffix: true,
          }).replace(/^about /, "");

      return (
        <Animated.View
          collapsable={false}
          exiting={reduceMotion ? undefined : rowExit}
        >
          <NotificationItem
            notification={notification}
            isDark={isDark}
            timeAgo={timeAgo}
            onPress={onNotificationPress}
            isEditing={isSelectionMode}
            isSelected={isAllSelected || selectedIds.has(notification.id)}
            onToggleSelection={onToggleSelection}
            onDelete={onDeleteNotification}
            onSwipeableOpen={onSwipeableOpen}
          />
        </Animated.View>
      );
    },
    [
      global.label,
      onDeleteNotification,
      onNotificationPress,
      onSwipeableOpen,
      onToggleSelection,
      isDark,
      isAllSelected,
      isSelectionMode,
      reduceMotion,
      relativeTimeNow,
      selectedIds,
      styles.groupLabel,
    ],
  );

  if (loading)
    return (
      <View
        style={[styles.screen, styles.container]}
        accessibilityState={{ busy: true }}
        accessibilityLabel="Loading notifications"
      >
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <SkeletonBlock style={styles.skeletonHeading} />
          {Array.from({ length: 4 }, (_, index) => (
            <View
              key={index}
              style={[styles.swipeContainer, styles.notificationRow]}
            >
              <SkeletonCircle size={44} />
              <View style={styles.skeletonText}>
                <SkeletonBlock style={styles.skeletonTitle} />
                <SkeletonBlock style={styles.skeletonBody} />
              </View>
            </View>
          ))}
        </View>
      </View>
    );

  return (
    <View style={styles.screen}>
      <Animated.FlatList
        style={styles.list}
        data={entries}
        keyExtractor={entryKey}
        renderItem={renderNotificationItem}
        itemLayoutAnimation={reduceMotion ? undefined : rowLayout}
        windowSize={9}
        ListHeaderComponent={
          isSelectionMode ? (
            <View style={styles.selectionHeader}>
              <Text style={styles.selectionCount}>
                {isAllSelected
                  ? "All notifications selected"
                  : `${selectedCount} selected`}
              </Text>

              <Pressable
                onPress={onToggleSelectAll}
                accessibilityRole="button"
                accessibilityLabel={
                  isAllSelected
                    ? "Deselect all notifications"
                    : "Select all notifications"
                }
                hitSlop={8}
                style={({ pressed }) => [
                  styles.markAllButton,
                  pressed && styles.markAllButtonPressed,
                ]}
              >
                <Text style={styles.selectAllText}>
                  {isAllSelected ? "Deselect All" : "Select All"}
                </Text>
              </Pressable>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          suppressEmptyState ? undefined : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name={
                    error ? "cloud-offline-outline" : "notifications-outline"
                  }
                  size={28}
                  color={isDark ? Colors.dark.icon : Colors.light.icon}
                />
              </View>
              <Text style={global.emptyTitle}>
                {error ? "Notifications unavailable" : "No notifications yet"}
              </Text>
              <Text style={global.emptyText}>
                {error
                  ? "Couldn’t load notifications."
                  : "Game alerts, messages, and other activity will appear here."}
              </Text>
              {error && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{
                    disabled: refreshing,
                    busy: refreshing,
                  }}
                  disabled={refreshing}
                  onPress={() => void onRefresh()}
                  style={({ pressed }) => [
                    styles.markAllButton,
                    pressed && global.pressed,
                  ]}
                >
                  <Text style={styles.selectAllText}>
                    {refreshing ? "Retrying…" : "Try again"}
                  </Text>
                </Pressable>
              )}
            </View>
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={global.emptyContainer}>
              <CustomActivityIndicator />
            </View>
          ) : undefined
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={isDark ? Colors.white : Colors.black}
          />
        }
        onEndReached={onLoadMore}
        onEndReachedThreshold={0.35}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={
          isSelectionMode
            ? [
                styles.container,
                notifications.length === 0 && styles.emptyContainer,
              ]
            : navigationContentStyle([
                styles.container,
                notifications.length === 0 && styles.emptyContainer,
                { paddingBottom: 20 + bottomInset },
              ])
        }
        showsVerticalScrollIndicator={false}
      />

      {isSelectionMode && (
        <Animated.View
          entering={reduceMotion ? undefined : FadeInDown.duration(180)}
          exiting={reduceMotion ? undefined : FadeOutDown.duration(140)}
          style={[
            styles.selectionToolbar,
            {
              paddingBottom: 12 + bottomInset,
              marginBottom: navigationBarInset,
            },
          ]}
        >
          <Pressable
            disabled={selectedCount === 0}
            onPress={onDeleteSelected}
            accessibilityRole="button"
            accessibilityLabel={
              isAllSelected
                ? "Delete all notifications"
                : `Delete ${selectedCount} selected notifications`
            }
            accessibilityState={{ disabled: selectedCount === 0 }}
            style={({ pressed }) => [
              styles.deleteButton,
              selectedCount === 0 && styles.deleteButtonDisabled,
              pressed && selectedCount > 0 && styles.deleteButtonPressed,
            ]}
          >
            <Ionicons
              name="trash-outline"
              size={20}
              color={styles.deleteButtonText.color}
            />
            <Text style={styles.deleteButtonText}>
              {isAllSelected
                ? "Delete All"
                : `Delete${selectedCount > 0 ? ` (${selectedCount})` : ""}`}
            </Text>
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}
