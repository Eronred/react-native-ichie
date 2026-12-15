import * as React from 'react';
import type { ColorValue, GestureResponderEvent } from 'react-native';
import { I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';

import type { DateString } from './core/date';
import {
  TimelineBox,
  TimelineEvent,
  TimelineRange,
  TimelineSlot,
  formatMinutes,
  moveEvent,
  resizeEvent,
} from './core/timeline';
import { animateNextLayout } from './motion';
import { useCalendarAppearance } from './theme';
import { DragConfig, useDragResponder } from './timelineDrag';

const MIN_HEIGHT = 18;
const HANDLE_HEIGHT = 14;

/** What a box needs to turn points into minutes and days. */
export interface TimelineGrid {
  /** Width of one day. */
  columnWidth: number;
  /** Height of one minute. */
  minuteHeight: number;
  /** First and last minute shown. */
  bounds: TimelineRange;
  snap: number;
  minDuration: number;
  /** An event that is put down glides to its slot. */
  animated: boolean;
}

/** `filled`: a block of the event's color. `tinted`: a wash of it behind a bar of it. */
export type TimelineEventAppearance = 'filled' | 'tinted';

/** Given to the boxes of an editable timeline. */
export interface TimelineEditing<T extends TimelineEvent> {
  onChange: (event: T, change: TimelineSlot) => void;
  /** A long press picked the event up; the finger is still down. */
  onSelect: (id: string) => void;
  /** That finger was lifted, or a drag took the touch over. */
  onHoldEnd: () => void;
  onDragChange: (dragging: boolean) => void;
}

interface EventBoxProps<T extends TimelineEvent> {
  box: TimelineBox<T>;
  /** Index of the column the event is in. */
  day: number;
  /** The date of every column; undefined where the timeline has none. */
  dates: readonly (DateString | undefined)[];
  grid: TimelineGrid;
  hour12: boolean;
  appearance: TimelineEventAppearance;
  selected: boolean;
  /** Leave out for a timeline that is only shown. */
  edit?: TimelineEditing<T>;
  onPress?: (event: T) => void;
  onLongPress?: (event: T) => void;
  renderEvent?: (event: T, size: { width: number; height: number }) => React.ReactNode;
}

/** The slot a dragged event would land in. */
interface Placement extends TimelineRange {
  day: number;
}

type DragMode = 'move' | 'start' | 'end';

/** A drag in progress: the box follows the finger, `dx` and `dy` points from its place. */
interface Draft extends Placement {
  mode: DragMode;
  dx: number;
  dy: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const EDIT_ACTIONS = [
  { name: 'earlier', label: 'Move earlier' },
  { name: 'later', label: 'Move later' },
  { name: 'shorter', label: 'Shorter' },
  { name: 'longer', label: 'Longer' },
];

function EventBoxInner<T extends TimelineEvent>({
  box,
  day,
  dates,
  grid,
  hour12,
  appearance,
  selected,
  edit,
  onPress,
  onLongPress,
  renderEvent,
}: EventBoxProps<T>) {
  const { palette } = useCalendarAppearance();
  const { event } = box;
  const { bounds, snap, minDuration } = grid;
  // The dragged position lives here, so a move re-renders this box and nothing else.
  const [draft, setDraft] = React.useState<Draft | null>(null);
  // The finger that long-pressed the event: where it is, and where it was when the press
  // fired. From then on its moves drag the event, without lifting.
  const finger = React.useRef({ x: 0, y: 0 });
  const hold = React.useRef<{ x: number; y: number } | null>(null);

  const placementAt = (mode: DragMode, dx: number, dy: number): Placement => {
    const minutes = dy / grid.minuteHeight;
    if (mode !== 'move') {
      return { ...resizeEvent(event, mode, minutes, bounds, snap, minDuration), day };
    }
    const days = Math.round((I18nManager.isRTL ? -dx : dx) / grid.columnWidth);
    return {
      ...moveEvent(event, minutes, bounds, snap),
      day: Math.min(Math.max(day + days, 0), dates.length - 1),
    };
  };

  const commit = ({ start, end, day: toDay }: Placement) => {
    if (start === event.start && end === event.end && toDay === day) return;
    const date = dates[toDay];
    edit?.onChange(event, date === undefined ? { start, end } : { start, end, date });
  };

  const stopDrag = () => {
    // From under the finger to its slot, or back to where it was.
    if (grid.animated) animateNextLayout();
    setDraft(null);
    edit?.onDragChange(false);
  };

  const drag = (mode: DragMode): DragConfig => ({
    claimsStart: selected,
    onStart: () => {
      setDraft({ start: event.start, end: event.end, day, mode, dx: 0, dy: 0 });
      edit?.onDragChange(true);
    },
    onMove: (dx, dy) => {
      setDraft({ ...placementAt(mode, dx, dy), mode, dx, dy });
    },
    onEnd: (dx, dy) => {
      stopDrag();
      commit(placementAt(mode, dx, dy));
    },
    onCancel: stopDrag,
  });

  const move = drag('move');
  const moveHandlers = useDragResponder(move);
  // The pressable keeps the touch it long-pressed with, so that drag is followed through
  // the plain touch events, which every view under the finger gets.
  const followHold = (e: GestureResponderEvent, to: (dx: number, dy: number) => void) => {
    const { pageX, pageY } = e.nativeEvent;
    finger.current = { x: pageX, y: pageY };
    if (hold.current) to(pageX - hold.current.x, pageY - hold.current.y);
  };
  const endHold = (e: GestureResponderEvent, to: (dx: number, dy: number) => void) => {
    if (!hold.current) return;
    followHold(e, to);
    hold.current = null;
    edit?.onHoldEnd();
  };

  const nudge = (action: string) => {
    const step = action === 'earlier' || action === 'shorter' ? -snap : snap;
    const range =
      action === 'earlier' || action === 'later'
        ? moveEvent(event, step, bounds, snap)
        : resizeEvent(event, 'end', step, bounds, snap, minDuration);
    commit({ ...range, day });
  };

  const laneWidth = grid.columnWidth / box.columns;
  const width = laneWidth - 2;
  // In points from the first minute and the first day. A dragged box is under the
  // finger, not on the grid: only the time above it shows where it would land.
  const total = (bounds.end - bounds.start) * grid.minuteHeight;
  let top = (event.start - bounds.start) * grid.minuteHeight;
  let bottom = (event.end - bounds.start) * grid.minuteHeight;
  let start = day * grid.columnWidth + box.column * laneWidth;
  if (draft?.mode === 'move') {
    const length = bottom - top;
    top = clamp(top + draft.dy, 0, Math.max(0, total - length));
    bottom = top + length;
    const dx = I18nManager.isRTL ? -draft.dx : draft.dx;
    start = clamp(start + dx, 0, dates.length * grid.columnWidth - laneWidth);
  } else if (draft?.mode === 'start') {
    top = clamp(top + draft.dy, 0, bottom - minDuration * grid.minuteHeight);
  } else if (draft?.mode === 'end') {
    bottom = clamp(bottom + draft.dy, top + minDuration * grid.minuteHeight, total);
  }
  const height = Math.max(MIN_HEIGHT, bottom - top) - 1;
  const tinted = appearance === 'tinted' && !renderEvent;
  const color = event.color ?? palette.event;
  const ink = tinted ? palette.text : palette.onEvent;
  const handleHeight = Math.min(HANDLE_HEIGHT, height / 3);

  return (
    <View
      {...moveHandlers}
      onTouchStart={(e) => followHold(e, move.onMove)}
      onTouchMove={(e) => followHold(e, move.onMove)}
      onTouchEnd={(e) => endHold(e, move.onEnd)}
      onTouchCancel={(e) => endHold(e, move.onCancel)}
      style={[
        styles.box,
        {
          top,
          height,
          start,
          width,
        },
        // Opaque under the wash, so nothing behind the event shows through it.
        tinted && { backgroundColor: palette.surface },
        selected && [
          styles.lifted,
          { backgroundColor: palette.surface, shadowColor: palette.text },
        ],
        draft !== null && styles.dragged,
      ]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={event.subtitle ? `${event.title}, ${event.subtitle}` : event.title}
        accessibilityState={edit && { selected }}
        accessibilityActions={edit && EDIT_ACTIONS}
        onAccessibilityAction={edit && ((e) => nudge(e.nativeEvent.actionName))}
        style={[
          styles.body,
          width < 64 && styles.narrow,
          !renderEvent && !tinted && { backgroundColor: color },
          tinted && styles.tintedBody,
          selected && styles.liftedBody,
        ]}
        onPress={() => onPress?.(event)}
        onLongPress={() => {
          if (!edit) return onLongPress?.(event);
          hold.current = finger.current;
          edit.onSelect(event.id);
          move.onStart();
        }}>
        {renderEvent ? (
          renderEvent(event, { width, height })
        ) : (
          <>
            {tinted && (
              <>
                <View style={[styles.wash, { backgroundColor: color }]} />
                <View style={[styles.bar, { backgroundColor: color }]} />
              </>
            )}
            <Text numberOfLines={height < 33 ? 1 : 2} style={[styles.title, { color: ink }]}>
              {event.title}
            </Text>
            {event.subtitle !== undefined && height >= 43 && (
              <Text numberOfLines={1} style={[styles.subtitle, { color: ink }]}>
                {event.subtitle}
              </Text>
            )}
          </>
        )}
      </Pressable>
      {selected && (
        <>
          {/* Over the pressable: a touch on a selected event is a drag from the start. */}
          <View collapsable={false} style={StyleSheet.absoluteFill} />
          <ResizeHandle edge="start" height={handleHeight} color={ink} config={drag('start')} />
          <ResizeHandle edge="end" height={handleHeight} color={ink} config={drag('end')} />
        </>
      )}
      {draft !== null && (
        <Text
          numberOfLines={1}
          style={[styles.time, { backgroundColor: palette.text, color: palette.surface }]}>
          {formatMinutes(draft.start, hour12)} – {formatMinutes(draft.end, hour12)}
        </Text>
      )}
    </View>
  );
}

/**
 * One event of a timeline. In an editable timeline a long press selects it; a selected
 * event is dragged by its body and resized by its top and bottom edge.
 */
export const TimelineEventBox = React.memo(EventBoxInner) as typeof EventBoxInner;

interface ResizeHandleProps {
  edge: 'start' | 'end';
  height: number;
  color: ColorValue;
  config: DragConfig;
}

/** The strip along the top or bottom edge of a selected event that resizes it. */
function ResizeHandle({ edge, height, color, config }: ResizeHandleProps) {
  const handlers = useDragResponder(config);
  return (
    <View
      {...handlers}
      style={[styles.handle, { height }, edge === 'start' ? styles.handleStart : styles.handleEnd]}>
      <View style={[styles.grip, { backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', borderRadius: 6 },
  lifted: {
    zIndex: 1,
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  dragged: { zIndex: 2 },
  body: { flex: 1, borderRadius: 6, overflow: 'hidden', paddingHorizontal: 6 },
  narrow: { paddingHorizontal: 3 },
  tintedBody: { paddingStart: 9 },
  wash: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, opacity: 0.28 },
  bar: { position: 'absolute', top: 0, bottom: 0, start: 0, width: 3.5 },
  liftedBody: { opacity: 0.85 },
  title: { fontSize: 12, fontWeight: '700', marginTop: 2, textAlign: 'left' },
  subtitle: { fontSize: 11, opacity: 0.85, textAlign: 'left' },
  handle: { position: 'absolute', start: 0, end: 0, alignItems: 'center' },
  handleStart: { top: 0, justifyContent: 'flex-start' },
  handleEnd: { bottom: 0, justifyContent: 'flex-end' },
  grip: { width: 20, height: 3, borderRadius: 1.5, marginVertical: 2 },
  time: {
    position: 'absolute',
    bottom: '100%',
    start: 0,
    marginBottom: 2,
    paddingHorizontal: 4,
    borderRadius: 4,
    overflow: 'hidden',
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
