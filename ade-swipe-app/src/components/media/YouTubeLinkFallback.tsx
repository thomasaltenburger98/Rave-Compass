import { useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, Image, Linking, Alert } from 'react-native';
import { SwipeBlocker } from '@/components/swipe/SwipeCardSimple';

type Props = {
  videoId: string;
  thumbnailUrl?: string;
  title?: string;
  channelName?: string;
  trackId: string;
  width?: number;
  height?: number;
  onPress?: () => void;
};

export function YouTubeLinkFallback({ 
  videoId,
  thumbnailUrl,
  title,
  channelName,
  trackId,
  width = 300, 
  height = 200,
  onPress
}: Props) {
  const [imageError, setImageError] = useState(false);

  // Generate YouTube thumbnail URL if not provided
  const getThumbailUrl = () => {
    if (thumbnailUrl && !imageError) return thumbnailUrl;
    return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
  };

  const handlePress = async () => {
    onPress?.();

    // Try to open in YouTube app first, then fallback to browser
    const youtubeAppUrl = `youtube://watch?v=${videoId}`;
    const youtubeWebUrl = `https://www.youtube.com/watch?v=${videoId}`;

    try {
      // Check if YouTube app can be opened
      const canOpenApp = await Linking.canOpenURL(youtubeAppUrl);
      
      if (canOpenApp) {
        await Linking.openURL(youtubeAppUrl);
      } else {
        // Fallback to web browser
        await Linking.openURL(youtubeWebUrl);
      }
    } catch (error) {
      console.error('Failed to open YouTube URL:', error);
      
      // Show alert with manual options
      Alert.alert(
        'Open YouTube Video',
        'Unable to open YouTube automatically. You can copy the link or try opening it manually.',
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Copy Link', 
            onPress: () => {
              // Note: Clipboard functionality would need to be imported
              console.log('Copy link:', youtubeWebUrl);
            }
          },
          { 
            text: 'Open Browser', 
            onPress: () => Linking.openURL(youtubeWebUrl).catch(console.error)
          }
        ]
      );
    }
  };

  const handleImageError = () => {
    setImageError(true);
  };

  return (
    <SwipeBlocker>
      <TouchableOpacity 
        style={[styles.container, { width, height }]}
        onPress={handlePress}
        activeOpacity={0.8}
      >
        {/* Thumbnail */}
        <Image
          source={{ uri: getThumbailUrl() }}
          style={styles.thumbnail}
          onError={handleImageError}
          resizeMode="cover"
        />
        
        {/* Dark overlay */}
        <View style={styles.overlay} />
        
        {/* Play button overlay */}
        <View style={styles.playButtonContainer}>
          <View style={styles.playButton}>
            <View style={styles.playTriangle} />
          </View>
        </View>
        
        {/* Content overlay */}
        <View style={styles.contentContainer}>
          {/* YouTube logo */}
          <View style={styles.youtubeLogoContainer}>
            <Text style={styles.youtubeLogo}>YouTube</Text>
          </View>
          
          {/* Title and channel info */}
          <View style={styles.textContainer}>
            {title && (
              <Text style={styles.title} numberOfLines={2}>
                {title}
              </Text>
            )}
            {channelName && (
              <Text style={styles.channelName} numberOfLines={1}>
                {channelName}
              </Text>
            )}
          </View>
          
          {/* Call to action */}
          <View style={styles.ctaContainer}>
            <Text style={styles.ctaText}>Tap to watch on YouTube</Text>
          </View>
        </View>
      </TouchableOpacity>
    </SwipeBlocker>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000',
    position: 'relative',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  playButtonContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  playTriangle: {
    width: 0,
    height: 0,
    borderLeftWidth: 15,
    borderRightWidth: 0,
    borderTopWidth: 10,
    borderBottomWidth: 10,
    borderLeftColor: '#FF0000', // YouTube red
    borderRightColor: 'transparent',
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    marginLeft: 3,
  },
  contentContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 12,
  },
  youtubeLogoContainer: {
    position: 'absolute',
    top: -40,
    right: 12,
    backgroundColor: '#FF0000',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  youtubeLogo: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  textContainer: {
    marginBottom: 8,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  channelName: {
    color: '#CCCCCC',
    fontSize: 12,
    fontWeight: '400',
    textShadowColor: 'rgba(0, 0, 0, 0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  ctaContainer: {
    alignItems: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    overflow: 'hidden',
  },
});