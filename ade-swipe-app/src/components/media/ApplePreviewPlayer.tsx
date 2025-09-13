import { useEffect, useRef } from 'react';
import { Audio } from 'expo-av';
import { usePlayerStore } from '@/state/usePlayerStore';

type Props = {
  previewUrl?: string;
  trackId: string;
  onReady?: () => void;
  onEnd?: () => void;
};

export function ApplePreviewPlayer({ previewUrl, trackId, onReady, onEnd }: Props) {
  const soundRef = useRef<Audio.Sound | null>(null);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  //const { setProgress, pause, stop } = usePlayerStore();

  const startProgressTracking = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }

    progressIntervalRef.current = setInterval(async () => {
      if (soundRef.current) {
        try {
          const status = await soundRef.current.getStatusAsync();
          if (status.isLoaded && status.durationMillis) {
            const progress = (status.positionMillis || 0) / status.durationMillis;
            const duration = status.durationMillis / 1000;
            //setProgress(progress, duration);

            // Check if track ended
            if (status.didJustFinish) {
              onEnd?.();
              stop();
              //stopProgressTracking();
            }
          }
        } catch (error) {
          console.error('Progress tracking error:', error);
        }
      }
    }, 100);
  };

  const stopProgressTracking = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  };

  const loadAndPlayAudio = async () => {
    try {
      console.log('🎵 Starting audio load for track:', trackId, 'URL:', previewUrl);
      
      // Configure audio mode
      console.log('🔧 Setting audio mode...');
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: false,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
        interruptionModeIOS: Audio.InterruptionModeIOS.DoNotMix,
        interruptionModeAndroid: Audio.InterruptionModeAndroid.DoNotMix,
      });
      console.log('✅ Audio mode set successfully');

      if (!previewUrl) {
        console.warn('❌ No preview URL provided for track:', trackId);
        return;
      }

      // Unload previous sound
      if (soundRef.current) {
        console.log('🧹 Unloading previous sound...');
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }

      console.log('📥 Loading audio from URL:', previewUrl);
      const { sound } = await Audio.Sound.createAsync(
        { uri: previewUrl },
        { 
          shouldPlay: true,
          isLooping: false,
          volume: 0.8,
        }
      );

      console.log('✅ Audio loaded successfully, starting playback...');
      soundRef.current = sound;
      onReady?.();
      //startProgressTracking();

      // Set up playback status update
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded) {
          console.log('🎵 Playback status:', {
            isPlaying: status.isPlaying,
            position: status.positionMillis,
            duration: status.durationMillis,
          });
          
          if (status.didJustFinish) {
            console.log('🏁 Track finished playing');
            onEnd?.();
            stop();
            //stopProgressTracking();
          }
        } else if (status.error) {
          console.error('❌ Audio playback error:', status.error);
        }
      });

    } catch (error) {
      console.error('❌ Failed to load audio:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));
    }
  };

  const pauseAudio = async () => {
    try {
      if (soundRef.current) {
        await soundRef.current.pauseAsync();
        //stopProgressTracking();
      }
    } catch (error) {
      console.error('Failed to pause audio:', error);
    }
  };

  const resumeAudio = async () => {
    try {
      if (soundRef.current) {
        await soundRef.current.playAsync();
        //startProgressTracking();
      }
    } catch (error) {
      console.error('Failed to resume audio:', error);
    }
  };

  const stopAudio = async () => {
    try {
      if (soundRef.current) {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
        soundRef.current = null;
        //stopProgressTracking();
      }
    } catch (error) {
      console.error('Failed to stop audio:', error);
    }
  };

  // Subscribe to player store changes
  useEffect(() => {
    const unsubscribe = usePlayerStore.subscribe((state, prevState) => {
      // Only handle changes for this track
      if (state.current?.trackId !== trackId) return;

      if (state.isPlaying !== prevState.isPlaying) {
        if (state.isPlaying) {
          resumeAudio();
        } else {
          pauseAudio();
        }
      }
    });

    return unsubscribe;
  }, [trackId]);

  // Load audio when component mounts
  useEffect(() => {
    loadAndPlayAudio();

    return () => {
      stopAudio();
    };
  }, [previewUrl, trackId]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, []);

  // This component doesn't render anything visible
  return null;
}
