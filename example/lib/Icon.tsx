import { SymbolView } from 'expo-symbols';
import type { SFSymbol } from 'expo-symbols';
import * as React from 'react';
import { Text } from 'react-native';

interface IconProps {
  /** SF Symbol, used on iOS. */
  name: SFSymbol;
  /** Character shown where SF Symbols do not exist. */
  fallback: string;
  size: number;
  color: string;
}

/** An SF Symbol on iOS, a plain character elsewhere. */
export function Icon({ name, fallback, size, color }: IconProps) {
  return (
    <SymbolView
      name={name}
      size={size}
      tintColor={color}
      fallback={<Text style={{ fontSize: size * 0.8, color }}>{fallback}</Text>}
    />
  );
}
