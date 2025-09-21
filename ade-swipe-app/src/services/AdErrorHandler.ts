import { AdError } from '@/types/adTypes';

export interface AdErrorHandler {
  handleNoAdAvailable(): void;
  handleNetworkError(): void;
  handleVideoPlaybackError(): void;
  handleTimeout(): void;
  handleSDKError(error: Error): void;
}

export class AdErrorHandlerService implements AdErrorHandler {
  private onFallback: () => void;
  private onError: (error: string) => void;

  constructor(onFallback: () => void, onError: (error: string) => void) {
    this.onFallback = onFallback;
    this.onError = onError;
  }

  handleNoAdAvailable(): void {
    console.warn('No ads available - falling back to loading state');
    this.onError('No ads available');
    // Use fallback loading state for minimum display time
    setTimeout(this.onFallback, 10000); // 10 second minimum
  }

  handleNetworkError(): void {
    console.error('Network error loading ad - falling back');
    this.onError('Network connection issue');
    // Immediate fallback for network issues
    setTimeout(this.onFallback, 2000);
  }

  handleVideoPlaybackError(): void {
    console.error('Video playback error - falling back');
    this.onError('Video playback failed');
    // Quick fallback for video issues
    setTimeout(this.onFallback, 1000);
  }

  handleTimeout(): void {
    console.error('Ad request timeout - falling back');
    this.onError('Request timed out');
    // Immediate fallback for timeouts
    this.onFallback();
  }

  handleSDKError(error: Error): void {
    console.error('Google Mobile Ads SDK error:', error);
    this.onError('Ad service unavailable');
    // Immediate fallback for SDK issues
    this.onFallback();
  }

  static createErrorFromCode(code: string, message: string): AdError {
    let type: AdError['type'] = 'SDK_ERROR';

    switch (code) {
      case 'NETWORK_ERROR':
      case 'NO_NETWORK':
        type = 'NETWORK';
        break;
      case 'NO_AD':
      case 'NO_INVENTORY':
        type = 'NO_AD';
        break;
      case 'VIDEO_ERROR':
      case 'MEDIA_ERROR':
        type = 'VIDEO_PLAYBACK';
        break;
      case 'TIMEOUT':
        type = 'TIMEOUT';
        break;
      default:
        type = 'SDK_ERROR';
    }

    return {
      code,
      message,
      type,
    };
  }
}