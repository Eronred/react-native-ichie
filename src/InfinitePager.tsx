import * as React from 'react';
import { FlatList } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

const VIEWABILITY = { itemVisiblePercentThreshold: 60 };

/**
 * Pages on each side of the origin. Kept small on purpose: a list scrolled millions of
 * pixels from its start stops being drawn on some devices. A pager that comes close to
 * the edge moves its origin instead (`usePagerOrigin`), so it never ends.
 */
export const PAGER_RANGE = 300;
const REBASE_AT = PAGER_RANGE - 3;

/** Whether a page this far from the origin is close enough to the edge to move the origin. */
export function needsNewOrigin(offset: number): boolean {
  return Math.abs(offset) > REBASE_AT;
}

/**
 * The origin of a pager and the page shown, counted from it. `pagesFrom` measures the
 * current position from an origin. Near the edge the origin moves to the current
 * position: use it as the pager's `key`, so the list starts again around it.
 */
export function usePagerOrigin<T>(current: T, pagesFrom: (origin: T) => number): [T, number] {
  const [origin, setOrigin] = React.useState(current);
  const offset = pagesFrom(origin);
  if (needsNewOrigin(offset)) {
    setOrigin(current);
    return [current, 0];
  }
  return [origin, offset];
}

const PAGES = Array.from({ length: PAGER_RANGE * 2 + 1 }, (_, i) => i);

export interface InfinitePagerProps {
  /** The page shown, counted from the pager's origin. */
  offset: number;
  /** A swipe settled on another page. */
  onOffsetChange: (offset: number) => void;
  /** Width of the pager and of every page. */
  width: number;
  renderPage: (offset: number) => React.ReactElement;
  /** False keeps swipes from paging, while something inside is being dragged. Default true. */
  scrollEnabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Horizontal, paged list that runs `PAGER_RANGE` pages in both directions. Only the pages next
 * to the visible one are mounted. The months and weeks of a calendar and the days of a
 * `DayPager` are all this list with different pages.
 */
export function InfinitePager({
  offset,
  onOffsetChange,
  width,
  renderPage,
  scrollEnabled = true,
  style,
}: InfinitePagerProps) {
  const index = Math.max(0, Math.min(PAGER_RANGE * 2, PAGER_RANGE + offset));

  const listRef = React.useRef<FlatList<number>>(null);
  const state = React.useRef({
    index,
    visible: index,
    target: null as number | null,
    onOffsetChange,
  });
  React.useLayoutEffect(() => {
    state.current.index = index;
    state.current.onOffsetChange = onOffsetChange;
  });

  // The page was changed from outside (arrow, ref, props): follow it.
  React.useEffect(() => {
    const s = state.current;
    if (index === s.visible) return;
    s.target = index;
    // Animating across several pages would mount each of them on the way.
    listRef.current?.scrollToIndex({ index, animated: Math.abs(index - s.visible) === 1 });
  }, [index]);

  const onViewableItemsChanged = React.useCallback(
    ({ viewableItems }: { viewableItems: readonly { index?: number | null }[] }) => {
      const visible = viewableItems[0]?.index;
      if (visible === null || visible === undefined) return;
      const s = state.current;
      s.visible = visible;
      if (s.target !== null) {
        // Still on the way to where we were told to go: not a swipe.
        if (visible === s.target) s.target = null;
        return;
      }
      if (visible !== s.index) s.onOffsetChange(visible - PAGER_RANGE);
    },
    []
  );

  const getItemLayout = React.useCallback(
    (_: unknown, i: number) => ({ length: width, offset: width * i, index: i }),
    [width]
  );

  // Not memoised on purpose: pages compare their own props.
  const renderItem = ({ item }: { item: number }) => renderPage(item - PAGER_RANGE);

  return (
    <FlatList
      ref={listRef}
      style={style}
      scrollEnabled={scrollEnabled}
      data={PAGES}
      keyExtractor={String}
      renderItem={renderItem}
      getItemLayout={getItemLayout}
      initialScrollIndex={index}
      horizontal
      pagingEnabled
      showsHorizontalScrollIndicator={false}
      initialNumToRender={1}
      maxToRenderPerBatch={2}
      windowSize={3}
      onViewableItemsChanged={onViewableItemsChanged}
      viewabilityConfig={VIEWABILITY}
    />
  );
}
