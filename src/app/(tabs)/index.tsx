import React, { useMemo, useRef } from 'react';
import { Animated, FlatList, RefreshControl, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, PackageSearch, Search, Truck, Wallet } from 'lucide-react-native';
import { colors, fonts, PAGE_PADDING, radius } from '../../constants/theme';
import { FREE_DELIVERY_THRESHOLD } from '../../constants/config';
import { useShop } from '../../context/ShopContext';
import { Button } from '../../components/Button';
import { FadeIn } from '../../components/FadeIn';
import { PressableScale } from '../../components/PressableScale';
import { ProductCard } from '../../components/ProductCard';
import { SectionHeader } from '../../components/SectionHeader';
import { CollectionCard, COLLECTION_CARD_WIDTH } from '../../components/CollectionCard';
import { CatalogueError, OfflineBanner, Skeleton } from '../../components/States';
import { Em, Text } from '../../components/Text';
import { Wordmark } from '../../components/Wordmark';
import { formatPrice } from '../../utils/format';
import type { Gender, Product } from '../../types';

const HERO = require('../../../assets/brand/hero.jpg');
const PHILO = require('../../../assets/brand/philosophy.jpg');

const COLLECTIONS: Gender[] = ['Her', 'Him', 'Unisex'];

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { products, status, errorMessage, reload, refreshing, offlineCopy } = useShop();
  const scrollY = useRef(new Animated.Value(0)).current;
  const heroH = Math.min(560, Math.round(width * 1.28));

  const featured = useMemo(() => {
    const f = products.filter((p) => p.featured);
    return (f.length >= 4 ? f : products).slice(0, 8);
  }, [products]);
  const bestsellers = useMemo(() => products.filter((p) => p.bestseller).slice(0, 8), [products]);
  const cover = (g: Gender): Product | undefined => {
    const list = products.filter((p) => p.gender === g);
    return list.find((p) => p.bestseller) ?? list[0];
  };

  const heroTranslate = scrollY.interpolate({ inputRange: [-200, 0, heroH], outputRange: [-60, 0, heroH * 0.35], extrapolate: 'clamp' });
  const barBackground = scrollY.interpolate({ inputRange: [heroH * 0.45, heroH * 0.7], outputRange: [0, 1], extrapolate: 'clamp' });
  const heroScale = scrollY.interpolate({ inputRange: [-200, 0], outputRange: [1.25, 1], extrapolate: 'clamp' });

  const rail = (list: Product[]) => (
    <FlatList
      horizontal
      data={list}
      keyExtractor={(p) => p.id}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: PAGE_PADDING, gap: 14, paddingBottom: 14 }}
      renderItem={({ item }) => <ProductCard product={item} width={172} />}
    />
  );
  const railSkeleton = (
    <View style={{ flexDirection: 'row', gap: 14, paddingHorizontal: PAGE_PADDING }} accessibilityLabel="Loading" accessibilityRole="progressbar">
      {[0, 1, 2].map((i) => <Skeleton key={i} style={{ width: 172, height: 290 }} />)}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.ivory }}>
      {/* top bar floating over the hero */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        {/* solid background that fades in once the hero has scrolled away, so content never slides under bare icons */}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.topBarBg, { opacity: barBackground }]} />
        <Wordmark size={20} spacing={0.22} color={colors.burgundy} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <RoundIcon label="Track my order" onPress={() => router.push('/track-order')}><PackageSearch size={19} color={colors.burgundy} /></RoundIcon>
          <RoundIcon label="Search" onPress={() => router.push('/search')}><Search size={19} color={colors.burgundy} /></RoundIcon>
        </View>
      </View>

      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} tintColor={colors.berry} progressViewOffset={insets.top + 50} colors={[colors.berry]} />}
        contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}
      >
        {/* HERO */}
        <View style={{ height: heroH, overflow: 'hidden' }}>
          <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: heroTranslate }, { scale: heroScale }] }]}>
            <Image source={HERO} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="right" />
          </Animated.View>
          <LinearGradient colors={['rgba(255,250,247,0.55)', 'rgba(255,250,247,0)', 'rgba(255,250,247,0.0)', colors.ivory]} locations={[0, 0.3, 0.55, 1]} style={StyleSheet.absoluteFill} />
          <FadeIn delay={250} style={styles.heroText}>
            <Text variant="label" color={colors.berry}>More than a fragrance</Text>
            <Text style={styles.heroTitle}>Scents for your <Em>story</Em></Text>
            <Text variant="body" style={{ maxWidth: 300 }}>Designer and niche perfumes, chosen with care and delivered across Algeria.</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              <Button title="Shop now" onPress={() => router.push('/explore')} icon={<ArrowRight size={15} color={colors.ivory} />} style={{ flex: 1 }} />
              <Button title="Our story" kind="outline" onPress={() => router.push('/our-story')} style={{ flex: 1 }} />
            </View>
          </FadeIn>
        </View>

        {offlineCopy ? <OfflineBanner onRetry={reload} /> : null}

        {/* Delivery promise */}
        <View style={styles.perks}>
          <Perk icon={<Truck size={18} color={colors.berry} />} title="Free delivery" text={`from ${formatPrice(FREE_DELIVERY_THRESHOLD)}`} />
          <View style={styles.perkDivider} />
          <Perk icon={<Wallet size={18} color={colors.berry} />} title="Cash on delivery" text="Pay when it arrives" />
        </View>

        {/* COLLECTIONS */}
        <View style={{ marginTop: 36 }}>
          <SectionHeader eyebrow="Three worlds of scent" title={<>Shop by <Em>collection</Em></>} />
          <FlatList
            horizontal
            data={COLLECTIONS}
            keyExtractor={(g) => g}
            showsHorizontalScrollIndicator={false}
            snapToInterval={COLLECTION_CARD_WIDTH + 14}
            decelerationRate="fast"
            contentContainerStyle={{ paddingHorizontal: PAGE_PADDING, gap: 14, paddingBottom: 18 }}
            renderItem={({ item, index }) => (
              <FadeIn delay={120 + index * 110} distance={16}>
                <CollectionCard
                  gender={item}
                  product={cover(item)}
                  count={products.filter((x) => x.gender === item).length}
                  onPress={() => router.push({ pathname: '/collection/[gender]', params: { gender: item } })}
                />
              </FadeIn>
            )}
          />
        </View>

        {/* FEATURED */}
        <View style={{ marginTop: 40 }}>
          <SectionHeader eyebrow="Handpicked" title={<>Find your <Em>signature</Em></>} actionLabel="View all" onAction={() => router.push('/explore')} />
          {status === 'loading' ? railSkeleton
            : status === 'error' ? <CatalogueError message={errorMessage} onRetry={reload} />
            : rail(featured)}
        </View>

        {/* PHILOSOPHY */}
        <View style={styles.philo}>
          <Image source={PHILO} style={StyleSheet.absoluteFill} contentFit="cover" />
          <LinearGradient colors={['rgba(55,7,25,0.2)', 'rgba(55,7,25,0.92)']} style={StyleSheet.absoluteFill} />
          <View style={{ padding: 26, gap: 10 }}>
            <Text variant="label" color={colors.gold}>Our philosophy</Text>
            <Text variant="h1" color={colors.ivory}>Beauty in every <Em color={colors.blush}>note</Em></Text>
            <Text variant="body" color="rgba(255,250,247,0.82)">A fragrance is a memory you wear. We choose scents that feel personal, timeless and unmistakably yours.</Text>
            <Button title="Discover our story" kind="light" onPress={() => router.push('/our-story')} style={{ marginTop: 10, alignSelf: 'flex-start' }} />
          </View>
        </View>

        {/* BESTSELLERS */}
        {status === 'ready' && bestsellers.length > 0 ? (
          <View style={{ marginTop: 40 }}>
            <SectionHeader eyebrow="Most loved" title={<>Our <Em>bestsellers</Em></>} />
            {rail(bestsellers)}
          </View>
        ) : null}

        {/* TRACK ORDER */}
        <PressableScale onPress={() => router.push('/track-order')} accessibilityRole="button" accessibilityLabel="Track my order" style={styles.track}>
          <View style={styles.trackIcon}><PackageSearch size={22} color={colors.berry} /></View>
          <View style={{ flex: 1 }}>
            <Text variant="h3">Where is my order?</Text>
            <Text variant="small">Check its status with your order number and phone.</Text>
          </View>
          <ArrowRight size={18} color={colors.burgundy} />
        </PressableScale>

        <View style={styles.foot}>
          <Wordmark size={22} spacing={0.24} />
          <Text variant="small" align="center" style={{ maxWidth: 300 }}>Velora is a university concept project. Brand names belong to their respective owners.</Text>
        </View>
      </Animated.ScrollView>
    </View>
  );
}

function RoundIcon({ children, onPress, label }: { children: React.ReactNode; onPress: () => void; label: string }) {
  return <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel={label} scaleTo={0.9} style={styles.round}>{children}</PressableScale>;
}
function Perk({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <View style={styles.perk}>
      {icon}
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sansMedium, fontSize: 12.5, color: colors.burgundy }}>{title}</Text>
        <Text variant="small" style={{ fontSize: 11.5 }}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAGE_PADDING, paddingBottom: 8 },
  topBarBg: { backgroundColor: 'rgba(255,250,247,0.97)', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  round: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,250,247,0.92)', alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  heroText: { position: 'absolute', left: PAGE_PADDING, right: PAGE_PADDING, bottom: 10, gap: 8 },
  heroTitle: { fontFamily: fonts.serif, fontSize: 46, lineHeight: 48, color: colors.burgundy, letterSpacing: -0.6 },
  perks: { flexDirection: 'row', alignItems: 'center', marginHorizontal: PAGE_PADDING, marginTop: 8, paddingVertical: 14, paddingHorizontal: 16, backgroundColor: colors.white, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  perk: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  perkDivider: { width: StyleSheet.hairlineWidth, height: 30, backgroundColor: colors.line, marginHorizontal: 12 },
  philo: { marginTop: 44, marginHorizontal: PAGE_PADDING, borderRadius: 14, overflow: 'hidden', minHeight: 360, justifyContent: 'flex-end', backgroundColor: colors.burgundy },
  track: { flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: PAGE_PADDING, marginTop: 10, padding: 18, backgroundColor: colors.white, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  trackIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.blush, alignItems: 'center', justifyContent: 'center' },
  foot: { alignItems: 'center', gap: 10, paddingTop: 44, paddingBottom: 8 },
});
