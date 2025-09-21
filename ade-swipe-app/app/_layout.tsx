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
import { NotificationProvider } from '@/components/NotificationProvider';

export default function RootLayout() {
  const [interLoaded] = useInter({ Inter_400Regular, Inter_500Medium });
  const [spaceLoaded] = useSpace({ SpaceGrotesk_400Regular, SpaceGrotesk_700Bold });
  const loaded = interLoaded && spaceLoaded;

  useEffect(() => {
    // Reanimated workaround to avoid frame drop on first mount
  }, []);

  if (!loaded) return null;

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex:1 }}>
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


