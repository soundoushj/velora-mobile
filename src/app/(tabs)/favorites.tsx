import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Heart } from 'lucide-react-native';
import { colors } from '../../constants/theme';
import { useShop } from '../../context/ShopContext';
import { plural } from '../../utils/format';
import { EmptyState } from '../../components/States';
import { ProductGrid } from '../../components/ProductGrid';
import { TabHeader } from '../../components/ScreenHeader';
import { Em } from '../../components/Text';

export default function Favorites() {
  const router = useRouter();
  const { favorites, products, status, hydrated } = useShop();
  const saved = useMemo(() => favorites.flatMap((id) => products.find((p) => p.id === id) ?? []), [favorites, products]);
  const showEmpty = hydrated && status === 'ready' && saved.length === 0;
  return (
    <View style={{ flex: 1, backgroundColor: colors.ivory }}>
      <TabHeader subtitle={saved.length ? plural(saved.length, 'saved fragrance') : 'Wishlist'} title={<>Your <Em>favorites</Em></>} />
      {showEmpty ? (
        <EmptyState
          icon={Heart}
          title="Nothing saved yet"
          message="Tap the heart on any fragrance to keep it here. Your favorites stay on this phone."
          actionLabel="Explore the collection"
          onAction={() => router.push('/explore')}
        />
      ) : <ProductGrid data={saved} />}
    </View>
  );
}
