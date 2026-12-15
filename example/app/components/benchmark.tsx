import * as React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Calendar as OtherCalendar } from 'react-native-calendars';
import { Calendar, ExpandableCalendar, addMonths, firstOfMonth } from 'react-native-ichie';
import type { DayData, ExpandableCalendarRef, RenderDayInfo } from 'react-native-ichie';

import { TODAY, datesAround } from '../../lib/data';

const KINDS = [
  { key: 'native', label: 'Ichie, native' },
  { key: 'js', label: 'Ichie, React renderer' },
  { key: 'custom-few', label: 'Ichie, renderDay on 4 days a month' },
  { key: 'custom-all', label: 'Ichie, renderDay on every day' },
  { key: 'other', label: 'react-native-calendars' },
] as const;
type Kind = (typeof KINDS)[number]['key'];

const MONTHS = Array.from({ length: 12 }, (_, i) => addMonths('2026-01', i));
const RUNS = 5;

// Both libraries draw the same thing: every day of the year with one dot.
const DOT = '#007aff';
const ICHIE_DAYS: Record<string, DayData> = {};
const OTHER_DAYS: Record<string, { marked: boolean; dotColor: string }> = {};
for (const date of datesAround(240, 240)) {
  ICHIE_DAYS[date] = { dots: [DOT] };
  OTHER_DAYS[date] = { marked: true, dotColor: DOT };
}

interface Result {
  /** React rendered and committed the views. */
  commit: number;
  /** Two frames later: the views are on screen. */
  onScreen: number;
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const median = (values: number[]) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

const HEADER = { showArrows: false };

function CustomDay({ day }: RenderDayInfo) {
  return (
    <View style={styles.custom}>
      <Text style={styles.customText}>{day}</Text>
    </View>
  );
}
const renderEvery = (info: RenderDayInfo) => <CustomDay {...info} />;
const renderFew = (info: RenderDayInfo) => (info.day % 7 === 3 ? <CustomDay {...info} /> : null);

/** Twelve months of one kind. Tells the benchmark when React has committed them. */
function Year({ kind, onCommit }: { kind: Kind; onCommit: () => void }) {
  React.useLayoutEffect(onCommit, [onCommit]);
  return (
    <View>
      {MONTHS.map((month) =>
        kind === 'other' ? (
          <OtherCalendar
            key={month}
            current={firstOfMonth(month)}
            hideArrows
            markedDates={OTHER_DAYS}
          />
        ) : (
          <Calendar
            key={month}
            month={month}
            width={360}
            header={HEADER}
            renderer={kind === 'native' || kind === 'js' ? kind : 'auto'}
            renderDay={
              kind === 'custom-all' ? renderEvery : kind === 'custom-few' ? renderFew : undefined
            }
            days={ICHIE_DAYS}
            cellHeight={44}
          />
        )
      )}
    </View>
  );
}

const BUSY_MS = 3000;

/** Blocks the JavaScript thread, the way a heavy render would. */
function blockJs(ms: number) {
  const end = performance.now() + ms;
  while (performance.now() < end);
}

/**
 * Opens a calendar and reports how the JavaScript thread kept up, then lets you open it
 * while that thread is blocked: an animation that runs on the UI thread still moves.
 */
function ExpandBenchmark() {
  const ref = React.useRef<ExpandableCalendarRef>(null);
  const [frames, setFrames] = React.useState('–');

  const measure = () => {
    const gaps: number[] = [];
    let last = performance.now();
    const start = last;
    const tick = () => {
      const now = performance.now();
      gaps.push(now - last);
      last = now;
      if (now - start < 700) requestAnimationFrame(tick);
      else {
        const slow = gaps.filter((gap) => gap > 25).length;
        setFrames(
          `${gaps.length} JS frames · longest ${Math.max(...gaps).toFixed(0)} ms · ${slow} over 25 ms`
        );
      }
    };
    ref.current?.toggle();
    requestAnimationFrame(tick);
  };

  const toggleWhileBusy = () => {
    ref.current?.toggle();
    // Let React commit the change, then hold the thread for the whole animation.
    setTimeout(() => blockJs(BUSY_MS), 100);
  };

  return (
    <View style={styles.expand}>
      <Text style={styles.label}>Opening an ExpandableCalendar</Text>
      <Text testID="benchmark-frames" style={styles.value}>
        {frames}
      </Text>
      <View style={styles.buttons}>
        <Pressable accessibilityRole="button" style={styles.small} onPress={measure}>
          <Text style={styles.smallText}>Toggle and measure</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.small} onPress={toggleWhileBusy}>
          <Text style={styles.smallText}>Toggle, JS busy 3 s</Text>
        </Pressable>
      </View>
      <ExpandableCalendar ref={ref} today={TODAY} locale="en-US" cellHeight={40} />
    </View>
  );
}

export default function BenchmarkScreen() {
  const [shown, setShown] = React.useState<Kind | null>(null);
  const [results, setResults] = React.useState<Partial<Record<Kind, Result>>>({});
  const [status, setStatus] = React.useState('Not run yet');
  const committed = React.useRef<(() => void) | null>(null);
  const onCommit = React.useCallback(() => committed.current?.(), []);

  const measure = async (kind: Kind): Promise<Result> => {
    setShown(null);
    await nextFrame();
    await nextFrame();
    const start = performance.now();
    const commit = new Promise<number>((resolve) => {
      committed.current = () => resolve(performance.now() - start);
    });
    setShown(kind);
    const commitTime = await commit;
    await nextFrame();
    await nextFrame();
    return { commit: commitTime, onScreen: performance.now() - start };
  };

  const run = async () => {
    setResults({});
    for (const { key, label } of KINDS) {
      setStatus(`Running: ${label}`);
      const runs: Result[] = [];
      for (let i = 0; i < RUNS; i++) runs.push(await measure(key));
      const result = {
        commit: median(runs.map((r) => r.commit)),
        onScreen: median(runs.map((r) => r.onScreen)),
      };
      setResults((current) => ({ ...current, [key]: result }));
    }
    setShown(null);
    setStatus('Done');
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.screen}
      contentContainerStyle={styles.content}>
      <Text style={styles.note}>
        Mounts 12 months with a dot on every day, {RUNS} times each, and reports the median. Run it
        in a release build: a development build measures the debugger.
      </Text>
      <Pressable accessibilityRole="button" style={styles.button} onPress={run}>
        <Text style={styles.buttonText}>Run benchmark</Text>
      </Pressable>
      <Text testID="benchmark-status" style={styles.status}>
        {status}
      </Text>
      {KINDS.map(({ key, label }) => {
        const result = results[key];
        return (
          <View key={key} style={styles.row}>
            <Text style={styles.label}>{label}</Text>
            <Text testID={`benchmark-${key}`} style={styles.value}>
              {result
                ? `render ${result.commit.toFixed(0)} ms · on screen ${result.onScreen.toFixed(0)} ms`
                : '–'}
            </Text>
          </View>
        );
      })}
      <ExpandBenchmark />
      {/* Measured off to the side of the results, so they stay readable while it runs. */}
      <View style={styles.stage}>{shown && <Year kind={shown} onCommit={onCommit} />}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#ffffff' },
  content: { padding: 16, paddingBottom: 120 },
  note: { fontSize: 13, color: '#6e6e73', lineHeight: 18 },
  button: {
    backgroundColor: '#111111',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  buttonText: { fontSize: 16, fontWeight: '700', color: '#ffffff' },
  status: { fontSize: 13, color: '#6e6e73', marginVertical: 12 },
  row: { paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#c6c6c8' },
  label: { fontSize: 15, fontWeight: '600', color: '#111111' },
  value: { fontSize: 13, color: '#6e6e73', marginTop: 2, fontVariant: ['tabular-nums'] },
  custom: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fde68a' },
  customText: { fontSize: 13, fontWeight: '700', color: '#111111' },
  expand: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#c6c6c8',
  },
  buttons: { flexDirection: 'row', columnGap: 8, marginVertical: 10 },
  small: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
    backgroundColor: '#f2f2f7',
  },
  smallText: { fontSize: 13, fontWeight: '600', color: '#111111' },
  stage: { height: 300, overflow: 'hidden', opacity: 0.15, marginTop: 16 },
});
