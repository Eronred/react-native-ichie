import { requireNativeView } from 'expo';
import * as React from 'react';
import { ColorValue, Image, Platform, StyleProp, ViewStyle, processColor } from 'react-native';

import type { GridModel } from './model';
import type { DayData } from './types';

interface NativeLine {
  t: string;
  c: number;
}
interface NativePeriod {
  c: number;
  /** 0 single, 1 start, 2 middle, 3 end */
  p: number;
}
const PERIOD_POSITION = { single: 0, start: 1, middle: 2, end: 3 } as const;

interface NativeCell {
  id: string;
  label: string;
  /** Index into `styles` */
  s: number;
  fill: number;
  /** Negative for none. */
  progress: number;
  /** Omitted when absent, see `glyph`. */
  image?: string;
  lines: NativeLine[];
  /** Omitted when absent: an explicit null fails native record conversion on iOS. */
  glyph?: string;
  dots: number[];
  /** Omitted when absent, see `glyph`. */
  caption?: string;
  badge?: string;
  periods: NativePeriod[];
  a11y: string;
  disabled: boolean;
  selected: boolean;
  hidden: boolean;
}
interface NativeStyle {
  shape: string;
  cornerRadius: number;
  inset: number;
  backgroundColor: number;
  borderColor: number;
  borderWidth: number;
  fillColor: number;
  ringColor: number;
  ringWidth: number;
  ringGap: number;
  textColor: number;
  fontSize: number;
  fontWeight: number;
  /** Omitted when absent, see `glyph`. */
  fontFamily?: string;
  labelTopLeft: boolean;
  labelHidden: boolean;
  lineColor: number;
  lineFontSize: number;
  /** Omitted when it is `fontFamily`. */
  lineFontFamily?: string;
  lineFontWeight: number;
  lineBarHidden: boolean;
  maxLines: number;
  glyphSize: number;
  dotSize: number;
  dotSpacing: number;
  dotOffset: number;
  captionColor: number;
  captionFontSize: number;
  badgeColor: number;
  badgeTextColor: number;
  badgeFontSize: number;
  periodHeight: number;
  progressColor: number;
  progressTrackColor: number;
  progressWidth: number;
  opacity: number;
}
interface NativeGridProps {
  cells: NativeCell[];
  styles: NativeStyle[];
  columns: number;
  gap: number;
  /** React Native's layout direction, so the grid mirrors exactly when the weekday row does. */
  rtl: boolean;
  /** After a long press, report the day under the finger each time it changes. */
  dragEnabled: boolean;
  haptics: boolean;
  /** Changed fills and progress arcs spring to their new value. */
  animated: boolean;
  onCellDrag?: (event: { nativeEvent: { id: string } }) => void;
  onCellDragEnd?: () => void;
  onCellPress?: (event: { nativeEvent: { id: string } }) => void;
  onCellLongPress?: (event: { nativeEvent: { id: string } }) => void;
  style?: StyleProp<ViewStyle>;
}

let cached: React.ComponentType<NativeGridProps> | null | undefined;

/** The native grid view, or null where it is unavailable (web, Expo Go). */
export function getNativeGridView(): React.ComponentType<NativeGridProps> | null {
  if (cached === undefined) {
    cached = null;
    if (Platform.OS === 'ios' || Platform.OS === 'android') {
      try {
        cached = requireNativeView<NativeGridProps>('Ichie');
      } catch {
        cached = null;
      }
    }
  }
  return cached;
}

/** Where an image is loaded from: bundled images (`require`) resolve to a URI or a resource name. */
export function imageUri(image: DayData['image']): string | undefined {
  if (typeof image === 'number') return Image.resolveAssetSource(image)?.uri;
  return image === '' ? undefined : image;
}

/** ARGB integer; 0 (transparent) for anything that is not a plain color. */
function color(value: ColorValue | undefined): number {
  const processed = processColor(value);
  return typeof processed === 'number' ? processed : 0;
}

/**
 * `custom[i]` marks a cell whose content React draws on top (`renderDay`): the native view
 * leaves it empty but still takes its presses and describes it to screen readers.
 */
export function toNativePayload(
  model: GridModel,
  custom?: readonly boolean[]
): { cells: NativeCell[]; styles: NativeStyle[] } {
  const styles = model.styles.map((s): NativeStyle => ({
    shape: s.shape,
    cornerRadius: s.cornerRadius,
    inset: s.inset,
    backgroundColor: color(s.backgroundColor),
    borderColor: color(s.borderColor),
    borderWidth: s.borderWidth,
    fillColor: color(s.fillColor),
    ringColor: color(s.ringColor),
    ringWidth: s.ringWidth,
    ringGap: s.ringGap,
    textColor: color(s.textColor),
    fontSize: s.fontSize,
    fontWeight: Number(s.fontWeight),
    ...(s.fontFamily ? { fontFamily: s.fontFamily } : null),
    labelTopLeft: s.labelAlign === 'topLeft',
    labelHidden: !s.showLabel,
    lineColor: color(s.lineColor),
    lineFontSize: s.lineFontSize,
    ...(s.lineFontFamily ? { lineFontFamily: s.lineFontFamily } : null),
    lineFontWeight: Number(s.lineFontWeight),
    lineBarHidden: !s.showLineBar,
    maxLines: s.maxLines,
    glyphSize: s.glyphSize,
    dotSize: s.dotSize,
    dotSpacing: s.dotSpacing,
    dotOffset: s.dotOffset,
    captionColor: color(s.captionColor),
    captionFontSize: s.captionFontSize,
    badgeColor: color(s.badgeColor),
    badgeTextColor: color(s.badgeTextColor),
    badgeFontSize: s.badgeFontSize,
    periodHeight: s.periodHeight,
    progressColor: color(s.progressColor),
    progressTrackColor: color(s.progressTrackColor),
    progressWidth: s.progressWidth,
    opacity: s.opacity,
  }));
  // One more style, which draws nothing, for the cells React draws.
  const blank = styles.length;
  if (custom?.includes(true) && styles.length > 0) {
    styles.push({
      ...styles[0],
      shape: 'none',
      borderWidth: 0,
      ringWidth: 0,
      labelHidden: true,
      opacity: 1,
    });
  }
  const cells = model.cells.map((c, index): NativeCell => {
    const style = model.styles[c.styleIndex];
    const data = c.data;
    const image = imageUri(data?.image);
    const state = {
      id: c.date,
      a11y: c.accessibilityLabel,
      // For the native view "disabled" means "cannot be pressed"; the look comes from the style.
      disabled: !c.pressable,
      selected: c.selection !== 'none',
      hidden: c.hidden,
    };
    if (custom?.[index]) {
      return {
        ...state,
        label: '',
        s: blank,
        fill: 0,
        progress: -1,
        lines: [],
        dots: [],
        periods: [],
      };
    }
    return {
      ...state,
      label: c.label,
      s: c.styleIndex,
      fill: Math.max(0, Math.min(1, data?.fill ?? 0)),
      progress: data?.progress === undefined ? -1 : Math.max(0, Math.min(1, data.progress)),
      ...(image ? { image } : null),
      lines: (data?.lines ?? [])
        .slice(0, style.maxLines)
        .map((l) =>
          typeof l === 'string'
            ? { t: l, c: color(style.lineColor) }
            : { t: l.text, c: color(l.color ?? style.lineColor) }
        ),
      ...(data?.glyph ? { glyph: data.glyph } : null),
      dots: (data?.dots ?? []).map(color),
      ...(c.caption ? { caption: c.caption } : null),
      ...(data?.badge ? { badge: data.badge } : null),
      periods: (data?.periods ?? []).map((p) => ({
        c: color(p.color),
        p: PERIOD_POSITION[p.position ?? 'single'],
      })),
    };
  });
  return { cells, styles };
}
