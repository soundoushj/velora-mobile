import React from 'react';
import { FlatList, RefreshControl, View, useWindowDimensions } from 'react-native';
import { SearchX } from 'lucide-react-native';
import { colors, PAGE_PADDING } from '../constants/theme';
import { useShop } from '../context/ShopContext';
import type { Product } from '../types';
import { FadeIn } from './FadeIn';
import { ProductCard } from './ProductCard';
import { CatalogueError, EmptyState, OfflineBanner, ProductGridSkeleton } from './States';

const GAP = 14;

/** Two-column grid with every catalogue state handled: loading skeleton, error + retry, empty result, offline copy. */
export function ProductGrid({ data, header, onClearFilters, bottomExtra = 0, emptyMessage }: {
  data: Product[]; header?: React.ReactElement; onClearFilters?: () => void; bottomExtra?: number; emptyMessage?: string;
}) {
  const { width } = useWindowDimensions();
  const { status, errorMessage, reload, refreshing, offlineCopy, products } = useShop();
  const cardW = (width - PAGE_PADDING * 2 - GAP) / 2;

  const empty = status === 'loading' ? <ProductGridSkeleton />
    : status === 'error' ? <CatalogueError message={errorMessage} onRetry={reload} />
    : products.length === 0 ? <EmptyState icon={SearchX} title="No fragrances yet" message="The collection is empty at the moment. Please check back soon." actionLabel="Refresh" onAction={reload} />
    : <EmptyState icon={SearchX} title="No matches" message={emptyMessage ?? 'No fragrance matches your search. Try fewer filters or a different word.'} actionLabel={onClearFilters ? 'Clear filters' : undefined} onAction={onClearFilters} />;

  return (
    <FlatList
      data={status === 'ready' ? data : []}
      keyExtractor={(p) => p.id}
      numColumns={2}
      columnWrapperStyle={{ gap: GAP, paddingHorizontal: PAGE_PADDING }}
      contentContainerStyle={{ paddingBottom: 40 + bottomExtra, rowGap: GAP }}
      ListHeaderComponent={<View>{offlineCopy ? <OfflineBanner onRetry={reload} /> : null}{header}</View>}
      ListEmptyComponent={empty}
      renderItem={({ item, index }) => (
        <FadeIn delay={Math.min(index, 8) * 45} distance={10}><ProductCard product={item} width={cardW} /></FadeIn>
      )}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} tintColor={colors.berry} colors={[colors.berry]} />}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      initialNumToRender={8}
      windowSize={7}
      removeClippedSubviews
    />
  );
}

