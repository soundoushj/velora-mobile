import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { Heart } from 'lucide-react-native';
import { colors } from '../constants/theme';
import { useShop } from '../context/ShopContext';

export function FavoriteButton({ id, size = 38, floating = true }: { id: string; size?: number; floating?: boolean }) {
  const { isFavorite, toggleFavorite } = useShop();
  const active = isFavorite(id);
  const pop = useRef(new Animated.Value(1)).current;
  const onPress = () => {
    toggleFavorite(id);
    Animated.sequence([
      Animated.timing(pop, { toValue: 1.3, duration: 110, useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, useNativeDriver: true, bounciness: 12 }),
    ]).start();
  };
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={active ? 'Remove from favorites' : 'Add to favorites'}
      accessibilityState={{ selected: active }}
      style={[floating && styles.floating, { width: size, height: size, borderRadius: size / 2 }]}
    >
      <Animated.View style={{ transform: [{ scale: pop }], alignItems: 'center', justifyContent: 'center', flex: 1 }}>
        <Heart size={size * 0.5} color={active ? colors.ruby : colors.burgundy} fill={active ? colors.ruby : 'transparent'} strokeWidth={1.6} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  floating: { backgroundColor: 'rgba(255,255,255,0.92)', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
});
