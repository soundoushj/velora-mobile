import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { colors, PAGE_PADDING } from '../../constants/theme';
import { CollectionBrowser } from '../../components/CollectionBrowser';
import { FadeIn } from '../../components/FadeIn';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Em, Text } from '../../components/Text';
import { useShop } from '../../context/ShopContext';
import { ProductImage } from '../../components/ProductImage';
import type { Gender } from '../../types';

const COPY: Record<Gender, { eyebrow: string; title: React.ReactNode; text: string }> = {
  Her: { eyebrow: 'Floral, soft & radiant', title: <>For <Em>Her</Em></>, text: 'Floral, fruity and gourmand fragrances: soft, radiant and unforgettable.' },
  Him: { eyebrow: 'Woody, fresh & bold', title: <>For <Em>Him</Em></>, text: 'Woody, fresh and spicy fragrances with quiet confidence.' },
  Unisex: { eyebrow: 'Made to be shared', title: <><Em>Unisex</Em></>, text: 'Scents without rules, made to be shared by everyone.' },
};
const isGender = (g: unknown): g is Gender => g === 'Her' || g === 'Him' || g === 'Unisex';

/** The For Her / For Him / Unisex collection screens (one route, three collections). */
export default function CollectionScreen() {
  const { gender } = useLocalSearchParams<{ gender: string }>();
  const { products } = useShop();
  if (!isGender(gender)) return <Redirect href="/explore" />;
  const copy = COPY[gender];
  const cover = products.filter((p) => p.gender === gender).find((p) => p.bestseller) ?? products.find((p) => p.gender === gender);

  const top = (
    <FadeIn style={styles.hero}>
      <View style={{ flex: 1, gap: 6 }}>
        <Text variant="label">{copy.eyebrow}</Text>
        <Text variant="h1" accessibilityRole="header">{copy.title}</Text>
        <Text variant="body">{copy.text}</Text>
      </View>
      {cover ? <ProductImage product={cover} style={styles.heroImg} padding={4} /> : null}
    </FadeIn>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.ivory }}>
      <ScreenHeader title={gender === 'Unisex' ? 'Unisex' : `For ${gender}`} />
      <CollectionBrowser lockedGender={gender} top={top} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', gap: 14, alignItems: 'center', marginHorizontal: PAGE_PADDING, padding: 18, backgroundColor: colors.blush, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(201,164,106,0.5)' },
  heroImg: { width: 96, height: 128, borderRadius: 8 },
});
