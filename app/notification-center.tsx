import { CustomHeader } from "@/components/CustomHeader";
import { NotificationsList } from "@/components/Notifications/NotificationsList";
import { useNotifications } from "@/contexts/NotificationContext";
import type { AppNotification } from "@/types/notifications";
import { getNotificationCenterHref } from "@/utils/notifications/notificationCenter";
import { Href, useNavigation } from "expo-router";
import { useNotificationSelection } from "hooks/useNotificationSelection";
import { useScopedRouter } from "hooks/useScopedRouter";
import { useCallback, useLayoutEffect, useRef } from "react";

export default function NotificationsCenter() {
  const {
    centerNotifications,
    markCenterNotificationRead,
    markAllCenterNotificationsRead,
    removeCenterNotification,
    removeAllCenterNotifications,
    refreshNotifications,
    loadMoreNotifications,
    loading,
    refreshing,
    loadingMore,
    hasMore,
    error,
  } = useNotifications();

  const {
    visibleNotifications,
    isSelectionMode,
    isAllSelected,
    selectedIds,
    selectedCount,
    suppressEmptyState,
    toggleSelectionMode,
    handleToggleSelection,
    handleToggleSelectAll,
    handleDeleteSelected,
  } = useNotificationSelection({
    centerNotifications,
    removeCenterNotification,
    removeAllCenterNotifications,
  });

  const navigation = useNavigation();
  const router = useScopedRouter();

  const hasUnreadNotifications = visibleNotifications.some(
    (notification) => !notification.readAt,
  );

  const handleMarkAllRead = useCallback(() => {
    void markAllCenterNotificationsRead();
  }, [markAllCenterNotificationsRead]);

  const openSwipeable = useRef<{ id: string; close: () => void } | null>(null);
  const closeOpenSwipeable = useCallback(() => {
    openSwipeable.current?.close();
    openSwipeable.current = null;
  }, []);

  const handleToggleEditing = useCallback(() => {
    closeOpenSwipeable();
    toggleSelectionMode();
  }, [closeOpenSwipeable, toggleSelectionMode]);

  useLayoutEffect(() => {
    navigation.setOptions({
      header: () => (
        <CustomHeader
          tabName="Notifications"
          onBack={() => router.back()}
          onMarkAllNotificationsRead={handleMarkAllRead}
          onToggleNotificationEditing={handleToggleEditing}
          isNotificationEditing={isSelectionMode}
          hasNotifications={visibleNotifications.length > 0}
          hasUnreadNotifications={hasUnreadNotifications}
        />
      ),
    });
  }, [
    handleMarkAllRead,
    handleToggleEditing,
    hasUnreadNotifications,
    isSelectionMode,
    navigation,
    router,
    visibleNotifications.length,
  ]);

  const handleSwipeableOpen = useCallback(
    (id: string, close: () => void) => {
      if (openSwipeable.current?.id !== id) {
        closeOpenSwipeable();
      }
      openSwipeable.current = { id, close };
    },
    [closeOpenSwipeable],
  );

  const handleDeleteNotification = useCallback(
    (id: string) => {
      if (openSwipeable.current?.id === id) {
        openSwipeable.current = null;
      } else {
        closeOpenSwipeable();
      }
      void removeCenterNotification(id);
    },
    [closeOpenSwipeable, removeCenterNotification],
  );

  const handleNotificationPress = useCallback(
    (notification: AppNotification) => {
      closeOpenSwipeable();
      if (!notification.readAt) {
        markCenterNotificationRead(notification.id);
      }

      const href = getNotificationCenterHref(notification);

      if (!href) {
        return;
      }

      router.push(href as Href);
    },
    [closeOpenSwipeable, markCenterNotificationRead, router],
  );

  return (
    <NotificationsList
      notifications={visibleNotifications}
      loading={loading}
      refreshing={refreshing}
      loadingMore={loadingMore}
      error={error}
      isSelectionMode={isSelectionMode}
      isAllSelected={isAllSelected}
      selectedIds={selectedIds}
      selectedCount={selectedCount}
      suppressEmptyState={suppressEmptyState}
      onNotificationPress={handleNotificationPress}
      onDeleteNotification={handleDeleteNotification}
      onSwipeableOpen={handleSwipeableOpen}
      onToggleSelection={handleToggleSelection}
      onToggleSelectAll={handleToggleSelectAll}
      onDeleteSelected={handleDeleteSelected}
      onRefresh={refreshNotifications}
      onLoadMore={hasMore && !loadingMore ? loadMoreNotifications : undefined}
    />
  );
}
