import { useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { usePlayerStore } from '@/state/usePlayerStore';

type Props = {
  embedHtml?: string;
  trackId: string;
  width?: number;
  height?: number;
  onReady?: () => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnd?: () => void;
};

export function SoundCloudEmbed({ 
  embedHtml, 
  trackId, 
  width = 300, 
  height = 166,
  onReady,
  onPlay,
  onPause,
  onEnd 
}: Props) {
  const webViewRef = useRef<WebView>(null);
  const { setProgress, current } = usePlayerStore();

  const createSoundCloudHTML = () => {
    if (!embedHtml) return '';

    // Modify the embed HTML to add our custom controls and callbacks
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
            }
          </style>
        </head>
        <body>
          ${embedHtml}
          <script>
            // Listen for SoundCloud widget events
            let widget;
            let progressInterval;
            
            let currentPosition = 0;
            let currentDuration = 0;
            
            window.addEventListener('message', function(event) {
              if (event.origin === 'https://w.soundcloud.com') {
                const data = JSON.parse(event.data);
                
                switch(data.method) {
                  case 'ready':
                    window.ReactNativeWebView?.postMessage(JSON.stringify({ type: 'ready' }));
                    break;
                  case 'play':
                    window.ReactNativeWebView?.postMessage(JSON.stringify({ type: 'play' }));
                    startProgressTracking();
                    break;
                  case 'pause':
                    window.ReactNativeWebView?.postMessage(JSON.stringify({ type: 'pause' }));
                    stopProgressTracking();
                    break;
                  case 'finish':
                    window.ReactNativeWebView?.postMessage(JSON.stringify({ type: 'end' }));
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
            
            // Auto-play when loaded
            setTimeout(() => {
              const iframe = document.querySelector('iframe');
              if (iframe) {
                iframe.contentWindow.postMessage('{"method":"play"}', 'https://w.soundcloud.com');
              }
            }, 1000);
          </script>
        </body>
      </html>
    `;

    return modifiedHtml;
  };

  const handleWebViewMessage = (event: any) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      
      switch (message.type) {
        case 'ready':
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
          if (message.position && message.duration) {
            const progress = message.position / message.duration;
            setProgress(progress, message.duration / 1000);
          }
          break;
      }
    } catch (error) {
      console.error('Failed to parse WebView message:', error);
    }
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

  if (!embedHtml) {
    return null;
  }

  return (
    <View style={[styles.container, { width, height }]}>
      <WebView
        ref={webViewRef}
        source={{ html: createSoundCloudHTML() }}
        style={styles.webview}
        onMessage={handleWebViewMessage}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={false}
        scalesPageToFit={true}
        scrollEnabled={false}
        bounces={false}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
      />
    </View>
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
});
