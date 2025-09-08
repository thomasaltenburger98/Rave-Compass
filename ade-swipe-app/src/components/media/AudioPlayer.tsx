import { useEffect } from 'react';
import { YouTubePlayer } from './YouTubePlayer';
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

  if (track.source === 'youtube') {
    const videoId = track.youtubeId || track.previewUrl;
    if (videoId) {
      return (
        <YouTubePlayer
          videoId={videoId}
          autoPlay={autoPlay}
          onReady={handleReady}
          onEnd={handleEnd}
          showVideo={false}
        />
      );
    }
  }

  console.warn('No supported audio source for track:', track.title, 'Source:', track.source);
  return null;
}
