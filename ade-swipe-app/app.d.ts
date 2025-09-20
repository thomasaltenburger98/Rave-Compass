/// <reference types="nativewind/types" />

declare module 'expo-ads-admob' {
  export const AdMobInterstitial: {
    setAdUnitID: (adUnitID: string) => Promise<void>;
    requestAdAsync: (options?: { servePersonalizedAds?: boolean }) => Promise<void>;
    showAdAsync: () => Promise<void>;
    dismissAdAsync: () => Promise<void>;
    removeAllListeners?: () => void;
  };

  export function setTestDeviceIDAsync(testDeviceID?: string): Promise<void>;
}


