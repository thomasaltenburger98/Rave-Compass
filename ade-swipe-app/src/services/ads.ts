import { Platform } from 'react-native';
import Constants from 'expo-constants';

const TEST_APP_IDS = {
  ios: 'ca-app-pub-3940256099942544~1458002511',
  android: 'ca-app-pub-3940256099942544~3347511713',
} as const;

const TEST_INTERSTITIAL_ID = 'ca-app-pub-3940256099942544/1033173712';

type AdMobExtraConfig = {
  environment?: string;
  iosAppId?: string;
  androidAppId?: string;
  iosInterstitialAdUnitId?: string;
  androidInterstitialAdUnitId?: string;
  servePersonalizedAds?: boolean;
};

type ExpoExtraWithAdMob = {
  admob?: AdMobExtraConfig;
};

const getAdMobExtraConfig = (): AdMobExtraConfig => {
  const extra = (Constants.expoConfig?.extra ?? {}) as ExpoExtraWithAdMob;
  return extra.admob ?? {};
};

export const isAdMobProduction = (): boolean => {
  const { environment } = getAdMobExtraConfig();
  return environment === 'production';
};

export const getAdMobAppId = (): string => {
  const config = getAdMobExtraConfig();
  if (isAdMobProduction()) {
    return Platform.OS === 'ios' ? config.iosAppId ?? TEST_APP_IDS.ios : config.androidAppId ?? TEST_APP_IDS.android;
  }

  return Platform.OS === 'ios' ? TEST_APP_IDS.ios : TEST_APP_IDS.android;
};

export const getInterstitialAdUnitId = (): string => {
  const config = getAdMobExtraConfig();
  if (isAdMobProduction()) {
    return Platform.OS === 'ios'
      ? config.iosInterstitialAdUnitId ?? TEST_INTERSTITIAL_ID
      : config.androidInterstitialAdUnitId ?? TEST_INTERSTITIAL_ID;
  }

  return TEST_INTERSTITIAL_ID;
};

export const shouldServePersonalizedAds = (): boolean => {
  const config = getAdMobExtraConfig();
  return config.servePersonalizedAds ?? false;
};
