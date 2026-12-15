import * as React from 'react';

import type { Expansion, ExpansionOptions } from './expansion';

// Both libraries are optional: they are looked up once, and left alone when missing.
function optional(load: () => any): any {
  try {
    return load();
  } catch {
    return null;
  }
}
const R: any = optional(() => require('react-native-reanimated'));
const G: any = optional(() => require('react-native-gesture-handler'));

export const reanimatedAvailable: boolean = Boolean(
  R?.useSharedValue &&
  R?.default?.View &&
  G?.GestureDetector &&
  G?.Gesture &&
  G?.GestureHandlerRootView
);

const FLICK_VELOCITY = 0.3; // points per ms: faster, and the direction of the flick decides
// The same drag thresholds as the JavaScript driver: mostly vertical, past a small slop.
const SLOP = 8;
const SIDEWAYS = 12;
const SPRING = { damping: 32, stiffness: 320, mass: 1, overshootClamping: true };
const NO_PROPS = {};
// Its own style, so the root view is as tall as the calendar instead of filling its parent.
const ROOT = {};

/**
 * Driven on the UI thread: the pan gesture moves a shared value, and the window height,
 * the slide of the month and which layer shows all follow it without JavaScript.
 */
export function useReanimatedExpansion({
  expanded,
  dragEnabled,
  weekHeight,
  monthHeight,
  weekOffset,
  onMovingChange,
  onSettle,
}: ExpansionOptions): Expansion {
  // 0 is the week, 1 the month.
  const progress = R.useSharedValue(expanded ? 1 : 0);
  // Where the running animation is heading, so the same one is not started twice.
  const target = R.useSharedValue(expanded ? 1 : 0);
  const dragStart = R.useSharedValue(0);
  const travel = Math.max(1, monthHeight - weekHeight);

  const latest = React.useRef({ onMovingChange, onSettle });
  React.useLayoutEffect(() => {
    latest.current = { onMovingChange, onSettle };
  });
  const notifyMoving = React.useCallback((moving: boolean) => {
    latest.current.onMovingChange(moving);
  }, []);
  const notifySettle = React.useCallback((open: boolean) => {
    latest.current.onSettle(open);
  }, []);

  const animateTo = React.useCallback(
    (open: boolean) => {
      const to = open ? 1 : 0;
      // A drag that just ended is already on its way there.
      if (target.get() === to) return;
      target.set(to);
      progress.set(
        R.withSpring(to, SPRING, (finished?: boolean) => {
          'worklet';
          if (finished) R.runOnJS(notifyMoving)(false);
        })
      );
    },
    [progress, target, notifyMoving]
  );

  // The callbacks below run when the gesture does, never while rendering.
  /* eslint-disable react-hooks/refs */
  const pan = React.useMemo(
    () =>
      G.Gesture.Pan()
        .enabled(dragEnabled)
        .activeOffsetY([-SLOP, SLOP])
        .failOffsetX([-SIDEWAYS, SIDEWAYS])
        .onStart(() => {
          'worklet';
          R.cancelAnimation(progress);
          dragStart.set(progress.get());
          R.runOnJS(notifyMoving)(true);
        })
        .onUpdate((event: { translationY: number }) => {
          'worklet';
          progress.set(Math.max(0, Math.min(1, dragStart.get() + event.translationY / travel)));
        })
        .onEnd((event: { velocityY: number }) => {
          'worklet';
          // Points per second here, per millisecond in the threshold.
          const velocity = event.velocityY / 1000;
          const open = Math.abs(velocity) > FLICK_VELOCITY ? velocity > 0 : progress.get() > 0.5;
          const to = open ? 1 : 0;
          target.set(to);
          progress.set(
            R.withSpring(to, SPRING, (finished?: boolean) => {
              'worklet';
              if (finished) R.runOnJS(notifyMoving)(false);
            })
          );
          R.runOnJS(notifySettle)(open);
        }),
    [dragEnabled, travel, progress, target, dragStart, notifyMoving, notifySettle]
  );
  /* eslint-enable react-hooks/refs */

  const windowStyle = R.useAnimatedStyle(() => {
    'worklet';
    return { height: weekHeight + (monthHeight - weekHeight) * progress.get() };
  }, [weekHeight, monthHeight]);
  // While it moves, and when open, the month is what is on screen.
  const monthStyle = R.useAnimatedStyle(() => {
    'worklet';
    return {
      opacity: progress.get() > 0 ? 1 : 0,
      transform: [{ translateY: -weekOffset * (1 - progress.get()) }],
    };
  }, [weekOffset]);
  const weekStyle = R.useAnimatedStyle(() => {
    'worklet';
    return { opacity: progress.get() > 0 ? 0 : 1 };
  }, []);

  const wrap = React.useCallback(
    (content: React.ReactElement) => (
      // On Android gestures only work under a root view, and an app is not sure to have
      // one. Inside another root view this one does nothing.
      <G.GestureHandlerRootView style={ROOT}>
        <G.GestureDetector gesture={pan}>{content}</G.GestureDetector>
      </G.GestureHandlerRootView>
    ),
    [pan]
  );

  return {
    View: R.default.View,
    windowStyle,
    monthStyle,
    weekStyle,
    dragProps: NO_PROPS,
    wrap,
    animateTo,
  };
}
