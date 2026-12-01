import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SlidersHorizontal } from 'lucide-react-native';
import { colors, fonts, PAGE_PADDING, radius } from '../constants/theme';
import { useShop } from '../context/ShopContext';
import { activeFilterCount, applyFilters, DEFAULT_FILTERS, familiesOf, SORT_LABELS } from '../utils/search';
import { plural } from '../utils/format';
import { GENDERS, type FilterState, type Gender } from '../types';
import { Chip } from './Chip';
import { FilterSheet } from './FilterSheet';
import { PressableScale } from './PressableScale';
import { ProductGrid } from './ProductGrid';
import { Text } from './Text';

const genderLabel = (g: Gender | 'All') => (g === 'All' ? 'All' : g === 'Unisex' ? 'Unisex' : `For ${g}`);

/**
 * The browsing experience shared by the Explore tab and the For Her / For Him / Unisex screens:
 * collection switcher, family chips, filters sheet, sort and the product grid.
 */
export function CollectionBrowser({ lockedGender, top }: { lockedGender?: Gender; top?: React.ReactElement }) {
  const { products, status } = useShop();
  const [filters, setFilters] = useState<FilterState>({ ...DEFAULT_FILTERS, gender: lockedGender ?? 'All' });
  const [sheet, setSheet] = useState(false);
  const effective = useMemo<FilterState>(() => (lockedGender ? { ...filters, gender: lockedGender } : filters), [filters, lockedGender]);

  const scope = useMemo(() => (effective.gender === 'All' ? products : products.filter((p) => p.gender === effective.gender)), [products, effective.gender]);
  const shown = useMemo(() => applyFilters(products, effective), [products, effective]);
  const families = useMemo(() => familiesOf(scope), [scope]);
  const refinements = activeFilterCount(effective, { genderLocked: !!lockedGender });
  const clear = () => setFilters({ ...DEFAULT_FILTERS, gender: lockedGender ?? 'All' });

  const header = (
    <View style={{ gap: 14, paddingBottom: 18 }}>
      {top}
      {!lockedGender ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {(['All', ...GENDERS] as const).map((g) => (
            <Chip key={g} label={genderLabel(g)} active={filters.gender === g} onPress={() => setFilters((f) => ({ ...f, gender: g, families: [] }))} />
          ))}
        </ScrollView>
      ) : null}
      {status === 'ready' && families.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {families.map((f) => (
            <Chip key={f} label={f} active={filters.families.includes(f)}
              onPress={() => setFilters((s) => ({ ...s, families: s.families.includes(f) ? s.families.filter((x) => x !== f) : [...s.families, f] }))} />
          ))}
        </ScrollView>
      ) : null}
      <View style={styles.bar}>
        <Text variant="small" accessibilityLiveRegion="polite">
          {status === 'ready' ? plural(shown.length, 'fragrance') : ' '}{effective.sort !== 'featured' ? `  ·  ${SORT_LABELS[effective.sort]}` : ''}
        </Text>
        <PressableScale onPress={() => setSheet(true)} accessibilityRole="button" accessibilityLabel={`Filters and sort${refinements ? `, ${refinements} active` : ''}`} style={styles.filterBtn} scaleTo={0.94}>
          <SlidersHorizontal size={15} color={colors.burgundy} />
          <Text style={styles.filterText}>Filter & Sort</Text>
          {refinements > 0 ? <View style={styles.dot}><Text style={styles.dotText}>{refinements}</Text></View> : null}
        </PressableScale>
      </View>
    </View>
  );

  return (
    <>
      <ProductGrid data={shown} header={header} onClearFilters={refinements || filters.families.length ? clear : undefined} />
      <FilterSheet visible={sheet} onClose={() => setSheet(false)} products={scope.length ? scope : products} value={effective} onApply={setFilters} genderLocked={!!lockedGender} />
    </>
  );
}

const styles = StyleSheet.create({
  chips: { gap: 8, paddingHorizontal: PAGE_PADDING },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAGE_PADDING },
  filterBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 38, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.burgundy },
  filterText: { fontFamily: fonts.sansMedium, fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', color: colors.burgundy },
  dot: { minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.berry, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  dotText: { fontFamily: fonts.sansSemi, fontSize: 10, color: colors.ivory },
});
