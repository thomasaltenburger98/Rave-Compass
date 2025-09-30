import { View, Text, TouchableOpacity, Dimensions, SafeAreaView, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState, useEffect } from 'react';
import { colors } from '@/theme/tokens';
import { OnboardingHeader } from '@/components/onboarding';
import { useOnboardingStore } from '@/state/useOnboardingStore';

const { width } = Dimensions.get('window');

const festivalDays = [
  { id: 'all', label: 'All Days', description: 'Wednesday - Sunday' },
  { id: 'wednesday', label: 'Wednesday', description: 'Oct 16' },
  { id: 'thursday', label: 'Thursday', description: 'Oct 17' },
  { id: 'friday', label: 'Friday', description: 'Oct 18' },
  { id: 'saturday', label: 'Saturday', description: 'Oct 19' },
  { id: 'sunday', label: 'Sunday', description: 'Oct 20' },
];

export default function OnboardingFourthPage() {
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  const { setCurrentStep, stepProgress } = useOnboardingStore();

  useEffect(() => {
    setCurrentStep('days');
  }, [setCurrentStep]);

  const toggleDay = (dayId: string) => {
    if (dayId === 'all') {
      // If "All Days" is selected, clear other selections or select all individual days
      if (selectedDays.includes('all')) {
        setSelectedDays([]);
      } else {
        setSelectedDays(['all']);
      }
    } else {
      // If an individual day is selected, remove "All Days" if it was selected
      setSelectedDays(prev => {
        const newSelection = prev.filter(id => id !== 'all');
        return newSelection.includes(dayId) 
          ? newSelection.filter(id => id !== dayId)
          : [...newSelection, dayId];
      });
    }
  };

  const { setSelectedDays: setStoreDays } = useOnboardingStore();

  const handleContinue = () => {
    // Save selections to the onboarding store
    setStoreDays(selectedDays);

    console.log('Selected days:', selectedDays);
    router.push('/onboarding/sixth');
  };

  const renderDayButton = (day: typeof festivalDays[0]) => {
    const isSelected = selectedDays.includes(day.id);
    
    return (
      <TouchableOpacity
        key={day.id}
        onPress={() => toggleDay(day.id)}
        style={{
          backgroundColor: isSelected ? colors.accent.techno : 'rgba(255,255,255,0.1)',
          paddingHorizontal: 24,
          paddingVertical: 20,
          borderRadius: 16,
          marginBottom: 16,
          borderWidth: 2,
          borderColor: isSelected ? colors.accent.techno : 'rgba(255,255,255,0.2)',
          width: width - 64,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={{
              color: isSelected ? 'white' : 'rgba(255,255,255,0.9)',
              fontSize: 18,
              fontFamily: 'SpaceGrotesk_700Bold',
              marginBottom: 4,
            }}>
              {day.label}
            </Text>
            <Text style={{
              color: isSelected ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.6)',
              fontSize: 14,
              fontFamily: 'Inter_400Regular',
            }}>
              {day.description}
            </Text>
          </View>
          <View style={{
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: isSelected ? 'white' : 'transparent',
            borderWidth: 2,
            borderColor: isSelected ? 'white' : 'rgba(255,255,255,0.4)',
            justifyContent: 'center',
            alignItems: 'center',
          }}>
            {isSelected && (
              <View style={{
                width: 12,
                height: 12,
                borderRadius: 6,
                backgroundColor: colors.accent.techno,
              }} />
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg[0] }}>
      {/* Background gradient */}
      <LinearGradient
        colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', inset: 0 }}
      />
      
      {/* Header with progress */}
      <OnboardingHeader stepProgress={stepProgress} />
      
      <View style={{ flex: 1, paddingTop: 10 }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 32, paddingBottom: 20 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={{ paddingTop: 20, paddingBottom: 40 }}>
            <Text style={{
              color: 'white',
              fontSize: 32,
              fontFamily: 'SpaceGrotesk_700Bold',
              textAlign: 'center',
              marginBottom: 16
            }}>
              On what days do you want to attend the festival?
            </Text>
            <Text style={{
              color: 'rgba(255,255,255,0.7)',
              fontSize: 16,
              fontFamily: 'Inter_400Regular',
              textAlign: 'center'
            }}>
              Select the days you plan to attend festivals
            </Text>
          </View>

          {/* Calendar Icon */}
          <View style={{
            alignSelf: 'center',
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: colors.accent.techno + '20',
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 40,
            borderWidth: 2,
            borderColor: colors.accent.techno + '40'
          }}>
            <Text style={{
              color: colors.accent.techno,
              fontSize: 32,
              fontFamily: 'SpaceGrotesk_700Bold'
            }}>
              📅
            </Text>
          </View>

          {/* Day Selection */}
          <View style={{ alignItems: 'center' }}>
            {festivalDays.map(renderDayButton)}
          </View>
        </ScrollView>

        {/* Continue Button */}
        <View style={{ paddingHorizontal: 32, paddingBottom: 20 }}>
          <TouchableOpacity
            onPress={handleContinue}
            disabled={selectedDays.length === 0}
            style={{
              backgroundColor: selectedDays.length > 0 ? colors.accent.techno : 'rgba(255,255,255,0.2)',
              paddingHorizontal: 48,
              paddingVertical: 16,
              borderRadius: 30,
              alignItems: 'center',
              shadowColor: colors.accent.techno,
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: selectedDays.length > 0 ? 0.3 : 0,
              shadowRadius: 16,
              elevation: 8,
            }}
          >
            <Text style={{
              color: selectedDays.length > 0 ? 'white' : 'rgba(255,255,255,0.5)',
              fontSize: 18,
              fontFamily: 'SpaceGrotesk_700Bold'
            }}>
              Continue
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <StatusBar style="light" />
    </SafeAreaView>
  );
}
