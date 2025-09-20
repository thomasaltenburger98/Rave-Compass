declare module 'expo-ads-admob' {
  type RequestAdOptions = {
    servePersonalizedAds?: boolean;
  };

  export const AdMobInterstitial: {
    setAdUnitID: (adUnitID: string) => void;
    requestAdAsync: (options?: RequestAdOptions) => Promise<void>;
    showAdAsync: () => Promise<void>;
    dismissAdAsync?: () => Promise<void>;
    removeAllListeners?: () => void;
  };

  export const setTestDeviceIDAsync: (testDeviceIDs: string[] | string) => Promise<void>;
}
