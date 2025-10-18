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
import { Ionicons } from '@expo/vector-icons';
// Import debug utils to make them globally available and auto-run in development
import '@/utils/debug';
//import { LocationProvider } from '@/components/LocationProvider';
import { NotificationProvider } from '@/components/NotificationProvider';
import { useAuthStore } from './stores/authStore';
import * as Updates from 'expo-updates';
import { colors } from '@/theme/tokens';
import { ApiHealthGuard } from './components/ApiHealthGuard';

export default function RootLayout() {
  const [interLoaded] = useInter({ Inter_400Regular, Inter_500Medium });
  const [spaceLoaded] = useSpace({ SpaceGrotesk_400Regular, SpaceGrotesk_700Bold });
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateProgress, setUpdateProgress] = useState('');
  const [updateProgressPercent, setUpdateProgressPercent] = useState(0);
  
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

  // EAS Update: check on app start for production/TestFlight builds and reload if available
  useEffect(() => {
    const runUpdateCheck = async () => {
      try {
        if (__DEV__) return; // avoid update checks in dev
        if (!Updates.isEnabled) return;

        console.log('[Updates] channel:', (Updates as any).channel);
        console.log('[Updates] runtimeVersion:', Updates.runtimeVersion);

        const update = await Updates.checkForUpdateAsync();
        if (update.isAvailable) {
          console.log('[Updates] Update available. Fetching…');
          setIsUpdating(true);
          setUpdateProgress('Checking for updates...');
          setUpdateProgressPercent(10);
          
          // Minimum delay so user can see the update screen
          const startTime = Date.now();
          const minDisplayTime = 750; 
          
          await new Promise(resolve => setTimeout(resolve, 300));
          setUpdateProgress('Downloading update...');
          setUpdateProgressPercent(30);
          
          await Updates.fetchUpdateAsync();
          setUpdateProgressPercent(70);
          
          setUpdateProgress('Installing update...');
          setUpdateProgressPercent(90);
          console.log('[Updates] Update fetched. Reloading…');
          
          await new Promise(resolve => setTimeout(resolve, 400));
          setUpdateProgressPercent(100);
          
          // Ensure minimum display time has passed
          const elapsed = Date.now() - startTime;
          if (elapsed < minDisplayTime) {
            await new Promise(resolve => setTimeout(resolve, minDisplayTime - elapsed));
          }
          
          await Updates.reloadAsync();
        } else {
          console.log('[Updates] No update available');
        }
      } catch (e) {
        console.warn('[Updates] Update check failed:', e);
        setIsUpdating(false);
      }
    };

    runUpdateCheck();
  }, []);

  // Show loading screen while fonts are loading or auth is initializing
  if (!fontsLoaded || !isInitialized) {
    return (
      <View style={{ 
        flex: 1, 
        backgroundColor: colors.bg[0], 
        justifyContent: 'center', 
        alignItems: 'center' 
      }}>
        <ActivityIndicator size="large" color={colors.accent.techno} />
        <Text style={{ color: 'white', marginTop: 20, fontSize: 16 }}>
          {!fontsLoaded ? 'Loading fonts...' : 'Initializing...'}
        </Text>
      </View>
    );
  }

  // Show update screen while downloading/installing update
  if (isUpdating) {
    return (
      <View style={{ 
        flex: 1, 
        backgroundColor: colors.bg[0], 
        justifyContent: 'center', 
        alignItems: 'center',
        paddingHorizontal: 40
      }}>
        {/* Icon or Logo */}
        <View style={{
          width: 80,
          height: 80,
          borderRadius: 40,
          backgroundColor: colors.accent.techno + '20',
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: 32,
          borderWidth: 2,
          borderColor: colors.accent.techno + '40'
        }}>
          <Ionicons name="refresh" size={44} color={colors.accent.techno} />
        </View>

        <Text style={{ 
          color: 'white', 
          fontSize: 24, 
          fontWeight: '700',
          marginBottom: 12,
          textAlign: 'center'
        }}>
          Updating App
        </Text>
        
        <Text style={{ 
          color: 'rgba(255,255,255,0.7)', 
          fontSize: 14,
          marginBottom: 32,
          textAlign: 'center'
        }}>
          {updateProgress}
        </Text>

        {/* Progress Bar */}
        <View style={{
          width: '100%',
          maxWidth: 300,
          height: 4,
          backgroundColor: 'rgba(255,255,255,0.1)',
          borderRadius: 2,
          overflow: 'hidden'
        }}>
          <View style={{
            height: '100%',
            width: `${updateProgressPercent}%`,
            backgroundColor: colors.accent.techno,
            borderRadius: 2,
          }} />
        </View>

        {/* Progress Percentage */}
        <Text style={{
          color: 'rgba(255,255,255,0.5)',
          fontSize: 12,
          marginTop: 12
        }}>
          {updateProgressPercent}%
        </Text>
      </View>
    );
  }

  // Show error screen if there's an error
  if (error) {
    return (
      <View style={{ 
        flex: 1, 
        backgroundColor: colors.bg[0], 
        justifyContent: 'center', 
        alignItems: 'center',
        padding: 20
      }}>
        <Text style={{ color: colors.accent.hard, fontSize: 18, textAlign: 'center' }}>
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
          <ApiHealthGuard>
            {/* <LocationProvider> */}
              <NotificationProvider>
                <Stack screenOptions={{ headerShown: false }} />
              </NotificationProvider>
            {/* </LocationProvider> */}
          </ApiHealthGuard>
        </QueryClientProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

