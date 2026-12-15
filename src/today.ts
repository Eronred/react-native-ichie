import * as React from 'react';
import { AppState } from 'react-native';

import { DateString, todayString } from './core/date';

// One clock for every component: it ticks at midnight and when the app comes back to
// the foreground, where timers may not have run.
let current = todayString();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
let appState: { remove(): void } | undefined;

function refresh() {
  const next = todayString();
  if (next !== current) {
    current = next;
    listeners.forEach((listener) => listener());
  }
  schedule();
}

function schedule() {
  if (timer !== undefined) clearTimeout(timer);
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 50);
  timer = setTimeout(refresh, midnight.getTime() - now.getTime());
}

function subscribe(listener: () => void): () => void {
  if (listeners.size === 0) {
    current = todayString();
    schedule();
    appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
      appState?.remove();
      appState = undefined;
    }
  };
}

function getSnapshot(): DateString {
  // Nobody is listening yet on the first render: read the clock.
  if (listeners.size === 0) current = todayString();
  return current;
}

/**
 * Today in the device's time zone, or `override` when given. Unlike a value read once,
 * it changes at midnight and when the app is opened again the next day.
 */
export function useToday(override?: DateString): DateString {
  const live = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return override ?? live;
}
