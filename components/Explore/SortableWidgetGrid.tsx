import { useNavigationBarContentStyle } from "hooks/useNavigationBarContentStyle";
import * as Haptics from "expo-haptics";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AppState,
  type LayoutChangeEvent,
  RefreshControl,
  ScrollView,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
  type ViewInstance,
  type ScrollViewInstance,
} from "react-native";
import SortableGridItem, {
  setSharedValue,
} from "components/Sorting/SortableGridItem";
import { useSharedValue } from "react-native-reanimated";
import type { ExploreWidgetConfig } from "types/widgets";
import {
  calculateWidgetGridLayout,
  moveWidgetToIndex,
} from "utils/widgets/exploreWidgetLayout";

const EDGE_SCROLL_STEP = 5;

type ActiveWidgetDrag = {
  id: string;
  fromIndex: number;
  currentIndex: number;
};

export type SortableWidgetRenderArgs = {
  widget: ExploreWidgetConfig;
  index: number;
  width: number;
  height: number;
  isActive: boolean;
};

type SortableWidgetGridProps = {
  widgets: readonly ExploreWidgetConfig[];
  enabled: boolean;
  isEditing: boolean;
  refreshing: boolean;
  onRefresh: () => Promise<void>;
  onBeginEditing: () => void;
  onReorder: (widgets: ExploreWidgetConfig[]) => void;
  renderWidget: (args: SortableWidgetRenderArgs) => ReactNode;
  header: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  horizontalGap: number;
  verticalGap: number;
};

const performImpact = (style: Haptics.ImpactFeedbackStyle) => {
  Haptics.impactAsync(style).catch(() => {});
};

const performSelection = () => {
  Haptics.selectionAsync().catch(() => {});
};

export default function SortableWidgetGrid({
  widgets,
  enabled,
  isEditing,
  refreshing,
  onRefresh,
  onBeginEditing,
  onReorder,
  renderWidget,
  header,
  style,
  contentContainerStyle,
  horizontalGap,
  verticalGap,
}: SortableWidgetGridProps) {
  const navigationContentStyle = useNavigationBarContentStyle();
  const [containerWidth, setContainerWidth] = useState(0);
  const [temporaryOrder, setTemporaryOrder] = useState<string[] | null>(null);
  const [activeDrag, setActiveDrag] = useState<ActiveWidgetDrag | null>(null);
  const [pullRefreshing, setPullRefreshing] = useState(false);
  const pullRefreshPendingRef = useRef(false);
  const handleRefresh = useCallback(async () => {
    if (pullRefreshPendingRef.current) return;
    pullRefreshPendingRef.current = true;
    setPullRefreshing(true);
    // Give the native control a rendered true -> false transition even when
    // there is no game widget or no favorite team to fetch.
    const minimumDisplay = new Promise<void>((resolve) =>
      setTimeout(resolve, 150),
    );
    try {
      await onRefresh();
    } finally {
      await minimumDisplay;
      pullRefreshPendingRef.current = false;
      setPullRefreshing(false);
    }
  }, [onRefresh]);
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const viewportRef = useRef<ViewInstance | null>(null);
  const activeDragRef = useRef<ActiveWidgetDrag | null>(null);
  const orderRef = useRef<string[]>(widgets.map((widget) => widget.id));
  const scrollOffsetRef = useRef(0);
  const scrollContentHeightRef = useRef(0);
  const viewportHeightRef = useRef(0);
  const autoScrollDirectionRef = useRef<-1 | 0 | 1>(0);
  const autoScrollFrameRef = useRef<number | null>(null);
  const scrollOffset = useSharedValue(0);
  const viewportTop = useSharedValue(0);
  const viewportBottom = useSharedValue(0);
  const widgetIds = useMemo(
    () => widgets.map((widget) => widget.id),
    [widgets],
  );
  const configurationKey = widgets
    .map((widget) => `${widget.id}:${widget.size}`)
    .join("|");
  const widgetsById = useMemo(
    () => new Map(widgets.map((widget) => [widget.id, widget])),
    [widgets],
  );
  const orderedWidgets = useMemo(
    () =>
      (temporaryOrder ?? widgetIds).flatMap((widgetId) => {
        const widget = widgetsById.get(widgetId);
        return widget ? [widget] : [];
      }),
    [widgetIds, temporaryOrder, widgetsById],
  );
  const gridLayout = useMemo(
    () =>
      calculateWidgetGridLayout(orderedWidgets, containerWidth, {
        columnCount: 2,
        horizontalGap,
        verticalGap,
      }),
    [containerWidth, horizontalGap, orderedWidgets, verticalGap],
  );
  const layoutsById = useMemo(
    () => new Map(gridLayout.items.map((item) => [item.id, item])),
    [gridLayout.items],
  );
  const indexesById = useMemo(
    () => new Map(orderedWidgets.map((widget, index) => [widget.id, index])),
    [orderedWidgets],
  );

  const stopAutoScroll = useCallback(() => {
    autoScrollDirectionRef.current = 0;

    if (autoScrollFrameRef.current !== null) {
      cancelAnimationFrame(autoScrollFrameRef.current);
      autoScrollFrameRef.current = null;
    }
  }, []);

  const autoScrollTick = useCallback(
    function tick() {
      autoScrollFrameRef.current = null;

      if (!activeDragRef.current || autoScrollDirectionRef.current === 0) {
        return;
      }

      const maximumOffset = Math.max(
        scrollContentHeightRef.current - viewportHeightRef.current,
        0,
      );
      const nextOffset = Math.min(
        Math.max(
          scrollOffsetRef.current +
            autoScrollDirectionRef.current * EDGE_SCROLL_STEP,
          0,
        ),
        maximumOffset,
      );

      if (nextOffset === scrollOffsetRef.current) {
        stopAutoScroll();
        return;
      }

      scrollOffsetRef.current = nextOffset;
      setSharedValue(scrollOffset, nextOffset);
      scrollRef.current?.scrollTo({ y: nextOffset, animated: false });
      autoScrollFrameRef.current = requestAnimationFrame(tick);
    },
    [scrollOffset, stopAutoScroll],
  );

  const handleEdgeDirectionChange = useCallback(
    (direction: -1 | 0 | 1) => {
      autoScrollDirectionRef.current = direction;

      if (direction === 0) {
        stopAutoScroll();
        return;
      }

      if (autoScrollFrameRef.current === null) {
        autoScrollFrameRef.current = requestAnimationFrame(autoScrollTick);
      }
    },
    [autoScrollTick, stopAutoScroll],
  );

  const updateViewportBounds = useCallback(() => {
    viewportRef.current?.measureInWindow((_x, y, _width, height) => {
      setSharedValue(viewportTop, y);
      setSharedValue(viewportBottom, y + height);
      viewportHeightRef.current = height;
    });
  }, [viewportBottom, viewportTop]);

  const cancelDrag = useCallback(
    (widgetId?: string) => {
      if (widgetId && activeDragRef.current?.id !== widgetId) return;

      stopAutoScroll();
      activeDragRef.current = null;
      orderRef.current = widgetIds;
      setActiveDrag(null);
      setTemporaryOrder(null);
    },
    [widgetIds, stopAutoScroll],
  );

  const handleDragStart = useCallback(
    (widgetId: string) => {
      if (activeDragRef.current) return;

      const initialOrder = widgetIds.slice();
      const fromIndex = initialOrder.indexOf(widgetId);

      if (fromIndex < 0) return;

      const nextDrag = { id: widgetId, fromIndex, currentIndex: fromIndex };

      orderRef.current = initialOrder;
      activeDragRef.current = nextDrag;
      setTemporaryOrder(initialOrder);
      setActiveDrag(nextDrag);
      onBeginEditing();
      updateViewportBounds();
      performImpact(Haptics.ImpactFeedbackStyle.Light);
    },
    [widgetIds, onBeginEditing, updateViewportBounds],
  );

  const handleTargetIndexChange = useCallback(
    (widgetId: string, targetIndex: number) => {
      const drag = activeDragRef.current;

      if (!drag || drag.id !== widgetId) return;

      const currentOrder = orderRef.current;
      const fromIndex = currentOrder.indexOf(widgetId);

      if (
        fromIndex < 0 ||
        targetIndex < 0 ||
        targetIndex >= currentOrder.length ||
        targetIndex === fromIndex
      ) {
        return;
      }

      const nextOrder = moveWidgetToIndex(currentOrder, fromIndex, targetIndex);
      const nextDrag = { ...drag, currentIndex: targetIndex };

      orderRef.current = nextOrder;
      activeDragRef.current = nextDrag;
      setTemporaryOrder(nextOrder);
      setActiveDrag(nextDrag);
      performSelection();
    },
    [],
  );

  const handleDrop = useCallback(
    (widgetId: string) => {
      const drag = activeDragRef.current;

      if (!drag || drag.id !== widgetId) return;

      const finalIds = orderRef.current;
      const finalWidgets = finalIds.flatMap((id) => {
        const widget = widgetsById.get(id);
        return widget ? [widget] : [];
      });
      const orderChanged = finalIds.some(
        (id, index) => widgetIds[index] !== id,
      );

      stopAutoScroll();
      activeDragRef.current = null;
      setActiveDrag(null);
      performImpact(Haptics.ImpactFeedbackStyle.Light);

      if (orderChanged && finalWidgets.length === widgets.length) {
        // Keep the optimistic order mounted until the controlled widgets prop
        // acknowledges it. Clearing it here briefly restores the old order and
        // makes the released widget spring backward before moving forward again.
        setTemporaryOrder(finalIds.slice());
        onReorder(finalWidgets);
      } else {
        orderRef.current = widgetIds;
        setTemporaryOrder(null);
      }
    },
    [widgetIds, onReorder, stopAutoScroll, widgets.length, widgetsById],
  );

  useEffect(() => {
    if (activeDragRef.current) {
      cancelDrag();
      return;
    }

    orderRef.current = widgetIds;
    setTemporaryOrder(null);
  }, [cancelDrag, widgetIds, configurationKey]);

  useEffect(() => {
    if (enabled) return;
    cancelDrag();
  }, [cancelDrag, enabled]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active") cancelDrag();
    });

    return () => subscription.remove();
  }, [cancelDrag]);

  useEffect(
    () => () => {
      stopAutoScroll();
    },
    [stopAutoScroll],
  );

  const handleGridLayout = useCallback((event: LayoutChangeEvent) => {
    const measuredWidth = event.nativeEvent.layout.width;

    setContainerWidth((currentWidth) =>
      Math.abs(currentWidth - measuredWidth) > 0.5
        ? measuredWidth
        : currentWidth,
    );
  }, []);

  const handleViewportLayout = useCallback(
    (event: LayoutChangeEvent) => {
      viewportHeightRef.current = event.nativeEvent.layout.height;
      updateViewportBounds();
    },
    [updateViewportBounds],
  );

  return (
    <View ref={viewportRef} style={style} onLayout={handleViewportLayout}>
      <ScrollView
        ref={scrollRef}
        style={sortableStyles.scroll}
        contentContainerStyle={navigationContentStyle(contentContainerStyle)}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!activeDrag}
        scrollEventThrottle={16}
        removeClippedSubviews={false}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={(_width, height) => {
          scrollContentHeightRef.current = height;
        }}
        onScroll={(event) => {
          const nextOffset = event.nativeEvent.contentOffset.y;
          scrollOffsetRef.current = nextOffset;
          setSharedValue(scrollOffset, nextOffset);
        }}
        refreshControl={
          <RefreshControl
            refreshing={pullRefreshing || refreshing}
            enabled={!activeDrag}
            onRefresh={() => {
              void handleRefresh();
            }}
          />
        }
      >
        {header}

        <View
          onLayout={handleGridLayout}
          style={[
            sortableStyles.grid,
            { height: Math.max(gridLayout.contentHeight, 1) },
          ]}
        >
          {widgets.map((widget) => {
            const layout = layoutsById.get(widget.id);
            const currentIndex = indexesById.get(widget.id);

            if (!layout || currentIndex === undefined || containerWidth <= 0) {
              return null;
            }

            return (
              <SortableGridItem
                key={widget.id}
                id={widget.id}
                layout={layout}
                slots={gridLayout.items}
                currentIndex={currentIndex}
                enabled={enabled}
                isEditing={isEditing}
                activeWidgetId={activeDrag?.id ?? null}
                scrollOffset={scrollOffset}
                viewportTop={viewportTop}
                viewportBottom={viewportBottom}
                onDragStart={handleDragStart}
                onTargetIndexChange={handleTargetIndexChange}
                onDrop={handleDrop}
                onCancel={cancelDrag}
                onEdgeDirectionChange={handleEdgeDirectionChange}
              >
                {renderWidget({
                  widget,
                  index: currentIndex,
                  width: layout.width,
                  height: layout.height,
                  isActive: activeDrag?.id === widget.id,
                })}
              </SortableGridItem>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const sortableStyles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  grid: {
    position: "relative",
    width: "100%",
    overflow: "visible",
  },
});
