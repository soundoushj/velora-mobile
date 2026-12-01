import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { colors, PAGE_PADDING } from '../constants/theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export function useGoBack() {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
}

/** Top bar used by every stack screen: round back button, centred serif title, optional right action. */
export function ScreenHeader({ title, right, transparent, onBack, light }: { title?: string; right?: React.ReactNode; transparent?: boolean; onBack?: () => void; light?: boolean }) {
  const insets = useSafeAreaInsets();
  const goBack = useGoBack();
  return (
    <View style={[styles.bar, { paddingTop: insets.top + 6 }, transparent ? styles.transparent : styles.solid]}>
      <PressableScale onPress={onBack ?? goBack} accessibilityRole="button" accessibilityLabel="Go back" style={[styles.round, light && styles.roundLight]} scaleTo={0.9}>
        <ChevronLeft size={22} color={colors.burgundy} strokeWidth={1.8} />
      </PressableScale>
      <Text variant="h3" style={styles.title} numberOfLines={1} accessibilityRole="header">{title ?? ''}</Text>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

/** Same top spacing for tab screens that have their own title. */
export function TabHeader({ title, subtitle, right }: { title: React.ReactNode; subtitle?: string; right?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.tabHeader, { paddingTop: insets.top + 14 }]}>
      <View style={{ flex: 1 }}>
        {subtitle ? <Text variant="label">{subtitle}</Text> : null}
        <Text variant="h1" accessibilityRole="header" style={{ marginTop: 4 }}>{title}</Text>
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAGE_PADDING - 4, paddingBottom: 10, gap: 8 },
  solid: { backgroundColor: colors.ivory },
  transparent: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, backgroundColor: 'transparent' },
  round: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ivory, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  roundLight: { backgroundColor: 'rgba(255,250,247,0.92)' },
  title: { flex: 1, textAlign: 'center' },
  right: { minWidth: 42, alignItems: 'flex-end' },
  tabHeader: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: PAGE_PADDING, paddingBottom: 14 },
});
