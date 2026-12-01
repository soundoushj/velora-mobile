import React, { useRef, useEffect } from 'react';
import { Animated, StyleSheet, View, type ColorValue } from 'react-native';
import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Compass, Heart, House, ShoppingBag, type LucideIcon } from 'lucide-react-native';
import { colors, fonts } from '../../constants/theme';
import { useShop } from '../../context/ShopContext';

function TabIcon({ Icon, focused, color }: { Icon: LucideIcon; focused: boolean; color: ColorValue }) {
  const v = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => { Animated.spring(v, { toValue: focused ? 1 : 0, useNativeDriver: true, bounciness: 8 }).start(); }, [focused, v]);
  return (
    <View style={styles.iconWrap}>
      <Animated.View style={[styles.indicator, { opacity: v, transform: [{ scaleX: v }] }]} />
      <Animated.View style={{ transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }] }}>
        <Icon size={23} color={String(color)} strokeWidth={focused ? 1.9 : 1.5} />
      </Animated.View>
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { bagCount, favorites } = useShop();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.rubyNoir,
        tabBarInactiveTintColor: '#A58E95',
        tabBarLabelStyle: { fontFamily: fonts.sansMedium, fontSize: 9.5, letterSpacing: 1.6, textTransform: 'uppercase', marginTop: 2 },
        tabBarStyle: { backgroundColor: colors.ivory, borderTopColor: colors.line, borderTopWidth: StyleSheet.hairlineWidth, height: 62 + insets.bottom, paddingBottom: insets.bottom + 6, paddingTop: 6, elevation: 12 },
        tabBarBadgeStyle: { backgroundColor: colors.berry, color: colors.ivory, fontFamily: fonts.sansSemi, fontSize: 10, minWidth: 18, height: 18, lineHeight: 17 },
        sceneStyle: { backgroundColor: colors.ivory },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: (p) => <TabIcon Icon={House} {...p} />, tabBarAccessibilityLabel: 'Home' }} />
      <Tabs.Screen name="explore" options={{ title: 'Explore', tabBarIcon: (p) => <TabIcon Icon={Compass} {...p} />, tabBarAccessibilityLabel: 'Explore' }} />
      <Tabs.Screen name="favorites" options={{ title: 'Favorites', tabBarIcon: (p) => <TabIcon Icon={Heart} {...p} />, tabBarAccessibilityLabel: `Favorites, ${favorites.length} saved` }} />
      <Tabs.Screen
        name="bag"
        options={{
          title: 'Bag',
          tabBarIcon: (p) => <TabIcon Icon={ShoppingBag} {...p} />,
          tabBarBadge: bagCount > 0 ? (bagCount > 99 ? '99+' : bagCount) : undefined,
          tabBarAccessibilityLabel: `Bag, ${bagCount} ${bagCount === 1 ? 'item' : 'items'}`,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: { alignItems: 'center', justifyContent: 'center', width: 44, height: 30 },
  indicator: { position: 'absolute', top: -9, width: 22, height: 2, borderRadius: 1, backgroundColor: colors.gold },
});
