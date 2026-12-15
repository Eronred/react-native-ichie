import * as React from 'react';
import { act, create } from 'react-test-renderer';

import { useControllableState, useStableCallback, useStableValue } from '../state';
import { useToday } from '../today';

// Lets React know these tests drive updates through act().
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Renders a hook and keeps its latest result. */
function renderHook<P, R>(hook: (props: P) => R, initial: P) {
  const result = { current: undefined as R, renders: 0 };
  function Probe(props: { value: P }) {
    result.current = hook(props.value);
    result.renders++;
    return null;
  }
  let root!: ReturnType<typeof create>;
  act(() => {
    root = create(<Probe value={initial} />);
  });
  return {
    result,
    rerender: (next: P) => act(() => root.update(<Probe value={next} />)),
    unmount: () => act(() => root.unmount()),
  };
}

describe('useControllableState', () => {
  it('keeps the value itself when it is not controlled', () => {
    const onChange = jest.fn();
    const { result } = renderHook(() => useControllableState<number>(undefined, 1, onChange), null);
    expect(result.current[0]).toBe(1);
    act(() => result.current[1](2));
    expect(result.current[0]).toBe(2);
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('only reports changes when it is controlled', () => {
    const onChange = jest.fn();
    const { result, rerender } = renderHook(
      (value: number) => useControllableState<number>(value, 0, onChange),
      5
    );
    act(() => result.current[1](6));
    expect(onChange).toHaveBeenCalledWith(6);
    expect(result.current[0]).toBe(5);
    rerender(6);
    expect(result.current[0]).toBe(6);
  });

  it('treats a controlled false as a value', () => {
    const { result } = renderHook(() => useControllableState<boolean>(false, true, undefined), null);
    expect(result.current[0]).toBe(false);
  });
});

describe('useStableValue', () => {
  it('keeps the first reference while the content is the same', () => {
    const first = { day: { shape: 'circle' }, list: [1, 2] };
    const { result, rerender } = renderHook((v: object | undefined) => useStableValue(v), first);
    rerender({ day: { shape: 'circle' }, list: [1, 2] });
    expect(result.current).toBe(first);
  });

  it('takes the new value when the content differs', () => {
    const { result, rerender } = renderHook((v: object | undefined) => useStableValue(v), {
      day: { shape: 'circle' },
    });
    const changed = { day: { shape: 'roundedRect' } };
    rerender(changed);
    expect(result.current).toBe(changed);
    const longer = { day: { shape: 'roundedRect' }, today: {} };
    rerender(longer);
    expect(result.current).toBe(longer);
    rerender(undefined);
    expect(result.current).toBeUndefined();
  });
});

describe('useStableCallback', () => {
  it('keeps its identity and calls the latest function', () => {
    const { result, rerender } = renderHook((n: number) => useStableCallback(() => n), 1);
    const first = result.current;
    rerender(2);
    expect(result.current).toBe(first);
    expect(result.current()).toBe(2);
  });
});

describe('useToday', () => {
  afterEach(() => jest.useRealTimers());

  it('changes at midnight', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 6, 2, 23, 59, 30));
    const { result, unmount } = renderHook(() => useToday(), null);
    expect(result.current).toBe('2026-07-02');
    act(() => {
      jest.advanceTimersByTime(60_000);
    });
    expect(result.current).toBe('2026-07-03');
    // It keeps ticking on the following nights.
    act(() => {
      jest.advanceTimersByTime(24 * 60 * 60 * 1000);
    });
    expect(result.current).toBe('2026-07-04');
    unmount();
  });

  it('prefers the override', () => {
    const { result, unmount } = renderHook(() => useToday('2020-01-01'), null);
    expect(result.current).toBe('2020-01-01');
    unmount();
  });
});

describe('CalendarThemeProvider', () => {
  it('keeps one appearance while inline props keep their content', () => {
    // Required late, so the hooks above are tested without the provider.
    const { CalendarThemeProvider, useCalendarAppearance } =
      require('../theme') as typeof import('../theme');
    const seen: unknown[] = [];
    function Probe() {
      seen.push(useCalendarAppearance());
      return null;
    }
    const tree = (accent: string) => (
      <CalendarThemeProvider palette={{ accent }} theme={{ day: { shape: 'circle' } }}>
        <Probe />
      </CalendarThemeProvider>
    );
    let root!: ReturnType<typeof create>;
    act(() => {
      root = create(tree('#7c3aed'));
    });
    act(() => root.update(tree('#7c3aed')));
    expect(seen[seen.length - 1]).toBe(seen[0]);
    act(() => root.update(tree('#000000')));
    expect(seen[seen.length - 1]).not.toBe(seen[0]);
    act(() => root.unmount());
  });
});
