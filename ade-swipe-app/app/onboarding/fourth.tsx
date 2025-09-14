import { View, Text, TouchableOpacity, Dimensions, ScrollView, SafeAreaView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState, useEffect } from 'react';
import { colors } from '@/theme/tokens';
import { OnboardingHeader } from '@/components/onboarding';
import { useOnboardingStore } from '@/state/useOnboardingStore';

const { width } = Dimensions.get('window');

const musicFacets = [
  'Melodic', 'Energetic', 'Dark', 'Uplifting', 'Atmospheric', 'Driving',
  'Emotional', 'Hypnotic', 'Progressive', 'Minimal', 'Experimental', 'Classic'
];

const musicGenres = [
  'Techno', 'House', 'Trance', 'Progressive House', 'Deep House', 'Tech House',
  'Minimal Techno', 'Acid Techno', 'Electro', 'Drum & Bass', 'Ambient', 'Breakbeat'
];

export default function OnboardingThirdPage() {
  const [selectedFacets, setSelectedFacets] = useState<string[]>([]);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const { setCurrentStep, stepProgress } = useOnboardingStore();

  useEffect(() => {
    setCurrentStep('genres');
  }, [setCurrentStep]);

  const toggleFacet = (facet: string) => {
    setSelectedFacets(prev => 
      prev.includes(facet) 
        ? prev.filter(f => f !== facet)
        : [...prev, facet]
    );
  };

  const toggleGenre = (genre: string) => {
    setSelectedGenres(prev => 
      prev.includes(genre) 
        ? prev.filter(g => g !== genre)
        : [...prev, genre]
    );
  };

  const handleContinue = () => {
    console.log('Selected facets:', selectedFacets);
    console.log('Selected genres:', selectedGenres);
    router.push('/onboarding/fifth');
  };

  const renderButton = (item: string, isSelected: boolean, onPress: () => void) => (
    <TouchableOpacity
      key={item}
      onPress={onPress}
      style={{
        backgroundColor: isSelected ? colors.accent.techno : 'rgba(255,255,255,0.1)',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 25,
        marginRight: 12,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: isSelected ? colors.accent.techno : 'rgba(255,255,255,0.2)',
      }}
    >
      <Text style={{
        color: isSelected ? 'white' : 'rgba(255,255,255,0.8)',
        fontSize: 14,
        fontFamily: 'Inter_400Regular',
      }}>
        {item}
      </Text>
    </TouchableOpacity>
  );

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
      
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Header */}
        <View style={{ paddingTop: 20, paddingHorizontal: 32, paddingBottom: 20 }}>
          <Text style={{ 
            color: 'white', 
            fontSize: 32, 
            fontFamily: 'SpaceGrotesk_700Bold',
            textAlign: 'center',
            marginBottom: 16
          }}>
            What is your taste in music?
          </Text>
          <Text style={{ 
            color: 'rgba(255,255,255,0.7)', 
            fontSize: 16, 
            fontFamily: 'Inter_400Regular',
            textAlign: 'center'
          }}>
            Select the styles and genres you enjoy
          </Text>
        </View>

        {/* Music Facets */}
        <View style={{ paddingHorizontal: 32, marginBottom: 32 }}>
          <Text style={{ 
            color: 'white', 
            fontSize: 20, 
            fontFamily: 'SpaceGrotesk_700Bold',
            marginBottom: 16
          }}>
            Music Style
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {musicFacets.map(facet => 
              renderButton(facet, selectedFacets.includes(facet), () => toggleFacet(facet))
            )}
          </View>
        </View>

        {/* Music Genres */}
        <View style={{ paddingHorizontal: 32, marginBottom: 32 }}>
          <Text style={{ 
            color: 'white', 
            fontSize: 20, 
            fontFamily: 'SpaceGrotesk_700Bold',
            marginBottom: 16
          }}>
            Genres
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {musicGenres.map(genre => 
              renderButton(genre, selectedGenres.includes(genre), () => toggleGenre(genre))
            )}
          </View>
        </View>
      </ScrollView>

      {/* Continue Button */}
      <View style={{ 
        position: 'absolute', 
        bottom: 40, 
        left: 32, 
        right: 32,
        backgroundColor: 'transparent',
        paddingBottom: 20
      }}>
        <TouchableOpacity
          onPress={handleContinue}
          style={{
            backgroundColor: colors.accent.techno,
            paddingHorizontal: 48,
            paddingVertical: 16,
            borderRadius: 30,
            alignItems: 'center',
            shadowColor: colors.accent.techno,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.3,
            shadowRadius: 16,
            elevation: 8,
          }}
        >
          <Text style={{
            color: 'white',
            fontSize: 18,
            fontFamily: 'SpaceGrotesk_700Bold'
          }}>
            Continue
          </Text>
        </TouchableOpacity>
      </View>

      <StatusBar style="light" />
    </SafeAreaView>
  );
}
