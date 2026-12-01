import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { CircleAlert, Clock, PackageCheck, Search, Truck, XCircle, BadgeCheck } from 'lucide-react-native';
import { colors, fonts, PAGE_PADDING, radius } from '../constants/theme';
import { API_URL } from '../constants/config';
import { ApiError, trackOrder } from '../services/api';
import { getRecentOrders, type RecentOrder } from '../services/recentOrders';
import { isValidOrderNumber, isValidPhone, normalizeOrderNumber } from '../utils/phone';
import { formatDateTime, formatPrice } from '../utils/format';
import type { OrderStatus, OrderView } from '../types';
import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import { FadeIn } from '../components/FadeIn';
import { ScreenHeader } from '../components/ScreenHeader';
import { Em, Text } from '../components/Text';

const STEPS: { key: OrderStatus; title: string; text: string; Icon: typeof Clock }[] = [
  { key: 'pending', title: 'Order received', text: 'We have your order and will confirm it shortly.', Icon: Clock },
  { key: 'confirmed', title: 'Confirmed', text: 'Your order is confirmed and being prepared.', Icon: BadgeCheck },
  { key: 'shipped', title: 'On its way', text: 'Your parcel has left us and is on its way to you.', Icon: Truck },
  { key: 'delivered', title: 'Delivered', text: 'Delivered. Thank you for choosing Velora.', Icon: PackageCheck },
];

// Which server the app is talking to (host only). Shown in error messages so a wrong API address is easy to spot.
const SERVER = API_URL.replace(/^https?:\/\//, '').replace(/\/api$/, '');

export default function TrackOrder() {
  const params = useLocalSearchParams<{ orderNumber?: string }>();
  const [orderNumber, setOrderNumber] = useState(params.orderNumber ? normalizeOrderNumber(params.orderNumber) : '');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<{ orderNumber?: string; phone?: string }>({});
  const [problem, setProblem] = useState<{ text: string; detail?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<OrderView | null>(null);
  const [recent, setRecent] = useState<RecentOrder[]>([]);
  const phoneRef = useRef<TextInputInstance>(null);
  const busy = useRef(false);

  useEffect(() => { getRecentOrders().then(setRecent); }, []);

  const submit = async () => {
    if (busy.current) return;
    const e: typeof errors = {};
    if (!isValidOrderNumber(orderNumber)) e.orderNumber = 'Enter your order number, for example VEL-261105-K7P2QX.';
    if (!isValidPhone(phone)) e.phone = 'Enter the phone number you used at checkout.';
    setErrors(e);
    setProblem(null);
    if (Object.keys(e).length) return;
    busy.current = true; setLoading(true);
    try {
      setOrder(await trackOrder({ orderNumber: normalizeOrderNumber(orderNumber), phone: phone.trim() }));
    } catch (err) {
      if (!(err instanceof ApiError)) setProblem({ text: 'Something went wrong. Please try again.' });
      else if (err.code === 'ORDER_NOT_FOUND') {
        setProblem({
          text: 'We could not find an order matching those details. Check the order number and the phone number you used at checkout.',
          detail: `Searched on ${SERVER}`,
        });
      } else if (err.code === 'TRACKING_UNAVAILABLE') {
        setProblem({
          text: 'Order tracking is not available on this server yet. The Velora backend needs the order-tracking update and a restart.',
          detail: `Server: ${SERVER}`,
        });
      } else setProblem({ text: err.message, detail: err.isUncertain ? `Server: ${SERVER}` : undefined });
    } finally { busy.current = false; setLoading(false); }
  };

  if (order) return <Result order={order} onBack={() => { setOrder(null); setPhone(''); }} />;

  return (
    <View style={styles.root}>
      <ScreenHeader title="Track my order" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: PAGE_PADDING, gap: 20, paddingBottom: 60 }}>
          <FadeIn style={{ gap: 8 }}>
            <Text variant="label">Order status</Text>
            <Text variant="h1" accessibilityRole="header">Where is <Em>my order?</Em></Text>
            <Text variant="body">Enter the order number from your confirmation and the phone number you gave at checkout. Both are needed to protect your privacy.</Text>
          </FadeIn>

          {recent.length > 0 ? (
            <View style={{ gap: 8 }}>
              <Text variant="label">Orders from this phone</Text>
              <View style={styles.wrap}>{recent.map((r) => <Chip key={r.orderNumber} label={r.orderNumber} active={normalizeOrderNumber(orderNumber) === r.orderNumber} onPress={() => { setOrderNumber(r.orderNumber); phoneRef.current?.focus(); }} />)}</View>
            </View>
          ) : null}

          {problem ? (
            <View style={styles.banner} accessibilityRole="alert" accessibilityLiveRegion="assertive">
              <CircleAlert size={18} color={colors.danger} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text variant="small" style={{ color: colors.danger }}>{problem.text}</Text>
                {problem.detail ? <Text variant="small" style={{ color: colors.roseGray, fontSize: 11.5 }}>{problem.detail}</Text> : null}
              </View>
            </View>
          ) : null}

          <View style={{ gap: 6 }}>
            <Text variant="label" style={{ color: colors.burgundy }}>Order number</Text>
            <TextInput value={orderNumber} onChangeText={(t) => { setOrderNumber(t.toUpperCase()); setErrors((x) => ({ ...x, orderNumber: undefined })); }} placeholder="VEL-261105-K7P2QX" placeholderTextColor="#B09AA1" autoCapitalize="characters" autoCorrect={false} maxLength={24} returnKeyType="next" onSubmitEditing={() => phoneRef.current?.focus()} accessibilityLabel="Order number" style={[styles.input, !!errors.orderNumber && styles.inputError]} />
            {errors.orderNumber ? <Text variant="small" style={{ color: colors.danger }} accessibilityRole="alert">{errors.orderNumber}</Text> : null}
          </View>
          <View style={{ gap: 6 }}>
            <Text variant="label" style={{ color: colors.burgundy }}>Phone number</Text>
            <TextInput ref={phoneRef} value={phone} onChangeText={(t) => { setPhone(t); setErrors((x) => ({ ...x, phone: undefined })); }} placeholder="0550 12 34 56" placeholderTextColor="#B09AA1" keyboardType="phone-pad" maxLength={24} returnKeyType="search" onSubmitEditing={submit} accessibilityLabel="Phone number" style={[styles.input, !!errors.phone && styles.inputError]} />
            {errors.phone ? <Text variant="small" style={{ color: colors.danger }} accessibilityRole="alert">{errors.phone}</Text> : null}
          </View>
          <Button title="Check status" onPress={submit} loading={loading} icon={<Search size={16} color={colors.ivory} />} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Result({ order, onBack }: { order: OrderView; onBack: () => void }) {
  const cancelled = order.status === 'cancelled';
  const current = Math.max(0, STEPS.findIndex((s) => s.key === order.status));
  return (
    <View style={styles.root}>
      <ScreenHeader title="Order status" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: PAGE_PADDING, gap: 20, paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
        <FadeIn style={styles.head}>
          <Text variant="label" color={colors.gold}>Order number</Text>
          <Text style={styles.number} selectable>{order.orderNumber}</Text>
          <Text variant="small" color="rgba(255,250,247,0.75)">Placed {formatDateTime(order.createdAt)}{order.updatedAt ? ` · Updated ${formatDateTime(order.updatedAt)}` : ''}</Text>
        </FadeIn>

        {cancelled ? (
          <View style={[styles.banner, { alignItems: 'center' }]}><XCircle size={22} color={colors.danger} /><View style={{ flex: 1 }}><Text style={{ fontFamily: fonts.sansMedium, color: colors.danger }}>This order was cancelled</Text><Text variant="small" style={{ color: colors.danger }}>If you did not expect this, please contact us.</Text></View></View>
        ) : (
          <View style={styles.card} accessibilityLabel={`Status: ${STEPS[current].title}`}>
            {STEPS.map((s, i) => {
              const done = i <= current;
              return (
                <View key={s.key} style={styles.step}>
                  <View style={{ alignItems: 'center' }}>
                    <View style={[styles.dot, done && styles.dotDone, i === current && styles.dotNow]}><s.Icon size={16} color={done ? colors.ivory : '#B09AA1'} /></View>
                    {i < STEPS.length - 1 ? <View style={[styles.rail, i < current && { backgroundColor: colors.gold }]} /> : null}
                  </View>
                  <View style={{ flex: 1, paddingBottom: i < STEPS.length - 1 ? 18 : 0 }}>
                    <Text variant="h3" style={!done ? { color: '#B09AA1' } : undefined}>{s.title}</Text>
                    {i === current ? <Text variant="small">{s.text}</Text> : null}
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.card}>
          <Text variant="label">Your order</Text>
          {order.items.map((it) => (
            <View key={it.slug} style={styles.line}>
              <Text style={{ flex: 1, fontFamily: fonts.serif, fontSize: 18, color: colors.burgundy }}>{it.name} <Text variant="small">× {it.quantity}</Text></Text>
              <Text style={styles.amount}>{formatPrice(it.lineTotal)}</Text>
            </View>
          ))}
          <View style={styles.hr} />
          <View style={styles.line}><Text>Subtotal</Text><Text style={styles.amount}>{formatPrice(order.subtotal)}</Text></View>
          <View style={styles.line}><Text>Delivery</Text><Text style={styles.amount}>{order.deliveryFee === 0 ? 'Free' : formatPrice(order.deliveryFee)}</Text></View>
          <View style={styles.line}><Text variant="h3">Total · cash on delivery</Text><Text variant="h3" style={{ color: colors.rubyNoir, fontFamily: fonts.serifSemi }}>{formatPrice(order.total)}</Text></View>
          <Text variant="small">Delivering to {order.customer.city}</Text>
        </View>
        <Button title="Check another order" kind="outline" onPress={onBack} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.ivory },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { minHeight: 52, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 14, fontFamily: fonts.sans, fontSize: 15.5, color: colors.ink, backgroundColor: colors.white },
  inputError: { borderColor: colors.danger, backgroundColor: '#FFF8F7' },
  banner: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', padding: 14, borderRadius: radius.md, backgroundColor: colors.dangerBg },
  head: { backgroundColor: colors.burgundy, borderRadius: 14, padding: 22, alignItems: 'center', gap: 6 },
  number: { fontFamily: fonts.serifSemi, fontSize: 26, letterSpacing: 1.4, color: colors.ivory },
  card: { backgroundColor: colors.white, borderRadius: radius.md, padding: 18, gap: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  step: { flexDirection: 'row', gap: 14 },
  dot: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.mist, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
  dotDone: { backgroundColor: colors.rubyNoir, borderColor: colors.rubyNoir },
  dotNow: { borderColor: colors.gold, borderWidth: 2 },
  rail: { width: 2, flex: 1, minHeight: 22, backgroundColor: colors.line, marginTop: 4 },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  amount: { fontFamily: fonts.sansMedium, fontSize: 14, color: colors.burgundy },
  hr: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
});
