import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Velora mobile — Expo configuration.
 *
 * Android blocks plain `http://` traffic in release builds (APK). If you point EXPO_PUBLIC_API_URL at a
 * local/LAN backend (http://192.168.x.x:5000/api) the APK needs "cleartext" traffic enabled, so we switch it
 * on automatically ONLY when the API URL starts with http://. With an https:// backend it stays off (safer).
 */
const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? '';
const usesCleartextTraffic = apiUrl.startsWith('http://');

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Velora',
  slug: 'velora-mobile',
  scheme: 'velora',
  version: '1.0.1',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  backgroundColor: '#FFFAF7',
  android: {
    package: 'com.velora.mobile',
    versionCode: 2,
    adaptiveIcon: {
      backgroundColor: '#FFFAF7',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    softwareKeyboardLayoutMode: 'resize',
    predictiveBackGestureEnabled: false,
  },
  ios: {
    bundleIdentifier: 'com.velora.mobile',
    supportsTablet: false,
  },
  plugins: [
    'expo-router',
    'expo-font',
    'expo-image',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: '#FFFAF7',
      },
    ],
    ['expo-build-properties', { android: { usesCleartextTraffic } }],
  ],
    extra: {
    ...config.extra,
    eas: {
      projectId: '50639842-5a05-4d48-9bf9-254061a4f32a',
    },
  },
  experiments: { typedRoutes: true },
});
