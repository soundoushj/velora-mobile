import React from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts, radius } from '../constants/theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

type Kind = 'primary' | 'outline' | 'light' | 'ghost';

interface Props {
  title: string;
  onPress?: () => void;
  kind?: Kind;
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const palette: Record<Kind, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.rubyNoir, fg: colors.ivory, border: colors.rubyNoir },
  outline: { bg: 'transparent', fg: colors.burgundy, border: colors.burgundy },
  light: { bg: colors.ivory, fg: colors.burgundy, border: colors.ivory },
  ghost: { bg: 'transparent', fg: colors.berry, border: 'transparent' },
};

/** Square, uppercase, wide-tracked button, like the website's .btn. */
export function Button({ title, onPress, kind = 'primary', icon, loading, disabled, style, accessibilityLabel }: Props) {
  const c = palette[kind];
  const off = disabled || loading;
  return (
    <PressableScale
      onPress={off ? undefined : onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      style={[styles.btn, { backgroundColor: c.bg, borderColor: c.border, opacity: off && !loading ? 0.45 : 1 }, style]}
    >
      {loading ? <ActivityIndicator color={c.fg} /> : (
        <View style={styles.row}>
          {icon}
          <Text style={[styles.text, { color: c.fg }]}>{title}</Text>
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  btn: { minHeight: 52, paddingHorizontal: 22, borderWidth: 1, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  text: { fontFamily: fonts.sansMedium, fontSize: 11.5, letterSpacing: 2.6, textTransform: 'uppercase' },
});
