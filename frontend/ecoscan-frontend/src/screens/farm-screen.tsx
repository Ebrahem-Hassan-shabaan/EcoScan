import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useNavigation } from "expo-router";
import {
  useFonts,
  PlayfairDisplay_700Bold,
  PlayfairDisplay_400Regular,
} from "@expo-google-fonts/playfair-display";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import PageHeader from "@/components/page-header";
import { EcoScanAPI, FarmStateResult, PlantedTree } from "@/services/api";
import { AuthStorage } from "@/services/authStorage";

export default function FarmScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_700Bold,
    PlayfairDisplay_400Regular,
  });

  const [farmState, setFarmState] = useState<FarmStateResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTree, setSelectedTree] = useState<PlantedTree | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const fetchFarm = async () => {
    try {
      const loggedInUser = await AuthStorage.getUser();
      const userId = loggedInUser?.id || 1;
      const result = await EcoScanAPI.getFarmState(userId);
      setFarmState(result);
    } catch (err) {
      console.error("Failed to fetch farm state:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchFarm();
    }, 0);

    const unsubscribe = navigation.addListener("focus", () => {
      fetchFarm();
    });

    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [navigation]);

  const handleTreePress = useCallback((tree: PlantedTree) => {
    setSelectedTree(tree);
    setModalVisible(true);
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

  // Calculate stats for next tree unlock (5 saplings = 1 tree, each sapling is 10 coins)
  const saplingsInProgress = saplings % 5;
  const saplingsNeeded = 5 - saplingsInProgress;
  const coinsNeeded = saplingsNeeded * 10;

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
          {(farmState?.trees || []).map((tree) => {
            const dateObj = new Date(tree.planted_at);
            const monthStr = dateObj.toLocaleString("en-US", { month: "short" });
            const growthStage = tree.growth_stage || "sapling";

            const stageColor = {
              sapling: colors.gold,
              young: colors.sage,
              mature: colors.tierA,
            };

            const stageIcon = {
              sapling: "leaf-outline",
              young: "leaf",
              mature: "partly-sunny",
            };

            return (
              <TouchableOpacity
                key={tree.id}
                style={styles.treeCard}
                activeOpacity={0.85}
                onPress={() => handleTreePress(tree)}
              >
                <View
                  style={[
                    styles.treeIconWrap,
                    { backgroundColor: `${stageColor[growthStage]}22` },
                  ]}
                >
                  <Ionicons name={stageIcon[growthStage] as any} size={26} color={stageColor[growthStage]} />
                </View>
                <Text style={styles.treeMonth}>{monthStr}</Text>
                <Text style={[styles.treeTier, { color: stageColor[growthStage] }]}>
                  {tree.tree_type}
                </Text>
              </TouchableOpacity>
            );
          })}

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

      {/* Coordinates Verification Modal */}
      {selectedTree && (
        <Modal
          animationType="slide"
          transparent={true}
          visible={modalVisible}
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{selectedTree.tree_type}</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.modalCloseBtn}>
                  <Ionicons name="close" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>

              <View style={styles.stageDetails}>
                <View style={styles.badgeRow}>
                  <Text style={[
                    styles.stageBadge,
                    { 
                      backgroundColor: selectedTree.growth_stage === 'mature' 
                        ? 'rgba(127, 176, 105, 0.15)' 
                        : selectedTree.growth_stage === 'young' 
                        ? 'rgba(143, 168, 136, 0.15)' 
                        : 'rgba(232, 196, 106, 0.15)',
                      color: selectedTree.growth_stage === 'mature' 
                        ? colors.tierA 
                        : selectedTree.growth_stage === 'young' 
                        ? colors.sage 
                        : colors.gold
                    }
                  ]}>
                    {selectedTree.growth_stage.toUpperCase()}
                  </Text>
                  <Text style={styles.plantedAtText}>Planted: {selectedTree.planted_at}</Text>
                </View>

                {/* Growth progress section */}
                <View style={styles.growthSection}>
                  <View style={styles.growthLabelRow}>
                    <Text style={styles.growthLabel}>Maturity Contributions</Text>
                    <Text style={styles.growthLabel}>
                      {selectedTree.growth_coins} / 120 Coins
                    </Text>
                  </View>
                  <View style={styles.progressBarTrack}>
                    <View 
                      style={[
                        styles.progressBarFill, 
                        { 
                          width: `${Math.min(100, (selectedTree.growth_coins / 120) * 100)}%`,
                          backgroundColor: selectedTree.growth_stage === 'mature' ? colors.tierA : colors.gold
                        }
                      ]} 
                    />
                  </View>
                </View>
              </View>

              {/* Coordinates verification card */}
              <View style={styles.coordinatesCard}>
                <View style={styles.infoRow}>
                  <Ionicons name="location-outline" size={18} color={colors.gold} />
                  <Text style={styles.infoText}>
                    GPS: <Text style={styles.bold}>{selectedTree.coordinate_lat}, {selectedTree.coordinate_lng}</Text>
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Ionicons name="ribbon-outline" size={18} color={colors.gold} />
                  <Text style={styles.infoText}>
                    Charity: <Text style={styles.bold}>{selectedTree.charity_partner}</Text>
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Ionicons name="document-text-outline" size={18} color={colors.gold} />
                  <Text style={styles.infoText}>
                    Certificate: <Text style={styles.bold}>{selectedTree.certificate_id}</Text>
                  </Text>
                </View>
              </View>

              {/* Google Maps link button */}
              <TouchableOpacity
                style={styles.mapBtn}
                onPress={() => {
                  const url = `https://www.google.com/maps/search/?api=1&query=${selectedTree.coordinate_lat},${selectedTree.coordinate_lng}`;
                  Linking.openURL(url);
                }}
                activeOpacity={0.85}
              >
                <Ionicons name="map" size={18} color={colors.bgPrimary} style={{ marginRight: 8 }} />
                <Text style={styles.mapBtnText}>View on Google Maps</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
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
  
  // Modal Details Overlay Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(13, 31, 23, 0.85)", // dark transparent background
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: colors.bgCard,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 24,
    width: "100%",
    maxWidth: 340,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  modalCloseBtn: {
    padding: 4,
  },
  stageDetails: {
    marginBottom: 20,
  },
  badgeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  stageBadge: {
    fontSize: 10,
    fontWeight: "800",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: "hidden",
  },
  plantedAtText: {
    fontSize: 11,
    color: colors.textMuted,
  },
  growthSection: {
    backgroundColor: "rgba(255, 255, 255, 0.02)",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  growthLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  growthLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  progressBarTrack: {
    height: 6,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  coordinatesCard: {
    backgroundColor: colors.bgCardElevated,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
    gap: 12,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  infoText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  bold: {
    fontWeight: "700",
    color: colors.textPrimary,
  },
  mapBtn: {
    backgroundColor: colors.gold,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
  },
  mapBtnText: {
    color: colors.bgPrimary,
    fontSize: 13,
    fontWeight: "700",
  },
});
