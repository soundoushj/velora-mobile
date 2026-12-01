import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, CircleAlert, PackageX, ShoppingBag } from 'lucide-react-native';
import { colors, fonts, PAGE_PADDING, radius, shadow } from '../../constants/theme';
import { LOW_STOCK_THRESHOLD } from '../../constants/config';
import { useShop } from '../../context/ShopContext';
import { ApiError, fetchProduct } from '../../services/api';
import { maxQtyFor } from '../../utils/pricing';
import { formatPrice } from '../../utils/format';
import type { Product } from '../../types';
import { Button } from '../../components/Button';
import { FadeIn } from '../../components/FadeIn';
import { FavoriteButton } from '../../components/FavoriteButton';
import { PressableScale } from '../../components/PressableScale';
import { ProductCard } from '../../components/ProductCard';
import { ProductImage } from '../../components/ProductImage';
import { QuantityStepper } from '../../components/QuantityStepper';
import { SectionHeader } from '../../components/SectionHeader';
import { ScreenHeader, useGoBack } from '../../components/ScreenHeader';
import { Skeleton, StateView } from '../../components/States';
import { Text } from '../../components/Text';

/** Looks the product up in the loaded catalogue; if it is not there (deep link, new product) asks the API directly. */
function useProduct(id: string | undefined) {
  const { getProduct, status } = useShop();
  const known = id ? getProduct(id) : undefined;
  const [fetched, setFetched] = useState<Product | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'missing' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!id || known || status === 'loading') return;
    const c = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- starting a request when the screen opens is what this effect is for
    setState('loading');
    fetchProduct(id, c.signal)
      .then((p) => { setFetched(p); setState('idle'); })
      .catch((e) => {
        if (c.signal.aborted) return;
        if (e instanceof ApiError && e.status === 404) setState('missing');
        else { setMessage(e instanceof Error ? e.message : 'Something went wrong.'); setState('error'); }
      });
    return () => c.abort();
  }, [id, known, status, attempt]);

  return { product: known ?? fetched, loading: status === 'loading' || state === 'loading', state, message, retry: () => setAttempt((a) => a + 1) };
}

export default function ProductDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { products, bag, addToBag } = useShop();
  const { product, loading, state, message, retry } = useProduct(id);
  const [qty, setQty] = useState(1);

  const inBag = product ? bag.find((l) => l.product.id === product.id)?.qty ?? 0 : 0;
  const cap = product ? maxQtyFor(product.stock) : 0;
  const room = Math.max(0, cap - inBag); // how many more may still be added
  const safeQty = Math.max(1, Math.min(qty, room || 1)); // derived, so no effect is needed to keep it in range

  const related = useMemo(() => product
    ? products.filter((p) => p.id !== product.id && (p.family === product.family || p.gender === product.gender)).sort((a, b) => Number(b.family === product.family) - Number(a.family === product.family)).slice(0, 6)
    : [], [products, product]);

  if (!product) {
    return (
      <View style={styles.root}>
        <ScreenHeader />
        {loading ? <View style={{ padding: PAGE_PADDING, gap: 14 }}><Skeleton style={{ height: width - 40 }} /><Skeleton style={{ height: 24, width: '60%' }} /><Skeleton style={{ height: 80 }} /></View>
          : state === 'missing' ? <StateView icon={PackageX} title="Fragrance not found" message="This perfume is no longer in our collection." actionLabel="Browse the collection" onAction={() => router.replace('/explore')} />
          : <StateView icon={CircleAlert} tone="error" title="Could not load this fragrance" message={message || 'Please try again.'} actionLabel="Try again" onAction={retry} />}
      </View>
    );
  }

  const soldOut = product.stock <= 0;
  const maxedOut = !soldOut && room === 0;
  const low = !soldOut && product.stock <= LOW_STOCK_THRESHOLD;
  const lines: [string, string][] = [['Collection', product.gender === 'Unisex' ? 'Unisex' : `For ${product.gender}`], ['Family', product.familyLabel], ['Type', product.type], ['Size', product.size]];

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 150 + insets.bottom }}>
        <View style={{ backgroundColor: colors.white }}>
          <ProductImage product={product} style={{ width, height: Math.min(width * 1.05, 460) }} padding={28} />
        </View>

        <FadeIn style={styles.sheet}>
          <View style={styles.rowTop}>
            <Text variant="label" style={{ flex: 1 }}>{product.brand}</Text>
            {product.bestseller ? <View style={styles.badge}><Text style={styles.badgeText}>Bestseller</Text></View> : null}
          </View>
          <Text variant="h1" accessibilityRole="header">{product.name}</Text>
          <Text style={styles.price}>{formatPrice(product.price)}</Text>

          <View style={[styles.stock, soldOut ? styles.stockOut : low ? styles.stockLow : styles.stockOk]}>
            <View style={[styles.dot, { backgroundColor: soldOut ? colors.danger : low ? '#B26A00' : colors.success }]} />
            <Text variant="small" style={{ color: soldOut ? colors.danger : low ? '#8A5200' : colors.success, fontFamily: fonts.sansMedium }}>
              {soldOut ? 'Currently sold out' : low ? `Only ${product.stock} left` : 'In stock'}
            </Text>
          </View>

          {product.smellsLike ? (
            <View style={styles.quote}>
              <Text variant="label" style={{ color: colors.gold }}>Smells like</Text>
              <Text style={styles.quoteText}>{product.smellsLike}</Text>
            </View>
          ) : null}

          {product.description ? <Text variant="bodyLg" style={{ marginTop: 6 }}>{product.description}</Text> : null}

          {(product.notes.top.length + product.notes.heart.length + product.notes.base.length) > 0 ? (
            <View style={{ marginTop: 22, gap: 12 }}>
              <Text variant="label">Fragrance notes</Text>
              <View style={styles.pyramid}>
                <NoteColumn title="Top" notes={product.notes.top} />
                <NoteColumn title="Heart" notes={product.notes.heart} />
                <NoteColumn title="Base" notes={product.notes.base} />
              </View>
            </View>
          ) : null}

          <View style={{ marginTop: 22 }}>
            <Text variant="label" style={{ marginBottom: 6 }}>Details</Text>
            {lines.map(([k, v]) => (
              <View key={k} style={styles.detail}>
                <Text variant="small">{k}</Text>
                <Text style={styles.detailValue}>{v}</Text>
              </View>
            ))}
            <View style={styles.detail}><Text variant="small">Delivery</Text><Text style={styles.detailValue}>Cash on delivery</Text></View>
          </View>
        </FadeIn>

        {related.length > 0 ? (
          <View style={{ marginTop: 36 }}>
            <SectionHeader eyebrow="Pairs well" title="You may also love" />
            <FlatList horizontal data={related} keyExtractor={(p) => p.id} showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: PAGE_PADDING, gap: 14, paddingBottom: 12 }}
              renderItem={({ item }) => <ProductCard product={item} width={168} />} />
          </View>
        ) : null}
      </ScrollView>

      {/* floating header buttons */}
      <View style={[styles.floatBar, { top: insets.top + 8 }]} pointerEvents="box-none">
        <PressableScale onPress={goBack} accessibilityRole="button" accessibilityLabel="Go back" scaleTo={0.9} style={styles.roundBtn}><ChevronLeft size={22} color={colors.burgundy} /></PressableScale>
        <FavoriteButton id={product.id} size={42} />
      </View>

      {/* sticky purchase bar */}
      <View style={[styles.buy, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {soldOut ? (
          <Button title="Sold out" disabled onPress={() => undefined} style={{ flex: 1 }} />
        ) : maxedOut ? (
          <Button title={`Maximum in bag · View bag`} onPress={() => router.push('/bag')} kind="outline" style={{ flex: 1 }} icon={<ShoppingBag size={16} color={colors.burgundy} />} />
        ) : (
          <>
            <QuantityStepper value={safeQty} max={room} onChange={setQty} label="Quantity" />
            <Button
              title={`Add · ${formatPrice(product.price * safeQty)}`}
              onPress={() => { if (addToBag(product.id, safeQty)) setQty(1); }}
              style={{ flex: 1 }}
              accessibilityLabel={`Add ${safeQty} ${product.name} to bag for ${formatPrice(product.price * safeQty)}`}
            />
          </>
        )}
      </View>
    </View>
  );
}

function NoteColumn({ title, notes }: { title: string; notes: string[] }) {
  return (
    <View style={styles.noteCol}>
      <Text variant="label" style={{ fontSize: 9, color: colors.roseGray }}>{title}</Text>
      {notes.length ? notes.map((n) => <Text key={n} style={styles.note}>{n}</Text>) : <Text style={styles.note}>—</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.ivory },
  sheet: { marginTop: -22, backgroundColor: colors.ivory, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: PAGE_PADDING, paddingTop: 26, gap: 6 },
  rowTop: { flexDirection: 'row', alignItems: 'center' },
  badge: { backgroundColor: colors.gold, paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.sm },
  badgeText: { fontFamily: fonts.sansSemi, fontSize: 9, letterSpacing: 1.4, textTransform: 'uppercase', color: colors.burgundy },
  price: { fontFamily: fonts.sansSemi, fontSize: 20, color: colors.rubyNoir, marginTop: 2 },
  stock: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, marginTop: 8 },
  stockOk: { backgroundColor: colors.successBg }, stockLow: { backgroundColor: '#FBF0DC' }, stockOut: { backgroundColor: colors.dangerBg },
  dot: { width: 7, height: 7, borderRadius: 4 },
  quote: { marginTop: 14, paddingLeft: 14, borderLeftWidth: 2, borderLeftColor: colors.gold, gap: 4 },
  quoteText: { fontFamily: fonts.serifItalic, fontSize: 20, lineHeight: 26, color: colors.burgundy },
  pyramid: { flexDirection: 'row', backgroundColor: colors.white, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, overflow: 'hidden' },
  noteCol: { flex: 1, padding: 14, gap: 5, borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: colors.lineSoft },
  note: { fontFamily: fonts.serif, fontSize: 17, lineHeight: 20, color: colors.burgundy },
  detail: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  detailValue: { fontFamily: fonts.sansMedium, fontSize: 13.5, color: colors.burgundy },
  floatBar: { position: 'absolute', left: PAGE_PADDING - 4, right: PAGE_PADDING - 4, flexDirection: 'row', justifyContent: 'space-between', zIndex: 20 },
  roundBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  buy: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: PAGE_PADDING, paddingTop: 12, backgroundColor: 'rgba(255,250,247,0.97)', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, ...shadow.lift },
});
