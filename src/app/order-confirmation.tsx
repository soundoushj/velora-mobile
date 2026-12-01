import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, ScrollView, StyleSheet, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { Check, Copy } from 'lucide-react-native';
import { colors, fonts, PAGE_PADDING, radius, shadow } from '../constants/theme';
import { firstName, formatDateTime, formatPrice } from '../utils/format';
import type { OrderView } from '../types';
import { Button } from '../components/Button';
import { FadeIn } from '../components/FadeIn';
import { PressableScale } from '../components/PressableScale';
import { Em, Text } from '../components/Text';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

function isOrder(v: unknown): v is OrderView {
  const o = v as OrderView;
  return !!o && typeof o.orderNumber === 'string' && typeof o.total === 'number' && Array.isArray(o.items) && !!o.customer;
}

function SuccessMark() {
  const ring = useRef(new Animated.Value(0)).current;
  const tick = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.timing(ring, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
      Animated.timing(tick, { toValue: 1, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
    ]).start();
  }, [ring, tick]);
  const C = 2 * Math.PI * 44;
  return (
    <Svg width={110} height={110} viewBox="0 0 110 110" accessibilityLabel="Order confirmed">
      <Circle cx={55} cy={55} r={44} fill={colors.blush} />
      <AnimatedCircle cx={55} cy={55} r={44} stroke={colors.gold} strokeWidth={2.5} fill="none" strokeLinecap="round"
        strokeDasharray={`${C}`} strokeDashoffset={ring.interpolate({ inputRange: [0, 1], outputRange: [C, 0] })} rotation={-90} origin="55, 55" />
      <AnimatedPath d="M37 56 L50 69 L75 42" stroke={colors.rubyNoir} strokeWidth={4.5} fill="none" strokeLinecap="round" strokeLinejoin="round"
        strokeDasharray="60" strokeDashoffset={tick.interpolate({ inputRange: [0, 1], outputRange: [60, 0] })} />
    </Svg>
  );
}

/** Shown after POST /api/orders succeeded. Every number on this screen comes from the backend's answer. */
export default function OrderConfirmation() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ order?: string; duplicate?: string }>();
  const [copied, setCopied] = useState(false);

  const order = useMemo<OrderView | null>(() => {
    try { const v = JSON.parse(String(params.order ?? '')); return isOrder(v) ? v : null; } catch { return null; }
  }, [params.order]);

  // The checkout is finished: Android's back button should lead home, not back into an emptied checkout.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { router.replace('/(tabs)'); return true; });
    return () => sub.remove();
  }, [router]);

  if (!order) return <Redirect href="/(tabs)" />;

  const copy = async () => {
    await Clipboard.setStringAsync(order.orderNumber).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.ivory }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 40, paddingHorizontal: PAGE_PADDING, paddingBottom: insets.bottom + 40, gap: 22, alignItems: 'center' }} showsVerticalScrollIndicator={false}>
        <SuccessMark />
        <FadeIn delay={900} style={{ alignItems: 'center', gap: 8 }}>
          <Text variant="label">{params.duplicate === '1' ? 'Already received' : 'Order received'}</Text>
          <Text variant="h1" align="center" accessibilityRole="header">Thank you, <Em>{firstName(order.customer.fullName) || 'dear customer'}</Em></Text>
          <Text variant="body" align="center" style={{ maxWidth: 320 }}>
            {params.duplicate === '1'
              ? 'We had already received this order, so we did not create a second one.'
              : 'Your order is placed. Keep your order number: you will need it, with your phone number, to track it.'}
          </Text>
        </FadeIn>

        <FadeIn delay={1100} style={{ alignSelf: 'stretch' }}>
          <View style={styles.numberCard}>
            <Text variant="label" color={colors.gold}>Order number</Text>
            <Text style={styles.number} selectable accessibilityLabel={`Order number ${order.orderNumber}`}>{order.orderNumber}</Text>
            <PressableScale onPress={copy} accessibilityRole="button" accessibilityLabel="Copy order number" style={styles.copy}>
              {copied ? <Check size={15} color={colors.burgundy} /> : <Copy size={15} color={colors.burgundy} />}
              <Text style={styles.copyText}>{copied ? 'Copied' : 'Copy'}</Text>
            </PressableScale>
          </View>
        </FadeIn>

        <FadeIn delay={1250} style={{ alignSelf: 'stretch' }}>
          <View style={styles.card}>
            <Text variant="label">Summary</Text>
            {order.items.map((it) => (
              <View key={it.slug} style={styles.line}>
                <Text style={{ flex: 1, fontFamily: fonts.serif, fontSize: 18, color: colors.burgundy }} numberOfLines={2}>{it.name} <Text variant="small">× {it.quantity}</Text></Text>
                <Text style={styles.amount}>{formatPrice(it.lineTotal)}</Text>
              </View>
            ))}
            <View style={styles.hr} />
            <View style={styles.line}><Text>Subtotal</Text><Text style={styles.amount}>{formatPrice(order.subtotal)}</Text></View>
            <View style={styles.line}><Text>Delivery</Text><Text style={[styles.amount, order.deliveryFee === 0 && { color: colors.success }]}>{order.deliveryFee === 0 ? 'Free' : formatPrice(order.deliveryFee)}</Text></View>
            <View style={styles.line}><Text variant="h3">To pay on delivery</Text><Text variant="h3" style={{ color: colors.rubyNoir, fontFamily: fonts.serifSemi }}>{formatPrice(order.total)}</Text></View>
            <View style={styles.hr} />
            <Text variant="small">Delivering to {order.customer.city} · Placed {formatDateTime(order.createdAt)}</Text>
          </View>
        </FadeIn>

        <FadeIn delay={1400} style={{ alignSelf: 'stretch', gap: 10 }}>
          <Button title="Track this order" onPress={() => router.replace({ pathname: '/track-order', params: { orderNumber: order.orderNumber } })} />
          <Button title="Continue exploring" kind="outline" onPress={() => router.replace('/(tabs)')} />
        </FadeIn>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  numberCard: { backgroundColor: colors.burgundy, borderRadius: 14, padding: 22, alignItems: 'center', gap: 8, ...shadow.lift },
  number: { fontFamily: fonts.serifSemi, fontSize: 28, letterSpacing: 1.5, color: colors.ivory },
  copy: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.ivory, paddingHorizontal: 16, height: 36, borderRadius: radius.pill, marginTop: 4 },
  copyText: { fontFamily: fonts.sansMedium, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: colors.burgundy },
  card: { backgroundColor: colors.white, borderRadius: radius.md, padding: 18, gap: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  amount: { fontFamily: fonts.sansMedium, fontSize: 14, color: colors.burgundy },
  hr: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
});
