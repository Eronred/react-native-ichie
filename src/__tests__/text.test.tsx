import * as React from 'react';
import { Text } from 'react-native';
import { act, create } from 'react-test-renderer';

import { JsGrid } from '../JsGrid';
import { toNativePayload } from '../NativeGrid';
import { buildGridModel } from '../model';
import type { CellStyle } from '../types';

const DAY = '2026-07-17';

function model(day: CellStyle) {
  return buildGridModel({
    mode: 'week',
    month: '2026-07',
    date: DAY,
    firstDay: 1,
    showOutsideDays: true,
    fixedWeeks: false,
    selectionMode: 'none',
    selection: [],
    theme: { day },
    days: { [DAY]: { lines: ['Dentist'], caption: 'Fri', badge: 'New' } },
  });
}

describe('text styles in the native payload', () => {
  it('keeps the look of lines that set nothing', () => {
    const [style] = toNativePayload(model({})).styles;
    expect(style.lineFontWeight).toBe(600);
    expect(style.lineBarHidden).toBe(false);
    expect(style).not.toHaveProperty('lineFontFamily');
  });

  it('sends the font, weight and bar of the lines', () => {
    const day = {
      lineFontFamily: 'inter-medium',
      lineFontWeight: '500',
      showLineBar: false,
    } as const;
    expect(toNativePayload(model(day)).styles[0]).toMatchObject({
      lineFontFamily: 'inter-medium',
      lineFontWeight: 500,
      lineBarHidden: true,
    });
  });
});

describe('text styles in the React grid', () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

  function styleOf(text: string, day: CellStyle) {
    let root!: ReturnType<typeof create>;
    act(() => {
      root = create(
        <JsGrid
          model={model(day)}
          width={350}
          cellHeight={60}
          gap={0}
          onCellPress={() => {}}
          onCellLongPress={() => {}}
        />
      );
    });
    return root.root.findAllByType(Text).find((node) => node.props.children === text)?.props.style;
  }

  it('draws the caption, the lines and the badge in the font of the day', () => {
    for (const text of ['Fri', 'Dentist', 'New']) {
      expect(styleOf(text, { fontFamily: 'inter-bold' }).fontFamily).toBe('inter-bold');
    }
  });

  it('draws the lines in a font and weight of their own', () => {
    const day = {
      fontFamily: 'inter-bold',
      lineFontFamily: 'inter-regular',
      lineFontWeight: '400',
    } as const;
    expect(styleOf('Dentist', day)).toMatchObject({
      fontFamily: 'inter-regular',
      fontWeight: '400',
    });
    expect(styleOf('Fri', day).fontFamily).toBe('inter-bold');
  });

  it('centers lines without a bar under a centered number', () => {
    expect(styleOf('Dentist', { showLineBar: false }).textAlign).toBe('center');
    expect(
      styleOf('Dentist', { showLineBar: false, labelAlign: 'topLeft' }).textAlign
    ).toBeUndefined();
  });
});
