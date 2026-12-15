import * as React from 'react';
import type { LayoutChangeEvent } from 'react-native';

import type { Selection } from './core/selection';

/** Shared, so "no selection" is the same array on every render. */
export const EMPTY_SELECTION: Selection = [];

/**
 * The one way a value is controlled or kept here: a `value` / `defaultValue` /
 * `onChange` trio. Given `controlled`, that is the value and changes are only reported;
 * otherwise the value lives here and starts at `initial`.
 */
export function useControllableState<T>(
  controlled: T | undefined,
  initial: T | (() => T),
  onChange: ((value: T) => void) | undefined
): [T, (value: T) => void] {
  const [internal, setInternal] = React.useState(initial);
  const isControlled = controlled !== undefined;
  const set = React.useCallback(
    (next: T) => {
      if (!isControlled) setInternal(next);
      onChange?.(next);
    },
    [isControlled, onChange]
  );
  return [isControlled ? controlled : internal, set];
}

function sameContent(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
    if (!sameContent((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])) {
      return false;
    }
  }
  return true;
}

/**
 * Keeps the previous reference while the content is the same, so a small object written
 * inline (`theme={{ day: { shape: 'circle' } }}`) does not look new on every render.
 * For small plain objects only: the comparison walks the whole value.
 */
export function useStableValue<T>(value: T): T {
  const [stable, setStable] = React.useState(value);
  if (stable !== value && !sameContent(stable, value)) {
    setStable(value);
    return value;
  }
  return stable;
}

/** A function that never changes identity and always calls the latest `callback`. */
export function useStableCallback<A extends unknown[], R>(
  callback: (...args: A) => R
): (...args: A) => R {
  const latest = React.useRef(callback);
  React.useLayoutEffect(() => {
    latest.current = callback;
  });
  return React.useCallback((...args: A) => latest.current(...args), []);
}

/**
 * State that starts at `requested` and follows it whenever it changes, but can also be
 * moved from inside (a swipe, an arrow). Props say where to go; they are not the state.
 * This is what `month` and `date` are for a calendar that can be swiped: a parent that
 * never updates them still gets a calendar that turns its pages.
 */
export function useRequestedState<T>(requested: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = React.useState(requested);
  const [last, setLast] = React.useState(requested);
  if (requested !== last) {
    setLast(requested);
    setValue(requested);
  }
  return [value, setValue];
}

/** Width from the parent when it is known, otherwise measured by `onLayout` (undefined when not needed). */
export function useWidth(
  known: number | undefined
): [number, ((e: LayoutChangeEvent) => void) | undefined] {
  const [measured, setMeasured] = React.useState(0);
  const onLayout = React.useCallback(
    (e: LayoutChangeEvent) => setMeasured(e.nativeEvent.layout.width),
    []
  );
  return [known ?? measured, known === undefined ? onLayout : undefined];
}
