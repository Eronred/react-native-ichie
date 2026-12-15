import * as React from 'react';
import type { GestureResponderEvent, GestureResponderHandlers } from 'react-native';

export interface DragConfig {
  /** Take a touch the moment it lands. */
  claimsStart: boolean;
  onStart: () => void;
  /** The finger is `dx`, `dy` points from where the drag started. */
  onMove: (dx: number, dy: number) => void;
  onEnd: (dx: number, dy: number) => void;
  /** The system took the touch away: nothing should change. */
  onCancel: () => void;
}

/**
 * Responder handlers for a drag, to spread on a view. They are made once and always
 * call the `config` of the last render. A drag that has started is never handed to a
 * parent, so a scroll view around it cannot take it over from JS.
 */
export function useDragResponder(config: DragConfig): GestureResponderHandlers {
  const latest = React.useRef(config);
  React.useLayoutEffect(() => {
    latest.current = config;
  });
  // Where the finger was when the drag started.
  const origin = React.useRef({ x: 0, y: 0 });

  return React.useMemo(() => {
    const report = (e: GestureResponderEvent, to: (dx: number, dy: number) => void) =>
      to(e.nativeEvent.pageX - origin.current.x, e.nativeEvent.pageY - origin.current.y);
    return {
      onStartShouldSetResponder: () => latest.current.claimsStart,
      onResponderGrant: (e) => {
        origin.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
        latest.current.onStart();
        // True keeps native views (a scroll view on Android) from taking the touch.
        return true;
      },
      onResponderMove: (e) => report(e, latest.current.onMove),
      onResponderRelease: (e) => report(e, latest.current.onEnd),
      onResponderTerminate: () => latest.current.onCancel(),
      onResponderTerminationRequest: () => false,
    };
  }, []);
}
