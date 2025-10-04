import React from 'react';
import { View, Text, ScrollView, Pressable, Linking } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { colors, radii } from '@/theme/tokens';
import { GlassCard } from '@/components/ui/GlassCard';
import { useMusicProfileStore } from '@/state/useMusicProfileStore';

export default function ProfileScreen() {
  const router = useRouter();
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const [debugTapCount, setDebugTapCount] = React.useState(0);

  const handleMusicProfilePress = () => {
    router.push('/music-profile');
  };

  const handlePrivacyPolicyPress = () => {
    Linking.openURL('https://thomasaltenburger98.github.io/rave-radar/privacy.html');
  };

  const handleTermsConditionsPress = () => {
    Linking.openURL('https://thomasaltenburger98.github.io/rave-radar/terms-conditions.html');
  };

  const handleSupportPress = async () => {
    const email = 'abc@xyz.com';
    const subject = 'Support Request';
    const body = '';
    const url = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    } else {
      console.error('Cannot open email app');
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
                paddingVertical: 12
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
                  Deine Musikvorlieben
                </Text>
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
                  Über die App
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

      <StatusBar style="light" />
    </View>
  );
}
