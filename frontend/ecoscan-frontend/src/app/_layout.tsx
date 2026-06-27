import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useColorScheme, Platform } from 'react-native';
import { useEffect } from 'react';
import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthStorage } from '@/services/authStorage';
import { EcoScanAPI } from '@/services/api';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    const checkSession = async () => {
      try {
        const token = await AuthStorage.getToken();
        const inAuthGroup = segments[0] === 'login' || segments[0] === 'signup' || segments[0] === 'forgot-password';

        if (!token) {
          if (!inAuthGroup) {
            router.replace('/login');
          }
          return;
        }

        await EcoScanAPI.validateSession(token);

        if (inAuthGroup) {
          router.replace('/');
        }
      } catch (err) {
        console.warn('[Session check failed]:', err);
        await AuthStorage.removeToken();
        const inAuthGroup = segments[0] === 'login' || segments[0] === 'signup' || segments[0] === 'forgot-password';
        if (!inAuthGroup) {
          router.replace('/login');
        }
      }
    };
    checkSession();
  }, [segments]);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />

      <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="scan" />
        <Stack.Screen name="passport" />
        <Stack.Screen name="redemption" />
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="forgot-password" />
        <Stack.Screen name="planner" />
        <Stack.Screen name="search" />
        <Stack.Screen name="results" />
      </Stack>
    </ThemeProvider>
  );
}

