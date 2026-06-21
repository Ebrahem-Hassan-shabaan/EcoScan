import { View, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack } from "expo-router";
import {
  useFonts,
  PlayfairDisplay_700Bold,
  PlayfairDisplay_400Regular,
} from "@expo-google-fonts/playfair-display";
import { colors } from "@/theme/colors";
import TopNav from "@/components/top-nav";
import Hero from "@/components/hero";
import ImpactBanner from "@/components/impact-banner";
import PartnerStrip from "@/components/partner-strip";
import ServiceGrid from "@/components/service-grid";
import StatsRow from "@/components/stats-row";

// Section order: Nav -> Hero -> Impact banner -> Impact (photo+text)
// section -> Partner strip -> Service grid -> Stats row.
// Each component appears exactly once.
export default function HomeScreen() {
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_700Bold,
    PlayfairDisplay_400Regular,
  });

  if (!fontsLoaded) {
    return <View style={styles.root} />;
  }

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <TopNav />
        <Hero />
        <ImpactBanner />
        <PartnerStrip />
        <ServiceGrid />
        <StatsRow />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  scrollContent: {
    paddingBottom: 40,
  },
});
