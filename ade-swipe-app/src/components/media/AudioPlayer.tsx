import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ApplePreviewPlayer } from './ApplePreviewPlayer';
import { SoundCloudEmbed } from './SoundCloudEmbed';
import { SpotifyEmbed } from './SpotifyEmbed';
import { YouTubeLinkFallback } from './YouTubeLinkFallback';
import { usePlayerStore } from '@/state/usePlayerStore';
import { usePlaybackControl } from '@/hooks/usePlaybackControl';
import type { Track, Artist } from '@/utils/types';

type Props = {
  track: Track;
  artist: Artist;
  autoPlay?: boolean;
  onReady?: () => void;
  onEnd?: () => void;
  lazyLoad?: boolean;
  isVisible?: boolean;
  useYouTubeFallback?: boolean;
};

export function AudioPlayer({ 
  track, 
  artist, 
  autoPlay = true, 
  onReady, 
  onEnd, 
  lazyLoad = true,
  isVisible = true,
  useYouTubeFallback = false
}: Props) {
  const [fallbackToYouTubeLink, setFallbackToYouTubeLink] = useState(false);
  console.log('####### ARTIST: ', artist);
  
  // Use playback control hook for one-at-a-time playback
  const playbackControl = usePlaybackControl({
    trackId: track.id,
    artistId: artist.id,
    source: track.source,
    onPlaybackGranted: () => {
      console.log('🎵 Playback granted for:', track.title);
    },
    onPlaybackDenied: () => {
      console.log('🚫 Playback denied for:', track.title, '(another track is playing)');
    },
    onPlaybackStopped: () => {
      console.log('⏹️ Playback stopped for:', track.title);
      onEnd?.();
    },
    autoRequestOnMount: false
  });

  useEffect(() => {
    // Reset fallback state when track changes
    setFallbackToYouTubeLink(false);
    
    console.log('🎼 AudioPlayer mounted for track:', track.title, 'by', artist.name);
    console.log('🔗 Preview URL:', track.previewUrl);
    console.log('🔧 Source:', track.source);
    console.log('▶️ AutoPlay:', autoPlay);

    if (autoPlay) {
      console.log('🎵 Starting playback...');
      // Use playback control to start playing this track
      playbackControl.startPlayback({
        title: track.title,
        artistName: artist.name,
        source: track.source,
        previewUrl: track.previewUrl,
        embedHtml: track.embedHtml,
        videoId: track.videoId,
        genre: artist.genre_str
      });
    }

    return () => {
      console.log('🛑 AudioPlayer unmounting for track:', track.title);
      // Stop current track when component unmounts if it's the active player
      if (playbackControl.isActivePlayer) {
        console.log('🔇 Stopping current track');
        playbackControl.stopPlayback();
      }
    };
  }, [track.id, autoPlay]);

  const handleReady = () => {
    console.log('Audio ready for track:', track.title);
    onReady?.();
  };

  const handleEnd = () => {
    console.log('Audio ended for track:', track.title);
    playbackControl.stopPlayback();
    onEnd?.();
  };

  const handleError = (error: string) => {
    console.error('Audio player error for track:', track.title, 'Error:', error);
    playbackControl.stopPlayback();
    
    // For YouTube tracks, try fallback instead of showing error
    if (track.source === 'youtube' && track.videoId && !fallbackToYouTubeLink) {
      console.log('🔄 Attempting YouTube fallback for:', track.title);
      setFallbackToYouTubeLink(true);
    }
  };

  const handlePlay = () => {
    console.log('Audio started playing for track:', track.title);
  };

  const handlePause = () => {
    console.log('Audio paused for track:', track.title);
  };

  // Helper function to generate SoundCloud embed HTML from URL
  const generateSoundCloudEmbed = (url: string): string => {
    return `<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay" 
            src="https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&color=%23ff5500&auto_play=true&hide_related=false&show_comments=true&show_user=true&show_reposts=false&show_teaser=true">
            </iframe>`;
  };

  console.log('AudioPlayer rendering for track:', track.title, 'source:', track.source);

  // Render appropriate player based on source
  if (track.source === 'youtube') {
    if (track.videoId) {
      return (
        <YouTubeLinkFallback
          videoId={track.videoId}
          thumbnailUrl={track.thumbnailUrl}
          title={track.title}
          channelName={track.channelName}
          trackId={track.id}
          onPress={() => {
            console.log('YouTube fallback pressed for:', track.title);
            // Stop any current playback since we're opening external app
            playbackControl.releasePlayback();
          }}
        />
      );
    } else {
      console.warn('YouTube track missing videoId:', track.title);
    }
  }

  if (track.source === 'soundcloud') {
    const embedHtml = track.embedHtml || (track.previewUrl ? generateSoundCloudEmbed(track.previewUrl) : undefined);
    
    if (embedHtml || track.previewUrl) {
      return (
        <View>
          <SoundCloudEmbed
            embedHtml={embedHtml}
            soundcloudUrl={track.previewUrl}
            trackId={track.id}
            lazyLoad={lazyLoad}
            isVisible={isVisible}
            /* onReady={handleReady}
            onEnd={handleEnd}
            onPlay={handlePlay}
            onPause={handlePause}
            onError={handleError} */
          />
        </View>
      );
    }
  }

  // Handle Spotify embeds (for full Spotify widget experience)
  if (track.source === 'spotify' && artist.spotifyId) {
    return (
      <View>
        <SpotifyEmbed
          artistId={artist.spotifyId}
          trackId={track.id}
          lazyLoad={lazyLoad}
          isVisible={isVisible}
          /* onReady={() => {
            // Update the player store with Spotify track info
            playbackControl.startPlayback({
              title: track.title,
              artistName: artist.name,
              source: track.source,
              previewUrl: track.previewUrl,
              embedHtml: track.embedHtml,
              videoId: track.videoId,
              spotifyArtistId: artist.spotifyId,
              genre: artist.genre_str
            });
            handleReady();
          }} */
          /* onPlay={() => {
            console.log('Spotify embed started playing:', track.title);
            handlePlay();
          }} */
          onPause={handlePause}
          onEnd={handleEnd}
        />
      </View>
    );
  }

  // Handle Apple Music and Spotify preview URLs (30-second previews)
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
