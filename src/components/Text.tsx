import React from 'react';
import { Text as RNText, type TextProps, type TextStyle, StyleSheet } from 'react-native';
import { colors, fonts } from '../constants/theme';

export type Variant = 'display' | 'h1' | 'h2' | 'h3' | 'label' | 'body' | 'bodyLg' | 'small' | 'script';

const base: Record<Variant, TextStyle> = {
  display: { fontFamily: fonts.serif, fontSize: 44, lineHeight: 46, color: colors.burgundy, letterSpacing: -0.5 },
  h1: { fontFamily: fonts.serif, fontSize: 34, lineHeight: 38, color: colors.burgundy, letterSpacing: -0.3 },
  h2: { fontFamily: fonts.serif, fontSize: 28, lineHeight: 32, color: colors.burgundy },
  h3: { fontFamily: fonts.serif, fontSize: 21, lineHeight: 24, color: colors.burgundy },
  label: { fontFamily: fonts.sansMedium, fontSize: 10.5, lineHeight: 14, letterSpacing: 2.4, textTransform: 'uppercase', color: colors.berry },
  body: { fontFamily: fonts.sans, fontSize: 14.5, lineHeight: 22, color: colors.roseGray },
  bodyLg: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 25, color: colors.roseGray },
  small: { fontFamily: fonts.sans, fontSize: 12.5, lineHeight: 18, color: colors.roseGray },
  script: { fontFamily: fonts.script, fontSize: 30, lineHeight: 38, color: colors.gold },
};

interface Props extends TextProps { variant?: Variant; color?: string; align?: TextStyle['textAlign'] }

/** Velora typography. Android cannot synthesise font weights for custom fonts, so weights are separate font families. */
export function Text({ variant = 'body', color, align, style, ...rest }: Props) {
  return <RNText {...rest} style={[base[variant], color ? { color } : null, align ? { textAlign: align } : null, style]} />;
}

/** Italic accent inside a heading: <Text variant="h1">Shop by <Em>Collection</Em></Text> */
export function Em({ children, color = colors.berry }: { children: React.ReactNode; color?: string }) {
  return <RNText style={[styles.em, { color }]}>{children}</RNText>;
}

const styles = StyleSheet.create({ em: { fontFamily: fonts.serifItalic } });
