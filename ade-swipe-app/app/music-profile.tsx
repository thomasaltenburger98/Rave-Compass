import React from 'react';
import { useRouter } from 'expo-router';
import { MusicProfileScreen } from '@/components/screens/MusicProfileScreen';
import { useOnboardingStore } from '@/state/useOnboardingStore';

export default function MusicProfilePage() {
  const router = useRouter();

  const handleSave = (profile: any) => {
    console.log('Music profile saved:', profile);
    // Navigate back to profile or next screen
    router.back();
  };

  const handleBack = () => {
    router.back();
  };

  return (
    <MusicProfileScreen
      onSave={handleSave}
      onBack={handleBack}
    />
  );
}