import { requireNativeView } from 'expo';
import * as React from 'react';
import { Platform, View } from 'react-native';
import type { ViewProps } from 'react-native';

export interface TouchLockProps extends ViewProps {
  /**
   * The touch that is down inside belongs to the content: scroll views, pagers and the
   * swipe-back gesture of a navigator around it leave it alone until the finger lifts.
   */
  locked: boolean;
}

/**
 * The native view. Only iOS has one: on Android turning off the scroll views around is
 * enough, and nothing like the swipe-back gesture takes a touch from outside React.
 */
function load(): React.ComponentType<TouchLockProps> | null {
  if (Platform.OS !== 'ios') return null;
  try {
    return requireNativeView<TouchLockProps>('Ichie', 'IchieTouchLockView');
  } catch {
    return null;
  }
}

const NativeLock = load();

/**
 * A view that can keep a drag for its content. Responder handlers alone cannot: they
 * stop scroll views, but not a native gesture outside React, such as swiping back.
 * Elsewhere, and without the native module (Expo Go), it is a plain view.
 */
export function TouchLock({ locked, ...view }: TouchLockProps) {
  return NativeLock ? <NativeLock locked={locked} {...view} /> : <View {...view} />;
}
