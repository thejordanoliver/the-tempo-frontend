import SortableGridItem from "components/Sorting/SortableGridItem";
import * as Haptics from "expo-haptics";
import type { FavoritesDragScroll } from "hooks/useFavoritesDragScroll";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { View } from "react-native";
import {
  FAVORITES_CARD_HEIGHT,
  FAVORITES_GRID_GAP,
} from "styles/FavoritesSectionStyles";
import {
  calculateWidgetGridLayout,
  moveWidgetToIndex,
} from "utils/widgets/exploreWidgetLayout";

const COLUMNS = 3;
const heights = {
  small: FAVORITES_CARD_HEIGHT,
  medium: FAVORITES_CARD_HEIGHT,
  large: FAVORITES_CARD_HEIGHT,
};

type Props = {
  items: { id: string; card: ReactNode }[];
  itemWidth: number;
  enabled: boolean;
  dragScroll: FavoritesDragScroll;
  onReorder: (ids: string[]) => void;
};

export default function SortableFavoritesGrid({
  items,
  itemWidth,
  enabled,
  dragScroll,
  onReorder,
}: Props) {
  const ids = items.map(({ id }) => id);
  const orderKey = JSON.stringify(ids);
  const originalOrder = useMemo<string[]>(
    () => JSON.parse(orderKey),
    [orderKey],
  );
  const [preview, setPreview] = useState<string[] | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const drag = useRef<{
    id: string;
    order: string[];
    original: string[];
  } | null>(null);

  const {
    beginDrag,
    endDrag,
    onEdgeDirectionChange,
    scrollOffset,
    viewportTop,
    viewportBottom,
  } = dragScroll;
  useEffect(
    () => () => {
      if (drag.current) endDrag();
    },
    [endDrag],
  );
  const order = preview ?? originalOrder;

  const { items: slots, contentHeight } = useMemo(
    () =>
      calculateWidgetGridLayout(
        order.map((id) => ({ id, size: "small" })),
        itemWidth * COLUMNS + FAVORITES_GRID_GAP * (COLUMNS - 1),
        {
          columnCount: COLUMNS,
          horizontalGap: FAVORITES_GRID_GAP,
          verticalGap: FAVORITES_GRID_GAP,
          heights,
        },
      ),
    [itemWidth, order],
  );
  const slotsById = new Map(slots.map((slot) => [slot.id, slot]));

  const start = useCallback(
    (id: string) => {
      if (drag.current) return;
      drag.current = { id, order: originalOrder, original: originalOrder };
      setActiveId(id);
      beginDrag();
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
        () => {},
      );
    },
    [beginDrag, originalOrder],
  );

  const move = useCallback((id: string, target: number) => {
    const current = drag.current;
    if (current?.id !== id) return;
    const index = current.order.indexOf(id);
    if (target === index || target < 0 || target >= current.order.length)
      return;
    current.order = moveWidgetToIndex(current.order, index, target);
    setPreview(current.order);
    void Haptics.selectionAsync().catch(() => {});
  }, []);

  const cancel = useCallback(
    (id: string) => {
      if (drag.current?.id !== id) return;
      drag.current = null;
      setActiveId(null);
      setPreview(null);
      endDrag();
    },
    [endDrag],
  );

  // Keep gesture callbacks stable while the cards animate between slots.
  const onReorderRef = useRef(onReorder);
  useLayoutEffect(() => {
    onReorderRef.current = onReorder;
  }, [onReorder]);

  const drop = useCallback(
    (id: string) => {
      const current = drag.current;
      if (current?.id !== id) return;

      drag.current = null;
      setActiveId(null);
      endDrag();
      if (current.order.some((key, index) => key !== current.original[index])) {
        onReorderRef.current(current.order);
      }
      setPreview(null);
    },
    [endDrag],
  );

  return (
    <View style={{ height: contentHeight, marginBottom: FAVORITES_GRID_GAP }}>
      {items.map(({ id, card }) => {
        const slot = slotsById.get(id);
        if (!slot) return null;

        return (
          <SortableGridItem
            key={id}
            id={id}
            layout={slot}
            slots={slots}
            currentIndex={slot.index}
            enabled={enabled}
            isEditing
            activeWidgetId={activeId}
            scrollOffset={scrollOffset}
            viewportTop={viewportTop}
            viewportBottom={viewportBottom}
            onDragStart={start}
            onTargetIndexChange={move}
            onDrop={drop}
            onCancel={cancel}
            onEdgeDirectionChange={onEdgeDirectionChange}
          >
            {card}
          </SortableGridItem>
        );
      })}
    </View>
  );
}
