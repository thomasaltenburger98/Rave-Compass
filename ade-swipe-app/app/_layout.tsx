import { Stack } from 'expo-router';
import { useEffect } from 'react';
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
import { useAuthStore } from './stores/authStore';

export default function RootLayout() {
  const [interLoaded] = useInter({ Inter_400Regular, Inter_500Medium });
  const [spaceLoaded] = useSpace({ SpaceGrotesk_400Regular, SpaceGrotesk_700Bold });
  const loaded = interLoaded && spaceLoaded;
  const { initialize, isInitialized } = useAuthStore();

  useEffect(() => {
    // Initialize auth store when app loads
    if (loaded) {
      initialize();
    }
  }, [loaded, initialize]);

  if (!loaded || !isInitialized) return null;

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex:1 }}>
        <QueryClientProvider client={new QueryClient()}>
          <LocationProvider>
            <Stack screenOptions={{ headerShown: false }} />
          </LocationProvider>
        </QueryClientProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}


