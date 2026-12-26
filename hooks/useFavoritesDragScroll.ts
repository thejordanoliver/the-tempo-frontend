import { setSharedValue } from "components/Sorting/SortableGridItem";
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
} from "react-native";
import { useSharedValue } from "react-native-reanimated";

const EDGE_SCROLL_STEP = 5;

export function useFavoritesDragScroll() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsetRef = useRef(0);
  const heightRef = useRef(0);
  const contentHeightRef = useRef(0);
  const frameRef = useRef<number | null>(null);
  const directionRef = useRef<-1 | 0 | 1>(0);
  const [dragging, setDragging] = useState(false);
  const scrollOffset = useSharedValue(0);
  const viewportTop = useSharedValue(0);
  const viewportBottom = useSharedValue(0);

  const stop = useCallback(() => {
    directionRef.current = 0;
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
  }, []);

  useEffect(() => stop, [stop]);

  const onEdgeDirectionChange = useCallback(
    (direction: -1 | 0 | 1) => {
      stop();
      directionRef.current = direction;
      if (!direction) return;

      function tick() {
        frameRef.current = null;
        const maximum = Math.max(
          0,
          contentHeightRef.current - heightRef.current,
        );
        const next = Math.max(
          0,
          Math.min(
            maximum,
            offsetRef.current + directionRef.current * EDGE_SCROLL_STEP,
          ),
        );
        if (next === offsetRef.current) return;

        offsetRef.current = next;
        setSharedValue(scrollOffset, next);
        scrollRef.current?.scrollTo({ y: next, animated: false });
        frameRef.current = requestAnimationFrame(tick);
      }

      frameRef.current = requestAnimationFrame(tick);
    },
    [scrollOffset, stop],
  );

  const beginDrag = useCallback(() => {
    setDragging(true);
    scrollRef.current?.measureInWindow((_x, y, _width, height) => {
      setSharedValue(viewportTop, y);
      setSharedValue(viewportBottom, y + height);
    });
  }, [viewportBottom, viewportTop]);

  const endDrag = useCallback(() => {
    stop();
    setDragging(false);
  }, [stop]);

  return {
    scrollProps: {
      ref: scrollRef,
      scrollEnabled: !dragging,
      scrollEventThrottle: 16,
      onLayout: (event: LayoutChangeEvent) => {
        heightRef.current = event.nativeEvent.layout.height;
      },
      onContentSizeChange: (_width: number, height: number) => {
        contentHeightRef.current = height;
      },
      onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const offset = event.nativeEvent.contentOffset.y;
        offsetRef.current = offset;
        setSharedValue(scrollOffset, offset);
      },
    },
    dragScroll: {
      scrollOffset,
      viewportTop,
      viewportBottom,
      beginDrag,
      endDrag,
      onEdgeDirectionChange,
    },
  };
}

export type FavoritesDragScroll = ReturnType<
  typeof useFavoritesDragScroll
>["dragScroll"];
