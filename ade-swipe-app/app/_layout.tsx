import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import 'react-native-screens';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts as useInter, Inter_400Regular, Inter_500Medium } from '@expo-google-fonts/inter';
import { useFonts as useSpace, SpaceGrotesk_400Regular, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { SafeAreaProvider } from 'react-native-safe-area-context';
// Import debug utils to make them globally available and auto-run in development
import '@/utils/debug';
import { LocationProvider } from '@/components/LocationProvider';
import { NotificationProvider } from '@/components/NotificationProvider';
import { useAuthStore } from './stores/authStore';

export default function RootLayout() {
  const [interLoaded] = useInter({ Inter_400Regular, Inter_500Medium });
  const [spaceLoaded] = useSpace({ SpaceGrotesk_400Regular, SpaceGrotesk_700Bold });
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const { initialize, isInitialized } = useAuthStore();
  const loaded = interLoaded && spaceLoaded;

  useEffect(() => {
    if (loaded) {
      console.log('loaded!!!');
      setFontsLoaded(true);
      // Initialize auth store when fonts are loaded
      initialize().catch((err) => {
        console.error('Auth initialization failed:', err);
        setError('Authentication initialization failed');
      });
    }
  }, [loaded, initialize]);

  // Show loading screen while fonts are loading or auth is initializing
  if (!fontsLoaded || !isInitialized) {
    return (
      <View style={{ 
        flex: 1, 
        backgroundColor: '#0B0C10', 
        justifyContent: 'center', 
        alignItems: 'center' 
      }}>
        <ActivityIndicator size="large" color="#00E6FF" />
        <Text style={{ color: 'white', marginTop: 20, fontSize: 16 }}>
          {!fontsLoaded ? 'Loading fonts...' : 'Initializing...'}
        </Text>
      </View>
    );
  }

  // Show error screen if there's an error
  if (error) {
    return (
      <View style={{ 
        flex: 1, 
        backgroundColor: '#0B0C10', 
        justifyContent: 'center', 
        alignItems: 'center',
        padding: 20
      }}>
        <Text style={{ color: '#FF2DF0', fontSize: 18, textAlign: 'center' }}>
          Error: {error}
        </Text>
        <Text style={{ color: 'white', marginTop: 10, textAlign: 'center' }}>
          Please restart the app
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <QueryClientProvider client={new QueryClient()}>
          <LocationProvider>
            <NotificationProvider>
              <Stack screenOptions={{ headerShown: false }} />
            </NotificationProvider>
          </LocationProvider>
        </QueryClientProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}


