import { ExpoConfig } from 'expo/config';

const iosAdMobAppId = process.env.IOS_ADMOB_APP_ID ?? 'ca-app-pub-3940256099942544~1458002511';
const androidAdMobAppId = process.env.ANDROID_ADMOB_APP_ID ?? 'ca-app-pub-3940256099942544~3347511713';
const iosInterstitialAdUnitId = process.env.IOS_ADMOB_INTERSTITIAL_UNIT_ID ?? 'ca-app-pub-3940256099942544/1033173712';
const androidInterstitialAdUnitId = process.env.ANDROID_ADMOB_INTERSTITIAL_UNIT_ID ?? 'ca-app-pub-3940256099942544/1033173712';
const admobEnvironment = process.env.ADMOB_ENVIRONMENT ?? 'development';

const config: ExpoConfig = {
  name: 'Rave Radar',
  slug: 'rave-radar',
  scheme: 'raveradar',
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
    API_BASE_URL: process.env.API_BASE_URL ?? 'https://your-production-api.com/api',
    SOUNDCLOUD_OEMBED_URL: process.env.SOUNDCLOUD_OEMBED_URL ?? 'https://soundcloud.com/oembed',
    admob: {
      environment: admobEnvironment,
      iosAppId: iosAdMobAppId,
      androidAppId: androidAdMobAppId,
      iosInterstitialAdUnitId,
      androidInterstitialAdUnitId,
    },
    eas: {
      projectId: 'dbf436a2-ffb8-4f6d-be71-7c20aec3594a',
    },
  },
  plugins: [
    'expo-dev-client',
    'expo-router',
    'expo-font',
    [
      'expo-location',
      {
        locationAlwaysAndWhenInUsePermission: 'Allow $(PRODUCT_NAME) to use your location in the background to notify you when to leave for events and show live crowd maps.',
        locationAlwaysPermission: 'Allow $(PRODUCT_NAME) to use your location in the background to notify you when to leave for events and show live crowd maps.',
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
      'expo-ads-admob',
      {
        userTrackingPermission:
          'This identifier will be used to deliver personalized ads tailored to you.',
        appIdAndroid: androidAdMobAppId,
        appIdIos: iosAdMobAppId,
      },
    ],
  ],
  ios: {
    bundleIdentifier: 'com.tomaltenburger.raveradar',
    config: {
      googleMobileAdsAppId: iosAdMobAppId,
    },
    infoPlist: {
      // Allow canOpenURL/openURL checks for YouTube
      LSApplicationQueriesSchemes: ['youtube'],
      UIBackgroundModes: [
        'location',
        'fetch',
      ],
      NSLocationAlwaysAndWhenInUseUsageDescription: 'Rave Radar needs access to location to show nearby events and provide location-based features.',
      NSLocationAlwaysUsageDescription: 'Rave Radar needs background location access to provide location updates even when the app is not active.',
      NSLocationWhenInUseUsageDescription: 'Rave Radar needs access to location to show nearby events and provide location-based features.',
    },
    supportsTablet: true,
  },
  android: {
    package: 'com.anonymous.raveradar',
    config: {
      googleMobileAdsAppId: androidAdMobAppId,
    },
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#ffffff',
    },
    edgeToEdgeEnabled: true,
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
