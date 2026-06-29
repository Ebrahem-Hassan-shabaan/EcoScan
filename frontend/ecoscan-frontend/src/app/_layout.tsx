import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { Stack, useRouter, useSegments } from "expo-router";
import { useColorScheme } from "react-native";
import { useEffect } from "react";
import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { AuthStorage } from "@/services/authStorage";
import OffersSticker from "@/components/offers-sticker";
import { EcoScanAPI } from "@/services/api";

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
        {/* (tabs) shell â€” AppTabs renders Slot + sticky bottom bar */}
        <Stack.Screen name="(tabs)" />

        {/* Full-screen flows â€” no bottom bar */}
        <Stack.Screen name="scan" />
        <Stack.Screen name="results" />
        <Stack.Screen name="redemption" />

        {/* Auth */}
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="forgot-password" />
      </Stack>
      <OffersSticker />
    </ThemeProvider>
  );
}

