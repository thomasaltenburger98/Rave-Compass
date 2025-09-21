// INACTIVE: This page is under development and not accessible via tab navigation
import { View, Text, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '@/theme/tokens';
import { useAuthStore } from '../stores/authStore';

export default function SocialScreen() {
  const { user, logout } = useAuthStore();
  
  const handleLoginPress = () => {
    router.push('/screens/Login');
  };

  const handleLogout = async () => {
    await logout();
  };

  // If user is logged in (not a guest), show social content
  if (user && !user.isGuest) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg[0] }}>
        <LinearGradient
          colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ position: 'absolute', inset: 0 }}
        />

        <View style={{ 
          flex: 1, 
          justifyContent: 'center', 
          alignItems: 'center', 
          paddingHorizontal: 32 
        }}>
          <Text style={{ 
            color: 'white', 
            fontSize: 32, 
            fontFamily: 'SpaceGrotesk_700Bold',
            textAlign: 'center',
            marginBottom: 16
          }}>
            Welcome, {user.email}!
          </Text>

          <Text style={{ 
            color: 'rgba(255,255,255,0.7)', 
            fontSize: 18, 
            fontFamily: 'Inter_400Regular',
            textAlign: 'center',
            lineHeight: 24,
            marginBottom: 48
          }}>
            Social features are coming soon! Connect with other festival-goers and share your music discoveries.
          </Text>

          <TouchableOpacity
            onPress={handleLogout}
            style={{
              backgroundColor: 'rgba(255,255,255,0.1)',
              paddingHorizontal: 32,
              paddingVertical: 12,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.2)',
            }}
          >
            <Text style={{
              color: 'white',
              fontSize: 16,
              fontFamily: 'SpaceGrotesk_600SemiBold'
            }}>
              Logout
            </Text>
          </TouchableOpacity>
        </View>

        <StatusBar style="light" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg[0] }}>
      {/* Background gradient */}
      <LinearGradient
        colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', inset: 0 }}
      />

      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center', 
        paddingHorizontal: 32 
      }}>
        {/* Icon */}
        <View style={{
          width: 100,
          height: 100,
          borderRadius: 50,
          backgroundColor: 'rgba(255,255,255,0.1)',
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: 32,
          borderWidth: 2,
          borderColor: 'rgba(255,255,255,0.2)'
        }}>
          <Text style={{ fontSize: 40 }}>👥</Text>
        </View>

        {/* Title */}
        <Text style={{ 
          color: 'white', 
          fontSize: 32, 
          fontFamily: 'SpaceGrotesk_700Bold',
          textAlign: 'center',
          marginBottom: 16
        }}>
          Connect & Share
        </Text>

        {/* Description */}
        <Text style={{ 
          color: 'rgba(255,255,255,0.7)', 
          fontSize: 18, 
          fontFamily: 'Inter_400Regular',
          textAlign: 'center',
          lineHeight: 24,
          marginBottom: 48
        }}>
          Join the community to share your music discoveries, connect with other festival-goers, and get social recommendations.
        </Text>

        {/* Features List */}
        <View style={{ marginBottom: 48, width: '100%' }}>
          {[
            'Share your favorite tracks',
            'Connect with fellow music lovers',
            'Get personalized recommendations',
            'Join event discussions'
          ].map((feature, index) => (
            <View key={index} style={{ 
              flexDirection: 'row', 
              alignItems: 'center', 
              marginBottom: 12,
              paddingLeft: 16
            }}>
              <View style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: colors.accent.techno,
                marginRight: 12
              }} />
              <Text style={{ 
                color: 'rgba(255,255,255,0.8)', 
                fontSize: 16, 
                fontFamily: 'Inter_400Regular'
              }}>
                {feature}
              </Text>
            </View>
          ))}
        </View>

        {/* Login Button */}
        <TouchableOpacity
          onPress={handleLoginPress}
          style={{
            backgroundColor: colors.accent.techno,
            paddingHorizontal: 48,
            paddingVertical: 16,
            borderRadius: 30,
            width: '100%',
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
            Login to Continue
          </Text>
        </TouchableOpacity>

        {/* Guest Mode Info */}
        <Text style={{ 
          color: 'rgba(255,255,255,0.5)', 
          fontSize: 14, 
          fontFamily: 'Inter_400Regular',
          textAlign: 'center',
          marginTop: 24,
          lineHeight: 20
        }}>
          You're currently using guest mode. Login or create an account to access social features.
        </Text>
      </View>

      <StatusBar style="light" />
    </View>
  );
}