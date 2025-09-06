import { useEffect } from 'react';
import { View } from 'react-native';
import { ApplePreviewPlayer } from './ApplePreviewPlayer';
import { SoundCloudEmbed } from './SoundCloudEmbed';
import { usePlayerStore } from '@/state/usePlayerStore';
import type { Track, Artist } from '@/utils/types';

type Props = {
  track: Track;
  artist: Artist;
  autoPlay?: boolean;
  onReady?: () => void;
  onEnd?: () => void;
};

export function AudioPlayer({ track, artist, autoPlay = true, onReady, onEnd }: Props) {
  const { play, stop, current } = usePlayerStore();

  useEffect(() => {
    console.log('🎼 AudioPlayer mounted for track:', track.title, 'by', artist.name);
    console.log('🔗 Preview URL:', track.previewUrl);
    console.log('🔧 Source:', track.source);
    console.log('▶️ AutoPlay:', autoPlay);

    if (autoPlay) {
      console.log('🎵 Starting playback...');
      // Start playing this track
      play({
        trackId: track.id,
        artistId: artist.id,
        trackTitle: track.title,
        artistName: artist.name,
        source: track.source,
      });
    }

    return () => {
      console.log('🛑 AudioPlayer unmounting for track:', track.title);
      // Stop current track when component unmounts
      if (current?.trackId === track.id) {
        console.log('🔇 Stopping current track');
        stop();
      }
    };
  }, [track.id, autoPlay]);

  const handleReady = () => {
    console.log('Audio ready for track:', track.title);
    onReady?.();
  };

  const handleEnd = () => {
    console.log('Audio ended for track:', track.title);
    stop();
    onEnd?.();
  };

  // Helper function to generate SoundCloud embed HTML from URL
  const generateSoundCloudEmbed = (url: string): string => {
    // Extract track ID from SoundCloud URL or use the full URL
    const embedUrl = url.replace('soundcloud.com', 'w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/');
    
    return `<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" 
            src="https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&color=%23ff5500&auto_play=true&hide_related=false&show_comments=true&show_user=true&show_reposts=false&show_teaser=true">
            </iframe>`;
  };

  // Render appropriate player based on source
  if (track.source === 'soundcloud') {
    const embedHtml = track.embedHtml || (track.previewUrl ? generateSoundCloudEmbed(track.previewUrl) : null);
    
    if (embedHtml) {
      return (
        <View style={{ position: 'absolute', top: -1000, left: -1000 }}>
          <SoundCloudEmbed
            embedHtml={embedHtml}
            trackId={track.id}
            onReady={handleReady}
            onEnd={handleEnd}
          />
        </View>
      );
    }
  }

  if ((track.source === 'apple' || track.source === 'spotify') && track.previewUrl) {
    return (
      <ApplePreviewPlayer
        previewUrl={track.previewUrl}
        trackId={track.id}
        onReady={handleReady}
        onEnd={handleEnd}
      />
    );
  }

  // No supported audio source
  console.warn('No supported audio source for track:', track.title, 'Source:', track.source);
  return null;
}
