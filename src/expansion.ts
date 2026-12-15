import type * as React from 'react';
import type { ViewProps } from 'react-native';

import { useAnimatedExpansion } from './expansionAnimated';
import { reanimatedAvailable, useReanimatedExpansion } from './expansionReanimated';

export interface ExpansionOptions {
  /** Where the calendar should rest: month (true) or week (false). */
  expanded: boolean;
  dragEnabled: boolean;
  /** The week strip is what is on screen: closed and at rest. */
  showsWeek: boolean;
  weekHeight: number;
  monthHeight: number;
  /** How far the month sits above the window when closed, so the anchor's week shows. */
  weekOffset: number;
  onMovingChange: (moving: boolean) => void;
  /** A drag ended, asking for this state. */
  onSettle: (open: boolean) => void;
}

export interface Expansion {
  /** The animated view of the library that drives the animation. */
  View: React.ComponentType<any>;
  windowStyle: unknown;
  monthStyle: unknown;
  weekStyle: unknown;
  /** Spread on the root view. */
  dragProps: ViewProps;
  /** Wraps the content of the calendar, which is one view. */
  wrap: (content: React.ReactElement) => React.ReactElement;
  animateTo: (open: boolean) => void;
}

/**
 * Opening and closing an `ExpandableCalendar`: the drag and the animation. With
 * react-native-reanimated and react-native-gesture-handler installed both run on the UI
 * thread, so they stay smooth while JavaScript is busy; without them React Native's own
 * `Animated` does the same job from JavaScript.
 */
export const useExpansion: (options: ExpansionOptions) => Expansion = reanimatedAvailable
  ? useReanimatedExpansion
  : useAnimatedExpansion;
