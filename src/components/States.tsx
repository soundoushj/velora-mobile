import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, useWindowDimensions } from 'react-native';
import { CircleAlert, WifiOff, type LucideIcon } from 'lucide-react-native';
import { colors, PAGE_PADDING, radius } from '../constants/theme';
import { Button } from './Button';
import { FadeIn } from './FadeIn';
import { Text } from './Text';

/** A softly pulsing placeholder block. */
export function Skeleton({ style }: { style?: object }) {
  const v = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.timing(v, { toValue: 0.45, duration: 800, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [v]);
  return <Animated.View style={[{ backgroundColor: colors.blush, opacity: v, borderRadius: radius.md }, style]} />;
}

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  const { width } = useWindowDimensions();
  const w = (width - PAGE_PADDING * 2 - 14) / 2;
  return (
    <View style={styles.grid} accessibilityLabel="Loading fragrances" accessibilityRole="progressbar">
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={{ width: w, gap: 8 }}>
          <Skeleton style={{ width: w, height: w }} />
          <Skeleton style={{ width: w * 0.5, height: 10 }} />
          <Skeleton style={{ width: w * 0.85, height: 18 }} />
        </View>
      ))}
    </View>
  );
}

export function StateView({ icon: Icon, title, message, actionLabel, onAction, tone = 'neutral', secondaryLabel, onSecondary }: {
  icon: LucideIcon; title: string; message: string; actionLabel?: string; onAction?: () => void; tone?: 'neutral' | 'error';
  secondaryLabel?: string; onSecondary?: () => void;
}) {
  return (
    <FadeIn style={styles.state}>
      <View style={[styles.iconWrap, tone === 'error' && { backgroundColor: colors.dangerBg }]}>
        <Icon size={30} color={tone === 'error' ? colors.danger : colors.berry} strokeWidth={1.4} />
      </View>
      <Text variant="h2" align="center" accessibilityRole="header">{title}</Text>
      <Text variant="body" align="center" style={{ maxWidth: 320 }}>{message}</Text>
      {actionLabel && onAction ? <Button title={actionLabel} onPress={onAction} style={{ marginTop: 10, minWidth: 220 }} /> : null}
      {secondaryLabel && onSecondary ? <Button title={secondaryLabel} kind="ghost" onPress={onSecondary} /> : null}
    </FadeIn>
  );
}

export const EmptyState = StateView;

/** Shown when the catalogue cannot be loaded and no saved copy exists. */
export function CatalogueError({ message, onRetry }: { message: string; onRetry: () => void }) {
  const offline = /reach|connection/i.test(message);
  return (
    <StateView
      icon={offline ? WifiOff : CircleAlert}
      tone="error"
      title={offline ? 'No connection' : 'Something went wrong'}
      message={`${message}\n\nMake sure the Velora backend is running and the app's API address is correct.`}
      actionLabel="Try again"
      onAction={onRetry}
    />
  );
}

/** Thin banner shown when the saved copy of the catalogue is displayed because the server cannot be reached. */
export function OfflineBanner({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={styles.banner} accessibilityRole="alert">
      <WifiOff size={14} color={colors.burgundy} />
      <Text variant="small" style={{ flex: 1, color: colors.burgundy }}>Showing your saved collection. Prices and stock may be out of date.</Text>
      <Text variant="small" onPress={onRetry} style={{ color: colors.berry, fontFamily: 'Inter_600SemiBold' }} accessibilityRole="button">Refresh</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, paddingHorizontal: PAGE_PADDING },
  state: { alignItems: 'center', gap: 12, paddingHorizontal: 32, paddingVertical: 48 },
  iconWrap: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.blush, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.blush, paddingHorizontal: PAGE_PADDING, paddingVertical: 10 },
});
