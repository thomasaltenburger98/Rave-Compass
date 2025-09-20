import { Platform } from 'react-native';

const TEST_INTERSTITIAL_UNIT_IDS: Record<string, string> = {
  ios: 'ca-app-pub-3940256099942544/5135589807',
  android: 'ca-app-pub-3940256099942544/1033173712',
};

const PRODUCTION_INTERSTITIAL_UNIT_IDS: Record<string, string | undefined> = {
  ios: process.env.EXPO_PUBLIC_ADMOB_IOS_INTERSTITIAL_ID,
  android: process.env.EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID,
};

const useTestIds = () => {
  if (__DEV__) {
    return true;
  }

  if (process.env.EXPO_PUBLIC_ADMOB_USE_TEST_IDS === 'true') {
    return true;
  }

  return false;
};

export const getInterstitialAdUnitId = (): string => {
  const platformKey = Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : undefined;

  if (!platformKey) {
    return '';
  }

  if (useTestIds()) {
    return TEST_INTERSTITIAL_UNIT_IDS[platformKey];
  }

  return PRODUCTION_INTERSTITIAL_UNIT_IDS[platformKey] ?? '';
};

export const isAdMobSupportedPlatform = () => Platform.OS === 'ios' || Platform.OS === 'android';
