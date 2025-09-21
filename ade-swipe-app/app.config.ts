import { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'ade-swipe-app',
  slug: 'ade-swipe-app',
  scheme: 'adeswipe',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  newArchEnabled: true,
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#ffffff',
  },
  extra: {
    API_BASE_URL: process.env.API_BASE_URL ?? 'http://localhost:3000/api',
    SOUNDCLOUD_OEMBED_URL: process.env.SOUNDCLOUD_OEMBED_URL ?? 'https://soundcloud.com/oembed',
  },
  plugins: [
    'expo-dev-client',
    'expo-router',
    'expo-font',
    [
      'expo-notifications',
      {
        sounds: ['notification_sound.wav'],
        icon: './assets/notification-icon.png',
        color: '#ffffff',
      },
    ],
    [
      'expo-location',
      {
        locationAlwaysAndWhenInUsePermission: 'Allow $(PRODUCT_NAME) to use your location to show nearby events and calculate ETAs.',
        locationAlwaysPermission: 'Allow $(PRODUCT_NAME) to use your location in the background to provide location-based updates.',
        locationWhenInUsePermission: 'Allow $(PRODUCT_NAME) to use your location to show nearby events.',
        isIosBackgroundLocationEnabled: true,
        isAndroidBackgroundLocationEnabled: true,
      },
    ],
    [
      'expo-background-fetch',
      {
        minimumInterval: 900, // 15 minutes minimum
      },
    ],
  ],
  ios: {
    bundleIdentifier: 'com.anonymous.adeswipeapp',
    entitlements: {
      'aps-environment': 'development',
    },
    infoPlist: {
      // Allow canOpenURL/openURL checks for YouTube
      LSApplicationQueriesSchemes: ['youtube'],
      UIBackgroundModes: [
        'location',
        'background-fetch',
        'background-processing',
        'remote-notification',
      ],
      NSLocationAlwaysAndWhenInUseUsageDescription: 'ADE Swipe App needs access to location to show nearby events and provide location-based features.',
      NSLocationAlwaysUsageDescription: 'ADE Swipe App needs background location access to provide location updates even when the app is not active.',
      NSLocationWhenInUseUsageDescription: 'ADE Swipe App needs access to location to show nearby events and provide location-based features.',
      NSUserNotificationsUsageDescription: 'ADE Swipe App sends notifications to remind you about upcoming events.',
    },
    supportsTablet: true,
  },
  android: {
    package: 'com.anonymous.adeswipeapp',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#ffffff',
    },
    edgeToEdge: true,
    permissions: [
      'ACCESS_FINE_LOCATION',
      'ACCESS_COARSE_LOCATION',
      'ACCESS_BACKGROUND_LOCATION',
      'WAKE_LOCK',
      'FOREGROUND_SERVICE',
    ],
  },
  web: {
    favicon: './assets/favicon.png',
  },
  experiments: {
    typedRoutes: true,
  },
};

export default config;
