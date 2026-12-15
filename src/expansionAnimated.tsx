import * as React from 'react';
import { Animated } from 'react-native';

import type { Expansion, ExpansionOptions } from './expansion';
import { useVerticalDrag } from './gestures';

const FLICK_VELOCITY = 0.3; // points per ms: faster, and the direction of the flick decides
const HIDDEN = { opacity: 0 } as const;
const same = (root: React.ReactElement) => root;

/** Driven from JavaScript with React Native's `Animated`: needs nothing installed. */
export function useAnimatedExpansion({
  expanded,
  dragEnabled,
  showsWeek,
  weekHeight,
  monthHeight,
  weekOffset,
  onMovingChange,
  onSettle,
}: ExpansionOptions): Expansion {
  // 0 is the week, 1 the month.
  const [progress] = React.useState(() => new Animated.Value(expanded ? 1 : 0));
  const travel = Math.max(1, monthHeight - weekHeight);
  const base = expanded ? 1 : 0;

  const animateTo = (open: boolean) => {
    Animated.spring(progress, {
      toValue: open ? 1 : 0,
      bounciness: 0,
      speed: 18,
      // The height of the window changes, which the native driver cannot animate.
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) onMovingChange(false);
    });
  };

  const dragProps = useVerticalDrag({
    enabled: dragEnabled,
    onStart: () => {
      progress.stopAnimation();
      onMovingChange(true);
    },
    onMove: (dy) => progress.setValue(Math.max(0, Math.min(1, base + dy / travel))),
    onEnd: (dy, vy) => {
      const open = Math.abs(vy) > FLICK_VELOCITY ? vy > 0 : base + dy / travel > 0.5;
      // A drag that ends where it started just slides back.
      if (open === expanded) animateTo(open);
      onSettle(open);
    },
  });

  const height = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [weekHeight, monthHeight],
    extrapolate: 'clamp',
  });
  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-weekOffset, 0],
    extrapolate: 'clamp',
  });

  return {
    View: Animated.View,
    windowStyle: { height },
    monthStyle: [{ transform: [{ translateY }] }, showsWeek && HIDDEN],
    weekStyle: !showsWeek && HIDDEN,
    dragProps,
    wrap: same,
    animateTo,
  };
}
