<<<<<<< HEAD
import { useRef, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
=======
import { View, StyleSheet, ScrollView } from "react-native";
>>>>>>> 80dbef8 (creating the home page and the main styling)
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack } from "expo-router";
import {
  useFonts,
  PlayfairDisplay_700Bold,
  PlayfairDisplay_400Regular,
} from "@expo-google-fonts/playfair-display";
import { colors } from "@/theme/colors";
import TopNav from "@/components/top-nav";
<<<<<<< HEAD
import HeroIllustration from "@/components/hero-illustration";
import AnchorCard from "@/components/anchor-card";
import { useRouter } from "expo-router";
import { EcoScanAPI, UserStats } from "@/services/api";

const trustStats = [
  { value: "2s", label: "Scan to score" },
  { value: "200+", label: "Products tracked" },
  { value: "5", label: "Revenue streams" },
  { value: "MENA", label: "Built local-first" },
];

const coreFeatures = [
  {
    icon: "camera" as const,
    title: "Snap and know",
    description:
      "Photograph any product, barcode, or receipt. Get a carbon score in under 2 seconds, zero typing.",
  },
  {
    icon: "sparkles" as const,
    title: "Eco Twin coach",
    description:
      "A personal AI coach suggests specific swaps, like oat milk instead of cheddar, with the CO2 saved.",
  },
  {
    icon: "people" as const,
    title: "Green Squads",
    description:
      "Form a squad, run weekly challenges, and climb a live leaderboard with friends or classmates.",
  },
];

const anchors = [
  {
    icon: "camera" as const,
    title: "Scan",
    description:
      "Capture a product or receipt and get an instant carbon score.",
  },
  {
    icon: "leaf" as const,
    title: "Virtual farm",
    description: "See every tree you have earned, planted in your name.",
  },
  {
    icon: "people" as const,
    title: "Green squad",
    description: "Compete on the weekly leaderboard with your team.",
  },
  {
    icon: "document-text" as const,
    title: "Carbon passport",
    description: "Your monthly Wrapped-style impact report.",
  },
];
=======
import Hero from "@/components/hero";
import ImpactBanner from "@/components/impact-banner";
import PartnerStrip from "@/components/partner-strip";
import ServiceGrid from "@/components/service-grid";
import StatsRow from "@/components/stats-row";
>>>>>>> 80dbef8 (creating the home page and the main styling)

// Section order: Nav -> Hero -> Impact banner -> Impact (photo+text)
// section -> Partner strip -> Service grid -> Stats row.
// Each component appears exactly once.
export default function HomeScreen() {
<<<<<<< HEAD
  const scrollRef = useRef<ScrollView>(null);
  const router = useRouter();

  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const data = await EcoScanAPI.getUserStats(1);
        if (data && data.user) {
          setUserStats(data.user);
        }
      } catch (err) {
        // حلينا المشكلة هنا: إذا حدث خطأ، نطبعه فقط ولا نجعل التطبيق يعلق في حالة التحميل
        console.log("Backend user not found yet, using default local values:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleNavigate = (section: string) => {
    const sec = section.toLowerCase();
    if (sec === "scan" || sec === "snap and know" || sec === "scan something") {
      router.push("/scan");
    } else if (sec === "carbon passport" || sec === "passport") {
      router.push("/passport");
    } else if (sec === "virtual farm" || sec === "redemption" || sec === "leaf") {
      router.push("/redemption");
    } else {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    }
  };
=======
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_700Bold,
    PlayfairDisplay_400Regular,
  });

  if (!fontsLoaded) {
    return <View style={styles.root} />;
  }
>>>>>>> 80dbef8 (creating the home page and the main styling)

  const liveStats = [
    { value: userStats ? `${userStats.streak}🔥` : "0🔥", label: "Active Streak" },
    { value: userStats ? `${userStats.eco_coins}` : "0", label: "Eco Coins" },
    { value: "200+", label: "Products Tracked" },
    { value: "MENA", label: "Local-First" },
  ];

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
<<<<<<< HEAD
        {/* Hero */}
        <View style={styles.hero}>
          <Text style={styles.heroEyebrow}>
            AI-powered carbon footprint scanner
          </Text>
          <Text style={styles.heroTitle}>
            Every scan is a vote{"\n"}for a healthier planet
          </Text>
          <Text style={styles.heroSubtitle}>
            Photograph any product or receipt and instantly see its carbon
            footprint, personalised greener alternatives, and your progress
            toward real trees planted.
          </Text>

          <HeroIllustration />

          <View style={styles.heroButtons}>
            <TouchableOpacity 
              style={styles.primaryButton} 
              activeOpacity={0.85}
              onPress={() => handleNavigate("scan")}
            >
              <Ionicons name="camera" size={16} color={colors.bgPrimary} />
              <Text style={styles.primaryButtonText}>Scan something</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.secondaryButton}
              activeOpacity={0.85}
              onPress={() => handleNavigate("carbon passport")}
            >
              <Ionicons name="document-text" size={14} color={colors.textPrimary} />
              <Text style={styles.secondaryButtonText}>View Passport</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Trust / stat band */}
        <View style={styles.statsBand}>
          {loading ? (
            <ActivityIndicator color={colors.gold} size="small" />
          ) : (
            liveStats.map((stat) => (
              <View key={stat.label} style={styles.statItem}>
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))
          )}
        </View>

        {/* What EcoScan does */}
        <View style={styles.section}>
          <Text style={styles.sectionEyebrow}>What EcoScan does</Text>
          <Text style={styles.sectionTitle}>
            Zero-friction climate awareness
          </Text>
          <Text style={styles.sectionBody}>
            Most people have no idea that a kilo of beef produces roughly 30
            times the emissions of lentils. EcoScan closes that gap with one
            photo, then turns sustainable choices into a daily habit through
            strekes, squads, and real tree planting, not just a number on a
            screen.
          </Text>

          {coreFeatures.map((feature) => (
            <View key={feature.title} style={styles.featureRow}>
              <View style={styles.featureIconWrap}>
                <Ionicons name={feature.icon} size={18} color={colors.gold} />
              </View>
              <View style={styles.featureTextWrap}>
                <Text style={styles.featureTitle}>{feature.title}</Text>
                <Text style={styles.featureDescription}>
                  {feature.description}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Anchors to the rest of the app */}
        <View style={[styles.section, { paddingBottom: 8 }]}>
          <Text style={styles.sectionEyebrow}>Explore EcoScan</Text>
          <Text style={styles.sectionTitle}>Jump into the app</Text>
          <View style={styles.anchorGrid}>
            {anchors.map((anchor) => (
              <AnchorCard
                key={anchor.title}
                icon={anchor.icon}
                title={anchor.title}
                description={anchor.description}
                onPress={() => handleNavigate(anchor.title.toLowerCase())}
              />
            ))}
          </View>
        </View>

        {/* Footer / contact anchor */}
        <View style={styles.footer}>
          <Text style={styles.footerTitle}>
            Built for Egypt and the Arab world
          </Text>
          <Text style={styles.footerBody}>
            EcoScan localises carbon data and eco-alternatives for MENA
            supermarkets and diets, a market global apps have largely ignored.
          </Text>
        </View>
=======
        <TopNav />
        <Hero />
        <ImpactBanner />
        <PartnerStrip />
        <ServiceGrid />
        <StatsRow />
>>>>>>> 80dbef8 (creating the home page and the main styling)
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
<<<<<<< HEAD
  hero: {
    paddingHorizontal: 24,
    paddingTop: 28,
    alignItems: "center",
  },
  heroEyebrow: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.gold,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 12,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.textPrimary,
    textAlign: "center",
    lineHeight: 36,
    marginBottom: 12,
  },
  heroSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 21,
    maxWidth: 320,
  },
  heroButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.gold,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 24,
  },
  primaryButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.bgPrimary,
  },
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "transparent",
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  statsBand: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-around",
    backgroundColor: colors.bgCard,
    marginHorizontal: 20,
    marginTop: 28,
    borderRadius: 16,
    paddingVertical: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statItem: {
    alignItems: "center",
    minWidth: 72,
    marginVertical: 6,
  },
  statValue: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.gold,
  },
  statLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 3,
    textAlign: "center",
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 36,
  },
  sectionEyebrow: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.sageLight,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 10,
  },
  sectionBody: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 20,
  },
  featureRow: {
    flexDirection: "row",
    marginBottom: 16,
  },
  featureIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  featureTextWrap: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 3,
  },
  featureDescription: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  anchorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  footer: {
    marginHorizontal: 20,
    marginTop: 20,
    backgroundColor: colors.bgSection,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  footerTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 6,
  },
  footerBody: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },
});
=======
});
>>>>>>> 80dbef8 (creating the home page and the main styling)
