import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, CircleAlert, Heart } from 'lucide-react-native';
import { colors, fonts, radius, shadow } from '../constants/theme';
import { useShop } from '../context/ShopContext';
import { Text } from './Text';

/** Small confirmation that slides up above the tab bar (add to bag, favourites, limits...). */
export function Toast() {
  const { toast, toastVisible } = useShop();
  const insets = useSafeAreaInsets();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: toastVisible ? 1 : 0, useNativeDriver: true, bounciness: 6, speed: 16 }).start();
  }, [toastVisible, v]);
  const t = toast;
  if (!t) return null;
  const Icon = t.tone === 'error' ? CircleAlert : t.tone === 'info' ? Heart : Check;
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[styles.wrap, { bottom: insets.bottom + 84, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }]}
    >
      <View style={[styles.toast, t.tone === 'error' && { backgroundColor: colors.danger }]}>
        <Icon size={16} color={colors.gold} />
        <Text style={styles.text} numberOfLines={2}>{t.message}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 20, right: 20, alignItems: 'center', zIndex: 100 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.burgundy, paddingHorizontal: 18, paddingVertical: 13, borderRadius: radius.md, maxWidth: 420, ...shadow.lift },
  text: { fontFamily: fonts.sansMedium, fontSize: 13, color: colors.ivory, flexShrink: 1 },
});
