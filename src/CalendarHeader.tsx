import * as React from 'react';
import { ActivityIndicator, I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';

import { DateString, monthOf } from './core/date';
import { localeLabel } from './core/locale';
import { pageTitle } from './paging';
import { useCalendarAppearance } from './theme';
import type { CalendarHeaderInfo, CalendarHeaderOptions, CalendarProps } from './types';

export interface CalendarHeaderProps {
  title: string;
  onPrevious: () => void;
  onNext: () => void;
  /** Previous and next arrows. Default true. */
  showArrows?: boolean;
  renderArrow?: CalendarHeaderOptions['renderArrow'];
  /** Laid over the title's own style, for its font, size or color. */
  titleStyle?: CalendarHeaderOptions['titleStyle'];
  /** Shows an activity indicator next to the title. */
  loading?: boolean;
  /** For the arrows' accessibility labels. */
  locale?: string;
}

/** The default header: title between a previous and a next arrow. */
export function CalendarHeader({
  title,
  onPrevious,
  onNext,
  showArrows = true,
  renderArrow,
  titleStyle,
  loading,
  locale,
}: CalendarHeaderProps) {
  const { palette } = useCalendarAppearance();
  const arrow = (direction: 'previous' | 'next') => {
    if (!showArrows) return <View style={styles.arrow} />;
    // The row mirrors in RTL by itself; the glyph has to be flipped by hand.
    const pointsLeft = (direction === 'previous') !== I18nManager.isRTL;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={localeLabel(direction, locale)}
        hitSlop={12}
        style={styles.arrow}
        onPress={direction === 'previous' ? onPrevious : onNext}>
        {renderArrow ? (
          renderArrow(direction)
        ) : (
          <Text style={[styles.arrowText, { color: palette.text }]}>{pointsLeft ? '‹' : '›'}</Text>
        )}
      </Pressable>
    );
  };
  return (
    <View style={styles.header}>
      {arrow('previous')}
      <View style={styles.center}>
        <Text
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
          numberOfLines={1}
          style={[styles.title, { color: palette.text }, titleStyle]}>
          {title}
        </Text>
        {loading && (
          <ActivityIndicator size="small" color={palette.textMuted} style={styles.spinner} />
        )}
      </View>
      {arrow('next')}
    </View>
  );
}

type PageHeaderProps = Pick<CalendarProps, 'header' | 'locale'> & {
  mode: 'month' | 'week';
  anchor: DateString;
  firstDay: number;
  previous: () => void;
  next: () => void;
};

/** What the `header` prop asks for: nothing, the default header, or the caller's own. */
export function PageHeader({
  header,
  mode,
  anchor,
  firstDay,
  locale,
  previous,
  next,
}: PageHeaderProps) {
  if (!header) return null;
  const { monthFormat, ...options }: CalendarHeaderOptions = typeof header === 'object' ? header : {};
  const title = pageTitle(mode, anchor, firstDay, locale, monthFormat);
  if (typeof header === 'function') {
    const info: CalendarHeaderInfo = {
      mode,
      month: monthOf(anchor),
      date: anchor,
      title,
      previous,
      next,
    };
    return <>{header(info)}</>;
  }
  return (
    <CalendarHeader title={title} onPrevious={previous} onNext={next} locale={locale} {...options} />
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  center: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  title: { flexShrink: 1, textAlign: 'center', fontSize: 16, fontWeight: '700' },
  spinner: { marginStart: 8 },
  arrow: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 24, lineHeight: 26 },
});
