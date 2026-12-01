import React, { useEffect } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
// Only the weights the design uses are imported (from per-weight subpaths), so the app does not bundle ~40 unused font files.
import { CormorantGaramond_400Regular } from '@expo-google-fonts/cormorant-garamond/400Regular';
import { CormorantGaramond_500Medium } from '@expo-google-fonts/cormorant-garamond/500Medium';
import { CormorantGaramond_600SemiBold } from '@expo-google-fonts/cormorant-garamond/600SemiBold';
import { CormorantGaramond_500Medium_Italic } from '@expo-google-fonts/cormorant-garamond/500Medium_Italic';
import { Inter_300Light } from '@expo-google-fonts/inter/300Light';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { PinyonScript_400Regular } from '@expo-google-fonts/pinyon-script/400Regular';
import { colors } from '../constants/theme';
import { ShopProvider } from '../context/ShopContext';
import { Toast } from '../components/Toast';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [loaded, error] = useFonts({
    CormorantGaramond_400Regular, CormorantGaramond_500Medium, CormorantGaramond_600SemiBold, CormorantGaramond_500Medium_Italic,
    Inter_300Light, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, PinyonScript_400Regular,
  });

  useEffect(() => {
    // If a font fails to load the app still opens (with system fonts) instead of staying on the splash forever.
    if (loaded || error) SplashScreen.hideAsync().catch(() => undefined);
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <ShopProvider>
      <View style={{ flex: 1, backgroundColor: colors.ivory }}>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.ivory }, animation: 'slide_from_right' }}>
          <Stack.Screen name="index" options={{ animation: 'fade' }} />
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="order-confirmation" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="search" options={{ animation: 'fade_from_bottom' }} />
        </Stack>
        <Toast />
      </View>
    </ShopProvider>
  );
}
