import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { colors, fonts } from '../constants/theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export function QuantityStepper({ value, onChange, min = 1, max, label = 'Quantity' }: {
  value: number; onChange: (n: number) => void; min?: number; max: number; label?: string;
}) {
  const canDec = value > min;
  const canInc = value < max;
  return (
    <View style={styles.wrap} accessibilityRole="adjustable" accessibilityLabel={`${label}: ${value}`}>
      <PressableScale onPress={() => canDec && onChange(value - 1)} disabled={!canDec} accessibilityRole="button" accessibilityLabel={`Decrease ${label.toLowerCase()}`} style={[styles.btn, !canDec && styles.off]}>
        <Minus size={15} color={colors.burgundy} />
      </PressableScale>
      <Text style={styles.value} accessibilityElementsHidden>{value}</Text>
      <PressableScale onPress={() => canInc && onChange(value + 1)} disabled={!canInc} accessibilityRole="button" accessibilityLabel={`Increase ${label.toLowerCase()}`} style={[styles.btn, !canInc && styles.off]}>
        <Plus size={15} color={colors.burgundy} />
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 2, backgroundColor: colors.white },
  btn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.3 },
  value: { minWidth: 30, textAlign: 'center', fontFamily: fonts.sansMedium, fontSize: 14, color: colors.burgundy },
});
