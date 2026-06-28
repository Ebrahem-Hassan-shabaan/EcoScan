import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { Stack, useRouter, useSegments } from "expo-router";
import { useColorScheme } from "react-native";
import { useEffect } from "react";
import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { AuthStorage } from "@/services/authStorage";
import { EcoScanAPI } from "@/services/api";
import { LogBox, Platform } from "react-native";

LogBox.ignoreLogs([
  "Unknown event handler property `onResponder",
]);

if (Platform.OS === 'web') {
  const originalConsoleError = console.error;
  console.error = (...args: any[]) => {
    if (typeof args[0] === 'string' && args[0].includes('Unknown event handler property `onResponder')) {
      return;
    }
    originalConsoleError(...args);
  };
}

const AUTH_SCREENS = ["login", "signup", "forgot-password"];

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    const checkSession = async () => {
      try {
        const token = await AuthStorage.getToken();
        const inAuthGroup = AUTH_SCREENS.includes(segments[0] as string);
        if (!token) {
          if (!inAuthGroup) router.replace("/login");
          return;
        }
        await EcoScanAPI.validateSession(token);
        if (inAuthGroup) router.replace("/");
      } catch (err) {
        console.warn("[Session check failed]:", err);
        await AuthStorage.removeToken();
        const inAuthGroup = AUTH_SCREENS.includes(segments[0] as string);
        if (!inAuthGroup) router.replace("/login");
      }
    };
    checkSession();
  }, [segments]);

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
        {/* (tabs) shell — AppTabs renders Slot + sticky bottom bar */}
        <Stack.Screen name="(tabs)" />

        {/* Full-screen flows — no bottom bar */}
        <Stack.Screen name="scan" />
        <Stack.Screen name="results" />
        <Stack.Screen name="redemption" />

        {/* Auth */}
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="forgot-password" />
      </Stack>
    </ThemeProvider>
  );
}
