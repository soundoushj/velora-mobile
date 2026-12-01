import React from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, PAGE_PADDING, radius } from '../constants/theme';
import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD } from '../constants/config';
import { formatPrice } from '../utils/format';
import { Button } from '../components/Button';
import { Collapsible } from '../components/Collapsible';
import { FadeIn } from '../components/FadeIn';
import { ScreenHeader } from '../components/ScreenHeader';
import { Em, Text } from '../components/Text';
import { Wordmark } from '../components/Wordmark';

const STORY = require('../../assets/brand/story.jpg');
const MONOGRAM = require('../../assets/brand/monogram-card.jpg');

const CRAFT: [string, string, string][] = [
  ['01', 'Choosing the notes', 'We begin with a feeling, a memory or a moment, then explore the notes that can bring it to life.'],
  ['02', 'Composing the accord', 'Top, heart and base notes are balanced to create a fragrance that unfolds naturally from its first impression to its lasting trail.'],
  ['03', 'Letting it rest', 'Each composition is refined with care until its character feels harmonious, expressive and complete.'],
];
const VALUES: [string, string][] = [
  ['Authenticity', 'Every fragrance begins with an honest idea. We describe each scent with clarity and care.'],
  ['Individuality', 'A fragrance evolves with the person wearing it. We celebrate personal expression rather than prescribe it.'],
  ['Timeless elegance', 'We prefer balance to excess. A beautiful scent should feel as meaningful years from now as it does today.'],
];

export default function OurStory() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return (
    <View style={{ flex: 1, backgroundColor: colors.ivory }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}>
        <View style={{ height: Math.min(width * 1.2, 520) }}>
          <Image source={STORY} style={StyleSheet.absoluteFill} contentFit="cover" />
          <LinearGradient colors={['rgba(55,7,25,0.1)', 'rgba(55,7,25,0.88)']} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
          <FadeIn style={styles.heroText}>
            <Text variant="label" color={colors.gold}>Our story</Text>
            <Text variant="display" color={colors.ivory} accessibilityRole="header">Every scent tells a <Em color={colors.blush}>story.</Em></Text>
          </FadeIn>
        </View>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0 }}><ScreenHeader transparent light /></View>

        <View style={styles.block}>
          <Text variant="bodyLg">VELORA began with a simple idea: perfume should feel personal, not performative. We imagine a house where each fragrance is composed with intention, described honestly and worn with ease, by anyone, in any moment.</Text>
        </View>

        <View style={[styles.philo]}>
          <Image source={MONOGRAM} style={styles.monogram} contentFit="contain" accessibilityLabel="Velora: according to my calculations, I need more perfumes" />
          <View style={{ gap: 8 }}>
            <Text variant="label">Our philosophy</Text>
            <Text variant="h1">Our <Em>philosophy</Em></Text>
            <Text variant="body">We believe a fragrance is a quiet form of expression. It is the first impression that lingers and the memory that remains. We keep our collection considered and intentional, so each scent has room to be discovered.</Text>
          </View>
        </View>

        <View style={styles.block}>
          <Text variant="label">The craft</Text>
          <Text variant="h2" style={{ marginBottom: 8 }}>How a fragrance <Em>comes to life</Em></Text>
          {CRAFT.map(([n, t, d]) => (
            <View key={n} style={styles.craft}>
              <Text style={styles.num}>{n}</Text>
              <View style={{ flex: 1, gap: 4 }}><Text variant="h3">{t}</Text><Text variant="body">{d}</Text></View>
            </View>
          ))}
        </View>

        <View style={styles.dark}>
          <Text variant="label" color={colors.gold}>What we value</Text>
          <Text variant="h1" color={colors.ivory}>What we <Em color={colors.blush}>value</Em></Text>
          {VALUES.map(([t, d]) => (
            <View key={t} style={styles.value}>
              <Text variant="h3" color={colors.ivory}>{t}</Text>
              <Text variant="body" color="rgba(255,250,247,0.78)">{d}</Text>
            </View>
          ))}
        </View>

        <View style={styles.block}>
          <Text variant="label">Customer service</Text>
          <Text variant="h2" style={{ marginBottom: 4 }}>Good to know</Text>
          <Collapsible title="Delivery">
            <Text variant="body">Orders of {formatPrice(FREE_DELIVERY_THRESHOLD)} or more are delivered free of charge. Orders below that are charged a flat {formatPrice(DELIVERY_FEE)} delivery fee.</Text>
            <Text variant="body">Estimated delivery time: 2 to 5 working days. You pay in cash when your order arrives.</Text>
          </Collapsible>
          <Collapsible title="Returns">
            <Text variant="body">Unopened fragrances may be returned within 14 days of delivery. Opened or used fragrances cannot be returned for hygiene reasons.</Text>
          </Collapsible>
          <Collapsible title="Tracking an order">
            <Text variant="body">Use the order number from your confirmation together with the phone number you gave at checkout. You can do this from the Home screen at any time.</Text>
          </Collapsible>
          <Collapsible title="Is this a real shop?">
            <Text variant="body">No. VELORA is a fictional concept brand created for a university project. Product listings, prices and availability are sample content, and no orders are fulfilled. The checkout never collects payment details.</Text>
          </Collapsible>
        </View>

        <View style={styles.cta}>
          <Wordmark size={24} spacing={0.24} />
          <Text variant="h2" align="center">Find the scent that <Em>feels like you.</Em></Text>
          <Button title="Explore the collection" onPress={() => router.replace('/explore')} style={{ alignSelf: 'stretch' }} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  heroText: { position: 'absolute', left: PAGE_PADDING, right: PAGE_PADDING, bottom: 28, gap: 8 },
  block: { paddingHorizontal: PAGE_PADDING, paddingTop: 36, gap: 8 },
  philo: { marginTop: 36, marginHorizontal: PAGE_PADDING, padding: 18, gap: 18, backgroundColor: colors.blush, borderRadius: 14 },
  monogram: { width: '100%', aspectRatio: 0.8, borderRadius: radius.md },
  craft: { flexDirection: 'row', gap: 16, paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  num: { fontFamily: fonts.serif, fontSize: 34, lineHeight: 36, color: colors.gold, width: 52 },
  dark: { marginTop: 40, backgroundColor: colors.burgundy, padding: PAGE_PADDING + 6, paddingVertical: 36, gap: 10 },
  value: { gap: 4, paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,250,247,0.2)' },
  cta: { alignItems: 'center', gap: 16, paddingHorizontal: PAGE_PADDING, paddingTop: 44 },
});
