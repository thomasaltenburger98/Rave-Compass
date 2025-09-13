import React, { useEffect } from 'react';
import { router } from 'expo-router';
import { ThirdOnboardingPage } from '@/components/onboarding/ThirdOnboardingPage';
import { useOnboardingStore } from '@/state/useOnboardingStore';

export default function OnboardingThirdRoute() {
  const { setCurrentStep, stepProgress } = useOnboardingStore();
  
  useEffect(() => {
    setCurrentStep('festivals');
  }, [setCurrentStep]);

  const handleNext = () => {
    // Navigate to the next onboarding step (genres selection)
    router.push('/onboarding/fourth');
  };

  const handlePrevious = () => {
    // Navigate back to the previous step
    router.push('/onboarding/second');
  };

  const handleComplete = () => {
    // This gets called when the user completes the festival selection
    // Since this isn't the final step, just proceed to next
    handleNext();
  };

  return (
    <ThirdOnboardingPage
      onNext={handleNext}
      onPrevious={handlePrevious}
      onComplete={handleComplete}
    />
  );
}