import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { colors } from '@/theme/tokens';
import { testPushNotification } from '@/api/endpoints';

export default function DebugScreen() {
  const router = useRouter();
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const [isTestingNotification, setIsTestingNotification] = useState(false);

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
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <Pressable
            onPress={() => router.back()}
            style={{ marginRight: 16 }}
          >
            <Ionicons name="arrow-back" size={28} color="white" />
          </Pressable>
          <Text style={{
            color: 'white',
            fontSize: 32,
            fontFamily: 'SpaceGrotesk_700Bold',
            flex: 1
          }}>
            Debug
          </Text>
        </View>
        <Text style={{
          color: 'rgba(255,255,255,0.6)',
          fontSize: 16,
          fontFamily: 'Inter_400Regular',
          marginLeft: 44
        }}>
          v{appVersion} • Test & Debug Tools
        </Text>
      </View>

      {/* Content */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={{ paddingHorizontal: 24, marginTop: 24 }}>
          <Text style={{
            color: 'white',
            fontSize: 20,
            fontFamily: 'SpaceGrotesk_600SemiBold',
            marginBottom: 16
          }}>
            Push Notifications
          </Text>

          {/* Test Push Notification */}
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.05)',
            borderRadius: 12,
            paddingVertical: 8
          }}>
            <Pressable
              onPress={async () => {
                setIsTestingNotification(true);
                try {
                  const result = await testPushNotification();
                  if (result.success) {
                    Alert.alert(
                      'Test Notification Sent',
                      `Event: ${result.event?.name}\nTime: ${result.event?.time}`,
                      [{ text: 'OK' }]
                    );
                  } else {
                    Alert.alert('Error', result.message || 'Failed to send test notification');
                  }
                } catch (error) {
                  Alert.alert('Error', 'Failed to send test notification. Check your connection.');
                } finally {
                  setIsTestingNotification(false);
                }
              }}
              disabled={isTestingNotification}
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
                  name="notifications-outline"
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
                    Test Event Notification
                  </Text>
                  <Text style={{
                    color: 'rgba(255,255,255,0.5)',
                    fontSize: 13,
                    fontFamily: 'Inter_400Regular',
                    marginTop: 2
                  }}>
                    Sends a random event reminder 1 minutes later
                  </Text>
                </View>
              </View>

              {isTestingNotification ? (
                <ActivityIndicator size="small" color={colors.accent.techno} />
              ) : (
                <Ionicons
                  name="send-outline"
                  size={20}
                  color="rgba(255,255,255,0.5)"
                />
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <StatusBar style="light" />
    </View>
  );
}
