import { View, Text, TouchableOpacity, Dimensions, ScrollView, SafeAreaView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState, useEffect } from 'react';
import { colors } from '@/theme/tokens';
import { OnboardingHeader } from '@/components/onboarding';
import { useOnboardingStore } from '@/state/useOnboardingStore';
import { useGenresQuery, useVibesQuery } from '@/api/hooks';
import { Genre, EventFacet } from '@/utils/types';

const { width } = Dimensions.get('window');

export default function OnboardingThirdPage() {
  const [selectedFacets, setSelectedFacets] = useState<string[]>([]);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const { setCurrentStep, stepProgress } = useOnboardingStore();
  
  // Fetch data from API
  const { data: genres, isLoading: genresLoading, error: genresError } = useGenresQuery();
  const { data: vibes, isLoading: vibesLoading, error: vibesError } = useVibesQuery();

  useEffect(() => {
    setCurrentStep('genres');
  }, [setCurrentStep]);

  const toggleFacet = (facetId: string) => {
    setSelectedFacets(prev => 
      prev.includes(facetId) 
        ? prev.filter(f => f !== facetId)
        : [...prev, facetId]
    );
  };

  const toggleGenre = (genreId: string) => {
    setSelectedGenres(prev => 
      prev.includes(genreId) 
        ? prev.filter(g => g !== genreId)
        : [...prev, genreId]
    );
  };

  const { setSelectedGenres: setStoreGenres, setSelectedVibes } = useOnboardingStore();

  const handleContinue = () => {
    // Save selections to the onboarding store
    setStoreGenres(selectedGenres);
    setSelectedVibes(selectedFacets);

    console.log('Selected facets:', selectedFacets);
    console.log('Selected genres:', selectedGenres);
    router.push('/onboarding/fifth');
  };

  const renderButton = (item: { id: string; label: string }, isSelected: boolean, onPress: () => void) => (
    <TouchableOpacity
      key={item.id}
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
        {item.label}
      </Text>
    </TouchableOpacity>
  );

  // Show loading state while data is being fetched
  if (genresLoading || vibesLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg[0] }}>
        <LinearGradient
          colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ position: 'absolute', inset: 0 }}
        />
        <OnboardingHeader stepProgress={stepProgress} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: 'white', fontSize: 18, fontFamily: 'Inter_400Regular' }}>
            Loading your music preferences...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Show error state if data failed to load
  if (genresError || vibesError) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg[0] }}>
        <LinearGradient
          colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ position: 'absolute', inset: 0 }}
        />
        <OnboardingHeader stepProgress={stepProgress} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 }}>
          <Text style={{ color: 'white', fontSize: 18, fontFamily: 'Inter_400Regular', textAlign: 'center' }}>
            Failed to load music preferences. Please try again.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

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
            Select the styles and genres you enjoy.
          </Text>
          <Text style={{ 
            color: 'rgba(255,255,255,0.5)', 
            fontSize: 16, 
            fontFamily: 'Inter_400Regular',
            textAlign: 'center',
            marginTop: 8
          }}>
            Or let our recommendation engine do the work for you later on.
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
            {vibes?.map(vibe => 
              renderButton(vibe, selectedFacets.includes(vibe.id), () => toggleFacet(vibe.id))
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
            {genres?.map(genre => 
              renderButton(genre, selectedGenres.includes(genre.id), () => toggleGenre(genre.id))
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
