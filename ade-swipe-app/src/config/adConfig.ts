import { Platform } from 'react-native';

export interface AdUnitConfig {
  NATIVE_ADVANCED_VIDEO_IOS: string;
  NATIVE_ADVANCED_VIDEO_ANDROID: string;
  NATIVE_ADVANCED_IMAGE_IOS: string;
  NATIVE_ADVANCED_IMAGE_ANDROID: string;
}

const adConfig: Record<string, AdUnitConfig> = {
  development: {
    // Google AdMob test ad unit IDs - these are safe for testing
    NATIVE_ADVANCED_VIDEO_IOS: 'ca-app-pub-3940256099942544/2247696110',
    NATIVE_ADVANCED_VIDEO_ANDROID: 'ca-app-pub-3940256099942544/2247696110',
    NATIVE_ADVANCED_IMAGE_IOS: 'ca-app-pub-3940256099942544/2247696110',
    NATIVE_ADVANCED_IMAGE_ANDROID: 'ca-app-pub-3940256099942544/2247696110',
  },
  staging: {
    // Google AdMob test ad unit IDs for staging
    NATIVE_ADVANCED_VIDEO_IOS: 'ca-app-pub-3940256099942544/2247696110',
    NATIVE_ADVANCED_VIDEO_ANDROID: 'ca-app-pub-3940256099942544/2247696110',
    NATIVE_ADVANCED_IMAGE_IOS: 'ca-app-pub-3940256099942544/2247696110',
    NATIVE_ADVANCED_IMAGE_ANDROID: 'ca-app-pub-3940256099942544/2247696110',
  },
  production: {
    // TODO: Replace with production ad unit IDs when ready
    NATIVE_ADVANCED_VIDEO_IOS: 'ca-app-pub-2231220382533374/8311949606',
    NATIVE_ADVANCED_VIDEO_ANDROID: 'ca-app-pub-2231220382533374/7725626244',
    NATIVE_ADVANCED_IMAGE_IOS: 'ca-app-pub-2231220382533374/8311949606',
    NATIVE_ADVANCED_IMAGE_ANDROID: 'ca-app-pub-2231220382533374/7725626244',
  },
};

const getEnvironment = (): string => {
  if (__DEV__) return 'development';
  // TODO: Add proper environment detection for staging vs production
  return 'production';
};

export const getCurrentAdConfig = (): AdUnitConfig => {
  const environment = getEnvironment();
  return adConfig[environment];
};

export const getNativeVideoAdUnitId = (): string => {
  const config = getCurrentAdConfig();
  return Platform.OS === 'ios'
    ? config.NATIVE_ADVANCED_VIDEO_IOS
    : config.NATIVE_ADVANCED_VIDEO_ANDROID;
};

export const getNativeImageAdUnitId = (): string => {
  const config = getCurrentAdConfig();
  return Platform.OS === 'ios'
    ? config.NATIVE_ADVANCED_IMAGE_IOS
    : config.NATIVE_ADVANCED_IMAGE_ANDROID;
};