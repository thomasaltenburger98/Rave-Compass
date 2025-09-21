import mobileAds, {
  NativeAd,
  NativeAdEventType
} from 'react-native-google-mobile-ads';
import { getNativeVideoAdUnitId } from '@/config/adConfig';
import { VideoLifecycleEvents, AdError, AdManagerConfig } from '@/types/adTypes';

export class AdManagerService {
  private static instance: AdManagerService | null = null;
  private isInitialized = false;
  private cachedAds: Map<string, any> = new Map();
  private config: AdManagerConfig = {
    minimumDisplayTime: 12, // 12 seconds minimum display
    requestTimeout: 5000, // 5 second timeout
    maxRetries: 2,
  };

  private constructor() {}

  static getInstance(): AdManagerService {
    if (!AdManagerService.instance) {
      AdManagerService.instance = new AdManagerService();
    }
    return AdManagerService.instance;
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log('Google Mobile Ads SDK already initialized');
      return;
    }

    try {
      console.log('🚀 Initializing Google Mobile Ads SDK...');
      await mobileAds().initialize();
      this.isInitialized = true;
      console.log('✅ Google Mobile Ads SDK initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize Google Mobile Ads SDK:', error);
      // Continue without ads for development
      this.isInitialized = true;
    }
  }

  async loadNativeVideoAd(): Promise<NativeAd> {
    const cacheKey = 'native_video_main';

    // Check cache first
    const cachedAd = this.cachedAds.get(cacheKey);
    if (cachedAd) {
      console.log('Using cached ad');
      return cachedAd;
    }

    try {
      const adUnitId = getNativeVideoAdUnitId();
      console.log('Loading real native video ad with unit ID:', adUnitId);

      return new Promise(async (resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Ad request timeout'));
        }, this.config.requestTimeout);

        try {
          // Create and await native ad with video support
          console.log('Creating native ad request...');
          const nativeAd = await NativeAd.createForAdRequest(adUnitId, {
            requestNonPersonalizedAdsOnly: true,
            keywords: ['music', 'festival', 'events', 'entertainment'],
          });

          clearTimeout(timeout);
          console.log('🎯 Real native video ad created and loaded successfully!');
          console.log('Ad unit ID:', adUnitId);
          console.log('Ad headline:', nativeAd.headline);
          console.log('Ad advertiser:', nativeAd.advertiser);
          console.log('Ad has media content:', nativeAd.mediaContent !== null);

          this.cachedAds.set(cacheKey, nativeAd);
          resolve(nativeAd);
        } catch (error) {
          clearTimeout(timeout);
          console.error('Native ad creation failed:', error);
          reject(new Error(`Ad creation failed: ${error.message || 'Unknown error'}`));
        }
      });
    } catch (error) {
      console.error('Error creating native video ad:', error);
      throw {
        code: 'CREATE_FAILED',
        message: 'Failed to create ad request',
        type: 'SDK_ERROR' as const
      };
    }
  }

  async preloadAds(): Promise<void> {
    try {
      console.log('Preloading ads...');
      await this.loadNativeVideoAd();
      console.log('Ads preloaded successfully');
    } catch (error) {
      console.error('Failed to preload ads:', error);
    }
  }

  handleVideoLifecycle(nativeAd: NativeAd, callbacks: VideoLifecycleEvents): void {
    console.log('Setting up real video lifecycle callbacks');

    // Listen to real ad video events
    nativeAd.addAdEventListener(NativeAdEventType.VIDEO_PLAYED, () => {
      console.log('Real video ad started playing');
      if (callbacks.onVideoStart) {
        callbacks.onVideoStart();
      }
    });

    nativeAd.addAdEventListener(NativeAdEventType.VIDEO_PAUSED, () => {
      console.log('Real video ad paused');
      if (callbacks.onVideoPause) {
        callbacks.onVideoPause();
      }
    });

    nativeAd.addAdEventListener(NativeAdEventType.VIDEO_ENDED, () => {
      console.log('Real video ad ended');
      if (callbacks.onVideoEnd) {
        callbacks.onVideoEnd();
      }
    });

    nativeAd.addAdEventListener(NativeAdEventType.VIDEO_MUTED, () => {
      console.log('Real video ad muted');
      if (callbacks.onVideoMute) {
        callbacks.onVideoMute();
      }
    });

    nativeAd.addAdEventListener(NativeAdEventType.VIDEO_UNMUTED, () => {
      console.log('Real video ad unmuted');
    });

    nativeAd.addAdEventListener(NativeAdEventType.IMPRESSION, () => {
      console.log('Real ad impression recorded');
    });

    nativeAd.addAdEventListener(NativeAdEventType.CLICKED, () => {
      console.log('Real ad clicked');
    });

    // For progress tracking, we'll still use our minimum display timer
    // since real video progress events are limited in the SDK
    if (callbacks.onVideoProgress) {
      let elapsed = 0;
      const duration = this.config.minimumDisplayTime;
      const interval = setInterval(() => {
        elapsed += 0.1;
        callbacks.onVideoProgress(elapsed, duration);
        if (elapsed >= duration) {
          clearInterval(interval);
        }
      }, 100);
    }
  }

  cleanup(): void {
    console.log('Cleaning up AdManagerService resources');
    this.cachedAds.clear();
  }

  getConfig(): AdManagerConfig {
    return { ...this.config };
  }
}

export default AdManagerService.getInstance();