import { useEffect, useRef, useCallback } from 'react';
import { usePlayerStore } from '@/state/usePlayerStore';
import type { AudioSource } from '@/utils/types';

type PlaybackControlOptions = {
  trackId: string;
  artistId?: string;
  source: AudioSource;
  onPlaybackGranted?: () => void;
  onPlaybackDenied?: () => void;
  onPlaybackStopped?: () => void;
  autoRequestOnMount?: boolean;
};

type PlaybackControlResult = {
  isActivePlayer: boolean;
  canPlay: boolean;
  requestPlayback: () => boolean;
  releasePlayback: () => void;
  startPlayback: (metadata?: any) => void;
  stopPlayback: () => void;
};

/**
 * Hook for managing one-at-a-time playback control
 * Ensures only one audio player can be active at any time
 */
export function usePlaybackControl({
  trackId,
  artistId,
  source,
  onPlaybackGranted,
  onPlaybackDenied,
  onPlaybackStopped,
  autoRequestOnMount = false
}: PlaybackControlOptions): PlaybackControlResult {
  const {
    current,
    activePlayerId,
    isPlaying,
    play,
    pause,
    stop,
    requestPlayback,
    releasePlayback: storeReleasePlayback
  } = usePlayerStore();

  // Generate a unique player ID for this instance
  const playerIdRef = useRef(`player_${trackId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  const playerId = playerIdRef.current;
  
  const isActivePlayer = activePlayerId === playerId;
  const canPlay = !activePlayerId || isActivePlayer;

  // Request playback permission
  const requestPlaybackPermission = useCallback((): boolean => {
    const granted = requestPlayback(playerId, trackId);
    
    if (granted) {
      onPlaybackGranted?.();
    } else {
      onPlaybackDenied?.();
    }
    
    return granted;
  }, [playerId, trackId, requestPlayback, onPlaybackGranted, onPlaybackDenied]);

  // Release playback permission
  const releasePlaybackPermission = useCallback(() => {
    storeReleasePlayback(playerId);
    onPlaybackStopped?.();
  }, [playerId, storeReleasePlayback, onPlaybackStopped]);

  // Start playback with permission check
  const startPlayback = useCallback((metadata?: any) => {
    const hasPermission = requestPlaybackPermission();
    
    if (hasPermission) {
      play({
        trackId,
        artistId,
        trackTitle: metadata?.title,
        artistName: metadata?.artistName,
        source,
        metadata,
        playerId,
        genre: metadata?.genre
      });
    }
  }, [requestPlaybackPermission, play, trackId, artistId, source, playerId]);

  // Stop playback and release permission
  const stopPlayback = useCallback(() => {
    if (isActivePlayer) {
      stop();
      releasePlaybackPermission();
    }
  }, [isActivePlayer, stop, releasePlaybackPermission]);

  // Auto-request permission on mount if specified
  useEffect(() => {
    if (autoRequestOnMount) {
      requestPlaybackPermission();
    }

    // Cleanup on unmount
    return () => {
      if (isActivePlayer) {
        releasePlaybackPermission();
      }
    };
  }, []); // Empty dependency array for mount/unmount only

  // Listen for external stop events (when another player takes control)
  useEffect(() => {
    const unsubscribe = usePlayerStore.subscribe((state, prevState) => {
      // If we were the active player but no longer are, handle the transition
      if (prevState.activePlayerId === playerId && state.activePlayerId !== playerId) {
        onPlaybackStopped?.();
      }
    });

    return unsubscribe;
  }, [playerId, onPlaybackStopped]);

  // Auto-pause when losing active status
  useEffect(() => {
    if (!isActivePlayer && current?.trackId === trackId && isPlaying) {
      // Another player has taken control, pause this one
      pause();
    }
  }, [isActivePlayer, current, trackId, isPlaying, pause]);

  return {
    isActivePlayer,
    canPlay,
    requestPlayback: requestPlaybackPermission,
    releasePlayback: releasePlaybackPermission,
    startPlayback,
    stopPlayback
  };
}

/**
 * Simplified hook for basic playback control
 */
export function useSimplePlaybackControl(trackId: string, source: AudioSource) {
  return usePlaybackControl({
    trackId,
    source,
    autoRequestOnMount: false
  });
}

/**
 * Hook for auto-playing audio with playback control
 */
export function useAutoPlaybackControl(
  trackId: string, 
  source: AudioSource, 
  shouldAutoPlay: boolean = true
) {
  const playbackControl = usePlaybackControl({
    trackId,
    source,
    autoRequestOnMount: shouldAutoPlay,
    onPlaybackGranted: () => {
      console.log(`🎵 Playback granted for track: ${trackId}`);
    },
    onPlaybackDenied: () => {
      console.log(`🚫 Playback denied for track: ${trackId} (another player is active)`);
    },
    onPlaybackStopped: () => {
      console.log(`⏹️ Playback stopped for track: ${trackId}`);
    }
  });

  // Auto-start playback when permission is granted and should auto-play
  useEffect(() => {
    if (shouldAutoPlay && playbackControl.canPlay && !playbackControl.isActivePlayer) {
      playbackControl.startPlayback();
    }
  }, [shouldAutoPlay, playbackControl.canPlay, playbackControl.isActivePlayer]);

  return playbackControl;
}