import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  useFonts,
  PlayfairDisplay_700Bold,
  PlayfairDisplay_400Regular,
} from "@expo-google-fonts/playfair-display";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import PageHeader from "@/components/page-header";
import { EcoScanAPI, FarmStateResult } from "@/services/api";

type FarmTree = {
  id: string;
  month: string;
  tier: "A" | "B" | "C";
};

const tierLabel: Record<FarmTree["tier"], string> = {
  A: "Green Pioneer",
  B: "Eco Aware",
  C: "Redemption tree",
};

const tierColor: Record<FarmTree["tier"], string> = {
  A: colors.tierA,
  B: colors.tierB,
  C: colors.tierC,
};

export default function FarmScreen() {
  const router = useRouter();
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_700Bold,
    PlayfairDisplay_400Regular,
  });

  const [farmState, setFarmState] = useState<FarmStateResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchFarm() {
      try {
        const result = await EcoScanAPI.getFarmState(1);
        setFarmState(result);
      } catch (err) {
        console.error("Failed to fetch farm state:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchFarm();
  }, []);

  const handleTreePress = useCallback((_tree: FarmTree) => {
    // Optional details pop-up
  }, []);

  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={colors.gold} size="large" />
      </View>
    );
  }

  const saplings = farmState?.saplings || 0;
  const treesPlantedCount = farmState?.trees_planted || 0;
  const currentTier = farmState?.tier || "Carbon Heavy";

  // Calculate stats for next tree unlock
  const saplingsInProgress = saplings % 5;
  const saplingsNeeded = 5 - saplingsInProgress;
  const coinsNeeded = saplingsNeeded * 10;

  // Generate list of trees dynamically based on trees_planted
  const treesList: FarmTree[] = Array.from({ length: treesPlantedCount }).map((_, i) => {
    // Generate different months in reverse order
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    const monthStr = date.toLocaleString("en-US", { month: "short" });

    // Alternating visual tiers for variety
    const visualTier: FarmTree["tier"] = i % 3 === 0 ? "A" : i % 3 === 1 ? "B" : "C";

    return {
      id: String(i + 1),
      month: monthStr,
      tier: visualTier,
    };
  });

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Navigation Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.replace("/")}>
            <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Virtual Farm</Text>
          <View style={{ width: 40 }} />
        </View>

        <PageHeader
          eyebrow="Your impact"
          title="Virtual farm"
          subtitle="Every tree here was planted in your name by a verified charity partner. Tap any tree to see its real-world planting record."
        />

        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{treesPlantedCount}</Text>
            <Text style={styles.summaryLabel}>Trees planted</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{saplings}</Text>
            <Text style={styles.summaryLabel}>Saplings grown</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{farmState?.streak || 0}🔥</Text>
            <Text style={styles.summaryLabel}>Active Streak</Text>
          </View>
        </View>

        <View style={styles.tierStatusCard}>
          <Ionicons name="ribbon-outline" size={22} color={colors.gold} />
          <Text style={styles.tierStatusText}>
            Current Footprint Badge: <Text style={styles.tierBold}>{currentTier}</Text>
          </Text>
        </View>

        <View style={styles.grid}>
          {treesList.map((tree) => (
            <TouchableOpacity
              key={tree.id}
              style={styles.treeCard}
              activeOpacity={0.85}
              onPress={() => handleTreePress(tree)}
            >
              <View
                style={[
                  styles.treeIconWrap,
                  { backgroundColor: `${tierColor[tree.tier]}22` },
                ]}
              >
                <Ionicons name="leaf" size={26} color={tierColor[tree.tier]} />
              </View>
              <Text style={styles.treeMonth}>{tree.month}</Text>
              <Text style={[styles.treeTier, { color: tierColor[tree.tier] }]}>
                {tierLabel[tree.tier]}
              </Text>
            </TouchableOpacity>
          ))}

          {/* Next tree progress status */}
          <View style={[styles.treeCard, styles.treeCardEmpty]}>
            <View style={styles.treeIconWrapEmpty}>
              <Ionicons name="time-outline" size={22} color={colors.textMuted} />
            </View>
            <Text style={styles.treeMonthEmpty}>Next Tree</Text>
            <Text style={styles.treeTierEmpty}>{coinsNeeded} Eco Coins needed</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.bgPrimary,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    marginTop: 10,
    paddingHorizontal: 20,
  },
  backBtn: {
    padding: 8,
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: "700",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: colors.bgCard,
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryItem: {
    alignItems: "center",
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.gold,
  },
  summaryLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 3,
  },
  tierStatusCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.bgCard,
    marginHorizontal: 20,
    marginTop: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  tierStatusText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  tierBold: {
    color: colors.gold,
    fontWeight: "700",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
    paddingHorizontal: 20,
    paddingTop: 24,
    gap: 12,
  },
  treeCard: {
    width: "31%",
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 2,
  },
  treeIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  treeMonth: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 2,
  },
  treeTier: {
    fontSize: 10,
    fontWeight: "600",
    textAlign: "center",
  },
  treeCardEmpty: {
    borderStyle: "dashed",
    borderColor: colors.border,
    backgroundColor: "transparent",
  },
  treeIconWrapEmpty: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: "dashed",
  },
  treeMonthEmpty: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textMuted,
    marginBottom: 2,
  },
  treeTierEmpty: {
    fontSize: 10,
    color: colors.textMuted,
    textAlign: "center",
  },
});
