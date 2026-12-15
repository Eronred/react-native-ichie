import * as React from 'react';
import type { GestureResponderEvent, ViewProps } from 'react-native';

// A drag has to be mostly vertical, so it does not fight horizontal paging.
const SLOP = 8;
const DIRECTION_RATIO = 1.5;

export interface VerticalDragOptions {
  enabled: boolean;
  onStart: () => void;
  /** `dy`: points moved since the finger went down. */
  onMove: (dy: number) => void;
  /** `vy`: points per millisecond at the moment of release, 0 if the drag was taken away. */
  onEnd: (dy: number, vy: number) => void;
}

type ResponderProps = Pick<
  ViewProps,
  | 'onStartShouldSetResponderCapture'
  | 'onMoveShouldSetResponder'
  | 'onResponderGrant'
  | 'onResponderMove'
  | 'onResponderRelease'
  | 'onResponderTerminate'
  | 'onResponderTerminationRequest'
>;

/**
 * Props that make a view follow vertical drags, while taps and horizontal swipes still
 * reach its children. Spread them on the view.
 */
export function useVerticalDrag({
  enabled,
  onStart,
  onMove,
  onEnd,
}: VerticalDragOptions): ResponderProps {
  const touch = React.useRef({ x: 0, y: 0, lastY: 0, lastTime: 0, vy: 0 });

  const dy = (e: GestureResponderEvent) => e.nativeEvent.pageY - touch.current.y;

  return {
    // Seen before any child: only notes where the finger went down.
    onStartShouldSetResponderCapture: (e) => {
      const { pageX, pageY, timestamp } = e.nativeEvent;
      touch.current = { x: pageX, y: pageY, lastY: pageY, lastTime: timestamp, vy: 0 };
      return false;
    },
    onMoveShouldSetResponder: (e) => {
      if (!enabled) return false;
      const dx = Math.abs(e.nativeEvent.pageX - touch.current.x);
      const distance = Math.abs(dy(e));
      return distance > SLOP && distance > dx * DIRECTION_RATIO;
    },
    onResponderGrant: onStart,
    onResponderMove: (e) => {
      const t = touch.current;
      const { pageY, timestamp } = e.nativeEvent;
      if (timestamp > t.lastTime) t.vy = (pageY - t.lastY) / (timestamp - t.lastTime);
      t.lastY = pageY;
      t.lastTime = timestamp;
      onMove(dy(e));
    },
    onResponderRelease: (e) => onEnd(dy(e), touch.current.vy),
    onResponderTerminate: (e) => onEnd(dy(e), 0),
    onResponderTerminationRequest: () => false,
  };
}

/**
 * A calendar tells what is around it that a finger is dragging over its days, so an
 * `ExpandableCalendar` does not take the same drag for opening or closing.
 */
export const DaysDragContext = React.createContext<(dragging: boolean) => void>(() => {});
