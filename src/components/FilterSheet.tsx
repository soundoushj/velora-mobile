import React, { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, X } from 'lucide-react-native';
import { colors, fonts, PAGE_PADDING, radius } from '../constants/theme';
import { applyFilters, DEFAULT_FILTERS, familiesOf, parsePriceInput, SORT_LABELS } from '../utils/search';
import { formatPrice } from '../utils/format';
import { GENDERS, type FilterState, type Product, type SortKey } from '../types';
import { Button } from './Button';
import { Chip } from './Chip';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

interface Props {
  visible: boolean;
  onClose: () => void;
  products: Product[];
  value: FilterState;
  onApply: (f: FilterState) => void;
  /** Hide the gender section (inside the For Her / For Him / Unisex screens). */
  genderLocked?: boolean;
}

/** Bottom sheet with every filter. Works on a draft and shows how many perfumes match before applying. */
export function FilterSheet({ visible, onClose, products, value, onApply, genderLocked }: Props) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<FilterState>(value);
  const [minText, setMinText] = useState('');
  const [maxText, setMaxText] = useState('');

  // Start from the applied filters every time the sheet opens (the draft is thrown away when it closes).
  useEffect(() => {
    if (visible) {
      /* eslint-disable react-hooks/set-state-in-effect */
      setDraft(value);
      setMinText(value.minPrice === null ? '' : String(value.minPrice));
      setMaxText(value.maxPrice === null ? '' : String(value.maxPrice));
      /* eslint-enable react-hooks/set-state-in-effect */
    }
  }, [visible, value]);

  const families = useMemo(() => familiesOf(products), [products]);
  const bounds = useMemo(() => (products.length ? { min: Math.min(...products.map((p) => p.price)), max: Math.max(...products.map((p) => p.price)) } : null), [products]);

  const min = parsePriceInput(minText);
  const max = parsePriceInput(maxText);
  const priceError = min === undefined || max === undefined
    ? 'Enter whole numbers only.'
    : min !== null && max !== null && min > max ? 'The minimum cannot be higher than the maximum.' : '';
  const effective = useMemo<FilterState>(
    () => ({ ...draft, minPrice: min === undefined ? null : min, maxPrice: max === undefined ? null : max }),
    [draft, min, max],
  );
  const count = useMemo(() => applyFilters(products, effective).length, [products, effective]);

  const toggleFamily = (f: Product['family']) =>
    setDraft((d) => ({ ...d, families: d.families.includes(f) ? d.families.filter((x) => x !== f) : [...d.families, f] }));

  const reset = () => {
    setDraft({ ...DEFAULT_FILTERS, query: draft.query, gender: genderLocked ? draft.gender : 'All' });
    setMinText(''); setMaxText('');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close filters" accessibilityRole="button"><View style={styles.scrim} /></Pressable>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
            <View style={styles.grab} />
            <View style={styles.head}>
              <Text variant="h2" accessibilityRole="header">Filters</Text>
              <PressableScale onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={styles.close}><X size={20} color={colors.burgundy} /></PressableScale>
            </View>
            <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ paddingHorizontal: PAGE_PADDING, paddingBottom: 12, gap: 22 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Section title="Sort by">
                {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
                  <PressableScale key={k} scaleTo={0.99} onPress={() => setDraft((d) => ({ ...d, sort: k }))} accessibilityRole="radio" accessibilityState={{ selected: draft.sort === k }} accessibilityLabel={SORT_LABELS[k]} style={styles.radioRow}>
                    <Text style={[styles.radioText, draft.sort === k && { color: colors.burgundy, fontFamily: fonts.sansMedium }]}>{SORT_LABELS[k]}</Text>
                    {draft.sort === k ? <Check size={18} color={colors.berry} /> : null}
                  </PressableScale>
                ))}
              </Section>

              {!genderLocked ? (
                <Section title="Collection">
                  <View style={styles.wrap}>
                    {(['All', ...GENDERS] as const).map((g) => (
                      <Chip key={g} label={g === 'All' ? 'All' : g === 'Unisex' ? 'Unisex' : `For ${g}`} active={draft.gender === g} onPress={() => setDraft((d) => ({ ...d, gender: g }))} />
                    ))}
                  </View>
                </Section>
              ) : null}

              <Section title="Fragrance family">
                <View style={styles.wrap}>
                  {families.map((f) => <Chip key={f} label={f} active={draft.families.includes(f)} onPress={() => toggleFamily(f)} />)}
                </View>
              </Section>

              <Section title="Price (DZD)">
                <View style={styles.priceRow}>
                  <TextInput value={minText} onChangeText={setMinText} keyboardType="number-pad" placeholder={bounds ? `Min ${bounds.min}` : 'Min'} placeholderTextColor="#B09AA1" style={styles.input} accessibilityLabel="Minimum price" maxLength={8} />
                  <Text style={{ color: colors.roseGray }}>—</Text>
                  <TextInput value={maxText} onChangeText={setMaxText} keyboardType="number-pad" placeholder={bounds ? `Max ${bounds.max}` : 'Max'} placeholderTextColor="#B09AA1" style={styles.input} accessibilityLabel="Maximum price" maxLength={8} />
                </View>
                {priceError ? <Text variant="small" style={{ color: colors.danger }} accessibilityRole="alert">{priceError}</Text>
                  : bounds ? <Text variant="small">Our fragrances range from {formatPrice(bounds.min)} to {formatPrice(bounds.max)}.</Text> : null}
              </Section>

              <Section title="Availability">
                <Toggle label="Bestsellers only" on={draft.bestsellerOnly} onToggle={() => setDraft((d) => ({ ...d, bestsellerOnly: !d.bestsellerOnly }))} />
                <Toggle label="In stock only" on={draft.inStockOnly} onToggle={() => setDraft((d) => ({ ...d, inStockOnly: !d.inStockOnly }))} />
              </Section>
            </ScrollView>
            <View style={styles.footer}>
              <Button title="Reset" kind="outline" onPress={reset} style={{ flex: 1 }} />
              <Button
                title={priceError ? 'Fix price' : `Show ${count}`}
                disabled={!!priceError}
                onPress={() => { onApply(effective); onClose(); }}
                style={{ flex: 2 }}
                accessibilityLabel={`Show ${count} results`}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <View style={{ gap: 10 }}><Text variant="label">{title}</Text>{children}</View>;
}

function Toggle({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  return (
    <PressableScale scaleTo={0.99} onPress={onToggle} accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={label} style={styles.radioRow}>
      <Text style={[styles.radioText, on && { color: colors.burgundy }]}>{label}</Text>
      <View style={[styles.box, on && styles.boxOn]}>{on ? <Check size={14} color={colors.ivory} strokeWidth={2.4} /> : null}</View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  scrim: { flex: 1, backgroundColor: colors.overlay },
  sheet: { backgroundColor: colors.ivory, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingTop: 8 },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.line, marginBottom: 6 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAGE_PADDING, paddingVertical: 10 },
  close: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mist },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  radioRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.lineSoft },
  radioText: { fontFamily: fonts.sans, fontSize: 14.5, color: colors.roseGray },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  input: { flex: 1, height: 48, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 14, fontFamily: fonts.sans, fontSize: 15, color: colors.ink, backgroundColor: colors.white },
  box: { width: 22, height: 22, borderRadius: 4, borderWidth: 1.4, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  boxOn: { backgroundColor: colors.rubyNoir, borderColor: colors.rubyNoir },
  footer: { flexDirection: 'row', gap: 12, paddingHorizontal: PAGE_PADDING, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
});
