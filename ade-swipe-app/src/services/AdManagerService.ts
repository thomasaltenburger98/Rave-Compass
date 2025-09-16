import mobileAds from 'react-native-google-mobile-ads';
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
      return;
    }

    try {
      console.log('Initializing Google Mobile Ads SDK...');
      await mobileAds().initialize();
      this.isInitialized = true;
      console.log('Google Mobile Ads SDK initialized successfully');
    } catch (error) {
      console.error('Failed to initialize Google Mobile Ads SDK:', error);
      // Continue without ads for development
      this.isInitialized = true;
    }
  }

  async loadNativeVideoAd(): Promise<any> {
    const cacheKey = 'native_video_main';

    // Check cache first
    const cachedAd = this.cachedAds.get(cacheKey);
    if (cachedAd) {
      console.log('Using cached ad');
      return cachedAd;
    }

    try {
      const adUnitId = getNativeVideoAdUnitId();
      console.log('Loading native video ad with unit ID:', adUnitId);

      // For development, return a mock ad object
      const mockAd = {
        adUnitId,
        loaded: true,
        type: 'native_video',
        mockData: true,
        headline: 'Sample Ad Headline',
        body: 'This is a sample ad body text for testing purposes.',
        advertiser: 'Sample Advertiser',
        mediaView: null,
      };

      return new Promise((resolve) => {
        // Simulate ad loading time
        setTimeout(() => {
          console.log('Mock native video ad loaded successfully');
          this.cachedAds.set(cacheKey, mockAd);
          resolve(mockAd);
        }, 1000);
      });
    } catch (error) {
      console.error('Error creating native video ad:', error);
      throw { code: 'CREATE_FAILED', message: 'Failed to create ad request', type: 'SDK_ERROR' as const };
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

  handleVideoLifecycle(callbacks: VideoLifecycleEvents): void {
    console.log('Setting up video lifecycle callbacks');

    // Mock video lifecycle for testing
    if (callbacks.onVideoStart) {
      setTimeout(() => callbacks.onVideoStart(), 500);
    }

    if (callbacks.onVideoProgress) {
      let progress = 0;
      const duration = 12; // 12 seconds
      const interval = setInterval(() => {
        progress += 0.1;
        callbacks.onVideoProgress(progress, duration);
        if (progress >= duration) {
          clearInterval(interval);
          if (callbacks.onVideoEnd) {
            callbacks.onVideoEnd();
          }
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