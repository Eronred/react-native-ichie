import type { SelectionState } from './core/selection';
import type { CalendarTheme, CellStyle, DayData, ResolvedCellStyle } from './types';

export const DEFAULT_CELL_STYLE: ResolvedCellStyle = {
  shape: 'none',
  cornerRadius: 8,
  inset: 2,
  backgroundColor: 'transparent',
  borderColor: 'transparent',
  borderWidth: 0,
  fillColor: 'transparent',
  ringColor: 'transparent',
  ringWidth: 0,
  ringGap: 2,
  textColor: '#111111',
  fontSize: 16,
  fontWeight: '400',
  fontFamily: null,
  labelAlign: 'center',
  showLabel: true,
  lineColor: '#555555',
  lineFontSize: 8,
  lineFontFamily: null,
  lineFontWeight: '600',
  showLineBar: true,
  maxLines: 3,
  glyphSize: 18,
  dotSize: 4,
  dotSpacing: 2,
  dotOffset: 4,
  captionColor: '#8a8a8a',
  captionFontSize: 10,
  showWeekday: false,
  captionTransform: 'none',
  badgeColor: '#111111',
  badgeTextColor: '#ffffff',
  badgeFontSize: 8,
  periodHeight: 0,
  progressColor: '#111111',
  progressTrackColor: '#e6e6e6',
  progressWidth: 3,
  opacity: 1,
};

export const DEFAULT_THEME: CalendarTheme = {
  outside: { opacity: 0.35 },
  disabled: { opacity: 0.3 },
  today: { shape: 'circle', borderColor: '#111111', borderWidth: 1.5 },
  selected: { shape: 'circle', backgroundColor: '#111111', textColor: '#ffffff', borderWidth: 0 },
  rangeStart: { shape: 'circle', backgroundColor: '#111111', textColor: '#ffffff', borderWidth: 0 },
  rangeEnd: { shape: 'circle', backgroundColor: '#111111', textColor: '#ffffff', borderWidth: 0 },
  rangeMiddle: { shape: 'circle', backgroundColor: '#e6e6e6', borderWidth: 0 },
};

const FONT_SIZES = [
  'fontSize',
  'lineFontSize',
  'glyphSize',
  'captionFontSize',
  'badgeFontSize',
] as const;

export interface CellFlags {
  isToday: boolean;
  isOutside: boolean;
  isWeekend: boolean;
  isDisabled: boolean;
  selection: SelectionState;
}

/**
 * Resolves themes to full cell styles and interns them, so identical cells
 * share one object. Native receives each distinct style once, and cells refer
 * to it by index.
 */
export class StyleResolver {
  private readonly theme: CalendarTheme;
  private readonly byKey = new Map<string, number>();
  readonly styles: ResolvedCellStyle[] = [];

  constructor(
    theme?: CalendarTheme,
    /** Multiplies every text size of a cell. */
    private readonly fontScale = 1
  ) {
    this.theme = theme ? { ...DEFAULT_THEME, ...theme, variants: theme.variants } : DEFAULT_THEME;
  }

  /** Returns the index of the resolved style in `styles`. */
  resolve(flags: CellFlags, data?: DayData): number {
    const variant = data?.variant;
    const key =
      (flags.isToday ? 't' : '') +
      (flags.isOutside ? 'o' : '') +
      (flags.isWeekend ? 'w' : '') +
      (flags.isDisabled ? 'd' : '') +
      flags.selection +
      '|' +
      (variant === undefined ? '' : typeof variant === 'string' ? variant : variant.join(','));
    const hit = this.byKey.get(key);
    if (hit !== undefined) return hit;

    const t = this.theme;
    const layers: (CellStyle | undefined)[] = [t.day];
    if (flags.isWeekend) layers.push(t.weekend);
    if (flags.isOutside) layers.push(t.outside);
    if (variant !== undefined) {
      for (const name of typeof variant === 'string' ? [variant] : variant) {
        layers.push(t.variants?.[name]);
      }
    }
    if (flags.isToday) layers.push(t.today);
    if (flags.selection !== 'none') layers.push(t[flags.selection]);
    if (flags.isDisabled) layers.push(t.disabled);

    const style: ResolvedCellStyle = { ...DEFAULT_CELL_STYLE };
    for (const layer of layers) {
      if (!layer) continue;
      for (const k in layer) {
        const v = (layer as Record<string, unknown>)[k];
        if (v !== undefined) (style as Record<string, unknown>)[k] = v;
      }
    }
    if (this.fontScale !== 1) {
      for (const k of FONT_SIZES) style[k] *= this.fontScale;
    }
    const index = this.styles.length;
    this.styles.push(style);
    this.byKey.set(key, index);
    return index;
  }
}
