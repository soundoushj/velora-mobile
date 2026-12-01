import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance, type TextInputInstance, type TextInputProps } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Banknote, CircleAlert, ShoppingBag } from 'lucide-react-native';
import { colors, fonts, PAGE_PADDING, radius } from '../constants/theme';
import { useShop } from '../context/ShopContext';
import { ApiError, createOrder } from '../services/api';
import { clearCheckoutKey, getCheckoutKey } from '../services/checkoutKey';
import { rememberOrder } from '../services/recentOrders';
import { toCustomer, validateCheckout, type CheckoutErrors, type CheckoutForm } from '../utils/validation';
import { formatPrice } from '../utils/format';
import { Button } from '../components/Button';
import { ProductImage } from '../components/ProductImage';
import { ScreenHeader } from '../components/ScreenHeader';
import { EmptyState } from '../components/States';
import { Text } from '../components/Text';

const EMPTY: CheckoutForm = { fullName: '', phone: '', city: '', address: '' };

function Field({ label, error, hint, inputRef, ...props }: TextInputProps & { label: string; error?: string; hint?: string; inputRef?: React.Ref<TextInputInstance> }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text variant="label" style={{ color: colors.burgundy }}>{label}</Text>
      <TextInput
        ref={inputRef}
        placeholderTextColor="#B09AA1"
        {...props}
        onFocus={(e) => { setFocus(true); props.onFocus?.(e); }}
        onBlur={(e) => { setFocus(false); props.onBlur?.(e); }}
        accessibilityLabel={label}
        style={[styles.input, focus && styles.inputFocus, !!error && styles.inputError, props.multiline && { height: 92, textAlignVertical: 'top', paddingTop: 14 }]}
      />
      {error ? <Text variant="small" style={{ color: colors.danger }} accessibilityRole="alert">{error}</Text>
        : hint ? <Text variant="small">{hint}</Text> : null}
    </View>
  );
}

export default function Checkout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { bag, bagTotals, hasUnavailable, clearBag, reload } = useShop();
  const [form, setForm] = useState<CheckoutForm>(EMPTY);
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [banner, setBanner] = useState<{ tone: 'error' | 'warn'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false); // synchronous guard: a second tap in the same frame cannot start a second request
  const done = useRef(false);
  const phoneRef = useRef<TextInputInstance>(null);
  const cityRef = useRef<TextInputInstance>(null);
  const addressRef = useRef<TextInputInstance>(null);
  const scroll = useRef<ScrollViewInstance>(null);

  const set = (k: keyof CheckoutForm) => (v: string) => { setForm((f) => ({ ...f, [k]: v })); if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined })); };

  // After a finished order the bag is cleared; do not flash the "empty" state during the redirect.
  useEffect(() => () => { busy.current = false; }, []);

  if (bag.length === 0 && !done.current) {
    return (
      <View style={styles.root}>
        <ScreenHeader title="Checkout" />
        <EmptyState icon={ShoppingBag} title="Your bag is empty" message="Add a fragrance to your bag before checking out." actionLabel="Explore the collection" onAction={() => router.replace('/explore')} />
      </View>
    );
  }

  const submit = async () => {
    if (busy.current) return;
    setBanner(null);
    const found = validateCheckout(form);
    if (Object.keys(found).length) {
      setErrors(found);
      setBanner({ tone: 'error', text: 'Please check the highlighted fields.' });
      scroll.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    if (hasUnavailable) { setBanner({ tone: 'error', text: 'Some items in your bag are sold out. Please remove them first.' }); return; }

    busy.current = true;
    setSubmitting(true);
    try {
      const lines = bag.map((l) => ({ id: l.product.id, qty: l.qty }));
      const idempotencyKey = await getCheckoutKey(lines);
      const { order, duplicate } = await createOrder({
        customer: toCustomer(form),
        items: lines.map((l) => ({ productId: l.id, quantity: l.qty })),
        idempotencyKey,
      });
      done.current = true;
      await clearCheckoutKey();
      await rememberOrder({ orderNumber: order.orderNumber, total: order.total, createdAt: order.createdAt });
      clearBag();
      reload(); // stock changed on the server
      router.replace({ pathname: '/order-confirmation', params: { order: JSON.stringify(order), duplicate: duplicate ? '1' : '0' } });
    } catch (err) {
      busy.current = false;
      setSubmitting(false);
      if (!(err instanceof ApiError)) { setBanner({ tone: 'error', text: 'Something unexpected happened. Please try again.' }); return; }
      if (err.isUncertain) {
        // We do not know if the order was received. The SAME idempotency key is reused on retry, so it can never be duplicated.
        setBanner({ tone: 'warn', text: `${err.message} Your order may already have been received. Pressing “Confirm order” again is safe: it will never be placed twice.` });
      } else if (err.status === 400 && err.errors.length) {
        const mapped: CheckoutErrors = {};
        for (const e of err.errors) {
          const key = e.field.replace('customer.', '') as keyof CheckoutForm;
          if (key in EMPTY && !mapped[key]) mapped[key] = e.message;
        }
        setErrors(mapped);
        setBanner({ tone: 'error', text: Object.keys(mapped).length ? 'Please correct the highlighted fields.' : err.errors[0].message });
        scroll.current?.scrollTo({ y: 0, animated: true });
      } else if (err.status === 409 || err.status === 400) {
        setBanner({ tone: 'error', text: `${err.message} Please review your bag.` });
        reload();
      } else {
        setBanner({ tone: 'error', text: err.message });
      }
    }
  };

  return (
    <View style={styles.root}>
      <ScreenHeader title="Checkout" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: PAGE_PADDING, paddingBottom: 130, gap: 26 }} showsVerticalScrollIndicator={false}>
          {banner ? (
            <View style={[styles.banner, banner.tone === 'warn' && { backgroundColor: '#FBF0DC' }]} accessibilityRole="alert" accessibilityLiveRegion="assertive">
              <CircleAlert size={18} color={banner.tone === 'warn' ? '#8A5200' : colors.danger} />
              <Text variant="small" style={{ flex: 1, color: banner.tone === 'warn' ? '#6B4100' : colors.danger }}>{banner.text}</Text>
            </View>
          ) : null}

          <View style={{ gap: 16 }}>
            <View><Text variant="label">1 · Delivery</Text><Text variant="h2" style={{ marginTop: 4 }}>Where should we deliver?</Text></View>
            <Field label="Full name" value={form.fullName} onChangeText={set('fullName')} error={errors.fullName} autoComplete="name" textContentType="name" autoCapitalize="words" returnKeyType="next" maxLength={80} onSubmitEditing={() => phoneRef.current?.focus()} />
            <Field label="Phone number" inputRef={phoneRef} value={form.phone} onChangeText={set('phone')} error={errors.phone} hint="Algerian number, e.g. 0550 12 34 56 or +213 550 12 34 56" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" returnKeyType="next" maxLength={24} onSubmitEditing={() => cityRef.current?.focus()} />
            <Field label="City" inputRef={cityRef} value={form.city} onChangeText={set('city')} error={errors.city} autoCapitalize="words" returnKeyType="next" maxLength={60} onSubmitEditing={() => addressRef.current?.focus()} />
            <Field label="Delivery address" inputRef={addressRef} value={form.address} onChangeText={set('address')} error={errors.address} hint="Street, number, neighbourhood, landmark" multiline maxLength={250} autoCapitalize="sentences" />
          </View>

          <View style={{ gap: 12 }}>
            <View><Text variant="label">2 · Payment</Text><Text variant="h2" style={{ marginTop: 4 }}>Cash on delivery</Text></View>
            <View style={styles.cod} accessibilityRole="radio" accessibilityState={{ selected: true }}>
              <View style={styles.codIcon}><Banknote size={22} color={colors.berry} /></View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.sansMedium, fontSize: 14, color: colors.burgundy }}>Pay when your order arrives</Text>
                <Text variant="small">No card needed. Prices are in Algerian dinars (DZD).</Text>
              </View>
              <View style={styles.radioOn}><View style={styles.radioDot} /></View>
            </View>
          </View>

          <View style={{ gap: 12 }}>
            <View><Text variant="label">3 · Review</Text><Text variant="h2" style={{ marginTop: 4 }}>Your order</Text></View>
            <View style={styles.summary}>
              {bag.map(({ product, qty }) => (
                <View key={product.id} style={styles.item}>
                  <ProductImage product={product} style={styles.thumb} padding={3} />
                  <View style={{ flex: 1 }}>
                    <Text variant="h3" numberOfLines={1}>{product.name}</Text>
                    <Text variant="small">{qty} × {formatPrice(product.price)}</Text>
                  </View>
                  <Text style={styles.amount}>{formatPrice(product.price * qty)}</Text>
                </View>
              ))}
              <View style={styles.hr} />
              <Row label="Subtotal" value={formatPrice(bagTotals.subtotal)} />
              <Row label="Delivery" value={bagTotals.deliveryFee === 0 ? 'Free' : formatPrice(bagTotals.deliveryFee)} />
              <Row label="Total to pay" value={formatPrice(bagTotals.total)} big />
              <Text variant="small">Velora calculates the final prices and delivery fee when you confirm. The amount shown on the next screen is the one to pay.</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Button title={`Confirm order · ${formatPrice(bagTotals.total)}`} onPress={submit} loading={submitting} style={{ flex: 1 }} accessibilityLabel="Confirm order" />
      </View>
    </View>
  );
}

function Row({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
      <Text variant={big ? 'h3' : 'body'}>{label}</Text>
      <Text variant={big ? 'h3' : 'body'} style={{ color: big ? colors.rubyNoir : colors.burgundy, fontFamily: big ? fonts.serifSemi : fonts.sansMedium }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.ivory },
  input: { minHeight: 52, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 14, fontFamily: fonts.sans, fontSize: 15.5, color: colors.ink, backgroundColor: colors.white },
  inputFocus: { borderColor: colors.berry, borderWidth: 1.5 },
  inputError: { borderColor: colors.danger, backgroundColor: '#FFF8F7' },
  banner: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', padding: 14, borderRadius: radius.md, backgroundColor: colors.dangerBg },
  cod: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.berry },
  codIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.blush, alignItems: 'center', justifyContent: 'center' },
  radioOn: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.berry, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.berry },
  summary: { backgroundColor: colors.white, borderRadius: radius.md, padding: 16, gap: 10, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 54, height: 66, borderRadius: radius.sm, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.lineSoft },
  amount: { fontFamily: fonts.sansSemi, fontSize: 13.5, color: colors.rubyNoir },
  hr: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: PAGE_PADDING, paddingTop: 12, backgroundColor: 'rgba(255,250,247,0.97)', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, flexDirection: 'row' },
});
