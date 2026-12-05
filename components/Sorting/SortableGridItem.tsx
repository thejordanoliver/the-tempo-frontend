import { type ReactNode, useEffect, useMemo } from "react";
import { Platform, StyleSheet } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import {
  findWidgetReorderTargetIndex,
  type WidgetGridLayoutItem,
} from "utils/widgets/exploreWidgetLayout";

const LONG_PRESS_DURATION_MS = 320;
const EDGE_SCROLL_ZONE = 76;
const POSITION_SPRING = {
  damping: 22,
  stiffness: 240,
  mass: 0.82,
};
const LIFT_SPRING = {
  damping: 18,
  stiffness: 280,
  mass: 0.7,
};

export function setSharedValue<T>(sharedValue: SharedValue<T>, value: T) {
  "worklet";
  sharedValue.value = value;
}

type SortableGridItemProps = {
  id: string;
  layout: WidgetGridLayoutItem;
  slots: WidgetGridLayoutItem[];
  currentIndex: number;
  enabled: boolean;
  isEditing: boolean;
  activeWidgetId: string | null;
  scrollOffset: SharedValue<number>;
  viewportTop: SharedValue<number>;
  viewportBottom: SharedValue<number>;
  onDragStart: (widgetId: string) => void;
  onTargetIndexChange: (widgetId: string, targetIndex: number) => void;
  onDrop: (widgetId: string) => void;
  onCancel: (widgetId: string) => void;
  onEdgeDirectionChange: (direction: -1 | 0 | 1) => void;
  children: ReactNode;
};

export default function SortableGridItem({
  id,
  layout,
  slots,
  currentIndex,
  enabled,
  isEditing,
  activeWidgetId,
  scrollOffset,
  viewportTop,
  viewportBottom,
  onDragStart,
  onTargetIndexChange,
  onDrop,
  onCancel,
  onEdgeDirectionChange,
  children,
}: SortableGridItemProps) {
  const positionX = useSharedValue(layout.x);
  const positionY = useSharedValue(layout.y);
  const targetX = useSharedValue(layout.x);
  const targetY = useSharedValue(layout.y);
  const dragOriginX = useSharedValue(layout.x);
  const dragOriginY = useSharedValue(layout.y);
  const translationX = useSharedValue(0);
  const translationY = useSharedValue(0);
  const dragStartScrollOffset = useSharedValue(0);
  const scale = useSharedValue(1);
  const isGestureActive = useSharedValue(false);
  const completedGesture = useSharedValue(false);
  const currentIndexValue = useSharedValue(currentIndex);
  const slotLayouts = useSharedValue(slots);
  const edgeDirection = useSharedValue<-1 | 0 | 1>(0);

  useEffect(() => {
    setSharedValue(targetX, layout.x);
    setSharedValue(targetY, layout.y);

    if (activeWidgetId !== id) {
      setSharedValue(positionX, withSpring(layout.x, POSITION_SPRING));
      setSharedValue(positionY, withSpring(layout.y, POSITION_SPRING));
    }
  }, [
    activeWidgetId,
    layout.x,
    layout.y,
    positionX,
    positionY,
    targetX,
    targetY,
    id,
  ]);

  useEffect(() => {
    setSharedValue(currentIndexValue, currentIndex);
    setSharedValue(slotLayouts, slots);
  }, [currentIndex, currentIndexValue, slotLayouts, slots]);

  useEffect(() => {
    if (activeWidgetId === id) return;

    setSharedValue(isGestureActive, false);
    setSharedValue(scale, withSpring(1, LIFT_SPRING));
  }, [activeWidgetId, isGestureActive, scale, id]);

  useAnimatedReaction(
    () => {
      if (!isGestureActive.value) return null;

      return {
        x: dragOriginX.value + translationX.value,
        y:
          dragOriginY.value +
          translationY.value +
          (scrollOffset.value - dragStartScrollOffset.value),
      };
    },
    (dragPosition) => {
      if (!dragPosition) return;

      const targetIndex = findWidgetReorderTargetIndex(
        slotLayouts.value,
        {
          x: dragPosition.x + layout.width / 2,
          y: dragPosition.y + layout.height / 2,
        },
        currentIndexValue.value,
      );

      if (targetIndex === currentIndexValue.value) return;

      setSharedValue(currentIndexValue, targetIndex);
      scheduleOnRN(onTargetIndexChange, id, targetIndex);
    },
  );

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(enabled)
        .maxPointers(1)
        .activateAfterLongPress(LONG_PRESS_DURATION_MS)
        .shouldCancelWhenOutside(false)
        .onStart(() => {
          setSharedValue(completedGesture, false);
          setSharedValue(isGestureActive, true);
          setSharedValue(dragOriginX, positionX.value);
          setSharedValue(dragOriginY, positionY.value);
          setSharedValue(dragStartScrollOffset, scrollOffset.value);
          setSharedValue(translationX, 0);
          setSharedValue(translationY, 0);
          setSharedValue(scale, withSpring(1.025, LIFT_SPRING));
          scheduleOnRN(onDragStart, id);
        })
        .onUpdate((event) => {
          setSharedValue(translationX, event.translationX);
          setSharedValue(translationY, event.translationY);

          if (viewportBottom.value <= viewportTop.value) return;

          let nextDirection: -1 | 0 | 1 = 0;

          if (event.absoluteY < viewportTop.value + EDGE_SCROLL_ZONE) {
            nextDirection = -1;
          } else if (
            event.absoluteY >
            viewportBottom.value - EDGE_SCROLL_ZONE
          ) {
            nextDirection = 1;
          }

          if (nextDirection !== edgeDirection.value) {
            setSharedValue(edgeDirection, nextDirection);
            scheduleOnRN(onEdgeDirectionChange, nextDirection);
          }
        })
        .onEnd(() => {
          setSharedValue(completedGesture, true);
          // Freeze the lifted card exactly where the gesture ended. The JS drop
          // handler will commit the optimistic layout and start the final spring;
          // targetX/targetY can still describe the previous slot on this frame.
          setSharedValue(positionX, dragOriginX.value + translationX.value);
          setSharedValue(
            positionY,
            dragOriginY.value +
              translationY.value +
              (scrollOffset.value - dragStartScrollOffset.value),
          );
          setSharedValue(isGestureActive, false);
          setSharedValue(edgeDirection, 0);
          setSharedValue(scale, withSpring(1, LIFT_SPRING));
          scheduleOnRN(onEdgeDirectionChange, 0);
          scheduleOnRN(onDrop, id);
        })
        .onFinalize(() => {
          if (completedGesture.value) return;

          setSharedValue(isGestureActive, false);
          setSharedValue(edgeDirection, 0);
          setSharedValue(positionX, withSpring(targetX.value, POSITION_SPRING));
          setSharedValue(positionY, withSpring(targetY.value, POSITION_SPRING));
          setSharedValue(scale, withSpring(1, LIFT_SPRING));
          scheduleOnRN(onEdgeDirectionChange, 0);
          scheduleOnRN(onCancel, id);
        }),
    [
      completedGesture,
      dragOriginX,
      dragOriginY,
      dragStartScrollOffset,
      edgeDirection,
      enabled,
      isGestureActive,
      onCancel,
      onDragStart,
      onDrop,
      onEdgeDirectionChange,
      positionX,
      positionY,
      scale,
      scrollOffset,
      targetX,
      targetY,
      translationX,
      translationY,
      viewportBottom,
      viewportTop,
      id,
    ],
  );

  const animatedStyle = useAnimatedStyle(() => {
    const active = isGestureActive.value;
    const x = active ? dragOriginX.value + translationX.value : positionX.value;
    const y = active
      ? dragOriginY.value +
        translationY.value +
        (scrollOffset.value - dragStartScrollOffset.value)
      : positionY.value;

    return {
      zIndex: active ? 1000 : 1,
      elevation: active ? 12 : 0,
      boxShadow:
        Platform.OS === "android"
          ? "none"
          : `0px 8px 24px rgba(0, 0, 0, ${active ? 0.24 : 0})`,
      transform: [{ translateX: x }, { translateY: y }, { scale: scale.value }],
    };
  });

  const isActive = activeWidgetId === id;

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View
        pointerEvents={activeWidgetId && !isActive ? "none" : "auto"}
        style={[
          sortableStyles.item,
          { width: layout.width, height: layout.height },
          animatedStyle,
        ]}
        accessibilityHint={
          isEditing
            ? "Press and hold, then drag in any direction to reorder"
            : undefined
        }
      >
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

const sortableStyles = StyleSheet.create({
  item: {
    position: "absolute",
    top: 0,
    left: 0,
    borderRadius: 8,
    shadowColor: "#000000",
  },
});
