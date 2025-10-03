import { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { usePlayerStore } from '@/state/usePlayerStore';
import { SwipeBlocker } from '@/components/swipe/SwipeCardSimple';

type Props = {
  artistId: string;
  trackId: string;
  width?: number;
  height?: number;
  onReady?: () => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnd?: () => void;
  lazyLoad?: boolean;
  isVisible?: boolean;
};

export function SpotifyEmbed({ 
  artistId,
  trackId, 
  width = 320, 
  height = 432,
  onReady,
  onPlay,
  onPause,
  onEnd,
  lazyLoad = true,
  isVisible = true
}: Props) {
  const webViewRef = useRef<WebView>(null);
  const { current } = usePlayerStore();
  const [isLoading, setIsLoading] = useState(true);
  const [shouldLoad, setShouldLoad] = useState(!lazyLoad);

  // Lazy loading logic
  useEffect(() => {
    if (lazyLoad && isVisible && !shouldLoad) {
      setShouldLoad(true);
    }
  }, [lazyLoad, isVisible, shouldLoad]);

  const createSpotifyHTML = () => {
    if (!artistId || !shouldLoad) return '';

    const spotifyEmbedUrl = `https://open.spotify.com/embed/artist/${artistId}?utm_source=generator&theme=0`;

    const html = `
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
              border-radius: 12px;
              width: 100%;
              height: ${height}px;
            }
            .loading {
              display: flex;
              align-items: center;
              justify-content: center;
              width: 100%;
              height: ${height}px;
              background: rgba(0, 0, 0, 0.1);
              border-radius: 12px;
            }
          </style>
        </head>
        <body>
          <iframe 
            id="spotify-embed"
            style="border-radius:12px" 
            src="${spotifyEmbedUrl}"
            width="100%" 
            height="${height}" 
            frameBorder="0" 
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" 
            loading="lazy"
            onload="handleIframeLoad()"
          ></iframe>
          <script>
            let playAttempted = false;
            let iframeFullyLoaded = false;

            function handleIframeLoad() {
              // Notify React Native that the iframe is ready
              window.ReactNativeWebView?.postMessage(JSON.stringify({ 
                type: 'ready',
                source: 'spotify',
                trackId: '${trackId}'
              }));
            }

            function attemptAutoplay() {
              if (!playAttempted && iframeFullyLoaded) {
                playAttempted = true;
                const iframe = document.getElementById('spotify-embed');
                if (iframe && iframe.contentWindow) {
                  // Send play command to Spotify iframe
                  iframe.contentWindow.postMessage({
                    command: 'toggle',
                    value: 'play'
                  }, '*');
                  
                  // Also try clicking the play button programmatically
                  const clickEvent = new MouseEvent('click', {
                    view: window,
                    bubbles: true,
                    cancelable: true
                  });
                  iframe.dispatchEvent(clickEvent);
                  
                  // Notify React Native that autoplay was attempted
                  window.ReactNativeWebView?.postMessage(JSON.stringify({ 
                    type: 'autoplay-attempted',
                    source: 'spotify',
                    trackId: '${trackId}'
                  }));
                }
              }
            }

            // Listen for Spotify Web Playback SDK events (if available)
            window.addEventListener('message', function(event) {
              if (event.origin === 'https://open.spotify.com') {
                try {
                  const data = event.data;
                  if (typeof data === 'object') {
                    // Check if Spotify embed is ready
                    if (data.type === 'ready' || data.type === 'playback_update') {
                      iframeFullyLoaded = true;
                      attemptAutoplay();
                    }
                    
                    switch(data.type) {
                      case 'player_state_changed':
                        if (data.paused === false) {
                          window.ReactNativeWebView?.postMessage(JSON.stringify({ 
                            type: 'play',
                            source: 'spotify',
                            trackId: '${trackId}'
                          }));
                        } else {
                          window.ReactNativeWebView?.postMessage(JSON.stringify({ 
                            type: 'pause',
                            source: 'spotify',
                            trackId: '${trackId}'
                          }));
                        }
                        break;
                      case 'playback_update':
                        if (data.position && data.duration) {
                          window.ReactNativeWebView?.postMessage(JSON.stringify({ 
                            type: 'progress',
                            source: 'spotify',
                            trackId: '${trackId}',
                            position: data.position,
                            duration: data.duration
                          }));
                        }
                        break;
                    }
                  }
                } catch (e) {
                  // Ignore parsing errors
                }
              }
            });

            // Fallback: Mark as loaded after timeout and attempt autoplay
            setTimeout(() => {
              if (!iframeFullyLoaded) {
                iframeFullyLoaded = true;
                attemptAutoplay();
              }
            }, 2500);

            // Auto-ready notification after a short delay
            setTimeout(() => {
              if (!window.spotifyReady) {
                window.ReactNativeWebView?.postMessage(JSON.stringify({ 
                  type: 'ready',
                  source: 'spotify',
                  trackId: '${trackId}'
                }));
                window.spotifyReady = true;
              }
            }, 2000);
          </script>
        </body>
      </html>
    `;

    return html;
  };

  const handleWebViewMessage = (event: any) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      
      // Only handle messages for this specific track
      if (message.trackId !== trackId) return;
      
      switch (message.type) {
        case 'ready':
          setIsLoading(false);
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
          // Handle progress updates if needed
          break;
      }
    } catch (error) {
      console.error('Failed to parse Spotify WebView message:', error);
    }
  };

  const handleWebViewLoad = () => {
    // Additional loading state management if needed
    setTimeout(() => {
      setIsLoading(false);
    }, 1500);
  };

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

  if (!artistId) {
    console.warn('SpotifyEmbed: Missing artistId');
    return null;
  }

  return (
    <SwipeBlocker>
      <View style={[styles.container, { width, height: height - 20 }]}>
        {isLoading && (
          <View style={[styles.loadingOverlay, { height }]}>
            <ActivityIndicator size="large" color="#1DB954" />
          </View>
        )}
        <WebView
          ref={webViewRef}
          source={{ html: createSpotifyHTML() }}
          style={styles.webview}
          onMessage={handleWebViewMessage}
          onLoad={handleWebViewLoad}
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
    backgroundColor: 'rgba(29, 185, 84, 0.1)', // Spotify green with opacity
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
});