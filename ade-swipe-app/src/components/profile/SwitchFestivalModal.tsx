import React, { useState } from 'react';
import { View, Text, Modal, TouchableOpacity, StatusBar, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  FadeInUp,
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { FestivalSelectionList } from '../onboarding/FestivalSelectionList';
import { Festival } from '@/utils/types';
import { useOnboardingStore, useOnboardingStepInfo } from '@/state/useOnboardingStore';
import { colors, radii } from '@/theme/tokens';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export interface FestivalSelectionContentProps {
  onFestivalSelected: (festival: Festival) => void;
  onClose?: () => void;
  showProgress?: boolean;
  showCloseButton?: boolean;
  title?: string;
  description?: string;
  confirmButtonText?: string;
}

export function FestivalSelectionContent({
  onFestivalSelected,
  onClose,
  showProgress = false,
  showCloseButton = true,
  title = 'Select Your Festival',
  description = 'Choose which festival you want to explore.',
  confirmButtonText = 'Confirm Selection'
}: FestivalSelectionContentProps) {
  const [showValidationError, setShowValidationError] = useState(false);
  const buttonScale = useSharedValue(1);

  const {
    selectedFestival,
    selectedFestivalId,
    canProceedToNext,
  } = useOnboardingStore();

  const { currentStepIndex, totalSteps, stepProgress } = useOnboardingStepInfo();

  const handleSelectionComplete = (festival: Festival) => {
    console.log('Festival selected:', festival.name);
    setShowValidationError(false);
  };

  const handleConfirm = () => {
    if (!selectedFestivalId || !selectedFestival) {
      setShowValidationError(true);
      return;
    }

    setShowValidationError(false);

    // Animate button press
    buttonScale.value = withSpring(0.95, { damping: 10, stiffness: 400 }, () => {
      buttonScale.value = withSpring(1, { damping: 10, stiffness: 400 });
    });

    // Call the callback with selected festival
    onFestivalSelected(selectedFestival);
  };

  const confirmButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const progressWidth = useAnimatedStyle(() => ({
    width: `${stepProgress * 100}%`,
  }));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg[0] }}>
      <StatusBar barStyle="light-content" backgroundColor={colors.bg[0]} />

        {/* Background Gradient */}
        <LinearGradient
          colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
          style={{
            position: 'absolute',
            inset: 0,
          }}
        />

        {/* Header */}
        <Animated.View
          entering={FadeInUp.delay(200).duration(600)}
          style={{
            paddingHorizontal: 24,
            paddingTop: 60,
            paddingBottom: 30,
          }}
        >
          {/* Close Button */}
          {showCloseButton && onClose && (
            <TouchableOpacity
              onPress={onClose}
              style={{
                position: 'absolute',
                top: 60,
                right: 24,
                zIndex: 10,
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: 'rgba(255,255,255,0.1)',
                justifyContent: 'center',
                alignItems: 'center',
              }}
              activeOpacity={0.7}
            >
              <Ionicons name="close" size={24} color="white" />
            </TouchableOpacity>
          )}

          {/* Progress Bar */}
          {showProgress && (
            <View style={{
              height: 4,
              backgroundColor: colors.glass.border,
              borderRadius: 2,
              marginBottom: 24,
              overflow: 'hidden',
            }}>
              <Animated.View
                style={[
                  {
                    height: '100%',
                    backgroundColor: colors.accent.techno,
                    borderRadius: 2,
                  },
                  progressWidth,
                ]}
              />
            </View>
          )}

          {/* Step Counter */}
          {showProgress && (
            <Text style={{
              color: colors.accent.techno,
              fontSize: 14,
              fontWeight: '600',
              marginBottom: 8,
              textAlign: 'center',
            }}>
              Step {currentStepIndex + 1} of {totalSteps}
            </Text>
          )}

          {/* Title */}
          <Text style={{
            color: 'white',
            fontSize: 36,
            fontFamily: 'SpaceGrotesk_700Bold',
            textAlign: 'center',
            paddingTop: 20,
            marginBottom: 16
          }}>
            {title}
          </Text>

          {/* Description */}
          <Text style={{
            color: 'rgba(255,255,255,0.7)',
            fontSize: 18,
            fontFamily: 'Inter_400Regular',
            textAlign: 'center',
            lineHeight: 24,
            marginBottom: 0
          }}>
            {description}
          </Text>
        </Animated.View>

        {/* Festival Selection List */}
        <Animated.View
          entering={FadeInUp.delay(400).duration(600)}
          style={{ flex: 1 }}
        >
          <FestivalSelectionList
            onSelectionComplete={handleSelectionComplete}
            showError={showValidationError}
            errorMessage="Please select a festival to continue"
          />
        </Animated.View>

        {/* Navigation Footer */}
        <Animated.View
          entering={FadeInDown.delay(600).duration(600)}
          style={{
            paddingHorizontal: 24,
            paddingVertical: 24,
            paddingBottom: 34,
          }}
        >
          {/* Selection Status */}
          {selectedFestival && (
            <View style={{
              backgroundColor: `${colors.accent.techno}15`,
              borderColor: `${colors.accent.techno}40`,
              borderWidth: 1,
              borderRadius: 12,
              padding: 16,
              marginBottom: 20,
            }}>
              <Text style={{
                color: colors.accent.techno,
                fontSize: 14,
                fontWeight: '600',
                textAlign: 'center',
              }}>
                Selected: {selectedFestival.name}
              </Text>
              <Text style={{
                color: 'rgba(255,255,255,0.7)',
                fontSize: 12,
                textAlign: 'center',
                marginTop: 4,
              }}>
                {selectedFestival.city}, {selectedFestival.country}
              </Text>
            </View>
          )}

          {/* Confirm Button */}
          <Animated.View style={confirmButtonStyle}>
            <TouchableOpacity
              onPress={handleConfirm}
              style={{
                backgroundColor: canProceedToNext ? colors.accent.techno : colors.glass.border,
                paddingVertical: 16,
                paddingHorizontal: 32,
                borderRadius: radii.xl,
                width: '100%',
              }}
              activeOpacity={0.8}
            >
              <Text style={{
                color: canProceedToNext ? colors.bg[0] : 'rgba(255,255,255,0.5)',
                fontSize: 16,
                fontWeight: 'bold',
                textAlign: 'center',
              }}>
                {confirmButtonText}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
    </View>
  );
}

export interface SwitchFestivalModalProps {
  visible: boolean;
  onClose: () => void;
  onFestivalSelected: (festival: Festival) => void;
  showProgress?: boolean;
  showCloseButton?: boolean;
  title?: string;
  description?: string;
  confirmButtonText?: string;
}

export function SwitchFestivalModal({
  visible,
  onClose,
  onFestivalSelected,
  showProgress = false,
  showCloseButton = true,
  title = 'Select Your Festival',
  description = 'Choose which festival you want to explore.',
  confirmButtonText = 'Confirm Selection'
}: SwitchFestivalModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <FestivalSelectionContent
        onFestivalSelected={onFestivalSelected}
        onClose={onClose}
        showProgress={showProgress}
        showCloseButton={showCloseButton}
        title={title}
        description={description}
        confirmButtonText={confirmButtonText}
      />
    </Modal>
  );
}
