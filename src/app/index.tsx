import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { colors } from '../constants/theme';
import { Text } from '../components/Text';
import { Wordmark } from '../components/Wordmark';

const LOGO = require('../../assets/brand/logo.png');
const SPLASH_MS = 2600;

/** Branded intro. The catalogue keeps loading in the background (ShopProvider) while this plays. */
export default function Splash() {
  const router = useRouter();
  const logo = useRef(new Animated.Value(0)).current;
  const word = useRef(new Animated.Value(0)).current;
  const line = useRef(new Animated.Value(0)).current;
  const tag = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.timing(logo, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.parallel([
        Animated.timing(word, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(line, { toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]),
      Animated.timing(tag, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]).start();
    const t = setTimeout(() => router.replace('/(tabs)'), SPLASH_MS);
    return () => clearTimeout(t);
  }, [logo, word, line, tag, router]);

  return (
    <View style={styles.root} accessibilityLabel="Velora. Scents for your story.">
      <LinearGradient colors={[colors.ivory, colors.mist, colors.blush]} style={StyleSheet.absoluteFill} />
      <Animated.View style={{ opacity: logo, transform: [{ scale: logo.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) }] }}>
        <Image source={LOGO} style={styles.logo} contentFit="contain" />
      </Animated.View>
      <Animated.View style={{ opacity: word, marginTop: 6, transform: [{ translateY: word.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>
        <Wordmark size={40} spacing={0.3} />
      </Animated.View>
      <Animated.View style={[styles.line, { transform: [{ scaleX: line }] }]} />
      <Animated.View style={{ opacity: tag }}>
        <Text variant="script" style={{ fontSize: 34 }}>Scents for your story</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: colors.ivory },
  logo: { width: 190, height: 190 },
  line: { width: 90, height: 1, backgroundColor: colors.gold, marginVertical: 4 },
});
