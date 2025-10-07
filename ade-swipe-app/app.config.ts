import { ExpoConfig } from 'expo/config';

const isProdBuild =
  process.env.EAS_BUILD_PROFILE === 'production' ||
  process.env.NODE_ENV === 'production';

const config: ExpoConfig = {
  name: 'Rave Compass',
  slug: 'rave-compass',
  platforms: ['ios', 'android'],
  scheme: 'ravecompass',
  version: '1.2.1',
  // Top-level runtimeVersion ensures both iOS and Android builds receive only compatible OTA updates
  runtimeVersion: '1.2.1',
  orientation: 'portrait',
  icon: './icon.png',
  userInterfaceStyle: 'light',
  newArchEnabled: true,
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#ffffff',
  },
  extra: {
    API_BASE_URL: process.env.API_BASE_URL ?? 'https://ade-swipe-festival-app-production.up.railway.app/api',
    SOUNDCLOUD_OEMBED_URL: process.env.SOUNDCLOUD_OEMBED_URL ?? 'https://soundcloud.com/oembed',
    eas: {
      projectId: 'dbf436a2-ffb8-4f6d-be71-7c20aec3594a',
    },
  },
  plugins: [
    'expo-dev-client',
    'expo-router',
    'expo-font',
    'expo-notifications',
    'expo-background-task',
    'expo-build-properties',
    'expo-secure-store',
    [
      'expo-location',
      {
        locationAlwaysAndWhenInUsePermission: 'Allow $(PRODUCT_NAME) to use your location in the background to notify you when to leave for events and give location-based recommendations.',
        locationAlwaysPermission: 'Allow $(PRODUCT_NAME) to use your location in the background to notify you when to leave for events and give location-based recommendations.',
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
    [
      'react-native-google-mobile-ads',
      {
        // Google AdMob test app IDs - safe for development/testing
        androidAppId: 'ca-app-pub-2231220382533374~1836657700',
        iosAppId: 'ca-app-pub-2231220382533374~1938112949',
      },
    ],
  ],
  updates: {
    url: "https://u.expo.dev/dbf436a2-ffb8-4f6d-be71-7c20aec3594a",
    requestHeaders: {
      "expo-channel-name": "production"
    },
    // Ensure the app checks for updates on launch in production/TestFlight
    checkAutomatically: 'ON_LOAD',
  },
  ios: {
    bundleIdentifier: 'com.tomaltenburger.ravecompass',
    entitlements: {
      'aps-environment': isProdBuild ? 'production' : 'development',
    },
    infoPlist: {
      // Allow canOpenURL/openURL checks for YouTube
      LSApplicationQueriesSchemes: ['youtube', 'comgooglemaps', 'mailto'],
      UIBackgroundModes: [
        'location',
        'fetch',
        'remote-notification',
      ],
      NSLocationAlwaysAndWhenInUseUsageDescription: 'Rave Compass notifies you about events in your area, even when the app is closed. You can change this at any time in the system settings.',
      NSLocationAlwaysUsageDescription: 'Rave Compass notifies you about events in your area, even when the app is closed.',
      NSLocationWhenInUseUsageDescription: 'Rave Compass shows you events near you on the map and calculates the distance to venues.',
      NSUserNotificationsUsageDescription: 'Rave Compass sends you notifications when to leave based on live travel times.',
      GADApplicationIdentifier: 'ca-app-pub-2231220382533374~1938112949',
    },
    supportsTablet: true,
  },
  android: {
    package: 'com.anonymous.ravecompass',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#ffffff',
    },
    permissions: [
      'ACCESS_FINE_LOCATION',
      'ACCESS_COARSE_LOCATION',
      'ACCESS_BACKGROUND_LOCATION',
      'WAKE_LOCK',
      'FOREGROUND_SERVICE',
    ],
  },
  experiments: {
    typedRoutes: true,
  },
};

export default config;
