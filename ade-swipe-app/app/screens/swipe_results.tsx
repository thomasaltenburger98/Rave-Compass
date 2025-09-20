import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii } from '@/theme/tokens';
import { useGenerateUserGenreProfileQuery } from '@/api/hooks';
import * as Haptics from 'expo-haptics';
import { AdMobInterstitial } from 'expo-ads-admob';
import { getInterstitialAdUnitId, shouldServePersonalizedAds } from '@/services/ads';

let interstitialShownInSession = false;

export default function SwipeResults() {
  // For demo purposes, using a hardcoded userId. In real app, this would come from auth context
  const { userId } = useLocalSearchParams();
  const userIdString = Array.isArray(userId) ? userId[0] : userId || 'demo-user-id';

  const [adLoading, setAdLoading] = useState(true);
  const [adShown, setAdShown] = useState(false);
  const [adError, setAdError] = useState<string | null>(null);

  const { data: genreProfile, isLoading, error } = useGenerateUserGenreProfileQuery();

  useEffect(() => {
    let isMounted = true;

    const loadInterstitialAd = async () => {
      if (interstitialShownInSession) {
        if (isMounted) {
          setAdShown(true);
          setAdLoading(false);
        }
        return;
      }

      try {
        setAdLoading(true);
        setAdError(null);
        const adUnitId = getInterstitialAdUnitId();
        await AdMobInterstitial.setAdUnitID(adUnitId);
        await AdMobInterstitial.requestAdAsync({
          servePersonalizedAds: shouldServePersonalizedAds(),
        });

        if (!isMounted) {
          return;
        }

        await AdMobInterstitial.showAdAsync();

        if (!isMounted) {
          return;
        }

        interstitialShownInSession = true;
        setAdShown(true);
      } catch (adMobError) {
        console.warn('Failed to load AdMob interstitial', adMobError);
        if (!isMounted) {
          return;
        }
        setAdError(adMobError instanceof Error ? adMobError.message : 'UNKNOWN_ERROR');
      } finally {
        if (isMounted) {
          setAdLoading(false);
        }
      }
    };

    loadInterstitialAd();

    return () => {
      isMounted = false;
      AdMobInterstitial.dismissAdAsync().catch(() => undefined);
      if (typeof AdMobInterstitial.removeAllListeners === 'function') {
        AdMobInterstitial.removeAllListeners();
      }
    };
  }, []);

  const isAdComplete = adShown || !!adError;

  const handleNavigateToEvents = () => {
    if (!isAdComplete) {
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/(tabs)/events');
  };

  const handleNavigateToProfile = () => {
    if (!isAdComplete) {
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/(tabs)/profile');
  };

  if (!isAdComplete) {
    return (
      <LinearGradient
        colors={[colors.bg[0], colors.bg[1]]}
        style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
      >
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={colors.accent.techno} />
        <Text
          style={{
            color: 'white',
            fontSize: 16,
            fontFamily: 'SpaceGrotesk_400Regular',
            marginTop: 16,
            textAlign: 'center',
            paddingHorizontal: 32,
          }}
        >
          {adLoading
            ? 'Preparing your personalized experience...'
            : 'Starting your music insights in just a moment...'}
        </Text>
        {adError ? (
          <Text
            style={{
              color: 'rgba(255,255,255,0.6)',
              fontSize: 12,
              fontFamily: 'SpaceGrotesk_400Regular',
              marginTop: 12,
              textAlign: 'center',
              paddingHorizontal: 32,
            }}
          >
            We could not load a sponsored experience right now, but your results are on the way.
          </Text>
        ) : null}
      </LinearGradient>
    );
  }

  if (isLoading) {
    return (
      <LinearGradient
        colors={[colors.bg[0], colors.bg[1]]}
        style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
      >
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={colors.accent.techno} />
        <Text style={{
          color: 'white',
          fontSize: 16,
          fontFamily: 'SpaceGrotesk_400Regular',
          marginTop: 16,
        }}>
          Analyzing your music taste...
        </Text>
      </LinearGradient>
    );
  }

  if (error || !genreProfile) {
    return (
      <LinearGradient
        colors={[colors.bg[0], colors.bg[1]]}
        style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 }}
      >
        <StatusBar style="light" />
        <Ionicons name="warning-outline" size={64} color={colors.accent.hard} />
        <Text style={{
          color: 'white',
          fontSize: 20,
          fontFamily: 'SpaceGrotesk_700Bold',
          textAlign: 'center',
          marginTop: 16,
        }}>
          Unable to analyze your preferences
        </Text>
        <Text style={{
          color: 'rgba(255,255,255,0.7)',
          fontSize: 14,
          fontFamily: 'SpaceGrotesk_400Regular',
          textAlign: 'center',
          marginTop: 8,
          marginBottom: 24,
        }}>
          Please try swiping on more artists first
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            backgroundColor: colors.accent.techno,
            paddingHorizontal: 24,
            paddingVertical: 12,
            borderRadius: radii.xl,
          }}
        >
          <Text style={{
            color: colors.bg[0],
            fontSize: 16,
            fontFamily: 'SpaceGrotesk_600SemiBold',
          }}>
            Go Back
          </Text>
        </TouchableOpacity>
      </LinearGradient>
    );
  }

  const topGenres = Object.entries(genreProfile.genreScores)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5);

  const topFacets = Object.entries(genreProfile.facetScores)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 6);

  const formatGenreName = (id: string) => {
    const names: Record<string, string> = {
      'techno': 'Techno',
      'house': 'House',
      'trance': 'Trance',
      'harddance': 'Hard Dance',
      'hard': 'Hard Dance',
      'dnb': 'Drum & Bass',
      'drumnbass': 'Drum & Bass',
    };
    return names[id] || id.charAt(0).toUpperCase() + id.slice(1);
  };

  const formatFacetName = (id: string) => {
    const names: Record<string, string> = {
      'melodic': 'Melodic',
      'dark': 'Dark',
      'energetic': 'Energetic',
      'vocals': 'Vocals',
      'anthemic': 'Anthemic',
      'rolling': 'Rolling',
      'minimal': 'Minimal',
      'groovy': 'Groovy',
      'no-vocals': 'No Vocals',
      'atmospheric': 'Atmospheric',
      'driving': 'Driving',
      'uplifting': 'Uplifting',
    };
    return names[id] || id.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };

  const getScoreColor = (score: number) => {
    if (score >= 0.8) return colors.accent.techno;
    if (score >= 0.6) return colors.accent.dnb;
    if (score >= 0.4) return '#FFA500';
    return colors.accent.hard;
  };

  return (
    <LinearGradient
      colors={[colors.bg[0], colors.bg[1]]}
      style={{ flex: 1 }}
    >
      <StatusBar style="light" />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ paddingHorizontal: 24, paddingTop: 60, paddingBottom: 32 }}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              position: 'absolute',
              top: 60,
              left: 24,
              zIndex: 10,
              padding: 8,
            }}
          >
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>

          <View style={{ alignItems: 'center', marginTop: 32 }}>
            <LinearGradient
              colors={colors.accent.gradient}
              style={{
                width: 80,
                height: 80,
                borderRadius: 40,
                justifyContent: 'center',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <Ionicons name="musical-notes" size={40} color="white" />
            </LinearGradient>

            <Text style={{
              color: 'white',
              fontSize: 24,
              fontFamily: 'SpaceGrotesk_700Bold',
              textAlign: 'center',
              marginBottom: 8,
            }}>
              Your Music DNA
            </Text>

            <Text style={{
              color: 'rgba(255,255,255,0.7)',
              fontSize: 16,
              fontFamily: 'SpaceGrotesk_400Regular',
              textAlign: 'center',
              lineHeight: 22,
            }}>
              Based on your swipes, we've analyzed your music preferences
            </Text>
          </View>
        </View>

        {/* Genre Preferences */}
        <View style={{ paddingHorizontal: 24, marginBottom: 32 }}>
          <Text style={{
            color: 'white',
            fontSize: 20,
            fontFamily: 'SpaceGrotesk_600SemiBold',
            marginBottom: 16,
          }}>
            🎵 Your Top Genres
          </Text>

          {topGenres.length > 0 ? (
            <View style={{ gap: 12 }}>
              {topGenres.map(([genreId, score], index) => (
                <View
                  key={genreId}
                  style={{
                    backgroundColor: colors.glass.bg,
                    borderColor: colors.glass.border,
                    borderWidth: 1,
                    borderRadius: radii.xl,
                    padding: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      color: 'white',
                      fontSize: 16,
                      fontFamily: 'SpaceGrotesk_600SemiBold',
                      marginBottom: 4,
                    }}>
                      #{index + 1} {formatGenreName(genreId)}
                    </Text>
                    <View style={{
                      backgroundColor: 'rgba(255,255,255,0.1)',
                      height: 6,
                      borderRadius: 3,
                      overflow: 'hidden',
                      marginTop: 8,
                    }}>
                      <View
                        style={{
                          backgroundColor: getScoreColor(score),
                          height: '100%',
                          width: `${Math.round(score * 100)}%`,
                          borderRadius: 3,
                        }}
                      />
                    </View>
                  </View>
                  <Text style={{
                    color: getScoreColor(score),
                    fontSize: 14,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 16,
                  }}>
                    {Math.round(score * 100)}%
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <View style={{
              backgroundColor: colors.glass.bg,
              borderColor: colors.glass.border,
              borderWidth: 1,
              borderRadius: radii.xl,
              padding: 24,
              alignItems: 'center',
            }}>
              <Text style={{
                color: 'rgba(255,255,255,0.7)',
                fontSize: 14,
                fontFamily: 'SpaceGrotesk_400Regular',
                textAlign: 'center',
              }}>
                No genre preferences detected yet. Swipe on more artists!
              </Text>
            </View>
          )}
        </View>

        {/* Facet Preferences */}
        <View style={{ paddingHorizontal: 24, marginBottom: 32 }}>
          <Text style={{
            color: 'white',
            fontSize: 20,
            fontFamily: 'SpaceGrotesk_600SemiBold',
            marginBottom: 16,
          }}>
            ✨ Your Musical Vibes
          </Text>

          {topFacets.length > 0 ? (
            <View style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 12,
            }}>
              {topFacets.map(([facetId, score]) => (
                <View
                  key={facetId}
                  style={{
                    backgroundColor: colors.glass.bg,
                    borderColor: getScoreColor(score),
                    borderWidth: 2,
                    borderRadius: radii.xl,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{
                    color: 'white',
                    fontSize: 14,
                    fontFamily: 'SpaceGrotesk_600SemiBold',
                    marginBottom: 4,
                  }}>
                    {formatFacetName(facetId)}
                  </Text>
                  <Text style={{
                    color: getScoreColor(score),
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_500Medium',
                  }}>
                    {Math.round(score * 100)}%
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <View style={{
              backgroundColor: colors.glass.bg,
              borderColor: colors.glass.border,
              borderWidth: 1,
              borderRadius: radii.xl,
              padding: 24,
              alignItems: 'center',
            }}>
              <Text style={{
                color: 'rgba(255,255,255,0.7)',
                fontSize: 14,
                fontFamily: 'SpaceGrotesk_400Regular',
                textAlign: 'center',
              }}>
                No musical vibes detected yet. Keep swiping to discover your style!
              </Text>
            </View>
          )}
        </View>

        {/* Info Section */}
        <View style={{ paddingHorizontal: 24, marginBottom: 32 }}>
          <View style={{
            backgroundColor: colors.glass.bg,
            borderColor: colors.glass.border,
            borderWidth: 1,
            borderRadius: radii.xl,
            padding: 20,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Ionicons name="information-circle-outline" size={24} color={colors.accent.techno} />
              <Text style={{
                color: 'white',
                fontSize: 16,
                fontFamily: 'SpaceGrotesk_600SemiBold',
                marginLeft: 12,
              }}>
                What's Next?
              </Text>
            </View>

            <Text style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: 14,
              fontFamily: 'SpaceGrotesk_400Regular',
              lineHeight: 20,
              marginBottom: 12,
            }}>
              • Your personalized music profile is now saved and will improve as you interact with more content
            </Text>

            <Text style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: 14,
              fontFamily: 'SpaceGrotesk_400Regular',
              lineHeight: 20,
              marginBottom: 12,
            }}>
              • You can now see personalized event recommendations tailored to your music taste
            </Text>

            <Text style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: 14,
              fontFamily: 'SpaceGrotesk_400Regular',
              lineHeight: 20,
            }}>
              • Update your preferences anytime in your profile settings
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={{ paddingHorizontal: 24, gap: 16 }}>
          <TouchableOpacity
            onPress={handleNavigateToEvents}
            disabled={!isAdComplete}
            style={{
              backgroundColor: colors.accent.techno,
              borderRadius: radii.xl,
              padding: 18,
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: 'center',
              opacity: isAdComplete ? 1 : 0.5,
            }}
          >
            <Ionicons name="calendar-outline" size={24} color={colors.bg[0]} />
            <Text style={{
              color: colors.bg[0],
              fontSize: 16,
              fontFamily: 'SpaceGrotesk_700Bold',
              marginLeft: 12,
            }}>
              Discover Personalized Events
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleNavigateToProfile}
            disabled={!isAdComplete}
            style={{
              backgroundColor: 'transparent',
              borderColor: colors.glass.border,
              borderWidth: 2,
              borderRadius: radii.xl,
              padding: 18,
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: 'center',
              opacity: isAdComplete ? 1 : 0.5,
            }}
          >
            <Ionicons name="person-outline" size={24} color="white" />
            <Text style={{
              color: 'white',
              fontSize: 16,
              fontFamily: 'SpaceGrotesk_600SemiBold',
              marginLeft: 12,
            }}>
              Manage Profile Settings
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}