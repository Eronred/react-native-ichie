import { Button, HStack, Host, Image, Label, Menu, Picker } from '@expo/ui/swift-ui';
import {
  accessibilityLabel,
  buttonStyle,
  frame,
  glassEffect,
  labelsHidden,
  padding,
  pickerStyle,
  tag,
} from '@expo/ui/swift-ui/modifiers';
import * as React from 'react';
import { StyleSheet, View } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

import type { CalendarDockProps } from './CalendarDock';

const BUTTON = 54;
const ICON = 21;
const INK = '#f5f5f7';
const glass = (shape: 'circle' | 'capsule') =>
  glassEffect({ glass: { variant: 'regular', interactive: true }, shape });

/**
 * Two pieces of glass over the calendar, drawn by SwiftUI: a round button that opens the
 * menu of views, and a capsule with the month and a new event.
 */
export function CalendarDock<K extends string>({
  views,
  view,
  onViewChange,
  onToday,
  onMonth,
  onCreate,
  bottomInset,
}: CalendarDockProps<K>) {
  // A menu that opens upwards lists its first item nearest the button.
  const fromButton = React.useMemo(() => [...views].reverse(), [views]);
  return (
    <View pointerEvents="box-none" style={[styles.dock, { bottom: bottomInset }]}>
      <Host matchContents colorScheme="dark">
        <Menu
          modifiers={[accessibilityLabel('Views')]}
          label={
            <Image
              systemName="line.3.horizontal"
              size={ICON}
              color={INK}
              modifiers={[frame({ width: BUTTON, height: BUTTON }), glass('circle')]}
            />
          }>
          <Picker
            selection={view}
            onSelectionChange={onViewChange}
            modifiers={[pickerStyle('inline'), labelsHidden()]}>
            {fromButton.map((v) => (
              <Label
                key={v.key}
                title={v.label}
                systemImage={v.icon as SFSymbol}
                modifiers={[tag(v.key)]}
              />
            ))}
          </Picker>
          <Button label="Today" systemImage="arrow.uturn.backward" onPress={onToday} />
        </Menu>
      </Host>
      <Host matchContents colorScheme="dark">
        <HStack spacing={0} modifiers={[padding({ horizontal: 6 }), glass('capsule')]}>
          <Button onPress={onMonth} modifiers={[buttonStyle('plain'), accessibilityLabel('Month')]}>
            <Image
              systemName="calendar"
              size={ICON}
              color={INK}
              modifiers={[frame({ width: BUTTON, height: BUTTON })]}
            />
          </Button>
          <Button
            onPress={onCreate}
            modifiers={[buttonStyle('plain'), accessibilityLabel('New event')]}>
            <Image
              systemName="square.and.pencil"
              size={ICON}
              color={INK}
              modifiers={[frame({ width: BUTTON, height: BUTTON })]}
            />
          </Button>
        </HStack>
      </Host>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: 'absolute',
    left: 22,
    right: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
