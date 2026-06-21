import { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useFonts,
  PlayfairDisplay_700Bold,
  PlayfairDisplay_400Regular,
} from "@expo-google-fonts/playfair-display";
import { Ionicons } from "@expo/vector-icons";
import { colors, fonts } from "@/theme/colors";
import PageHeader from "@/components/page-header";

type FarmTree = {
  id: string;
  month: string;
  tier: "A" | "B" | "C";
};

const mockTrees: FarmTree[] = [
  { id: "1", month: "Jan", tier: "A" },
  { id: "2", month: "Jan", tier: "A" },
  { id: "3", month: "Jan", tier: "A" },
  { id: "4", month: "Feb", tier: "B" },
  { id: "5", month: "Mar", tier: "C" },
  { id: "6", month: "Apr", tier: "A" },
];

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
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_700Bold,
    PlayfairDisplay_400Regular,
  });

  const handleTreePress = useCallback((_tree: FarmTree) => {
    // Placeholder — eventually opens the real-world planting record
    // from the charity partner, per project doc 3.4.
  }, []);

  if (!fontsLoaded) {
    return <View style={styles.root} />;
  }

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader
          eyebrow="Your impact"
          title="Virtual farm"
          subtitle="Every tree here was planted in your name by a verified charity partner. Tap any tree to see its real-world planting record."
        />

        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{mockTrees.length}</Text>
            <Text style={styles.summaryLabel}>Trees planted</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>4</Text>
            <Text style={styles.summaryLabel}>Months active</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>A</Text>
            <Text style={styles.summaryLabel}>Current tier</Text>
          </View>
        </View>

        <View style={styles.grid}>
          {mockTrees.map((tree) => (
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

          <View style={[styles.treeCard, styles.treeCardEmpty]}>
            <View style={styles.treeIconWrapEmpty}>
              <Ionicons name="add" size={22} color={colors.textMuted} />
            </View>
            <Text style={styles.treeMonthEmpty}>Next tree</Text>
            <Text style={styles.treeTierEmpty}>3 days of streak left</Text>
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
  scrollContent: {
    paddingBottom: 40,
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
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  treeCard: {
    flexBasis: "31%",
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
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
