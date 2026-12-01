import React from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CircleAlert, ShoppingBag, Trash2, Truck } from 'lucide-react-native';
import { colors, PAGE_PADDING, radius } from '../../constants/theme';
import { FREE_DELIVERY_THRESHOLD } from '../../constants/config';
import { useShop } from '../../context/ShopContext';
import { amountForFreeDelivery, maxQtyFor } from '../../utils/pricing';
import { formatPrice, plural } from '../../utils/format';
import { Button } from '../../components/Button';
import { FadeIn } from '../../components/FadeIn';
import { PressableScale } from '../../components/PressableScale';
import { ProductImage } from '../../components/ProductImage';
import { QuantityStepper } from '../../components/QuantityStepper';
import { CatalogueError, EmptyState, Skeleton } from '../../components/States';
import { TabHeader } from '../../components/ScreenHeader';
import { Em, Text } from '../../components/Text';

export function FreeDeliveryBar({ subtotal }: { subtotal: number }) {
  const missing = amountForFreeDelivery(subtotal);
  const pct = Math.min(1, subtotal / FREE_DELIVERY_THRESHOLD);
  return (
    <View style={styles.free} accessibilityLabel={missing ? `Add ${formatPrice(missing)} more for free delivery` : 'Free delivery unlocked'}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Truck size={18} color={colors.berry} />
        <Text variant="small" style={{ flex: 1, color: colors.burgundy }}>
          {missing ? <>Add <Text variant="small" style={{ fontFamily: 'Inter_600SemiBold', color: colors.berry }}>{formatPrice(missing)}</Text> more for free delivery</> : 'You have unlocked free delivery'}
        </Text>
      </View>
      <View style={styles.track}><View style={[styles.fill, { width: `${pct * 100}%` }]} /></View>
    </View>
  );
}

export default function Bag() {
  const router = useRouter();
  
  const { bag, bagCount, bagTotals, setQty, removeFromBag, clearBag, hasUnavailable, status, errorMessage, reload, hydrated } = useShop();

  const confirmClear = () => Alert.alert('Empty your bag?', 'All items will be removed.', [
    { text: 'Keep them', style: 'cancel' },
    { text: 'Empty bag', style: 'destructive', onPress: clearBag },
  ]);

  if (!hydrated || (status === 'loading' && bag.length === 0)) {
    return <View style={styles.root}><TabHeader subtitle="Shopping" title={<>Your <Em>bag</Em></>} /><View style={{ padding: PAGE_PADDING, gap: 14 }}><Skeleton style={{ height: 120 }} /><Skeleton style={{ height: 120 }} /></View></View>;
  }
  if (status === 'error' && bag.length === 0) {
    return <View style={styles.root}><TabHeader subtitle="Shopping" title={<>Your <Em>bag</Em></>} /><CatalogueError message={errorMessage} onRetry={reload} /></View>;
  }
  if (bag.length === 0) {
    return (
      <View style={styles.root}>
        <TabHeader subtitle="Shopping" title={<>Your <Em>bag</Em></>} />
        <EmptyState icon={ShoppingBag} title="Your bag is empty" message="Discover a fragrance you love and it will wait for you here." actionLabel="Explore the collection" onAction={() => router.push('/explore')} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <TabHeader
        subtitle={plural(bagCount, 'item')}
        title={<>Your <Em>bag</Em></>}
        right={<PressableScale onPress={confirmClear} accessibilityRole="button" accessibilityLabel="Empty bag" style={{ padding: 10 }}><Text variant="label" style={{ color: colors.roseGray }}>Empty</Text></PressableScale>}
      />
      <ScrollView contentContainerStyle={{ paddingHorizontal: PAGE_PADDING, paddingBottom: 110, gap: 14 }} showsVerticalScrollIndicator={false}>
        <FreeDeliveryBar subtotal={bagTotals.subtotal} />

        {bag.map(({ product, qty, unavailable }, i) => (
          <FadeIn key={product.id} delay={i * 50} distance={8}>
            <View style={[styles.item, unavailable && { borderColor: colors.danger }]}>
              <PressableScale onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })} accessibilityRole="button" accessibilityLabel={`Open ${product.name}`}>
                <ProductImage product={product} style={styles.thumb} padding={4} />
              </PressableScale>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="label" style={{ fontSize: 9, color: colors.roseGray }} numberOfLines={1}>{product.brand}</Text>
                <Text variant="h3" numberOfLines={2}>{product.name}</Text>
                <Text variant="small">{formatPrice(product.price)} · {product.size}</Text>
                {unavailable ? (
                  <View style={styles.warn}><CircleAlert size={14} color={colors.danger} /><Text variant="small" style={{ color: colors.danger, flex: 1 }}>Sold out. Remove it to continue.</Text></View>
                ) : (
                  <View style={styles.itemBottom}>
                    <QuantityStepper value={qty} max={maxQtyFor(product.stock)} onChange={(n) => setQty(product.id, n)} label={`${product.name} quantity`} />
                    <Text style={styles.line}>{formatPrice(product.price * qty)}</Text>
                  </View>
                )}
              </View>
              <PressableScale onPress={() => removeFromBag(product.id)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remove ${product.name}`} style={styles.trash} scaleTo={0.85}>
                <Trash2 size={17} color={colors.roseGray} />
              </PressableScale>
            </View>
          </FadeIn>
        ))}

        <View style={styles.summary}>
          <Text variant="label">Order summary</Text>
          <Row label="Subtotal" value={formatPrice(bagTotals.subtotal)} />
          <Row label="Delivery" value={bagTotals.deliveryFee === 0 ? 'Free' : formatPrice(bagTotals.deliveryFee)} good={bagTotals.deliveryFee === 0} />
          <View style={styles.hr} />
          <Row label="Total" value={formatPrice(bagTotals.total)} big />
          <Text variant="small" style={{ marginTop: 4 }}>Payment in cash on delivery. Final prices and delivery are confirmed by Velora when you place the order.</Text>
        </View>
      </ScrollView>

      <View style={[styles.bar, { paddingBottom: 12 }]}>
        <Button
          title={hasUnavailable ? 'Remove sold-out items' : `Checkout · ${formatPrice(bagTotals.total)}`}
          disabled={hasUnavailable}
          onPress={() => router.push('/checkout')}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

function Row({ label, value, big, good }: { label: string; value: string; big?: boolean; good?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
      <Text variant={big ? 'h3' : 'body'}>{label}</Text>
      <Text variant={big ? 'h3' : 'body'} style={[{ color: big ? colors.rubyNoir : good ? colors.success : colors.burgundy, fontFamily: big ? 'CormorantGaramond_600SemiBold' : 'Inter_500Medium' }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.ivory },
  free: { backgroundColor: colors.mist, borderRadius: radius.md, padding: 14, gap: 10, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  track: { height: 4, borderRadius: 2, backgroundColor: colors.blush, overflow: 'hidden' },
  fill: { height: 4, backgroundColor: colors.gold },
  item: { flexDirection: 'row', gap: 12, padding: 12, backgroundColor: colors.white, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  thumb: { width: 88, height: 110, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.lineSoft },
  itemBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  line: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: colors.rubyNoir },
  trash: { position: 'absolute', top: 6, right: 6, padding: 6 },
  warn: { flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 8 },
  summary: { backgroundColor: colors.white, borderRadius: radius.md, padding: 18, gap: 10, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  hr: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginVertical: 2 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: PAGE_PADDING, paddingTop: 12, backgroundColor: 'rgba(255,250,247,0.96)', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, flexDirection: 'row' },
});
