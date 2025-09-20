import { ExpoConfig } from 'expo/config';

const admobPluginConfig = (() => {
  try {
    require.resolve('expo-ads-admob');

    return [
      'expo-ads-admob',
      {
        userTrackingUsageDescription:
          'Rave Radar uses your data to deliver relevant festival recommendations and advertising experiences.',
        appIdAndroid: process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID ?? 'ca-app-pub-3940256099942544~3347511713',
        appIdIOS: process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID ?? 'ca-app-pub-3940256099942544~1458002511',
      } as Record<string, unknown>,
    ] as [string, Record<string, unknown>];
  } catch {
    return null;
  }
})();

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
    ...(admobPluginConfig ? [admobPluginConfig] : []),
  ],
  ios: {
    bundleIdentifier: 'com.tomaltenburger.raveradar',
    googleMobileAdsAppId: process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID ?? 'ca-app-pub-3940256099942544~1458002511',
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
  } as any,
  android: {
    package: 'com.anonymous.raveradar',
    googleMobileAdsAppId: process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID ?? 'ca-app-pub-3940256099942544~3347511713',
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
  } as any,
  web: {
    favicon: './assets/favicon.png',
  },
  experiments: {
    typedRoutes: true,
  },
};

export default config;
