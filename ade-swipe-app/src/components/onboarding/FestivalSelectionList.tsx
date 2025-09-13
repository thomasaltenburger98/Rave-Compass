import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';
import { FestivalCard } from './FestivalCard';
import { Festival } from '@/utils/types';
import { useFestivalsQuery, useSelectFestivalMutation } from '@/api/hooks';
import { useOnboardingStore } from '@/state/useOnboardingStore';
import { colors } from '@/theme/tokens';

export interface FestivalSelectionListProps {
  onSelectionComplete?: (festival: Festival) => void;
  showError?: boolean;
  errorMessage?: string;
}

export function FestivalSelectionList({ 
  onSelectionComplete,
  showError = false,
  errorMessage = 'Please select a festival to continue'
}: FestivalSelectionListProps) {
  const [selectedFestivalId, setSelectedFestivalId] = useState<string | null>(null);
  const [loadingFestivalId, setLoadingFestivalId] = useState<string | null>(null);
  
  const { 
    userId,
    selectedFestival,
    setSelectedFestival,
    setSelectedFestivalId: setStoreSelectedFestivalId
  } = useOnboardingStore();

  // Fetch festivals data
  const { 
    data: festivalsData, 
    isLoading, 
    error: fetchError, 
    refetch 
  } = useFestivalsQuery({
    take: 20, // Limit for onboarding
  });

  // Festival selection mutation
  const selectFestivalMutation = useSelectFestivalMutation();

  // Initialize selected festival from store
  useEffect(() => {
    if (selectedFestival) {
      setSelectedFestivalId(selectedFestival.id);
    }
  }, [selectedFestival]);

  const handleFestivalPress = async (festival: Festival) => {
    // Update local state
    setSelectedFestivalId(festival.id);
    setLoadingFestivalId(festival.id);
    
    // Update store immediately for responsive UI
    setSelectedFestival(festival);
    setStoreSelectedFestivalId(festival.id);
    
    try {
      // Make API call to select festival
      await selectFestivalMutation.mutateAsync({
        userId: userId,
        festivalId: festival.id
      });
      
      // Call completion callback
      onSelectionComplete?.(festival);
      
    } catch (error) {
      console.error('Failed to select festival:', error);
      
      // Revert local state on error
      setSelectedFestivalId(null);
      setSelectedFestival(null);
      setStoreSelectedFestivalId(null);
      
      // Show error alert
      Alert.alert(
        'Selection Failed',
        'Failed to select festival. Please try again.',
        [
          {
            text: 'Retry',
            onPress: () => handleFestivalPress(festival),
          },
          {
            text: 'Cancel',
            style: 'cancel',
          },
        ]
      );
    } finally {
      setLoadingFestivalId(null);
    }
  };

  const handleRetry = () => {
    refetch();
  };

  // Loading state
  if (isLoading) {
    return (
      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center',
        paddingVertical: 40,
      }}>
        <ActivityIndicator size="large" color={colors.accent.techno} />
        <Text style={{ 
          color: 'white', 
          fontSize: 16, 
          marginTop: 16,
          textAlign: 'center',
        }}>
          Loading festivals...
        </Text>
      </View>
    );
  }

  // Error state
  if (fetchError) {
    return (
      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center',
        padding: 24,
      }}>
        <Text style={{ 
          color: '#FF6B6B', 
          fontSize: 18, 
          fontWeight: 'bold',
          textAlign: 'center',
          marginBottom: 8,
        }}>
          Failed to load festivals
        </Text>
        <Text style={{ 
          color: 'rgba(255,255,255,0.7)', 
          fontSize: 14,
          textAlign: 'center',
          marginBottom: 20,
          lineHeight: 20,
        }}>
          Please check your internet connection and try again.
        </Text>
        <TouchableOpacity
          onPress={handleRetry}
          style={{
            backgroundColor: colors.accent.techno,
            paddingHorizontal: 20,
            paddingVertical: 12,
            borderRadius: 8,
          }}
        >
          <Text style={{ 
            color: colors.bg[0], 
            fontSize: 16, 
            fontWeight: 'bold',
          }}>
            Retry
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Empty state
  if (!festivalsData?.festivals || festivalsData.festivals.length === 0) {
    return (
      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center',
        padding: 24,
      }}>
        <Text style={{ 
          color: 'rgba(255,255,255,0.7)', 
          fontSize: 16,
          textAlign: 'center',
          lineHeight: 22,
        }}>
          No festivals available at the moment.
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {/* Error Message */}
      {showError && (
        <View style={{
          backgroundColor: 'rgba(255, 107, 107, 0.1)',
          borderColor: 'rgba(255, 107, 107, 0.3)',
          borderWidth: 1,
          borderRadius: 8,
          padding: 12,
          marginBottom: 16,
          marginHorizontal: 24,
        }}>
          <Text style={{
            color: '#FF6B6B',
            fontSize: 14,
            textAlign: 'center',
          }}>
            {errorMessage}
          </Text>
        </View>
      )}

      {/* Festival List */}
      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ 
          paddingHorizontal: 24,
          paddingBottom: 100, // Extra space for navigation
        }}
        showsVerticalScrollIndicator={false}
      >
        {festivalsData.festivals.map((festival) => (
          <FestivalCard
            key={festival.id}
            festival={festival}
            isSelected={selectedFestivalId === festival.id}
            isLoading={loadingFestivalId === festival.id}
            onPress={handleFestivalPress}
            onPressComplete={() => {
              // Additional haptic feedback or animations can be added here
            }}
          />
        ))}
        
        {/* Load more indicator (if there are more festivals) */}
        {festivalsData.hasMore && (
          <View style={{ 
            paddingVertical: 20,
            alignItems: 'center',
          }}>
            <Text style={{
              color: 'rgba(255,255,255,0.5)',
              fontSize: 14,
            }}>
              More festivals coming soon...
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}