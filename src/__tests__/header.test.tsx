import * as React from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import { act, create } from 'react-test-renderer';

import { PageHeader } from '../CalendarHeader';
import type { CalendarProps } from '../types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function render(header: CalendarProps['header']) {
  let root!: ReturnType<typeof create>;
  act(() => {
    root = create(
      <PageHeader
        header={header}
        mode="month"
        anchor="2026-07-15"
        firstDay={1}
        locale="en-US"
        previous={() => {}}
        next={() => {}}
      />
    );
  });
  return root;
}

const arrows = (root: ReturnType<typeof create>) =>
  root.root.findAll((node) => typeof node.type === 'string' && node.props.accessibilityRole === 'button');

const texts = (root: ReturnType<typeof create>) =>
  root.root.findAllByType(Text).map((t) => t.props.children);

describe('header prop', () => {
  it('draws nothing when it is off', () => {
    expect(render(false).toJSON()).toBeNull();
    expect(render(undefined).toJSON()).toBeNull();
  });

  it('draws the title between two arrows by default', () => {
    const root = render(true);
    expect(texts(root)).toContain('July 2026');
    expect(arrows(root)).toHaveLength(2);
    expect(root.root.findAllByType(ActivityIndicator)).toHaveLength(0);
  });

  it('takes options for the built-in header', () => {
    const root = render({
      monthFormat: { month: 'short' },
      showArrows: false,
      loading: true,
    });
    expect(texts(root)).toContain('Jul');
    expect(arrows(root)).toHaveLength(0);
    expect(root.root.findAllByType(ActivityIndicator)).toHaveLength(1);
  });

  it('draws custom arrows', () => {
    const root = render({ renderArrow: (direction) => <Text>{direction}</Text> });
    expect(texts(root)).toEqual(expect.arrayContaining(['previous', 'next']));
  });

  it('lays `titleStyle` over the style of the title', () => {
    const root = render({ titleStyle: { fontFamily: 'inter-medium', fontWeight: '500' } });
    const title = root.root.findAllByType(Text).find((node) => node.props.children === 'July 2026');
    expect(StyleSheet.flatten(title?.props.style)).toMatchObject({
      fontFamily: 'inter-medium',
      fontWeight: '500',
      fontSize: 16,
    });
  });

  it('hands the page to a function', () => {
    const root = render((info) => <Text>{`${info.mode} ${info.month} ${info.title}`}</Text>);
    expect(texts(root)).toEqual(['month 2026-07 July 2026']);
  });
});
