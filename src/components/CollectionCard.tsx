import React, { useRef } from 'react';
import { Animated, StyleSheet, Text as RNText, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowUpRight } from 'lucide-react-native';
import { colors, fonts, shadow } from '../constants/theme';
import { plural } from '../utils/format';
import type { Gender, Product } from '../types';
import { PressableScale } from './PressableScale';
import { ProductImage } from './ProductImage';
import { Text } from './Text';

export const COLLECTION_CARD_WIDTH = 252;

interface Theme {
  background: readonly [string, string];
  eyebrow: string;
  title: string;
  muted: string;
  gold: string;
  ring: string;
}

// Three palettes that stay inside the Velora identity (ruby-noir / burgundy / blush / gold / ivory).
const THEMES: Record<Gender, Theme> = {
  Her: { background: ['#FCE8EB', '#F1C3CC'], eyebrow: colors.berry, title: colors.burgundy, muted: colors.roseGray, gold: colors.gold, ring: colors.burgundy },
  Him: { background: ['#5C1235', '#26091A'], eyebrow: colors.gold, title: colors.ivory, muted: 'rgba(255,250,247,0.72)', gold: colors.gold, ring: colors.gold },
  Unisex: { background: ['#F9F0E5', '#E6CFB3'], eyebrow: '#8A6A35', title: colors.burgundy, muted: '#6F5A4A', gold: '#B98F4E', ring: colors.burgundy },
};

const COPY: Record<Gender, { lead?: string; accent: string; tagline: string }> = {
  Her: { lead: 'For ', accent: 'Her', tagline: 'Soft & radiant' },
  Him: { lead: 'For ', accent: 'Him', tagline: 'Fresh & bold' },
  Unisex: { accent: 'Unisex', tagline: 'Made to be shared' },
};

const ARCH_W = 172;
const ARCH_H = 228;

/**
 * Home-screen collection card: a tall editorial card with the collection's signature bottle in an arched window,
 * framed by a fine gold line, with the title, a one-line mood and a call-to-action ring.
 */
export function CollectionCard({ gender, count, product, onPress }: { gender: Gender; count: number; product?: Product; onPress: () => void }) {
  const t = THEMES[gender];
  const copy = COPY[gender];
  const lift = useRef(new Animated.Value(0)).current;
  const press = (to: number) => Animated.spring(lift, { toValue: to, useNativeDriver: true, speed: 30, bounciness: 6 }).start();

  return (
    <PressableScale
      onPress={onPress}
      onPressIn={() => press(1)}
      onPressOut={() => press(0)}
      scaleTo={0.975}
      accessibilityRole="button"
      accessibilityLabel={`${copy.lead ?? ''}${copy.accent} collection${count ? `, ${plural(count, 'fragrance')}` : ''}`}
      style={styles.card}
    >
      <LinearGradient colors={t.background} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
      {/* fine gold frame */}
      <View pointerEvents="none" style={[styles.frame, { borderColor: t.gold }]} />

      {/* arched window with the bottle */}
      <View style={styles.archStage}>
        <View pointerEvents="none" style={[styles.archOutline, { borderColor: t.gold }]} />
        <View style={styles.arch}>
          {product ? (
            <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }] }]}>
              <ProductImage product={product} style={StyleSheet.absoluteFill} padding={16} />
            </Animated.View>
          ) : null}
        </View>
      </View>

      {/* text */}
      <View style={styles.body}>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={[styles.eyebrow, { color: t.eyebrow }]} numberOfLines={1}>{copy.tagline}</Text>
          <Text style={[styles.title, { color: t.title }]} numberOfLines={1}>
            {copy.lead ?? ''}<RNText style={styles.accent}>{copy.accent}</RNText>
          </Text>
          <Text style={[styles.count, { color: t.muted }]}>{count ? plural(count, 'fragrance') : 'Discover the collection'}</Text>
        </View>
        <View style={[styles.ring, { borderColor: t.ring }]}>
          <ArrowUpRight size={18} color={t.ring} strokeWidth={1.6} />
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { width: COLLECTION_CARD_WIDTH, height: 388, borderRadius: 28, overflow: 'hidden', ...shadow.lift },
  frame: { position: 'absolute', top: 8, left: 8, right: 8, bottom: 8, borderRadius: 21, borderWidth: StyleSheet.hairlineWidth, opacity: 0.55 },
  archStage: { alignItems: 'center', marginTop: 28, height: ARCH_H + 14 },
  archOutline: { position: 'absolute', top: -7, width: ARCH_W + 14, height: ARCH_H + 14, borderTopLeftRadius: (ARCH_W + 14) / 2, borderTopRightRadius: (ARCH_W + 14) / 2, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, borderWidth: 1, opacity: 0.6 },
  arch: { width: ARCH_W, height: ARCH_H, borderTopLeftRadius: ARCH_W / 2, borderTopRightRadius: ARCH_W / 2, borderBottomLeftRadius: 18, borderBottomRightRadius: 18, overflow: 'hidden', backgroundColor: colors.white },
  body: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 24, marginTop: 22 },
  eyebrow: { fontFamily: fonts.sansMedium, fontSize: 9.5, letterSpacing: 2.2, textTransform: 'uppercase' },
  title: { fontFamily: fonts.serif, fontSize: 31, lineHeight: 36, letterSpacing: -0.3 },
  accent: { fontFamily: fonts.serifItalic },
  count: { fontFamily: fonts.sans, fontSize: 12, letterSpacing: 0.3 },
  ring: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
