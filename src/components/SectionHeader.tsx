import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { colors, PAGE_PADDING } from '../constants/theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export function SectionHeader({ eyebrow, title, actionLabel, onAction }: { eyebrow?: string; title: React.ReactNode; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        {eyebrow ? <Text variant="label">{eyebrow}</Text> : null}
        <Text variant="h2" accessibilityRole="header" style={{ marginTop: 4 }}>{title}</Text>
      </View>
      {actionLabel && onAction ? (
        <PressableScale onPress={onAction} accessibilityRole="link" accessibilityLabel={actionLabel} style={styles.action}>
          <Text variant="label" style={{ color: colors.burgundy }}>{actionLabel}</Text>
          <ArrowRight size={14} color={colors.burgundy} />
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: PAGE_PADDING, marginBottom: 16, gap: 12 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingBottom: 6 },
});
