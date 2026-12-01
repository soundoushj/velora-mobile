import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { colors, radius, shadow } from '../constants/theme';
import { useShop } from '../context/ShopContext';
import { formatPrice } from '../utils/format';
import type { Product } from '../types';
import { FavoriteButton } from './FavoriteButton';
import { PressableScale } from './PressableScale';
import { ProductImage } from './ProductImage';
import { Text } from './Text';

export function ProductCard({ product, width }: { product: Product; width: number }) {
  const router = useRouter();
  const { addToBag } = useShop();
  const soldOut = product.stock <= 0;
  return (
    <PressableScale
      onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${product.name} by ${product.brand}, ${formatPrice(product.price)}${soldOut ? ', sold out' : ''}`}
      style={[styles.card, { width }]}
    >
      <View>
        <ProductImage product={product} style={{ width: '100%', aspectRatio: 1 }} />
        {product.bestseller && !soldOut ? <View style={styles.badge}><Text style={styles.badgeText}>Bestseller</Text></View> : null}
        {soldOut ? <View style={[styles.badge, { backgroundColor: colors.burgundy }]}><Text style={styles.badgeText}>Sold out</Text></View> : null}
        <View style={styles.heart}><FavoriteButton id={product.id} size={34} /></View>
      </View>
      <View style={styles.body}>
        <Text variant="label" style={styles.brand} numberOfLines={1}>{product.brand}</Text>
        <Text variant="h3" numberOfLines={2} style={styles.name}>{product.name}</Text>
        <Text variant="small" numberOfLines={1}>{product.familyLabel} · {product.gender === 'Unisex' ? 'Unisex' : `For ${product.gender}`}</Text>
        <View style={styles.footer}>
          <Text style={styles.price}>{formatPrice(product.price)}</Text>
          {!soldOut ? (
            <PressableScale
              onPress={() => addToBag(product.id)}
              scaleTo={0.85}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Add ${product.name} to bag`}
              style={styles.add}
            >
              <Plus size={16} color={colors.ivory} strokeWidth={2} />
            </PressableScale>
          ) : null}
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.md, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, ...shadow.card },
  heart: { position: 'absolute', top: 8, right: 8 },
  badge: { position: 'absolute', top: 10, left: 10, backgroundColor: colors.gold, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.sm },
  badgeText: { fontFamily: 'Inter_600SemiBold', fontSize: 8.5, letterSpacing: 1.4, textTransform: 'uppercase', color: colors.burgundy },
  body: { padding: 12, gap: 2, backgroundColor: colors.ivory, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineSoft },
  brand: { fontSize: 9, letterSpacing: 1.8, color: colors.roseGray },
  name: { minHeight: 48, marginTop: 2 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  price: { fontFamily: 'Inter_600SemiBold', fontSize: 13.5, color: colors.rubyNoir },
  add: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.rubyNoir, alignItems: 'center', justifyContent: 'center' },
});
