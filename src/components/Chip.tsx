import React from 'react';
import { StyleSheet } from 'react-native';
import { colors, fonts, radius } from '../constants/theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export function Chip({ label, active, onPress, count }: { label: string; active?: boolean; onPress: () => void; count?: number }) {
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.94}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      accessibilityLabel={`${label}${active ? ', selected' : ''}`}
      style={[styles.chip, active && styles.active]}
    >
      <Text style={[styles.text, active && { color: colors.ivory }]}>{label}{count !== undefined ? `  ${count}` : ''}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 16, height: 38, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, justifyContent: 'center' },
  active: { backgroundColor: colors.rubyNoir, borderColor: colors.rubyNoir },
  text: { fontFamily: fonts.sansMedium, fontSize: 12, letterSpacing: 0.4, color: colors.burgundy },
});
