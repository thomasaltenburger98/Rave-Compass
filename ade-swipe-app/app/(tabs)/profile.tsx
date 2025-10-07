import React from 'react';
import { View, Text, ScrollView, Pressable, Linking, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { colors, radii } from '@/theme/tokens';
import { GlassCard } from '@/components/ui/GlassCard';
import { useMusicProfileStore } from '@/state/useMusicProfileStore';
import { SwitchFestivalModal } from '@/components/profile/SwitchFestivalModal';
import { Festival } from '@/utils/types';
import { useUserFestivalSelectionQuery, useUpdateUserFestivalSelectionMutation } from '@/api/hooks';

export default function ProfileScreen() {
  const router = useRouter();
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const [debugTapCount, setDebugTapCount] = React.useState(0);
  const [showSwitchFestivalModal, setShowSwitchFestivalModal] = React.useState(false);

  const { data: currentFestival, isLoading: isFestivalLoading } = useUserFestivalSelectionQuery();
  const updateFestivalMutation = useUpdateUserFestivalSelectionMutation();

  const handleMusicProfilePress = () => {
    router.push('/music-profile');
  };

  const handleSwitchFestivalPress = () => {
    setShowSwitchFestivalModal(true);
  };

  const handleFestivalSelected = async (festival: Festival) => {
    console.log('Festival switched to:', festival.name);

    try {
      // Update festival selection on backend
      await updateFestivalMutation.mutateAsync(festival.id);

      // Close modal
      setShowSwitchFestivalModal(false);

      // Reload app to invalidate all caches and queries
      await Updates.reloadAsync();
    } catch (error) {
      console.error('Failed to update festival selection:', error);
      // Keep modal open on error so user can retry
    }
  };

  const handlePrivacyPolicyPress = () => {
    Linking.openURL('https://thomasaltenburger98.github.io/rave-compass/privacy.html');
  };

  const handleTermsConditionsPress = () => {
    Linking.openURL('https://thomasaltenburger98.github.io/rave-compass/terms-conditions.html');
  };

  const handleSupportPress = async () => {
    const email = 'thomas.altenburger@hotmail.com';
    const subject = 'Support Request';
    const body = '';
    const url = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    
    try {
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        // Fallback: Show alert with email information
        Alert.alert(
          'Contact Support',
          `Please send an email to:\n${email}`,
          [
            { text: 'OK', style: 'default' }
          ]
        );
      }
    } catch (error) {
      // Fallback: Show alert with email information
      Alert.alert(
        'Contact Support',
        `Please send an email to:\n\n${email}`,
        [
          { text: 'OK', style: 'default' }
        ]
      );
    }
  };

  const handleDebugTap = () => {
    const newCount = debugTapCount + 1;
    setDebugTapCount(newCount);

    if (newCount >= 5) {
      setDebugTapCount(0);
      router.push('/debug');
    }
  };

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

        {/* Settings Section */}
        <View style={{ paddingHorizontal: 24, marginTop: 24 }}>
          <Text style={{
            color: 'white',
            fontSize: 20,
            fontFamily: 'SpaceGrotesk_600SemiBold',
            marginBottom: 16
          }}>
            General
          </Text>

          {/* Settings Container */}
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.05)',
            borderRadius: 12,
            paddingVertical: 8
          }}>
            <Pressable
              onPress={handleMusicProfilePress}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: 'rgba(255,255,255,0.05)'
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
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
                  Your Music Preferences
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={20}
                color="rgba(255,255,255,0.5)"
              />
            </Pressable>

            <Pressable
              onPress={handleSwitchFestivalPress}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                paddingVertical: 12
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <Ionicons
                  name="calendar-outline"
                  size={24}
                  color={colors.accent.techno}
                  style={{ marginRight: 12 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{
                    color: 'white',
                    fontSize: 16,
                    fontFamily: 'Inter_600SemiBold'
                  }}>
                    Switch Festival
                  </Text>
                  {isFestivalLoading ? (
                    <Text style={{
                      color: 'rgba(255,255,255,0.5)',
                      fontSize: 13,
                      fontFamily: 'Inter_400Regular',
                      marginTop: 2
                    }}>
                      Loading...
                    </Text>
                  ) : currentFestival ? (
                    <Text style={{
                      color: 'rgba(255,255,255,0.5)',
                      fontSize: 13,
                      fontFamily: 'Inter_400Regular',
                      marginTop: 2
                    }}>
                      Current: {currentFestival.festival?.name}
                    </Text>
                  ) : (
                    <Text style={{
                      color: 'rgba(255,255,255,0.5)',
                      fontSize: 13,
                      fontFamily: 'Inter_400Regular',
                      marginTop: 2
                    }}>
                      No festival selected
                    </Text>
                  )}
                </View>
              </View>

              <Ionicons
                name="chevron-forward"
                size={20}
                color="rgba(255,255,255,0.5)"
              />
            </Pressable>
          </View>
        </View>

        {/* App Information Section */}
        <View style={{ paddingHorizontal: 24, marginTop: 32 }}>
          <Text style={{
            color: 'white',
            fontSize: 20,
            fontFamily: 'SpaceGrotesk_600SemiBold',
            marginBottom: 16
          }}>
            App Information
          </Text>

          {/* App Info Container */}
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.05)',
            borderRadius: 12,
            paddingVertical: 8
          }}>
            <Pressable
              onPress={handlePrivacyPolicyPress}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: 'rgba(255,255,255,0.05)'
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={24}
                  color={colors.accent.techno}
                  style={{ marginRight: 12 }}
                />
                <Text style={{
                  color: 'white',
                  fontSize: 16,
                  fontFamily: 'Inter_600SemiBold'
                }}>
                  Privacy Policy
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={20}
                color="rgba(255,255,255,0.5)"
              />
            </Pressable>

            <Pressable
              onPress={handleTermsConditionsPress}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: 'rgba(255,255,255,0.05)'
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <Ionicons
                  name="document-text-outline"
                  size={24}
                  color={colors.accent.techno}
                  style={{ marginRight: 12 }}
                />
                <Text style={{
                  color: 'white',
                  fontSize: 16,
                  fontFamily: 'Inter_600SemiBold'
                }}>
                  Terms & Conditions
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={20}
                color="rgba(255,255,255,0.5)"
              />
            </Pressable>

            <Pressable
              onPress={handleSupportPress}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: 'rgba(255,255,255,0.05)'
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <Ionicons
                  name="mail-outline"
                  size={24}
                  color={colors.accent.techno}
                  style={{ marginRight: 12 }}
                />
                <Text style={{
                  color: 'white',
                  fontSize: 16,
                  fontFamily: 'Inter_600SemiBold'
                }}>
                  Support
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={20}
                color="rgba(255,255,255,0.5)"
              />
            </Pressable>

            <Pressable
              onPress={handleDebugTap}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                paddingVertical: 12
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <Ionicons
                  name="information-circle-outline"
                  size={24}
                  color={colors.accent.techno}
                  style={{ marginRight: 12 }}
                />
                <Text style={{
                  color: 'white',
                  fontSize: 16,
                  fontFamily: 'Inter_600SemiBold'
                }}>
                  About the app
                </Text>
              </View>

              <Text style={{
                color: 'rgba(255,255,255,0.5)',
                fontSize: 14,
                fontFamily: 'Inter_400Regular'
              }}>
                v{appVersion}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <SwitchFestivalModal
        visible={showSwitchFestivalModal}
        onClose={() => setShowSwitchFestivalModal(false)}
        onFestivalSelected={handleFestivalSelected}
        showProgress={false}
        showCloseButton={true}
        title="Switch Festival"
        description="Choose which festival you want to explore."
        confirmButtonText="Confirm Selection"
      />

      <StatusBar style="light" />
    </View>
  );
}
