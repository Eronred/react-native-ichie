import * as React from 'react';
import { Animated, I18nManager, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ColorValue, GestureResponderEvent } from 'react-native';

import type { CellModel, GridModel } from './model';
import type { RenderDayInfo, ResolvedCellStyle } from './types';

interface JsGridProps {
  model: GridModel;
  width: number;
  cellHeight: number;
  gap: number;
  renderDay?: (info: RenderDayInfo) => React.ReactNode;
  /** Changed fills spring to their new level. */
  animated?: boolean;
  onCellPress: (date: string) => void;
  onCellLongPress: (date: string) => void;
  /** Given when dragging selects: the day under the finger after a long press. */
  onCellDrag?: (date: string) => void;
  onCellDragEnd?: () => void;
}

/** The one method of a host view the grid needs, typed the same under every React Native version. */
interface Measurable {
  measureInWindow: (callback: (x: number, y: number) => void) => void;
}

/** Whether a changed fill springs to its new level; set by the grid for its cells. */
const MotionContext = React.createContext(true);

/** React renderer: same cell description as the native view, drawn with Views. */
export function JsGrid({
  model,
  width,
  cellHeight,
  gap,
  renderDay,
  animated = true,
  onCellPress,
  onCellLongPress,
  onCellDrag,
  onCellDragEnd,
}: JsGridProps) {
  const { columns } = model;
  const cellWidth = (width - gap * (columns - 1)) / columns;

  // A long press arms the drag. The pressed cell keeps the touch, so the grid follows the
  // finger through the plain touch events, which every view under it gets.
  const grid = React.useRef<Measurable | null>(null);
  const drag = React.useRef<{ x: number; y: number; last: string } | null>(null);
  const beginDrag = (date: string) => {
    onCellLongPress(date);
    if (!onCellDrag) return;
    grid.current?.measureInWindow((x, y) => {
      drag.current = { x, y, last: date };
    });
    onCellDrag(date);
  };
  const followDrag = (e: GestureResponderEvent) => {
    const d = drag.current;
    if (!d) return;
    // `pageX` runs left to right even when the layout is mirrored.
    const fromStart = I18nManager.isRTL
      ? d.x + width - e.nativeEvent.pageX
      : e.nativeEvent.pageX - d.x;
    const column = Math.floor(fromStart / (cellWidth + gap));
    const row = Math.floor((e.nativeEvent.pageY - d.y) / (cellHeight + gap));
    if (column < 0 || column >= columns || row < 0) return;
    const cell = model.cells[row * columns + column];
    if (!cell || !cell.pressable || cell.date === d.last) return;
    d.last = cell.date;
    onCellDrag?.(cell.date);
  };
  const endDrag = () => {
    if (!drag.current) return;
    drag.current = null;
    onCellDragEnd?.();
  };
  const rows: React.ReactNode[] = [];
  for (let r = 0; r < model.rows; r++) {
    rows.push(
      <View
        key={r}
        style={[styles.row, { height: cellHeight, marginTop: r === 0 ? 0 : gap, columnGap: gap }]}>
        {model.cells.slice(r * columns, (r + 1) * columns).map((cell) => (
          <Cell
            key={cell.key}
            cell={cell}
            style={model.styles[cell.styleIndex]}
            width={cellWidth}
            height={cellHeight}
            gap={gap}
            renderDay={renderDay}
            onPress={onCellPress}
            onLongPress={beginDrag}
          />
        ))}
      </View>
    );
  }
  return (
    <View
      ref={(node) => {
        grid.current = node as Measurable | null;
      }}
      // Taking the responder keeps a scroll view around the calendar from scrolling.
      onMoveShouldSetResponder={() => drag.current !== null}
      onResponderGrant={() => true}
      onResponderTerminationRequest={() => false}
      onTouchMove={followDrag}
      onTouchEnd={endDrag}
      onTouchCancel={endDrag}>
      <MotionContext.Provider value={animated}>{rows}</MotionContext.Provider>
    </View>
  );
}

interface CellProps {
  cell: CellModel;
  style: ResolvedCellStyle;
  width: number;
  height: number;
  gap: number;
  renderDay?: (info: RenderDayInfo) => React.ReactNode;
  onPress: (date: string) => void;
  onLongPress: (date: string) => void;
}

function sameStyle(a: ResolvedCellStyle, b: ResolvedCellStyle): boolean {
  if (a === b) return true;
  for (const k in a) {
    if ((a as Record<string, unknown>)[k] !== (b as Record<string, unknown>)[k]) return false;
  }
  return true;
}

// A selection change rebuilds the model, but only cells whose resolved look
// actually changed re-render.
const Cell = React.memo(CellImpl, (a, b) => {
  const x = a.cell;
  const y = b.cell;
  return (
    x.date === y.date &&
    x.data === y.data &&
    x.selection === y.selection &&
    x.isToday === y.isToday &&
    x.isDisabled === y.isDisabled &&
    x.isOutside === y.isOutside &&
    x.hidden === y.hidden &&
    x.pressable === y.pressable &&
    x.caption === y.caption &&
    a.gap === b.gap &&
    x.accessibilityLabel === y.accessibilityLabel &&
    a.width === b.width &&
    a.height === b.height &&
    a.renderDay === b.renderDay &&
    a.onPress === b.onPress &&
    a.onLongPress === b.onLongPress &&
    sameStyle(a.style, b.style)
  );
});

function CellImpl({
  cell,
  style: s,
  width,
  height,
  gap,
  renderDay,
  onPress,
  onLongPress,
}: CellProps) {
  if (cell.hidden) return <View style={{ width, height }} />;

  // `renderDay` may leave a day to the default drawing by returning nothing.
  const custom = renderDay?.({ ...cell, style: s, width, height });
  const content =
    custom === undefined || custom === null || custom === false ? (
      <DefaultCell cell={cell} s={s} width={width} height={height} gap={gap} />
    ) : (
      custom
    );

  return (
    <Pressable
      style={{ width, height, opacity: s.opacity }}
      disabled={!cell.pressable}
      onPress={() => onPress(cell.date)}
      onLongPress={() => onLongPress(cell.date)}
      accessibilityRole="button"
      accessibilityLabel={cell.accessibilityLabel}
      accessibilityState={{ selected: cell.selection !== 'none', disabled: cell.isDisabled }}>
      {content}
    </Pressable>
  );
}

function DefaultCell({
  cell,
  s,
  width,
  height,
  gap,
}: {
  cell: CellModel;
  s: ResolvedCellStyle;
  width: number;
  height: number;
  gap: number;
}) {
  const data = cell.data;
  const availW = width - s.inset * 2;
  const availH = height - s.inset * 2;
  const isCircle = s.shape === 'circle';
  const shapeW = isCircle ? Math.min(availW, availH) : availW;
  const shapeH = isCircle ? shapeW : availH;
  const radius = isCircle ? shapeW / 2 : s.shape === 'roundedRect' ? s.cornerRadius : 0;
  const left = (width - shapeW) / 2;
  const top = (height - shapeH) / 2;
  const hasShape = s.shape !== 'none';
  const fill = Math.max(0, Math.min(1, data?.fill ?? 0));
  const topLeft = s.labelAlign === 'topLeft';
  const glyph = data?.glyph;
  const showLabel = s.showLabel && !(glyph && !topLeft);
  const lines = data?.lines?.slice(0, s.maxLines) ?? [];
  const dots = data?.dots ?? [];
  const ringOffset = s.ringGap + s.ringWidth;
  const image = data?.image === '' ? undefined : data?.image;
  const periods = data?.periods ?? [];
  const thin = s.periodHeight > 0;
  const bandHeight = thin ? s.periodHeight : shapeH;
  // A band reaches half a gap past the cell, so it meets the one of the next day.
  const reach = -gap / 2 - 0.5;
  const edge = thin ? s.inset : left;

  return (
    <>
      {periods.map((period, i) => {
        const position = period.position ?? 'single';
        const starts = position === 'start' || position === 'single';
        const ends = position === 'end' || position === 'single';
        return (
          <View
            key={i}
            pointerEvents="none"
            style={{
              position: 'absolute',
              start: starts ? edge : reach,
              end: ends ? edge : reach,
              top: thin ? height - s.inset - (i + 1) * bandHeight - i * 2 : top,
              height: bandHeight,
              backgroundColor: period.color,
              borderTopStartRadius: starts ? bandHeight / 2 : 0,
              borderBottomStartRadius: starts ? bandHeight / 2 : 0,
              borderTopEndRadius: ends ? bandHeight / 2 : 0,
              borderBottomEndRadius: ends ? bandHeight / 2 : 0,
            }}
          />
        );
      })}
      {s.ringWidth > 0 && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: left - ringOffset,
            top: top - ringOffset,
            width: shapeW + ringOffset * 2,
            height: shapeH + ringOffset * 2,
            borderRadius: radius + ringOffset,
            borderWidth: s.ringWidth,
            borderColor: s.ringColor,
          }}
        />
      )}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left,
          top,
          width: shapeW,
          height: shapeH,
          borderRadius: radius,
          overflow: 'hidden',
          backgroundColor: hasShape ? s.backgroundColor : 'transparent',
        }}>
        {image !== undefined && (
          <Image
            source={typeof image === 'number' ? image : { uri: image }}
            resizeMode="cover"
            style={StyleSheet.absoluteFill}
          />
        )}
        <FillLevel height={shapeH * fill} color={s.fillColor} />
        {hasShape && s.borderWidth > 0 && (
          <View
            style={[
              StyleSheet.absoluteFill,
              { borderRadius: radius, borderWidth: s.borderWidth, borderColor: s.borderColor },
            ]}
          />
        )}
        {data?.progress !== undefined && s.progressWidth > 0 && (
          <ProgressArc
            size={Math.min(shapeW, shapeH)}
            width={s.progressWidth}
            progress={Math.max(0, Math.min(1, data.progress))}
            color={s.progressColor}
            track={s.progressTrackColor}
          />
        )}
        <View style={topLeft ? styles.topLeft : styles.center}>
          {cell.caption !== '' && (
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={{
                color: s.captionColor,
                fontSize: s.captionFontSize,
                fontWeight: '500',
                fontFamily: s.fontFamily ?? undefined,
                marginBottom: 2,
              }}>
              {cell.caption}
            </Text>
          )}
          {showLabel && (
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={{
                color: s.textColor,
                fontSize: s.fontSize,
                fontWeight: s.fontWeight,
                fontFamily: s.fontFamily ?? undefined,
              }}>
              {cell.label}
            </Text>
          )}
          {glyph ? (
            <Text allowFontScaling={false} style={{ fontSize: s.glyphSize, color: s.textColor }}>
              {glyph}
            </Text>
          ) : null}
          {lines.map((line, i) => {
            const text = typeof line === 'string' ? line : line.text;
            const lineColor = typeof line === 'string' ? s.lineColor : (line.color ?? s.lineColor);
            return (
              <View key={i} style={styles.line}>
                {s.showLineBar && (
                  <View
                    style={{
                      width: 2,
                      height: s.lineFontSize,
                      backgroundColor: lineColor,
                      marginRight: 2,
                    }}
                  />
                )}
                <Text
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={{
                    flex: 1,
                    fontSize: s.lineFontSize,
                    color: s.lineColor,
                    fontWeight: s.lineFontWeight,
                    fontFamily: s.lineFontFamily ?? s.fontFamily ?? undefined,
                    textAlign: s.showLineBar || topLeft ? undefined : 'center',
                  }}>
                  {text}
                </Text>
              </View>
            );
          })}
        </View>
        {data?.badge ? (
          <View style={[styles.badge, { backgroundColor: s.badgeColor }]}>
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={{
                color: s.badgeTextColor,
                fontSize: s.badgeFontSize,
                fontWeight: '700',
                fontFamily: s.fontFamily ?? undefined,
              }}>
              {data.badge}
            </Text>
          </View>
        ) : null}
        {dots.length > 0 && (
          <View style={[styles.dots, { bottom: s.dotOffset }]}>
            {dots.map((c, i) => (
              <View
                key={i}
                style={{
                  width: s.dotSize,
                  height: s.dotSize,
                  borderRadius: s.dotSize / 2,
                  backgroundColor: c,
                  // A negative gap is not supported by flexbox; a margin is.
                  marginStart: i === 0 ? 0 : s.dotSpacing,
                }}
              />
            ))}
          </View>
        )}
      </View>
    </>
  );
}

/** The level fill of a day. A new height on the same day springs there, like the native grid. */
function FillLevel({ height, color }: { height: number; color: ColorValue }) {
  const animated = React.useContext(MotionContext);
  const [level] = React.useState(() => new Animated.Value(height));
  React.useEffect(() => {
    if (!animated) {
      level.setValue(height);
      return;
    }
    const spring = Animated.spring(level, {
      toValue: height,
      stiffness: 180,
      damping: 18,
      mass: 1,
      useNativeDriver: false,
    });
    spring.start();
    return () => spring.stop();
  }, [animated, height, level]);
  return <Animated.View style={[styles.fill, { height: level, backgroundColor: color }]} />;
}

interface ProgressArcProps {
  size: number;
  width: number;
  progress: number;
  color: ColorValue;
  track: ColorValue;
}

/**
 * An arc without a drawing surface: a ring with two of its four border sides colored is
 * half a circle; one such ring per half of the cell, turned as far as the progress goes.
 */
function ProgressArc({ size, width, progress, color, track }: ProgressArcProps) {
  const ring = { width: size, height: size, borderRadius: size / 2, borderWidth: width };
  const half = (side: 'right' | 'left') => {
    // Degrees, clockwise from the top, where the arc ends inside this half.
    const end = side === 'right' ? Math.min(progress, 0.5) * 360 : progress * 360;
    if (side === 'left' && progress <= 0.5) return null;
    return (
      <View
        style={[
          styles.half,
          { width: size / 2, height: size, left: side === 'right' ? size / 2 : 0 },
        ]}>
        <View
          style={[
            ring,
            styles.arc,
            {
              left: side === 'right' ? -size / 2 : 0,
              borderTopColor: color,
              borderRightColor: color,
              transform: [{ rotate: `${end - 135}deg` }],
            },
          ]}
        />
      </View>
    );
  };
  return (
    <View pointerEvents="none" style={[styles.progress, { width: size, height: size }]}>
      <View style={[ring, { borderColor: track }]} />
      {progress > 0 && half('right')}
      {half('left')}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  progress: { position: 'absolute', alignSelf: 'center', top: 0, bottom: 0, margin: 'auto' },
  half: { position: 'absolute', top: 0, overflow: 'hidden' },
  arc: { position: 'absolute', top: 0, borderColor: 'transparent' },
  row: { flexDirection: 'row' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topLeft: { flex: 1, paddingHorizontal: 6, paddingTop: 5, alignItems: 'flex-start' },
  line: { flexDirection: 'row', alignItems: 'center', marginTop: 2, alignSelf: 'stretch' },
  badge: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingVertical: 2,
  },
  dots: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
  },
});
