import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { colors } from '@/theme/tokens';
import VideoProgressBar from './VideoProgressBar';

interface LoadingFallbackProps {
  minimumDisplayTime: number; // seconds
  onComplete: () => void;
  message?: string;
}

export default function LoadingFallback({
  minimumDisplayTime,
  onComplete,
  message = 'Analyzing your music taste...',
}: LoadingFallbackProps) {
  const [progress, setProgress] = useState(0);
  const [startTime] = useState(Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      const elapsed = (Date.now() - startTime) / 1000;
      const currentProgress = Math.min(elapsed / minimumDisplayTime, 1);
      setProgress(currentProgress);

      if (currentProgress >= 1) {
        clearInterval(interval);
        setTimeout(onComplete, 300); // Small delay for smooth transition
      }
    }, 100);

    return () => clearInterval(interval);
  }, [startTime, minimumDisplayTime, onComplete]);

  const timeRemaining = Math.max(0, minimumDisplayTime - ((Date.now() - startTime) / 1000));

  return (
    <LinearGradient
      colors={[colors.bg[0], colors.bg[1]]}
      style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
    >
      <StatusBar style="light" />

      <View style={{ alignItems: 'center', paddingHorizontal: 32 }}>
        <ActivityIndicator size="large" color={colors.accent.techno} />

        <Text style={{
          color: 'white',
          fontSize: 16,
          fontFamily: 'SpaceGrotesk_400Regular',
          marginTop: 16,
          textAlign: 'center',
        }}>
          {message}
        </Text>

        <View style={{
          width: '100%',
          marginTop: 32,
          maxWidth: 300,
        }}>
          <VideoProgressBar
            progress={progress}
            isPlaying={true}
            showTimeRemaining={true}
            timeRemaining={timeRemaining}
          />
        </View>
      </View>
    </LinearGradient>
  );
}