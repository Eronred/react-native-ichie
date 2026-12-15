import * as React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';

import { Calendar } from './Calendar';
import { DateString, monthOf } from './core/date';
import { formatDate } from './core/locale';
import { rangeSelection, selectionRange } from './core/selection';
import type { DateRange, Selection } from './core/selection';
import { useRequestedState } from './state';
import { useCalendarAppearance } from './theme';
import type { CalendarProps } from './types';

interface DatePickerCommonProps {
  /** Called when Cancel is pressed. The picker goes back to `value` by itself. */
  onCancel?: () => void;
  /** Days before this date cannot be picked. */
  minDate?: DateString;
  /** Days after this date cannot be picked. */
  maxDate?: DateString;
  /** BCP 47 locale of the calendar and the summary. Default: device locale. */
  locale?: string;
  /** Text of the button that confirms. Default 'Done'. */
  confirmLabel?: string;
  /** Text of the button that cancels. Default 'Cancel'. */
  cancelLabel?: string;
  /** Text of a button that empties the choice. Without it there is no such button. */
  clearLabel?: string;
  /** Anything else for the calendar: theme, firstDay, today, disabledWeekdays, days, … */
  calendarProps?: Omit<
    CalendarProps,
    | 'mode'
    | 'locale'
    | 'minDate'
    | 'maxDate'
    | 'selectionMode'
    | 'selection'
    | 'defaultSelection'
    | 'onSelectionChange'
  >;
  /** Style of the view around the calendar and the footer. */
  style?: StyleProp<ViewStyle>;
}

interface SingleDatePickerProps extends DatePickerCommonProps {
  /** 'single' picks one day, 'range' a first and a last day. Default 'single'. */
  mode?: 'single';
  /** The date the picker opens with. */
  value?: DateString | null;
  /** Done was pressed. `null` when no day is picked. */
  onConfirm: (value: DateString | null) => void;
}

interface RangeDatePickerProps extends DatePickerCommonProps {
  /** 'single' picks one day, 'range' a first and a last day. Default 'single'. */
  mode: 'range';
  /** The range the picker opens with. */
  value?: DateRange | null;
  /** Done was pressed. `null` when no day is picked. */
  onConfirm: (value: DateRange | null) => void;
}

export type DatePickerProps = SingleDatePickerProps | RangeDatePickerProps;

const SUMMARY_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
};

/** The choice in words: a date, or the two ends of a range with a dash between them. */
function summaryOf(selection: Selection, locale: string | undefined): string {
  const [start, end] = selection.map((date) => formatDate(date, locale, SUMMARY_FORMAT));
  if (start === undefined) return '';
  if (selection.length === 1 || selection[0] === selection[1]) return start;
  return `${start} – ${end}`;
}

interface ActionProps {
  label: string;
  onPress: () => void;
  color: ColorValue;
  /** Filled with this color: the action the footer leads to. */
  backgroundColor?: ColorValue;
  disabled?: boolean;
}

function Action({ label, onPress, color, backgroundColor, disabled = false }: ActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={6}
      style={[styles.action, { backgroundColor }, disabled && styles.disabled]}
      onPress={onPress}>
      <Text numberOfLines={1} style={[styles.actionText, { color }]}>
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * A calendar to pick a day or a range of days, with a summary of the choice and Cancel
 * and Done under it. The choice is a draft until Done: nothing is reported before.
 */
export function DatePicker(props: DatePickerProps) {
  const {
    value,
    onCancel,
    minDate,
    maxDate,
    locale,
    confirmLabel = 'Done',
    cancelLabel = 'Cancel',
    clearLabel,
    calendarProps,
    style,
  } = props;
  const mode = props.mode ?? 'single';
  const { palette } = useCalendarAppearance();

  const start = typeof value === 'string' ? value : value?.start;
  const end = typeof value === 'string' ? undefined : value?.end;
  const confirmed = React.useMemo<Selection>(
    () => (start === undefined ? [] : end === undefined ? [start] : rangeSelection({ start, end })),
    [start, end]
  );
  // The draft starts from the value and starts over whenever the value changes.
  const [draft, setDraft] = useRequestedState(confirmed);
  // A range needs both ends; no day at all is a choice too.
  const complete = mode === 'single' || draft.length !== 1;

  const cancel = () => {
    setDraft(confirmed);
    onCancel?.();
  };
  const confirm = () => {
    if (props.mode === 'range') {
      props.onConfirm(draft.length === 2 ? selectionRange(draft) : null);
    } else {
      props.onConfirm(draft[0] ?? null);
    }
  };

  return (
    <View style={style}>
      <Calendar
        header
        swipeable
        // Opens on the month of the value; swipes and arrows move it from there.
        month={start === undefined ? undefined : monthOf(start)}
        {...calendarProps}
        locale={locale}
        minDate={minDate}
        maxDate={maxDate}
        selectionMode={mode}
        selection={draft}
        onSelectionChange={setDraft}
      />
      <Text
        accessibilityLiveRegion="polite"
        numberOfLines={1}
        style={[styles.summary, { color: palette.text }]}>
        {summaryOf(draft, locale)}
      </Text>
      <View style={styles.actions}>
        {clearLabel !== undefined && (
          <Action
            label={clearLabel}
            color={palette.textMuted}
            disabled={draft.length === 0}
            onPress={() => setDraft([])}
          />
        )}
        <View style={styles.spacer} />
        <Action label={cancelLabel} color={palette.text} onPress={cancel} />
        <Action
          label={confirmLabel}
          color={palette.onAccent}
          backgroundColor={palette.accent}
          disabled={!complete}
          onPress={confirm}
        />
      </View>
    </View>
  );
}

export type DatePickerModalProps = DatePickerProps & {
  /** Whether the picker is on screen. */
  visible: boolean;
  /**
   * The system asks to close the picker: the Android back button, the escape gesture of
   * a screen reader. Default: `onCancel`.
   */
  onRequestClose?: () => void;
  /**
   * 'sheet' slides up from the bottom edge, 'dialog' fades in as a card in the middle.
   * Default 'sheet'.
   */
  presentation?: 'sheet' | 'dialog';
  /**
   * Space under the buttons of a sheet, to keep them clear of the home indicator or the
   * navigation bar. Pass the bottom safe-area inset plus the padding you want; the
   * library does not read the safe area itself. Default 16.
   */
  bottomInset?: number;
  /** Style of the card behind the picker. Its background is the palette's `surface`. */
  cardStyle?: StyleProp<ViewStyle>;
};

/**
 * `DatePicker` over the screen, in a modal. Pressing the dimmed area around it cancels.
 * Close it yourself: set `visible` to false in `onConfirm` and `onCancel`.
 */
export function DatePickerModal({
  visible,
  onRequestClose,
  presentation = 'sheet',
  bottomInset = 16,
  cardStyle,
  ...picker
}: DatePickerModalProps) {
  const { palette } = useCalendarAppearance();
  const { onCancel, cancelLabel = 'Cancel' } = picker;
  const sheet = presentation === 'sheet';
  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={sheet ? 'slide' : 'fade'}
      onRequestClose={onRequestClose ?? onCancel}>
      <View style={[styles.backdrop, sheet ? styles.sheetLayout : styles.dialogLayout]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={cancelLabel}
          style={StyleSheet.absoluteFill}
          onPress={onCancel}
        />
        <View
          accessibilityViewIsModal
          onAccessibilityEscape={onRequestClose ?? onCancel}
          style={[
            styles.card,
            { backgroundColor: palette.surface },
            sheet ? [styles.sheet, { paddingBottom: bottomInset }] : styles.dialog,
            cardStyle,
          ]}>
          <DatePicker {...picker} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  summary: { marginTop: 12, fontSize: 15, fontWeight: '600', textAlign: 'center' },
  actions: { flexDirection: 'row', alignItems: 'center', columnGap: 8, marginTop: 12 },
  spacer: { flex: 1 },
  action: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: { fontSize: 15, fontWeight: '600' },
  disabled: { opacity: 0.4 },
  // The one color that is not from the palette: a scrim dims light and dark screens alike.
  backdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.4)' },
  sheetLayout: { justifyContent: 'flex-end' },
  dialogLayout: { justifyContent: 'center', padding: 24 },
  card: { padding: 16 },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  dialog: { width: '100%', maxWidth: 420, alignSelf: 'center', borderRadius: 20 },
});
