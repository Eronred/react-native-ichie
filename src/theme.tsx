import * as React from 'react';
import { useColorScheme, useWindowDimensions } from 'react-native';
import type { ColorValue } from 'react-native';

import { useStableValue } from './state';
import { DEFAULT_THEME } from './style';
import type { CalendarTheme } from './types';

/**
 * The few colors everything else is derived from. Day cells, the header, the weekday
 * row, the agenda and the timeline all take their defaults from these.
 */
export interface CalendarPalette {
  /** Day numbers and titles. */
  text: ColorValue;
  /** Weekday names, captions, hour labels. */
  textMuted: ColorValue;
  /** Week numbers. */
  textFaint: ColorValue;
  /** The selected day, range ends, badges. */
  accent: ColorValue;
  /** Text on `accent`. */
  onAccent: ColorValue;
  /** The days between the ends of a range. */
  accentSoft: ColorValue;
  /** Bands behind content: agenda section headers. */
  surface: ColorValue;
  /** Hairlines: the hour lines of a timeline. */
  line: ColorValue;
  /** The knob of an expandable calendar. */
  handle: ColorValue;
  /** Dots that mark days with items. */
  mark: ColorValue;
  /** The current time in a timeline. */
  now: ColorValue;
  /** A timeline event that has no color of its own, and the text on it. */
  event: ColorValue;
  onEvent: ColorValue;
}

export const LIGHT_PALETTE: CalendarPalette = {
  text: '#111111',
  textMuted: '#8a8a8a',
  textFaint: '#a0a0a0',
  accent: '#111111',
  onAccent: '#ffffff',
  accentSoft: '#e6e6e6',
  surface: '#f2f2f7',
  line: '#e5e5ea',
  handle: '#d1d1d6',
  mark: '#007aff',
  now: '#ff3b30',
  event: '#4f7cff',
  onEvent: '#ffffff',
};

export const DARK_PALETTE: CalendarPalette = {
  text: '#f5f5f7',
  textMuted: '#98989f',
  textFaint: '#6c6c70',
  accent: '#f5f5f7',
  onAccent: '#111111',
  accentSoft: '#3a3a3c',
  surface: '#1c1c1e',
  line: '#38383a',
  handle: '#48484a',
  mark: '#0a84ff',
  now: '#ff453a',
  event: '#5e8bff',
  onEvent: '#ffffff',
};

/** The cell theme a palette stands for: what a calendar looks like with no `theme` prop. */
export function paletteTheme(palette: CalendarPalette): CalendarTheme {
  const filled = {
    shape: 'circle',
    backgroundColor: palette.accent,
    textColor: palette.onAccent,
    borderWidth: 0,
  } as const;
  return {
    ...DEFAULT_THEME,
    day: {
      textColor: palette.text,
      captionColor: palette.textMuted,
      lineColor: palette.textMuted,
      badgeColor: palette.accent,
      badgeTextColor: palette.onAccent,
      progressColor: palette.accent,
      progressTrackColor: palette.accentSoft,
    },
    today: { shape: 'circle', borderColor: palette.text, borderWidth: 1.5 },
    selected: filled,
    rangeStart: filled,
    rangeEnd: filled,
    rangeMiddle: { shape: 'circle', backgroundColor: palette.accentSoft, borderWidth: 0 },
  };
}

/**
 * Lays themes over each other, the later ones winning. A state (`today`, `selected`, a
 * variant, …) replaces the one below it as a whole, so `today: {}` means "today looks
 * like any other day". `day` is the base every cell starts from, so it is merged key
 * by key: setting a font size there keeps the colors below.
 */
export function composeThemes(...themes: (CalendarTheme | undefined)[]): CalendarTheme {
  let result: CalendarTheme = {};
  for (const theme of themes) {
    if (!theme) continue;
    result = {
      ...result,
      ...theme,
      day: { ...result.day, ...theme.day },
      variants: { ...result.variants, ...theme.variants },
    };
  }
  return result;
}

/** What the components inside a `CalendarThemeProvider` draw with. */
export interface CalendarAppearance {
  palette: CalendarPalette;
  /** The cell theme under every calendar's own `theme` prop. */
  theme: CalendarTheme;
  /** Multiplies the text sizes of day cells, which are drawn natively. */
  fontScale: number;
}

const DEFAULT_APPEARANCE: CalendarAppearance = {
  palette: LIGHT_PALETTE,
  theme: paletteTheme(LIGHT_PALETTE),
  fontScale: 1,
};

const AppearanceContext = React.createContext<CalendarAppearance>(DEFAULT_APPEARANCE);

export interface CalendarThemeProviderProps {
  /** 'system' follows the device. Default 'light'. */
  scheme?: 'light' | 'dark' | 'system';
  /** Colors laid over the built-in palette in both schemes. */
  palette?: Partial<CalendarPalette>;
  /** Colors for the light scheme only, over `palette`. */
  lightPalette?: Partial<CalendarPalette>;
  /** Colors for the dark scheme only, over `palette`. */
  darkPalette?: Partial<CalendarPalette>;
  /** Cell theme for every calendar inside, under each one's own `theme` prop. */
  theme?: CalendarTheme;
  /**
   * Scale of the text in day cells. 'system' follows the device's text size setting,
   * up to `maxFontScale`. Default 1.
   */
  fontScale?: number | 'system';
  /** @default 1.4 */
  maxFontScale?: number;
  children: React.ReactNode;
}

/**
 * One look for every calendar component inside it. Give it a scheme and, if you like, a
 * few palette colors: cells, header, weekday row, agenda and timeline all follow.
 * `palette` and `theme` may be written inline: they are compared by content.
 */
export function CalendarThemeProvider({
  scheme = 'light',
  palette: paletteProp,
  lightPalette: lightProp,
  darkPalette: darkProp,
  theme: themeProp,
  fontScale = 1,
  maxFontScale = 1.4,
  children,
}: CalendarThemeProviderProps) {
  const system = useColorScheme();
  const systemFontScale = useWindowDimensions().fontScale;
  const dark = scheme === 'dark' || (scheme === 'system' && system === 'dark');
  const scale = fontScale === 'system' ? Math.min(systemFontScale, maxFontScale) : fontScale;
  const palette = useStableValue(paletteProp);
  const schemePalette = useStableValue(dark ? darkProp : lightProp);
  const theme = useStableValue(themeProp);

  const value = React.useMemo<CalendarAppearance>(() => {
    const resolved: CalendarPalette = {
      ...(dark ? DARK_PALETTE : LIGHT_PALETTE),
      ...palette,
      ...schemePalette,
    };
    return {
      palette: resolved,
      theme: composeThemes(paletteTheme(resolved), theme),
      fontScale: scale,
    };
  }, [dark, palette, schemePalette, theme, scale]);

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

/** The palette, base cell theme and font scale in effect: the light defaults outside a provider. */
export function useCalendarAppearance(): CalendarAppearance {
  return React.useContext(AppearanceContext);
}

/** A calendar's own `theme` laid over the provider's. It may be written inline. */
export function useCellTheme(ownProp: CalendarTheme | undefined): CalendarTheme {
  const { theme } = useCalendarAppearance();
  const own = useStableValue(ownProp);
  return React.useMemo(() => composeThemes(theme, own), [theme, own]);
}
