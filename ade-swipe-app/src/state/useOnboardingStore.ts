import { create } from 'zustand';
import { Festival } from '@/utils/types';

export type OnboardingStep = 'spotify' | 'festivals' | 'genres' | 'days' | 'location' | 'background-location' | 'notifications' | 'completed';

export interface OnboardingState {
  // Current state
  currentStep: OnboardingStep;
  stepProgress: number; // 0-1
  isCompleted: boolean;

  // User preferences collected during onboarding
  spotifyConnected: boolean;
  selectedGenres: string[];
  selectedVibes: string[];
  selectedFestival: Festival | null;
  selectedFestivalId: string | null;
  selectedDays: string[];
  locationPermissionGranted: boolean;

  // Navigation and validation
  canProceedToNext: boolean;
  
  // Actions
  setCurrentStep: (step: OnboardingStep) => void;
  setStepProgress: (progress: number) => void;
  goToNextStep: () => void;
  goToPreviousStep: () => void;

  // Preference setting actions
  setSpotifyConnected: (connected: boolean) => void;
  setSelectedGenres: (genres: string[]) => void;
  setSelectedVibes: (vibes: string[]) => void;
  setSelectedDays: (days: string[]) => void;
  setLocationPermission: (granted: boolean) => void;
  toggleGenre: (genre: string) => void;

  // Festival actions
  setSelectedFestival: (festival: Festival | null) => void;
  setSelectedFestivalId: (festivalId: string | null) => void;

  // Data submission
  getOnboardingData: () => any;

  // Validation and completion
  validateCurrentStep: () => boolean;
  markCompleted: () => void;
  reset: () => void;
}

const STEP_ORDER: OnboardingStep[] = ['festivals', 'days', 'location', 'background-location', 'completed'];

export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  // Initial state
  currentStep: 'festivals',
  stepProgress: 0,
  isCompleted: false,

  // User preferences
  spotifyConnected: false,
  selectedGenres: [],
  selectedVibes: [],
  selectedFestival: null,
  selectedFestivalId: null,
  selectedDays: [],
  locationPermissionGranted: false,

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
  
  // Preference setting actions
  setSpotifyConnected: (connected: boolean) => {
    set({
      spotifyConnected: connected,
      canProceedToNext: get().validateCurrentStep()
    });
  },

  setSelectedGenres: (genres: string[]) => {
    set({
      selectedGenres: genres,
      canProceedToNext: get().validateCurrentStep()
    });
  },

  setSelectedVibes: (vibes: string[]) => {
    set({
      selectedVibes: vibes,
      canProceedToNext: get().validateCurrentStep()
    });
  },

  setSelectedDays: (days: string[]) => {
    set({
      selectedDays: days,
      canProceedToNext: get().validateCurrentStep()
    });
  },

  setLocationPermission: (granted: boolean) => {
    set({
      locationPermissionGranted: granted,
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

  // Data submission
  getOnboardingData: () => {
    const state = get();
    return {
      spotifyConnected: state.spotifyConnected,
      selectedFestivalId: state.selectedFestivalId,
      selectedGenres: state.selectedGenres,
      selectedVibes: state.selectedVibes,
      selectedDays: state.selectedDays,
      locationPermissionGranted: state.locationPermissionGranted,
    };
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
        currentStep: 'festivals',
        stepProgress: 0,
        isCompleted: false,
        spotifyConnected: false,
        selectedGenres: [],
        selectedVibes: [],
        selectedFestival: null,
        selectedFestivalId: null,
        selectedDays: [],
        locationPermissionGranted: false,
        canProceedToNext: false,
      });
   },
}));

// Helper hook to get current step info
export const useOnboardingStepInfo = () => {
  const { currentStep, stepProgress } = useOnboardingStore();
  
  const currentStepIndex = STEP_ORDER.indexOf(currentStep);
  const totalSteps = STEP_ORDER.length;
  
  const stepTitle = {
    welcome: 'Welcome to Rave Compass',
    spotify: 'Connect Spotify',
    festivals: 'Select Your Festival',
    genres: 'Choose Your Music',
    days: 'Select Festival Days',
    location: 'Enable Location',
    'background-location': 'Allow background location for better experience',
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
    'background-location': 'Allow background location for better experience',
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
    isLastStep: currentStep === 'completed', // Last actionable step
    //isCompleted: currentStep === 'completed',
  };
};