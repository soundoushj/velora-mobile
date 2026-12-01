import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, Search as SearchIcon, SlidersHorizontal, X } from 'lucide-react-native';
import { colors, fonts, PAGE_PADDING, radius } from '../constants/theme';
import { useShop } from '../context/ShopContext';
import { activeFilterCount, applyFilters, DEFAULT_FILTERS, familiesOf } from '../utils/search';
import { plural } from '../utils/format';
import type { FilterState } from '../types';
import { Chip } from '../components/Chip';
import { FilterSheet } from '../components/FilterSheet';
import { PressableScale } from '../components/PressableScale';
import { ProductGrid } from '../components/ProductGrid';
import { useGoBack } from '../components/ScreenHeader';
import { Text } from '../components/Text';

const IDEAS = ['Rose', 'Vanilla', 'Oud', 'Musk', 'Amber', 'Citrus', 'Jasmine', 'Cedar'];

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const goBack = useGoBack();
  const { products, status } = useShop();
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [sheet, setSheet] = useState(false);

  const refinements = activeFilterCount(filters);
  const hasInput = filters.query.trim().length > 0 || refinements > 0;
  const results = useMemo(() => applyFilters(products, filters), [products, filters]);
  const families = useMemo(() => familiesOf(products), [products]);
  const set = (patch: Partial<FilterState>) => setFilters((f) => ({ ...f, ...patch }));

  const header = (
    <View style={{ paddingHorizontal: PAGE_PADDING, paddingBottom: 14 }}>
      <Text variant="small" accessibilityLiveRegion="polite">{status === 'ready' ? `${plural(results.length, 'result')}${filters.query.trim() ? ` for “${filters.query.trim()}”` : ''}` : ' '}</Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.ivory }}>
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <PressableScale onPress={goBack} accessibilityRole="button" accessibilityLabel="Go back" style={styles.back} scaleTo={0.9}>
          <ChevronLeft size={22} color={colors.burgundy} />
        </PressableScale>
        <View style={styles.field}>
          <SearchIcon size={18} color={colors.roseGray} />
          <TextInput
            value={filters.query}
            onChangeText={(query) => set({ query })}
            placeholder="Name, brand, note or family"
            placeholderTextColor="#B09AA1"
            autoFocus
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            maxLength={80}
            style={styles.input}
            accessibilityLabel="Search fragrances"
          />
          {filters.query ? (
            <PressableScale onPress={() => set({ query: '' })} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search" scaleTo={0.85}>
              <X size={18} color={colors.roseGray} />
            </PressableScale>
          ) : null}
        </View>
        <PressableScale onPress={() => setSheet(true)} accessibilityRole="button" accessibilityLabel={`Filters${refinements ? `, ${refinements} active` : ''}`} style={styles.filter} scaleTo={0.9}>
          <SlidersHorizontal size={19} color={colors.burgundy} />
          {refinements > 0 ? <View style={styles.dot}><Text style={styles.dotText}>{refinements}</Text></View> : null}
        </PressableScale>
      </View>

      {hasInput ? (
        <ProductGrid
          data={results}
          header={header}
          onClearFilters={() => setFilters(DEFAULT_FILTERS)}
          emptyMessage={`Nothing matches${filters.query.trim() ? ` “${filters.query.trim()}”` : ''}. Try a note like rose or vanilla, a brand, or remove some filters.`}
        />
      ) : (
        <ScrollView contentContainerStyle={{ padding: PAGE_PADDING, gap: 28, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
          <View style={{ gap: 12 }}>
            <Text variant="label">Popular notes</Text>
            <View style={styles.wrap}>{IDEAS.map((i) => <Chip key={i} label={i} onPress={() => set({ query: i })} />)}</View>
          </View>
          <View style={{ gap: 12 }}>
            <Text variant="label">Browse by family</Text>
            <View style={styles.wrap}>{families.map((f) => <Chip key={f} label={f} onPress={() => set({ families: [f] })} />)}</View>
          </View>
          <View style={{ gap: 12 }}>
            <Text variant="label">Collections</Text>
            <View style={styles.wrap}>
              <Chip label="For Her" onPress={() => set({ gender: 'Her' })} />
              <Chip label="For Him" onPress={() => set({ gender: 'Him' })} />
              <Chip label="Unisex" onPress={() => set({ gender: 'Unisex' })} />
              <Chip label="Bestsellers" onPress={() => set({ bestsellerOnly: true })} />
            </View>
          </View>
        </ScrollView>
      )}
      <FilterSheet visible={sheet} onClose={() => setSheet(false)} products={products} value={filters} onApply={setFilters} />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: PAGE_PADDING - 6, paddingBottom: 12 },
  back: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  field: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.pill },
  input: { flex: 1, fontFamily: fonts.sans, fontSize: 15, color: colors.ink, paddingVertical: 0 },
  filter: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, borderColor: colors.burgundy, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.berry, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  dotText: { fontFamily: fonts.sansSemi, fontSize: 10, color: colors.ivory },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
