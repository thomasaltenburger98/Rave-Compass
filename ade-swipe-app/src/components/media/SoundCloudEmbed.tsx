import { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import { WebView } from 'react-native-webview';
import { usePlayerStore } from '@/state/usePlayerStore';
import { SwipeBlocker } from '@/components/swipe/SwipeCardSimple';

type Props = {
  embedHtml?: string;
  soundcloudUrl?: string;
  trackId: string;
  width?: number;
  height?: number;
  onReady?: () => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnd?: () => void;
  onError?: (error: string) => void;
  lazyLoad?: boolean;
  isVisible?: boolean;
};

export function SoundCloudEmbed({ 
  embedHtml,
  soundcloudUrl, 
  trackId, 
  width = 322, 
  height = 413,
  onReady,
  onPlay,
  onPause,
  onEnd,
  onError,
  lazyLoad = true,
  isVisible = true
}: Props) {
  const webViewRef = useRef<WebView>(null);
  //const { setProgress, current } = usePlayerStore();
  const [isLoading, setIsLoading] = useState(true);
  const [shouldLoad, setShouldLoad] = useState(!lazyLoad);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Lazy loading logic
  useEffect(() => {
    if (lazyLoad && isVisible && !shouldLoad) {
      setShouldLoad(true);
    }
  }, [lazyLoad, isVisible, shouldLoad]);

  // Generate SoundCloud embed HTML from URL if embedHtml not provided
  const generateSoundCloudEmbed = (url: string): string => {
    try {
      const embedUrl = `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&color=%23ff5500&auto_play=false&hide_related=false&show_comments=true&show_user=true&show_reposts=false&show_teaser=true`;
      
      return `<iframe width="100%" height="${height}" scrolling="no" frameborder="no" allow="autoplay" 
              src="${embedUrl}">
              </iframe>`;
    } catch (error) {
      console.error('Failed to generate SoundCloud embed:', error);
      return '';
    }
  };

  const createSoundCloudHTML = () => {
    if (!shouldLoad) return '';
    
    let finalEmbedHtml = embedHtml;
    
    // If no embedHtml provided but we have a SoundCloud URL, generate embed HTML
    if (!finalEmbedHtml && soundcloudUrl) {
      finalEmbedHtml = generateSoundCloudEmbed(soundcloudUrl);
    }
    
    if (!finalEmbedHtml) {
      setHasError(true);
      setErrorMessage('No SoundCloud embed data available');
      return '';
    }

    // Modify the embed HTML to add our custom controls and callbacks
    // TODO: remove unneccessary event listeners f.e. current time tracking etc. 
    const modifiedHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { 
              margin: 0; 
              padding: 0; 
              background: transparent;
              overflow: hidden;
            }
            iframe {
              border: none;
              width: 100%;
              height: ${height}px;
              border-radius: 12px;
            }
            .error {
              display: flex;
              align-items: center;
              justify-content: center;
              width: 100%;
              height: ${height}px;
              background: rgba(255, 85, 0, 0.1);
              border-radius: 12px;
              color: #ff5500;
              font-family: Arial, sans-serif;
              font-size: 14px;
              text-align: center;
              padding: 20px;
              box-sizing: border-box;
            }
          </style>
        </head>
        <body>
          ${finalEmbedHtml}
          <script>
            // Listen for SoundCloud widget events
            let widget;
            let progressInterval;
            let loadTimeout;
            let playAttempted = false;
            let iframeFullyLoaded = false;
            
            let currentPosition = 0;
            let currentDuration = 0;
            
            // Set timeout for loading
            loadTimeout = setTimeout(() => {
              window.ReactNativeWebView?.postMessage(JSON.stringify({ 
                type: 'error',
                error: 'SoundCloud embed failed to load within timeout',
                trackId: '${trackId}'
              }));
            }, 10000);

            function attemptAutoplay() {
              if (!playAttempted && iframeFullyLoaded) {
                playAttempted = true;
                const iframe = document.querySelector('iframe');
                if (iframe && iframe.contentWindow) {
                  iframe.contentWindow.postMessage('{"method":"play"}', 'https://w.soundcloud.com');
                  
                  // Notify React Native that autoplay was attempted
                  window.ReactNativeWebView?.postMessage(JSON.stringify({ 
                    type: 'autoplay-attempted',
                    source: 'soundcloud',
                    trackId: '${trackId}'
                  }));
                }
              }
            }

            window.addEventListener('message', function(event) {
              if (event.origin === 'https://w.soundcloud.com') {
                try {
                  const data = JSON.parse(event.data);
                  
                  switch(data.method) {
                    case 'ready':
                      clearTimeout(loadTimeout);
                      iframeFullyLoaded = true;
                      attemptAutoplay();
                      window.ReactNativeWebView?.postMessage(JSON.stringify({ 
                        type: 'ready',
                        source: 'soundcloud',
                        trackId: '${trackId}' 
                      }));
                      break;
                    case 'play':
                      window.ReactNativeWebView?.postMessage(JSON.stringify({ 
                        type: 'play',
                        source: 'soundcloud',
                        trackId: '${trackId}'
                      }));
                      startProgressTracking();
                      break;
                    case 'pause':
                      window.ReactNativeWebView?.postMessage(JSON.stringify({ 
                        type: 'pause',
                        source: 'soundcloud',
                        trackId: '${trackId}'
                      }));
                      stopProgressTracking();
                      break;
                    case 'finish':
                      window.ReactNativeWebView?.postMessage(JSON.stringify({ 
                        type: 'end',
                        source: 'soundcloud',
                        trackId: '${trackId}'
                      }));
                      stopProgressTracking();
                      break;
                  case 'getPosition':
                    if (data.value !== undefined) {
                      currentPosition = data.value;
                      if (currentDuration > 0) {
                        window.ReactNativeWebView?.postMessage(JSON.stringify({ 
                          type: 'progress', 
                          position: currentPosition, 
                          duration: currentDuration 
                        }));
                      }
                    }
                    break;
                  case 'getDuration':
                    if (data.value !== undefined) {
                      currentDuration = data.value;
                    }
                    break;
                  }
                } catch (parseError) {
                  window.ReactNativeWebView?.postMessage(JSON.stringify({ 
                    type: 'error',
                    error: 'Failed to parse SoundCloud message: ' + parseError.message,
                    trackId: '${trackId}'
                  }));
                }
              }
            });
            
            function startProgressTracking() {
              if (progressInterval) clearInterval(progressInterval);
              
              progressInterval = setInterval(() => {
                // Get current position from SoundCloud widget
                const iframe = document.querySelector('iframe');
                if (iframe) {
                  iframe.contentWindow.postMessage('{"method":"getPosition"}', 'https://w.soundcloud.com');
                  iframe.contentWindow.postMessage('{"method":"getDuration"}', 'https://w.soundcloud.com');
                }
              }, 500);
            }
            
            function stopProgressTracking() {
              if (progressInterval) {
                clearInterval(progressInterval);
                progressInterval = null;
              }
            }
            
            // Fallback: Mark as loaded after timeout and attempt autoplay
            setTimeout(() => {
              if (!iframeFullyLoaded) {
                iframeFullyLoaded = true;
                attemptAutoplay();
              }
            }, 2500);
          </script>
        </body>
      </html>
    `;

    return modifiedHtml;
  };

  const handleWebViewMessage = (event: any) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      
      // Only handle messages for this specific track
      if (message.trackId && message.trackId !== trackId) return;
      
      switch (message.type) {
        case 'ready':
          setIsLoading(false);
          setHasError(false);
          onReady?.();
          break;
        case 'play':
          onPlay?.();
          break;
        case 'pause':
          onPause?.();
          break;
        case 'end':
          onEnd?.();
          break;
        case 'progress':
          /* if (message.position && message.duration) {
            const progress = message.position / message.duration;
            setProgress(progress, message.duration / 1000);
          } */
          break;
        case 'error':
          setIsLoading(false);
          setHasError(true);
          setErrorMessage(message.error || 'SoundCloud embed error');
          onError?.(message.error || 'Unknown SoundCloud error');
          break;
      }
    } catch (error) {
      console.error('Failed to parse SoundCloud WebView message:', error);
      setHasError(true);
      setErrorMessage('Failed to communicate with SoundCloud embed');
      onError?.('Failed to parse WebView message');
    }
  };

  const handleWebViewError = (error: any) => {
    console.error('SoundCloud WebView error:', error);
    setIsLoading(false);
    setHasError(true);
    setErrorMessage('Failed to load SoundCloud embed');
    onError?.('WebView loading error');
  };

  const handleWebViewLoad = () => {
    // Additional loading state management
    setTimeout(() => {
      if (isLoading) {
        setIsLoading(false);
      }
    }, 2000);
  };

  // Subscribe to player store changes for external control
  useEffect(() => {
    const unsubscribe = usePlayerStore.subscribe((state, prevState) => {
      // Only handle changes for this track
      if (state.current?.trackId !== trackId) return;

      if (state.isPlaying !== prevState.isPlaying) {
        const command = state.isPlaying ? 'play' : 'pause';
        webViewRef.current?.postMessage(`{"method":"${command}"}`);
      }
    });

    return unsubscribe;
  }, [trackId]);

  // Don't render anything if lazy loading and not visible
  if (lazyLoad && !shouldLoad) {
    return (
      <SwipeBlocker>
        <View style={[styles.container, { width, height }]}>
          <View style={styles.placeholder} />
        </View>
      </SwipeBlocker>
    );
  }

  // Show error state
  if (hasError) {
    return (
      <SwipeBlocker>
        <View style={[styles.container, { width, height }]}>
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>
              {errorMessage || 'Failed to load SoundCloud'}
            </Text>
          </View>
        </View>
      </SwipeBlocker>
    );
  }

  // Show loading or no data state
  if (!embedHtml && !soundcloudUrl) {
    return (
      <SwipeBlocker>
        <View style={[styles.container, { width, height }]}>
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>No SoundCloud data available</Text>
          </View>
        </View>
      </SwipeBlocker>
    );
  }

  return (
    <SwipeBlocker>
      <View style={[styles.container, { width, height }]}>
        {isLoading && (
          <View style={[styles.loadingOverlay, { height }]}>
            <ActivityIndicator size="large" color="#ff5500" />
          </View>
        )}
        <WebView
          ref={webViewRef}
          source={{ html: createSoundCloudHTML() }}
          style={styles.webview}
          onMessage={handleWebViewMessage}
          onLoad={handleWebViewLoad}
          onError={handleWebViewError}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={false}
          scalesPageToFit={true}
          scrollEnabled={false}
          bounces={false}
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
          originWhitelist={['*']}
          mixedContentMode="compatibility"
        />
      </View>
    </SwipeBlocker>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
    borderRadius: 12,
    overflow: 'hidden',
  },
  webview: {
    backgroundColor: 'transparent',
  },
  placeholder: {
    flex: 1,
    backgroundColor: 'rgba(255, 85, 0, 0.1)', // SoundCloud orange with opacity
    borderRadius: 12,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  errorContainer: {
    flex: 1,
    backgroundColor: 'rgba(255, 85, 0, 0.1)',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: '#ff5500',
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '500',
  },
});
