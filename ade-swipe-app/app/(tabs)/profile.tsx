import { View, Text, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '@/theme/tokens';
import { LocationStatus } from '@/components/ui/LocationStatus';

export default function ProfileScreen() {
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
        
        {/* Additional profile content can go here */}
        <View style={{ paddingHorizontal: 24, marginTop: 20 }}>
          <Text style={{ 
            color: 'rgba(255,255,255,0.8)', 
            fontSize: 18, 
            fontFamily: 'Inter_400Regular',
            textAlign: 'center'
          }}>
            More profile features coming soon...
          </Text>
        </View>
      </ScrollView>

      <StatusBar style="light" />
    </View>
  );
}
