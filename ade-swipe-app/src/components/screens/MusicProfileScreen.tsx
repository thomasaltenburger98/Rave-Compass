import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  Pressable,
  ActivityIndicator,
  Dimensions
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

import { colors, radii } from '@/theme/tokens';
import { FacetSlider } from '@/components/ui/FacetSlider';
import { useMusicProfileStore } from '@/state/useMusicProfileStore';
import { useToast } from '@/hooks/useToast';

interface MusicProfileScreenProps {
  onSave?: (profile: any) => void;
  onBack?: () => void;
}


export function MusicProfileScreen({ onSave, onBack }: MusicProfileScreenProps) {
  const {
    selectedGenres,
    facets,
    availableFacets,
    availableGenres,
    isLoading,
    isLoadingUserProfile,
    hasChanges,
    userProfile,
    toggleGenre,
    setFacet,
    resetProfile,
    saveProfile,
    loadProfile,
    loadUserProfile,
    loadStaticData,
    validateProfile,
    getProfileSummary
  } = useMusicProfileStore();

  const { showError, showSuccess } = useToast();

  useEffect(() => {
    const initializeProfile = async () => {
      try {
        // First load static data (genres and facets)
        await loadStaticData();

        // Then load user profile if userId is provided
        await loadUserProfile();
      } catch (error) {
        console.error('Failed to initialize profile:', error);
      }
    };

    initializeProfile();
  }, [loadUserProfile, loadStaticData]);

  const handleSave = useCallback(async () => {
    try {
      const validation = validateProfile();
      if (!validation.isValid) {
        showError(validation.errors.join('\n'));
        return;
      }

      await saveProfile();
      showSuccess('Musikprofil erfolgreich gespeichert!');

      if (onSave) {
        const summary = getProfileSummary();
        onSave({
          selectedGenres,
          facets,
          summary
        });
      }
    } catch (error) {
      showError('Fehler beim Speichern des Profils');
      console.error('Save error:', error);
    }
  }, [selectedGenres, facets, validateProfile, saveProfile, showError, showSuccess, onSave, getProfileSummary]);

  const handleReset = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    resetProfile();
  }, [resetProfile]);

  const renderGenreButton = useCallback((item: { id: string; label: string }) => {
    const isSelected = selectedGenres.includes(item.id);
    return (
      <Pressable
        key={item.id}
        onPress={() => toggleGenre(item.id)}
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
      </Pressable>
    );
  }, [selectedGenres, toggleGenre]);

  const renderFacetSlider = useCallback((facet: { id: string; label: string; description?: string }) => {
    return (
      <FacetSlider
        key={facet.id}
        labelLeft={facet.label}
        labelRight=""
        value={facets[facet.id] || 0}
        onChange={(value) => setFacet(facet.id, value)}
        description={facet.description}
        accentColor={colors.accent.techno}
        iconName="musical-notes"
        disabled={(facets[facet.id] == -1 || facets[facet.id] === undefined) ? true : false}
      />
    );
  }, [facets, setFacet]);

  const summary = getProfileSummary();
  const isInitialLoading = isLoadingUserProfile && availableGenres.length === 0;

  const saveButtonStyle = useAnimatedStyle(() => {
    const canSave = selectedGenres.length > 0 && hasChanges && !isLoading && !isLoadingUserProfile;
    return {
      opacity: withTiming(canSave ? 1 : 0.5),
      transform: [{ scale: withSpring(canSave ? 1 : 0.95) }]
    };
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg[0] }}>
      {/* Background gradient */}
      <LinearGradient
        colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', inset: 0 }}
      />

      {/* Full Screen Loading */}
      {isInitialLoading && (
        <View style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: colors.bg[0],
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.05)',
            borderRadius: 20,
            padding: 32,
            alignItems: 'center'
          }}>
            <ActivityIndicator
              color={colors.accent.techno}
              size="large"
              style={{ marginBottom: 16 }}
            />
            <Text style={{
              color: 'white',
              fontSize: 18,
              fontFamily: 'SpaceGrotesk_600SemiBold',
              marginBottom: 8
            }}>
              Lade Musikprofil
            </Text>
            <Text style={{
              color: 'rgba(255,255,255,0.6)',
              fontSize: 14,
              fontFamily: 'Inter_400Regular',
              textAlign: 'center'
            }}>
              Bitte warten...
            </Text>
          </View>
        </View>
      )}

      {/* Header */}
      <View style={{
        paddingTop: 60,
        paddingHorizontal: 24,
        paddingBottom: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        {onBack && (
          <Pressable
            onPress={onBack}
            style={{
              padding: 8,
              borderRadius: 20,
              backgroundColor: colors.glass.bg,
              borderWidth: 1,
              borderColor: colors.glass.border
            }}
          >
            <Ionicons name="arrow-back" size={24} color="white" />
          </Pressable>
        )}

        <View style={{ flex: 1, marginLeft: onBack ? 16 : 0 }}>
          <Text style={{
            color: 'white',
            fontSize: 28,
            fontFamily: 'SpaceGrotesk_700Bold',
            textAlign: 'center'
          }}>
            Musikprofil
          </Text>
          <Text style={{
            color: 'rgba(255,255,255,0.6)',
            fontSize: 14,
            fontFamily: 'Inter_400Regular',
            textAlign: 'center',
            marginTop: 4
          }}>
            {userProfile ? 'Dein gespeichertes Musikprofil' : 'Personalisiere deine Musikempfehlungen'}
          </Text>
        </View>

        {onBack && <View style={{ width: 40 }} />}
      </View>

      {/* Loading User Profile Indicator */}
      {isLoadingUserProfile && (
        <View style={{
          paddingHorizontal: 24,
          paddingVertical: 16,
          alignItems: 'center'
        }}>
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.05)',
            borderRadius: 12,
            padding: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <ActivityIndicator
              color={colors.accent.techno}
              size="small"
              style={{ marginRight: 12 }}
            />
            <Text style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: 14,
              fontFamily: 'Inter_500Medium'
            }}>
              Lade dein Musikprofil...
            </Text>
          </View>
        </View>
      )}

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Genre Selection */}
        <View style={{ paddingHorizontal: 24, marginBottom: 32 }}>
          <Text style={{
            color: 'white',
            fontSize: 20,
            fontFamily: 'SpaceGrotesk_600SemiBold',
            marginBottom: 12
          }}>
            Deine Genres
          </Text>
          <Text style={{
            color: 'rgba(255,255,255,0.7)',
            fontSize: 14,
            fontFamily: 'Inter_400Regular',
            marginBottom: 20,
            lineHeight: 20
          }}>
            Wähle mindestens ein Genre aus, das dir gefällt. Du kannst bis zu 10 Genres auswählen.
          </Text>

          <View style={{
            backgroundColor: 'rgba(255,255,255,0.05)',
            borderRadius: 12,
            padding: 16
          }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {availableGenres.map((item) => renderGenreButton(item))}
            </View>

            <Text style={{
              color: 'rgba(255,255,255,0.5)',
              fontSize: 12,
              fontFamily: 'Inter_400Regular',
              textAlign: 'center',
              marginTop: 16
            }}>
              {selectedGenres.length}/10 Genres ausgewählt
            </Text>
          </View>
        </View>

        {/* Facet Sliders */}
        <View style={{ paddingHorizontal: 24, marginBottom: 32 }}>
          <Text style={{
            color: 'white',
            fontSize: 20,
            fontFamily: 'SpaceGrotesk_600SemiBold',
            marginBottom: 12
          }}>
            Musik-Präferenzen
          </Text>
          <Text style={{
            color: 'rgba(255,255,255,0.7)',
            fontSize: 14,
            fontFamily: 'Inter_400Regular',
            marginBottom: 20,
            lineHeight: 20
          }}>
            Stelle die Regler ein, um deine Musikvorlieben zu definieren.
          </Text>

          <View style={{
            backgroundColor: 'rgba(255,255,255,0.05)',
            borderRadius: 12,
            padding: 20
          }}>
            {availableFacets.map(renderFacetSlider)}
          </View>
        </View>

        {/* Action Buttons */}
        <View style={{
          paddingHorizontal: 24,
          flexDirection: 'row',
          gap: 12
        }}>
          {/* Reset Button TODO !! */}
          {/* <Pressable
            onPress={handleReset}
            disabled={isLoading || isLoadingUserProfile}
            style={{
              flex: 1,
              paddingVertical: 16,
              borderRadius: radii.xl,
              backgroundColor: 'rgba(255,255,255,0.1)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Text style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: 16,
              fontFamily: 'Inter_500Medium'
            }}>
              Zurücksetzen
            </Text>
          </Pressable> */}

          {/* Save Button */}
          <Animated.View style={[{ flex: 2 }, saveButtonStyle]}>
            <Pressable
              onPress={handleSave}
              disabled={selectedGenres.length === 0 || !hasChanges || isLoading || isLoadingUserProfile}
              style={{
                paddingVertical: 16,
                borderRadius: radii.xl,
                backgroundColor: colors.accent.techno,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row'
              }}
            >
              {(isLoading || isLoadingUserProfile) ? (
                <ActivityIndicator color="white" size="small" style={{ marginRight: 8 }} />
              ) : (
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color="white"
                  style={{ marginRight: 8 }}
                />
              )}
              <Text style={{
                color: 'white',
                fontSize: 16,
                fontFamily: 'Inter_600SemiBold'
              }}>
                {(isLoading || isLoadingUserProfile) ? 'Speichern...' : 'Speichern'}
              </Text>
            </Pressable>
          </Animated.View>
        </View>
      </ScrollView>

      <StatusBar style="light" />
    </View>
  );
}