import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '@/theme/tokens';
import { useAuthStore } from '../stores/authStore';

export default function LoginScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const { login, signup, upgradeAccount, isLoading } = useAuthStore();

  const handleSubmit = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await signup(email, password);
      }
      
      Alert.alert('Success', isLogin ? 'Login successful!' : 'Account created successfully!');
      router.back();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Authentication failed');
    }
  };

  const handleGuestToAccount = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    try {
      await upgradeAccount(email, password);
      Alert.alert('Success', 'Account upgraded successfully!');
      router.back();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to upgrade account. Please try again.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg[0] }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Background gradient */}
      <LinearGradient
        colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', inset: 0 }}
      />

      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ flex: 1, paddingHorizontal: 32, paddingTop: 60 }}>
          {/* Back Button */}
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              alignSelf: 'flex-start',
              padding: 8,
              marginBottom: 40,
            }}
          >
            <Text style={{ color: 'white', fontSize: 24 }}>�</Text>
          </TouchableOpacity>

          {/* Title */}
          <Text style={{
            color: 'white',
            fontSize: 32,
            fontFamily: 'SpaceGrotesk_700Bold',
            marginBottom: 8,
          }}>
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </Text>

          <Text style={{
            color: 'rgba(255,255,255,0.7)',
            fontSize: 16,
            fontFamily: 'Inter_400Regular',
            marginBottom: 48,
          }}>
            {isLogin 
              ? 'Sign in to access social features' 
              : 'Join the community and keep your data'
            }
          </Text>

          {/* Form */}
          <View style={{ marginBottom: 32 }}>
            {/* Email Input */}
            <Text style={{
              color: 'white',
              fontSize: 14,
              fontFamily: 'SpaceGrotesk_600SemiBold',
              marginBottom: 8,
            }}>
              Email
            </Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="Enter your email"
              placeholderTextColor="rgba(255,255,255,0.4)"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={{
                backgroundColor: 'rgba(255,255,255,0.1)',
                borderRadius: 16,
                padding: 16,
                color: 'white',
                fontSize: 16,
                fontFamily: 'Inter_400Regular',
                marginBottom: 20,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.2)',
              }}
            />

            {/* Password Input */}
            <Text style={{
              color: 'white',
              fontSize: 14,
              fontFamily: 'SpaceGrotesk_600SemiBold',
              marginBottom: 8,
            }}>
              Password
            </Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              placeholderTextColor="rgba(255,255,255,0.4)"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              style={{
                backgroundColor: 'rgba(255,255,255,0.1)',
                borderRadius: 16,
                padding: 16,
                color: 'white',
                fontSize: 16,
                fontFamily: 'Inter_400Regular',
                marginBottom: 32,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.2)',
              }}
            />
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={isLoading}
            style={{
              backgroundColor: colors.accent.techno,
              paddingVertical: 16,
              borderRadius: 30,
              alignItems: 'center',
              marginBottom: 16,
              opacity: isLoading ? 0.7 : 1,
              shadowColor: colors.accent.techno,
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.3,
              shadowRadius: 16,
              elevation: 8,
            }}
          >
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={{
                color: 'white',
                fontSize: 18,
                fontFamily: 'SpaceGrotesk_700Bold',
              }}>
                {isLogin ? 'Sign In' : 'Create Account'}
              </Text>
            )}
          </TouchableOpacity>

          {/* Toggle Mode */}
          <TouchableOpacity
            onPress={() => setIsLogin(!isLogin)}
            style={{ alignItems: 'center', marginBottom: 32 }}
          >
            <Text style={{
              color: 'rgba(255,255,255,0.7)',
              fontSize: 16,
              fontFamily: 'Inter_400Regular',
            }}>
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <Text style={{ color: colors.accent.techno, fontFamily: 'SpaceGrotesk_600SemiBold' }}>
                {isLogin ? 'Sign Up' : 'Sign In'}
              </Text>
            </Text>
          </TouchableOpacity>

          {/* Guest Account Upgrade (shown only when appropriate) */}
          {!isLogin && (
            <View style={{
              backgroundColor: 'rgba(255,255,255,0.05)',
              borderRadius: 16,
              padding: 20,
              marginBottom: 20,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.1)',
            }}>
              <Text style={{
                color: 'white',
                fontSize: 16,
                fontFamily: 'SpaceGrotesk_600SemiBold',
                marginBottom: 8,
              }}>
                Upgrade Your Guest Account
              </Text>
              <Text style={{
                color: 'rgba(255,255,255,0.7)',
                fontSize: 14,
                fontFamily: 'Inter_400Regular',
                marginBottom: 16,
              }}>
                Keep all your preferences and data by upgrading to a full account.
              </Text>
              <TouchableOpacity
                onPress={handleGuestToAccount}
                disabled={isLoading}
                style={{
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  paddingVertical: 12,
                  borderRadius: 20,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.2)',
                }}
              >
                <Text style={{
                  color: 'white',
                  fontSize: 14,
                  fontFamily: 'SpaceGrotesk_600SemiBold',
                }}>
                  Upgrade Guest Account
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

      <StatusBar style="light" />
    </KeyboardAvoidingView>
  );
}