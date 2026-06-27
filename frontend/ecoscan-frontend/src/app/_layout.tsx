import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router';
import { useColorScheme, Platform } from 'react-native';
import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { AuthStorage } from '@/services/authStorage';
import { EcoScanAPI } from '@/services/api';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const router = useRouter();


  useEffect(() => {
    const checkSession = async () => {
      try {
        const token = await AuthStorage.getToken();
        if (!token) return;

        await EcoScanAPI.validateSession(token);

      } catch {

        await AuthStorage.removeToken();
      }
    };
    checkSession();
  }, []);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />

      {Platform.OS === 'web' ? (
        <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="scan" />
          <Stack.Screen name="passport" />
          <Stack.Screen name="redemption" />
          <Stack.Screen name="login" />
          <Stack.Screen name="signup" />
          <Stack.Screen name="forgot-password" />
        </Stack>
      ) : (
        <AppTabs />
      )}
    </ThemeProvider>
  );
}
