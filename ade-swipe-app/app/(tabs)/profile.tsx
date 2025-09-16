import { View, Text, ScrollView, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii } from '@/theme/tokens';
import { LocationStatus } from '@/components/ui/LocationStatus';
import { GlassCard } from '@/components/ui/GlassCard';
import { useMusicProfileStore } from '@/state/useMusicProfileStore';

export default function ProfileScreen() {
  const router = useRouter();
  const { selectedGenres, getProfileSummary } = useMusicProfileStore();

  const handleMusicProfilePress = () => {
    router.push('/music-profile');
  };

  const profileSummary = getProfileSummary();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg[0] }}>
      {/* Background gradient */}
      <LinearGradient
        colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', inset: 0 }}
      />
      
      {/* Header */}
      <View style={{ paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20 }}>
        <Text style={{ 
          color: 'white', 
          fontSize: 32, 
          fontFamily: 'SpaceGrotesk_700Bold',
          textAlign: 'center',
          marginBottom: 8
        }}>
          Profile
        </Text>
        <Text style={{ 
          color: 'rgba(255,255,255,0.6)', 
          fontSize: 16, 
          fontFamily: 'Inter_400Regular',
          textAlign: 'center'
        }}>
          Your music preferences and settings
        </Text>
      </View>

      {/* Content */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>
        <LocationStatus />

        {/* Music Profile Section */}
        <View style={{ paddingHorizontal: 24, marginTop: 24 }}>
          <Text style={{
            color: 'white',
            fontSize: 20,
            fontFamily: 'SpaceGrotesk_600SemiBold',
            marginBottom: 16
          }}>
            Musikprofil
          </Text>

          <GlassCard accentColor={colors.accent.techno}>
            <Pressable
              onPress={handleMusicProfilePress}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                  <Ionicons
                    name="musical-notes"
                    size={24}
                    color={colors.accent.techno}
                    style={{ marginRight: 12 }}
                  />
                  <Text style={{
                    color: 'white',
                    fontSize: 16,
                    fontFamily: 'Inter_600SemiBold'
                  }}>
                    Deine Musikvorlieben
                  </Text>
                </View>

                {selectedGenres.length > 0 ? (
                  <View>
                    <Text style={{
                      color: 'rgba(255,255,255,0.7)',
                      fontSize: 14,
                      fontFamily: 'Inter_400Regular',
                      marginBottom: 8
                    }}>
                      {selectedGenres.length} Genre{selectedGenres.length > 1 ? 's' : ''} ausgewählt
                    </Text>

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                      {profileSummary.genres.slice(0, 3).map((genreId) => (
                        <View key={genreId} style={{
                          backgroundColor: colors.accent.techno + '20',
                          borderColor: colors.accent.techno + '40',
                          borderWidth: 1,
                          borderRadius: 8,
                          paddingHorizontal: 6,
                          paddingVertical: 2
                        }}>
                          <Text style={{
                            color: colors.accent.techno,
                            fontSize: 10,
                            fontFamily: 'Inter_500Medium'
                          }}>
                            {genreId.toUpperCase()}
                          </Text>
                        </View>
                      ))}
                      {profileSummary.genres.length > 3 && (
                        <View style={{
                          backgroundColor: 'rgba(255,255,255,0.1)',
                          borderRadius: 8,
                          paddingHorizontal: 6,
                          paddingVertical: 2
                        }}>
                          <Text style={{
                            color: 'rgba(255,255,255,0.6)',
                            fontSize: 10,
                            fontFamily: 'Inter_500Medium'
                          }}>
                            +{profileSummary.genres.length - 3}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                ) : (
                  <Text style={{
                    color: 'rgba(255,255,255,0.6)',
                    fontSize: 14,
                    fontFamily: 'Inter_400Regular'
                  }}>
                    Personalisiere deine Musikempfehlungen
                  </Text>
                )}
              </View>

              <Ionicons
                name="chevron-forward"
                size={20}
                color="rgba(255,255,255,0.5)"
              />
            </Pressable>
          </GlassCard>
        </View>

        {/* Placeholder for additional features */}
        <View style={{ paddingHorizontal: 24, marginTop: 32 }}>
          <Text style={{
            color: 'rgba(255,255,255,0.5)',
            fontSize: 14,
            fontFamily: 'Inter_400Regular',
            textAlign: 'center',
            fontStyle: 'italic'
          }}>
            Weitere Profil-Features folgen bald...
          </Text>
        </View>
      </ScrollView>

      <StatusBar style="light" />
    </View>
  );
}
