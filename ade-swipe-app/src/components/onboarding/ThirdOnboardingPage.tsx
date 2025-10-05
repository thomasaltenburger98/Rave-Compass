import React from 'react';
import { SafeAreaView } from 'react-native';
import { FestivalSelectionContent } from '../profile/SwitchFestivalModal';
import { Festival } from '@/utils/types';
import { useOnboardingStore, useOnboardingStepInfo } from '@/state/useOnboardingStore';
import { colors } from '@/theme/tokens';

export interface ThirdOnboardingPageProps {
  onNext?: () => void;
  onPrevious?: () => void;
  onComplete?: () => void;
}

export function ThirdOnboardingPage({
  onNext,
  onPrevious,
  onComplete
}: ThirdOnboardingPageProps) {
  const {
    goToNextStep,
  } = useOnboardingStore();

  const {
    isLastStep
  } = useOnboardingStepInfo();

  const handleFestivalSelected = (festival: Festival) => {
    console.log('Festival selected:', festival.name);

    // Navigate to next step
    goToNextStep();
    onNext?.();

    // If this was the last onboarding step, call onComplete
    if (isLastStep) {
      setTimeout(() => {
        onComplete?.();
      }, 300);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg[0] }}>
      <FestivalSelectionContent
        onFestivalSelected={handleFestivalSelected}
        showProgress={true}
        showCloseButton={false}
        title="Select Your Festival"
        description="Choose which festival you want to explore."
        confirmButtonText={isLastStep ? 'Complete' : 'Next'}
      />
    </SafeAreaView>
  );
}