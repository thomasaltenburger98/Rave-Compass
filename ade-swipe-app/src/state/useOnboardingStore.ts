import { create } from 'zustand';
import { Festival } from '@/utils/types';

// Generate a simple UUID for guest users during onboarding
const generateGuestId = () => {
  return 'guest-' + Math.random().toString(36).substring(2) + Date.now().toString(36);
};

export type OnboardingStep = 'spotify' | 'festivals' | 'genres' | 'days' | 'location' | 'notifications' | 'completed';

export interface OnboardingState {
  // User identification for guest flow
  userId: string;
  
  // Current state
  currentStep: OnboardingStep;
  stepProgress: number; // 0-1
  isCompleted: boolean;
  
  // Genre selection (from step 2)
  selectedGenres: string[];
  
  // Festival selection (from step 3)
  selectedFestival: Festival | null;
  selectedFestivalId: string | null;
  
  // Navigation and validation
  canProceedToNext: boolean;
  
  // Actions
  setCurrentStep: (step: OnboardingStep) => void;
  setStepProgress: (progress: number) => void;
  goToNextStep: () => void;
  goToPreviousStep: () => void;
  
  // Genre actions
  setSelectedGenres: (genres: string[]) => void;
  toggleGenre: (genre: string) => void;
  
  // Festival actions
  setSelectedFestival: (festival: Festival | null) => void;
  setSelectedFestivalId: (festivalId: string | null) => void;
  
  // Validation and completion
  validateCurrentStep: () => boolean;
  markCompleted: () => void;
  reset: () => void;
}

const STEP_ORDER: OnboardingStep[] = ['spotify', 'festivals', 'genres', 'days', 'location', 'notifications', 'completed'];

export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  // Initial state
  userId: generateGuestId(),
  currentStep: 'spotify',
  stepProgress: 0,
  isCompleted: false,
  
  selectedGenres: [],
  selectedFestival: null,
  selectedFestivalId: null,
  
  canProceedToNext: false,
  
  // Navigation actions
  setCurrentStep: (step: OnboardingStep) => {
    const stepIndex = STEP_ORDER.indexOf(step);
    const progress = stepIndex / (STEP_ORDER.length - 1);
    
    set({ 
      currentStep: step, 
      stepProgress: progress,
      canProceedToNext: get().validateCurrentStep()
    });
  },
  
  setStepProgress: (progress: number) => set({ stepProgress: progress }),
  
  goToNextStep: () => {
    const { currentStep, validateCurrentStep } = get();
    
    if (!validateCurrentStep()) {
      console.warn('Cannot proceed to next step: current step validation failed');
      return;
    }
    
    const currentIndex = STEP_ORDER.indexOf(currentStep);
    const nextIndex = currentIndex + 1;
    
    if (nextIndex < STEP_ORDER.length) {
      const nextStep = STEP_ORDER[nextIndex];
      get().setCurrentStep(nextStep);
      
      if (nextStep === 'completed') {
        get().markCompleted();
      }
    }
  },
  
  goToPreviousStep: () => {
    const { currentStep } = get();
    const currentIndex = STEP_ORDER.indexOf(currentStep);
    const prevIndex = currentIndex - 1;
    
    if (prevIndex >= 0) {
      const prevStep = STEP_ORDER[prevIndex];
      get().setCurrentStep(prevStep);
    }
  },
  
  // Genre actions
  setSelectedGenres: (genres: string[]) => {
    set({ 
      selectedGenres: genres,
      canProceedToNext: get().validateCurrentStep()
    });
  },
  
  toggleGenre: (genre: string) => {
    const { selectedGenres } = get();
    const newGenres = selectedGenres.includes(genre)
      ? selectedGenres.filter(g => g !== genre)
      : [...selectedGenres, genre];
    
    set({ 
      selectedGenres: newGenres,
      canProceedToNext: get().validateCurrentStep()
    });
  },
  
  // Festival actions
  setSelectedFestival: (festival: Festival | null) => {
    set({ 
      selectedFestival: festival,
      selectedFestivalId: festival?.id || null,
      canProceedToNext: get().validateCurrentStep()
    });
  },
  
  setSelectedFestivalId: (festivalId: string | null) => {
    set({ 
      selectedFestivalId: festivalId,
      canProceedToNext: get().validateCurrentStep()
    });
  },
  
  // Validation
  validateCurrentStep: () => {
    const { currentStep, selectedGenres, selectedFestivalId } = get();
    
    switch (currentStep) {
      /* case 'welcome':
        return true; // Welcome step is always valid */
        
      case 'spotify':
        return true; // Optional step, can be skipped
        
      case 'festivals':
        return selectedFestivalId !== null; // Festival must be selected
        
      case 'genres':
        return selectedGenres.length > 0; // At least one genre selected
        
      case 'days':
        return true; // Optional step, can be skipped
        
      case 'location':
        return true; // Optional step, can be skipped
        
      case 'notifications':
        return true; // Optional step, can be skipped
        
      case 'completed':
        return true; // Completed step is always valid
        
      default:
        return false;
    }
  },
  
  // Completion and reset
  markCompleted: () => {
    set({ 
      isCompleted: true,
      currentStep: 'completed',
      stepProgress: 1
    });
  },
  
  reset: () => {
    set({
      userId: generateGuestId(), // Generate new guest ID on reset
      currentStep: 'spotify',
      stepProgress: 0,
      isCompleted: false,
      selectedGenres: [],
      selectedFestival: null,
      selectedFestivalId: null,
      canProceedToNext: false,
    });
  },
}));

// Helper hook to get current step info
export const useOnboardingStepInfo = () => {
  const { currentStep, stepProgress } = useOnboardingStore();
  
  const currentStepIndex = STEP_ORDER.indexOf(currentStep);
  const totalSteps = STEP_ORDER.length - 1; // Don't count 'completed' as a step
  
  const stepTitle = {
    welcome: 'Welcome to ADE Swipe',
    spotify: 'Connect Spotify',
    festivals: 'Select Your Festival',
    genres: 'Choose Your Music',
    days: 'Select Festival Days',
    location: 'Enable Location',
    notifications: 'Stay Updated',
    completed: 'Setup Complete',
  }[currentStep];
  
  const stepDescription = {
    welcome: 'Discover your perfect music festival experience',
    spotify: 'Connect your Spotify for personalized recommendations',
    festivals: 'Choose which festival you want to explore',
    genres: 'Select your music genres and vibes',
    days: 'Choose which days you want to attend',
    location: 'Find events near you and get directions',
    notifications: 'Get notified about your favorite events',
    completed: 'You\'re all set to discover amazing events!',
  }[currentStep];
  
  return {
    currentStep,
    currentStepIndex,
    totalSteps,
    stepProgress,
    stepTitle,
    stepDescription,
    isFirstStep: currentStepIndex === 0,
    isLastStep: currentStep === 'notifications', // Last actionable step
    isCompleted: currentStep === 'completed',
  };
};