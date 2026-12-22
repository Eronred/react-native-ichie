---
name: ichie-design
description: Design how days look in react-native-ichie. Use when styling calendar cells (shapes, rings, fills, progress arcs, images, dots, period bands, captions, badges, event lines), building a habit, streak, mood or agenda-grid calendar, or adding a brand palette, dark mode or text scaling to calendars built with this package.
---

# Designing cells and themes

Every day is painted in fixed layers, bottom to top:

```
periods → background shape → image → level fill → border → progress arc → outer ring →
label → lines → glyph → badge → dots
```

You do not draw; you set two things. The **theme** says how kinds of days look
(`CellStyle`), and **`days`** says what a particular day carries (`DayData`).

## The theme

```ts
const theme: CalendarTheme = {
  day: { shape: 'circle', inset: 4, fontSize: 15, textColor: '#111' },
  weekend: { textColor: '#8a8a8e' },
  outside: { opacity: 0.35 },
  today: { ringColor: '#111', ringWidth: 1.5, ringGap: 2 },
  selected: { backgroundColor: '#111', textColor: '#fff' },
  rangeStart: {}, rangeMiddle: {}, rangeEnd: {},
  disabled: { opacity: 0.3 },
  variants: { done: { fillColor: '#6dd67a' } },
};
```

Styles merge in this order, later winning: `day → weekend → outside → variants → today →
selection state → disabled`. A day picks variants with `days[date].variant` (a name or a
list of names).

`CellStyle` keys: `shape` (`'none' | 'circle' | 'roundedRect'`), `cornerRadius`, `inset`,
`backgroundColor`, `borderColor`, `borderWidth`, `fillColor`, `ringColor`, `ringWidth`,
`ringGap`, `textColor`, `fontSize`, `fontWeight`, `fontFamily`, `labelAlign`
(`'center' | 'topLeft'`), `showLabel`, `lineColor`, `lineFontSize`, `lineFontFamily`, `lineFontWeight`,
`showLineBar` (`false` drops the colored bar and centers the text), `maxLines`,
`glyphSize`, `dotSize`, `dotSpacing`, `dotOffset`, `periodHeight`, `showWeekday`,
`captionColor`, `captionFontSize`, `captionTransform`, `badgeColor`, `badgeTextColor`,
`badgeFontSize`, `progressColor`, `progressTrackColor`, `progressWidth`, `opacity`.
`fontFamily` is a font the app ships, by the name a `Text` would use (expo-font names too); on iOS also `'ui-rounded'`, `'ui-serif'` and
`'ui-monospace'` (the system font in that design), which Android does not have.
Check the installed types for the exact list.

## What a day carries

| `DayData` | Draws |
|---|---|
| `fill: 0–1` | the shape filled from the bottom to that level, in `fillColor` |
| `progress: 0–1` | an arc around the shape |
| `image` | a URL, file path or `require()` filling the shape |
| `dots: ['#f00', '#0a0']` | dots under the label |
| `lines: ['Dentist', { text, color }]` | short text lines under the label (use `labelAlign: 'topLeft'`) |
| `glyph: '🔥'` | one emoji or character in the middle |
| `caption`, `badge` | small text above the number; a band along the bottom |
| `periods` | bands across days; build them with `periodMarks([{ start, end, color }])` |
| `variant`, `disabled`, `accessibilityLabel` | which theme variants apply; not pressable; what a screen reader says |

A `fill` or `progress` that changes on a day already shown springs to its new value
(`animated={false}` on the calendar turns that off).

## Recipes

- **Habit ring**: `day: { shape: 'circle', progressWidth: 3 }` and `days[d] = { progress }`.
- **Heat map**: one variant per level (`l1`…`l4`) with a `backgroundColor` each.
- **Agenda grid**: `day: { shape: 'roundedRect', labelAlign: 'topLeft', lineFontSize: 9,
  maxLines: 3 }`, a tall `cellHeight` (60–90), `fixedWeeks`, and `lines` per day.
- **Range picker**: style `rangeStart`, `rangeMiddle`, `rangeEnd`; leave `selected` for
  single days.
- **Photo days**: `image` on the days that have one, `showLabel: false` in their variant.
- **Not a week grid**: `columns={5}` with `gap` lays a month out in rows of any length.

Around the cells: `weekdayFormat`, `weekdayStyle` or `renderWeekday` for the row of
weekday names, `weekNumberStyle` with `showWeekNumbers`, `cellHeight` and `gap` for the
grid. A negative `dotSpacing` overlaps dots into a cluster; a negative `dotOffset` puts
them below the shape.

Only when no layer can express it, use `renderDay` for those days and return `null`
for the others.

## One look for the whole app

```tsx
<CalendarThemeProvider
  scheme="system" // 'light' | 'dark' | 'system'
  palette={{ accent: '#7c3aed', mark: '#f59e0b' }}
  darkPalette={{ accent: '#a78bfa' }} // dark only; lightPalette for light only
  fontScale="system"
  theme={{ day: { shape: 'circle' } }}>
  <App />
</CalendarThemeProvider>
```

Three layers, later winning: palette → provider `theme` → a calendar's own `theme`.
Between layers `day` merges key by key; a state (`today`, `selected`, a variant) replaces
the one below as a whole, so `today: {}` means "today looks like any other day".

The palette has thirteen colors: `text`, `textMuted`, `textFaint`, `accent`, `onAccent`,
`accentSoft`, `surface`, `line`, `handle`, `mark`, `now`, `event`, `onEvent`. Headers,
weekday rows, agenda, timeline and date picker all take their defaults from it, so
changing `accent` and `surface` rebrands everything. `useCalendarAppearance()` gives the
same palette to your own components; `composeThemes(base, extra)` layers themes yourself.

## Judging the result

- Colors hard-coded in a theme do not follow dark mode. Prefer the palette, and put only
  what is specific to the design in `theme`.
- Check the smallest phone width: seven columns leave about 45 points a cell. Lines of
  text need `lineFontSize` 8–10 and short titles.
- Check `outside` days, today while selected, and a disabled day: these combinations are
  where a theme usually looks wrong.
- Keep `days` stable (`useMemo` or a module constant). `theme` may be written inline.
