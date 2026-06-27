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
  Dimensions,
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

const { width: SCREEN_W } = Dimensions.get("window");

// ─── Isometric tile config ────────────────────────────────────────────────────
const GRID_COLS = 5;
const GRID_ROWS = 5;
const TILE_W = 60;
const TILE_H = 34;
const ISO_GRID_W = SCREEN_W - 40;
const ISO_OFFSET_X = ISO_GRID_W / 2;
const ISO_OFFSET_Y = 80;

function isoProject(col: number, row: number) {
  const x = ISO_OFFSET_X + (col - row) * (TILE_W / 2);
  const y = ISO_OFFSET_Y + (col + row) * (TILE_H / 2);
  return { x, y };
}

const ISO_GRID_HEIGHT =
  ISO_OFFSET_Y + (GRID_COLS + GRID_ROWS) * (TILE_H / 2) + 80;

// ─── Badge definitions ─────────────────────────────────────────────────────────
type Badge = {
  id: string;
  name: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bgColor: string;
  requirement: string;
  coinCost?: number;
  unlocked: boolean;
};

function getBadges(farmState: FarmStateResult | null): Badge[] {
  const coins = farmState?.eco_coins ?? 0;
  const trees = farmState?.trees_planted ?? 0;
  const streak = farmState?.streak ?? 0;
  const challenges = farmState?.challenges_joined ?? 0;

  return [
    {
      id: "first_scan",
      name: "First Scan",
      description: "Completed your first product scan.",
      icon: "camera",
      color: colors.gold,
      bgColor: "rgba(232,196,106,0.12)",
      requirement: "Scan 1 product",
      unlocked: (farmState?.total_carbon_scanned ?? 0) > 0,
    },
    {
      id: "sapling_starter",
      name: "Sapling Starter",
      description: "Planted your very first tree.",
      icon: "leaf-outline",
      color: colors.sageLight,
      bgColor: "rgba(168,194,160,0.12)",
      requirement: "Plant 1 tree",
      unlocked: trees >= 1,
    },
    {
      id: "green_streak",
      name: "Green Streak",
      description: "Maintained a 7-day eco streak.",
      icon: "flame",
      color: colors.flame,
      bgColor: "rgba(232,137,63,0.12)",
      requirement: "7-day streak",
      unlocked: streak >= 7,
    },
    {
      id: "coin_collector",
      name: "Coin Collector",
      description: "Accumulated 100 Eco Coins.",
      icon: "star",
      color: colors.gold,
      bgColor: "rgba(232,196,106,0.12)",
      requirement: "Earn 100 Eco Coins",
      unlocked: coins >= 100,
    },
    {
      id: "forest_builder",
      name: "Forest Builder",
      description: "Planted 5 or more trees in your farm.",
      icon: "partly-sunny",
      color: colors.tierA,
      bgColor: "rgba(127,176,105,0.12)",
      requirement: "Plant 5 trees",
      unlocked: trees >= 5,
    },
    {
      id: "squad_leader",
      name: "Squad Leader",
      description: "Joined 3 or more green challenges.",
      icon: "people",
      color: colors.sage,
      bgColor: "rgba(143,168,136,0.12)",
      requirement: "Join 3 challenges",
      unlocked: challenges >= 3,
    },
    {
      id: "eco_veteran",
      name: "Eco Veteran",
      description: "Kept a 30-day streak going.",
      icon: "ribbon",
      color: "#c9a44f",
      bgColor: "rgba(201,164,79,0.12)",
      requirement: "30-day streak",
      unlocked: streak >= 30,
    },
    {
      id: "carbon_crusher",
      name: "Carbon Crusher",
      description: "Planted 10 trees, making a real-world difference.",
      icon: "earth",
      color: colors.tierA,
      bgColor: "rgba(127,176,105,0.12)",
      requirement: "Plant 10 trees",
      unlocked: trees >= 10,
    },
  ];
}

// ─── Upgrades ─────────────────────────────────────────────────────────────────
type Upgrade = {
  id: string;
  name: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  coinCost: number;
  benefit: string;
};

const UPGRADES: Upgrade[] = [
  {
    id: "fertiliser",
    name: "Eco Fertiliser",
    description: "Boosts growth speed of all saplings by 20%.",
    icon: "flask-outline",
    coinCost: 50,
    benefit: "+20% growth speed",
  },
  {
    id: "solar",
    name: "Solar Panel",
    description: "Generates 5 bonus Eco Coins per scan.",
    icon: "sunny-outline",
    coinCost: 120,
    benefit: "+5 coins per scan",
  },
  {
    id: "rain",
    name: "Rain Collector",
    description: "Extends your streak grace period by 1 day.",
    icon: "rainy-outline",
    coinCost: 80,
    benefit: "+1 day streak grace",
  },
  {
    id: "rare_seed",
    name: "Rare Seed Pack",
    description: "Unlocks rare tree species for your farm.",
    icon: "sparkles",
    coinCost: 200,
    benefit: "Rare tree species",
  },
];

// ─── Isometric tile tree renderer ─────────────────────────────────────────────
type TreeCellData = {
  tree: PlantedTree | null;
  isEmpty: boolean;
  isNext: boolean;
};

function getTreeColor(tree: PlantedTree | null) {
  if (!tree) return colors.border;
  const stage = tree.growth_stage || "sapling";
  if (stage === "mature") return colors.tierA;
  if (stage === "young") return colors.sage;
  return colors.gold;
}

function getTreeHeight(tree: PlantedTree | null) {
  if (!tree) return 0;
  const stage = tree.growth_stage || "sapling";
  if (stage === "mature") return 30;
  if (stage === "young") return 20;
  return 12;
}

function getTreeIcon(tree: PlantedTree | null): keyof typeof Ionicons.glyphMap {
  if (!tree) return "add-outline";
  const stage = tree.growth_stage || "sapling";
  if (stage === "mature") return "partly-sunny";
  if (stage === "young") return "leaf";
  return "leaf-outline";
}

// ─── Component ────────────────────────────────────────────────────────────────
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
  const [activeTab, setActiveTab] = useState<"farm" | "badges" | "upgrades">(
    "farm",
  );
  const [upgradeModal, setUpgradeModal] = useState<Upgrade | null>(null);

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
    const timer = setTimeout(fetchFarm, 0);
    const unsubscribe = navigation.addListener("focus", fetchFarm);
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
  const ecoCoins = farmState?.eco_coins || 0;
  const saplingsInProgress = saplings % 5;
  const saplingsNeeded = 5 - saplingsInProgress;
  const coinsNeeded = saplingsNeeded * 10;

  // Build a GRID_COLS × GRID_ROWS matrix populated with trees
  const treeList = farmState?.trees || [];
  const cells: TreeCellData[] = [];
  const totalCells = GRID_COLS * GRID_ROWS;
  for (let i = 0; i < totalCells; i++) {
    if (i < treeList.length) {
      cells.push({ tree: treeList[i], isEmpty: false, isNext: false });
    } else if (i === treeList.length) {
      cells.push({ tree: null, isEmpty: false, isNext: true });
    } else {
      cells.push({ tree: null, isEmpty: true, isNext: false });
    }
  }

  const badges = getBadges(farmState);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.replace("/")}
          >
            <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Virtual Farm</Text>
          <View style={styles.coinPill}>
            <Ionicons name="star" size={13} color={colors.bgPrimary} />
            <Text style={styles.coinPillText}>{ecoCoins}</Text>
          </View>
        </View>

        <PageHeader
          eyebrow="Your impact"
          title="Virtual farm"
          subtitle="Every tree here was planted in your name. Tap any tree to see its real-world record."
        />

        {/* Stats row */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Ionicons
              name="partly-sunny"
              size={18}
              color={colors.tierA}
              style={{ marginBottom: 4 }}
            />
            <Text style={styles.summaryValue}>{treesPlantedCount}</Text>
            <Text style={styles.summaryLabel}>Trees</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Ionicons
              name="leaf-outline"
              size={18}
              color={colors.gold}
              style={{ marginBottom: 4 }}
            />
            <Text style={styles.summaryValue}>{saplings}</Text>
            <Text style={styles.summaryLabel}>Saplings</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Ionicons
              name="flame"
              size={18}
              color={colors.flame}
              style={{ marginBottom: 4 }}
            />
            <Text style={styles.summaryValue}>{farmState?.streak || 0}</Text>
            <Text style={styles.summaryLabel}>Streak</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Ionicons
              name="ribbon"
              size={18}
              color={colors.sage}
              style={{ marginBottom: 4 }}
            />
            <Text style={styles.summaryValue}>{unlockedCount}</Text>
            <Text style={styles.summaryLabel}>Badges</Text>
          </View>
        </View>

        {/* Tier card */}
        <View style={styles.tierStatusCard}>
          <Ionicons name="ribbon-outline" size={18} color={colors.gold} />
          <Text style={styles.tierStatusText}>
            Current tier: <Text style={styles.tierBold}>{currentTier}</Text>
          </Text>
        </View>

        {/* Tab switcher */}
        <View style={styles.tabRow}>
          {(["farm", "badges", "upgrades"] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tabBtn, activeTab === tab && styles.tabBtnActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Ionicons
                name={
                  tab === "farm" ? "leaf" : tab === "badges" ? "medal" : "flash"
                }
                size={14}
                color={
                  activeTab === tab ? colors.bgPrimary : colors.textSecondary
                }
              />
              <Text
                style={[
                  styles.tabLabel,
                  activeTab === tab && styles.tabLabelActive,
                ]}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── FARM TAB: Isometric 3D grid ── */}
        {activeTab === "farm" && (
          <View style={styles.isoSection}>
            <View style={[styles.isoCanvas, { height: ISO_GRID_HEIGHT }]}>
              {cells.map((cell, idx) => {
                const col = idx % GRID_COLS;
                const row = Math.floor(idx / GRID_COLS);
                const { x, y } = isoProject(col, row);
                const treeColor = getTreeColor(cell.tree);
                const treeH = getTreeHeight(cell.tree);
                const treeIcon = getTreeIcon(cell.tree);

                return (
                  <TouchableOpacity
                    key={idx}
                    style={[
                      styles.isoTileWrap,
                      { left: x - TILE_W / 2, top: y },
                    ]}
                    activeOpacity={cell.tree ? 0.75 : 1}
                    onPress={() => cell.tree && handleTreePress(cell.tree)}
                    disabled={!cell.tree}
                  >
                    {/* Tile top face */}
                    <View style={styles.isoTileTop}>
                      <View
                        style={[
                          styles.isoTileTopInner,
                          cell.isNext && styles.isoTileNextTop,
                          cell.isEmpty && styles.isoTileEmptyTop,
                        ]}
                      />
                    </View>
                    {/* Tile left face */}
                    <View
                      style={[
                        styles.isoTileLeft,
                        cell.isEmpty && styles.isoTileEmptyLeft,
                        cell.isNext && styles.isoTileNextLeft,
                      ]}
                    />
                    {/* Tile right face */}
                    <View
                      style={[
                        styles.isoTileRight,
                        cell.isEmpty && styles.isoTileEmptyRight,
                        cell.isNext && styles.isoTileNextRight,
                      ]}
                    />

                    {/* Tree / plant on top */}
                    {cell.tree && (
                      <View
                        style={[
                          styles.treeOnTile,
                          { bottom: 14, height: treeH + 20 },
                        ]}
                      >
                        {/* Trunk */}
                        {treeH > 0 && (
                          <View
                            style={[
                              styles.treeTrunk,
                              {
                                height: treeH,
                                backgroundColor: `${treeColor}60`,
                              },
                            ]}
                          />
                        )}
                        {/* Crown icon */}
                        <View
                          style={[
                            styles.treeCrown,
                            {
                              backgroundColor: `${treeColor}22`,
                              borderColor: `${treeColor}44`,
                            },
                          ]}
                        >
                          <Ionicons
                            name={treeIcon}
                            size={14}
                            color={treeColor}
                          />
                        </View>
                      </View>
                    )}

                    {/* Next-tree indicator */}
                    {cell.isNext && (
                      <View style={styles.nextIndicator}>
                        <Ionicons
                          name="add"
                          size={12}
                          color={colors.textMuted}
                        />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Legend */}
            <View style={styles.legend}>
              {[
                {
                  color: colors.gold,
                  label: "Sapling",
                  icon: "leaf-outline" as const,
                },
                { color: colors.sage, label: "Young", icon: "leaf" as const },
                {
                  color: colors.tierA,
                  label: "Mature",
                  icon: "partly-sunny" as const,
                },
              ].map((item) => (
                <View key={item.label} style={styles.legendItem}>
                  <Ionicons name={item.icon} size={13} color={item.color} />
                  <Text style={[styles.legendLabel, { color: item.color }]}>
                    {item.label}
                  </Text>
                </View>
              ))}
            </View>

            {/* Next tree unlock card */}
            <View style={styles.nextTreeCard}>
              <View style={styles.nextTreeLeft}>
                <Ionicons
                  name="time-outline"
                  size={20}
                  color={colors.textMuted}
                />
                <View style={{ marginLeft: 10 }}>
                  <Text style={styles.nextTreeTitle}>Next Tree</Text>
                  <Text style={styles.nextTreeSub}>
                    {coinsNeeded} Eco Coins needed
                  </Text>
                </View>
              </View>
              <View style={styles.progressSmall}>
                <View
                  style={[
                    styles.progressSmallFill,
                    { width: `${((5 - saplingsNeeded) / 5) * 100}%` },
                  ]}
                />
              </View>
            </View>
          </View>
        )}

        {/* ── BADGES TAB ── */}
        {activeTab === "badges" && (
          <View style={styles.badgesSection}>
            <View style={styles.badgesHeaderRow}>
              <Text style={styles.badgesCount}>
                {unlockedCount} / {badges.length} unlocked
              </Text>
              <View style={styles.badgesProgressBar}>
                <View
                  style={[
                    styles.badgesProgressFill,
                    { width: `${(unlockedCount / badges.length) * 100}%` },
                  ]}
                />
              </View>
            </View>

            <View style={styles.badgesGrid}>
              {badges.map((badge) => (
                <View
                  key={badge.id}
                  style={[
                    styles.badgeCard,
                    !badge.unlocked && styles.badgeCardLocked,
                  ]}
                >
                  <View
                    style={[
                      styles.badgeIconWrap,
                      {
                        backgroundColor: badge.unlocked
                          ? badge.bgColor
                          : "rgba(255,255,255,0.03)",
                      },
                      badge.unlocked && { borderColor: `${badge.color}33` },
                    ]}
                  >
                    <Ionicons
                      name={badge.icon}
                      size={24}
                      color={badge.unlocked ? badge.color : colors.textMuted}
                    />
                    {!badge.unlocked && (
                      <View style={styles.lockOverlay}>
                        <Ionicons
                          name="lock-closed"
                          size={10}
                          color={colors.textMuted}
                        />
                      </View>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.badgeName,
                      !badge.unlocked && styles.badgeNameLocked,
                    ]}
                  >
                    {badge.name}
                  </Text>
                  <Text style={styles.badgeReq}>{badge.requirement}</Text>
                  {badge.unlocked && (
                    <View style={styles.badgeUnlockedPill}>
                      <Ionicons
                        name="checkmark-circle"
                        size={10}
                        color={colors.tierA}
                      />
                      <Text style={styles.badgeUnlockedText}>Earned</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ── UPGRADES TAB ── */}
        {activeTab === "upgrades" && (
          <View style={styles.upgradesSection}>
            <View style={styles.upgradesCoinsRow}>
              <Ionicons name="star" size={16} color={colors.gold} />
              <Text style={styles.upgradesCoinsText}>
                {ecoCoins} Eco Coins available
              </Text>
            </View>

            {UPGRADES.map((upgrade) => {
              const canAfford = ecoCoins >= upgrade.coinCost;
              return (
                <View key={upgrade.id} style={styles.upgradeCard}>
                  <View style={styles.upgradeLeft}>
                    <View
                      style={[
                        styles.upgradeIconWrap,
                        { backgroundColor: "rgba(232,196,106,0.10)" },
                      ]}
                    >
                      <Ionicons
                        name={upgrade.icon}
                        size={22}
                        color={colors.gold}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.upgradeName}>{upgrade.name}</Text>
                      <Text style={styles.upgradeDesc}>
                        {upgrade.description}
                      </Text>
                      <View style={styles.upgradeBenefitRow}>
                        <Ionicons name="flash" size={11} color={colors.tierA} />
                        <Text style={styles.upgradeBenefit}>
                          {upgrade.benefit}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={[
                      styles.upgradeBtn,
                      !canAfford && styles.upgradeBtnDisabled,
                    ]}
                    onPress={() => canAfford && setUpgradeModal(upgrade)}
                    disabled={!canAfford}
                  >
                    <Ionicons
                      name="star"
                      size={11}
                      color={canAfford ? colors.bgPrimary : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.upgradeBtnText,
                        !canAfford && styles.upgradeBtnTextDisabled,
                      ]}
                    >
                      {upgrade.coinCost}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Tree Detail Modal */}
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
                <TouchableOpacity
                  onPress={() => setModalVisible(false)}
                  style={styles.modalCloseBtn}
                >
                  <Ionicons name="close" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>

              <View style={styles.stageDetails}>
                <View style={styles.badgeRow}>
                  <Text
                    style={[
                      styles.stageBadge,
                      {
                        backgroundColor:
                          selectedTree.growth_stage === "mature"
                            ? "rgba(127,176,105,0.15)"
                            : selectedTree.growth_stage === "young"
                              ? "rgba(143,168,136,0.15)"
                              : "rgba(232,196,106,0.15)",
                        color:
                          selectedTree.growth_stage === "mature"
                            ? colors.tierA
                            : selectedTree.growth_stage === "young"
                              ? colors.sage
                              : colors.gold,
                      },
                    ]}
                  >
                    {selectedTree.growth_stage.toUpperCase()}
                  </Text>
                  <Text style={styles.plantedAtText}>
                    Planted: {selectedTree.planted_at}
                  </Text>
                </View>

                <View style={styles.growthSection}>
                  <View style={styles.growthLabelRow}>
                    <Text style={styles.growthLabel}>
                      Maturity Contributions
                    </Text>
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
                          backgroundColor:
                            selectedTree.growth_stage === "mature"
                              ? colors.tierA
                              : colors.gold,
                        },
                      ]}
                    />
                  </View>
                </View>
              </View>

              <View style={styles.coordinatesCard}>
                <View style={styles.infoRow}>
                  <Ionicons
                    name="location-outline"
                    size={18}
                    color={colors.gold}
                  />
                  <Text style={styles.infoText}>
                    GPS:{" "}
                    <Text style={styles.bold}>
                      {selectedTree.coordinate_lat},{" "}
                      {selectedTree.coordinate_lng}
                    </Text>
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Ionicons
                    name="ribbon-outline"
                    size={18}
                    color={colors.gold}
                  />
                  <Text style={styles.infoText}>
                    Charity:{" "}
                    <Text style={styles.bold}>
                      {selectedTree.charity_partner}
                    </Text>
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Ionicons
                    name="document-text-outline"
                    size={18}
                    color={colors.gold}
                  />
                  <Text style={styles.infoText}>
                    Certificate:{" "}
                    <Text style={styles.bold}>
                      {selectedTree.certificate_id}
                    </Text>
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.mapBtn}
                onPress={() => {
                  const url = `https://www.google.com/maps/search/?api=1&query=${selectedTree.coordinate_lat},${selectedTree.coordinate_lng}`;
                  Linking.openURL(url);
                }}
              >
                <Ionicons
                  name="map"
                  size={18}
                  color={colors.bgPrimary}
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.mapBtnText}>View on Google Maps</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Upgrade Confirm Modal */}
      {upgradeModal && (
        <Modal
          animationType="fade"
          transparent
          visible={!!upgradeModal}
          onRequestClose={() => setUpgradeModal(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{upgradeModal.name}</Text>
                <TouchableOpacity
                  onPress={() => setUpgradeModal(null)}
                  style={styles.modalCloseBtn}
                >
                  <Ionicons name="close" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>
              <Text style={styles.upgradeConfirmDesc}>
                {upgradeModal.description}
              </Text>
              <View style={styles.upgradeConfirmCost}>
                <Ionicons name="star" size={16} color={colors.gold} />
                <Text style={styles.upgradeConfirmCostText}>
                  {upgradeModal.coinCost} Eco Coins
                </Text>
              </View>
              <TouchableOpacity
                style={styles.mapBtn}
                onPress={() => {
                  // TODO: wire up to API when backend supports purchases
                  setUpgradeModal(null);
                }}
              >
                <Ionicons
                  name="flash"
                  size={16}
                  color={colors.bgPrimary}
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.mapBtnText}>Confirm Purchase</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setUpgradeModal(null)}
                style={{ marginTop: 12, alignItems: "center" }}
              >
                <Text style={{ color: colors.textMuted, fontSize: 13 }}>
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const ISO_TILE_BG = "#1b3328";
const ISO_TILE_LEFT_BG = "#142b21";
const ISO_TILE_RIGHT_BG = "#0d1f17";
const ISO_TILE_EMPTY_BG = "#0f2219";
const ISO_TILE_NEXT_BG = "#1e3a2a";

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgPrimary },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.bgPrimary,
  },
  scrollContent: { paddingBottom: 60 },

  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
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
    fontFamily: "PlayfairDisplay_700Bold",
    color: colors.textPrimary,
    fontSize: 18,
  },
  coinPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.gold,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  coinPillText: { fontSize: 13, fontWeight: "700", color: colors.bgPrimary },

  // Stats
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: colors.bgCard,
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryItem: { alignItems: "center", flex: 1 },
  summaryDivider: { width: 1, height: 36, backgroundColor: colors.border },
  summaryValue: { fontSize: 18, fontWeight: "700", color: colors.textPrimary },
  summaryLabel: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },

  // Tier
  tierStatusCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.bgCard,
    marginHorizontal: 20,
    marginTop: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  tierStatusText: { color: colors.textSecondary, fontSize: 12 },
  tierBold: { color: colors.gold, fontWeight: "700" },

  // Tabs
  tabRow: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginTop: 20,
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 9,
    borderRadius: 13,
  },
  tabBtnActive: { backgroundColor: colors.sage },
  tabLabel: { fontSize: 12, fontWeight: "600", color: colors.textSecondary },
  tabLabelActive: { color: colors.bgPrimary },

  // ── Isometric farm ──
  isoSection: { paddingHorizontal: 20, marginTop: 20 },
  isoCanvas: { position: "relative", width: "100%", overflow: "hidden" },

  isoTileWrap: {
    position: "absolute",
    width: TILE_W,
    alignItems: "center",
  },
  isoTileTop: {
    width: TILE_W,
    height: TILE_H,
    overflow: "hidden",
    transform: [{ rotate: "0deg" }],
  },
  isoTileTopInner: {
    width: TILE_W,
    height: TILE_H,
    backgroundColor: ISO_TILE_BG,
    borderWidth: 1,
    borderColor: colors.border,
    // Isometric diamond shape via skew
    transform: [{ scaleY: 0.5 }, { rotate: "45deg" }, { scaleX: 1 }],
    position: "absolute",
    top: -TILE_H / 4,
    left: 0,
  },
  isoTileNextTop: {
    backgroundColor: ISO_TILE_NEXT_BG,
    borderColor: `${colors.textMuted}44`,
  },
  isoTileEmptyTop: {
    backgroundColor: ISO_TILE_EMPTY_BG,
    borderColor: `${colors.border}66`,
  },

  isoTileLeft: {
    position: "absolute",
    width: TILE_W / 2,
    height: TILE_H / 2,
    backgroundColor: ISO_TILE_LEFT_BG,
    borderWidth: 1,
    borderColor: colors.border,
    top: TILE_H * 0.62,
    left: 0,
    transform: [{ skewY: "20deg" }],
  },
  isoTileEmptyLeft: { backgroundColor: "#0a1812" },
  isoTileNextLeft: { backgroundColor: "#162e1e" },

  isoTileRight: {
    position: "absolute",
    width: TILE_W / 2,
    height: TILE_H / 2,
    backgroundColor: ISO_TILE_RIGHT_BG,
    borderWidth: 1,
    borderColor: colors.border,
    top: TILE_H * 0.62,
    right: 0,
    transform: [{ skewY: "-20deg" }],
  },
  isoTileEmptyRight: { backgroundColor: "#080f0a" },
  isoTileNextRight: { backgroundColor: "#101f14" },

  treeOnTile: {
    position: "absolute",
    alignItems: "center",
    left: TILE_W / 2 - 10,
    zIndex: 10,
  },
  treeTrunk: {
    width: 4,
    borderRadius: 2,
  },
  treeCrown: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    marginTop: -2,
  },

  nextIndicator: {
    position: "absolute",
    top: TILE_H * 0.1,
    alignSelf: "center",
    zIndex: 10,
  },

  legend: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 20,
    marginTop: 8,
    marginBottom: 12,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendLabel: { fontSize: 11, fontWeight: "600" },

  nextTreeCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginTop: 4,
  },
  nextTreeLeft: { flexDirection: "row", alignItems: "center" },
  nextTreeTitle: { fontSize: 13, fontWeight: "700", color: colors.textPrimary },
  nextTreeSub: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  progressSmall: {
    flex: 1,
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    marginLeft: 14,
    overflow: "hidden",
  },
  progressSmallFill: {
    height: "100%",
    backgroundColor: colors.gold,
    borderRadius: 3,
  },

  // ── Badges ──
  badgesSection: { paddingHorizontal: 20, marginTop: 20 },
  badgesHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  badgesCount: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
    minWidth: 90,
  },
  badgesProgressBar: {
    flex: 1,
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    overflow: "hidden",
  },
  badgesProgressFill: {
    height: "100%",
    backgroundColor: colors.tierA,
    borderRadius: 3,
  },
  badgesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  badgeCard: {
    width: "47%",
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  badgeCardLocked: { opacity: 0.55 },
  badgeIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "transparent",
    position: "relative",
  },
  lockOverlay: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: colors.bgCardElevated,
    borderRadius: 10,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeName: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textPrimary,
    textAlign: "center",
    marginBottom: 3,
  },
  badgeNameLocked: { color: colors.textMuted },
  badgeReq: { fontSize: 10, color: colors.textMuted, textAlign: "center" },
  badgeUnlockedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
    backgroundColor: "rgba(127,176,105,0.12)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  badgeUnlockedText: { fontSize: 10, color: colors.tierA, fontWeight: "600" },

  // ── Upgrades ──
  upgradesSection: { paddingHorizontal: 20, marginTop: 20 },
  upgradesCoinsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  upgradesCoinsText: { fontSize: 14, fontWeight: "700", color: colors.gold },
  upgradeCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  upgradeLeft: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    flex: 1,
  },
  upgradeIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(232,196,106,0.2)",
  },
  upgradeName: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 3,
  },
  upgradeDesc: {
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 16,
    marginBottom: 5,
  },
  upgradeBenefitRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  upgradeBenefit: { fontSize: 11, color: colors.tierA, fontWeight: "600" },
  upgradeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.gold,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginLeft: 10,
  },
  upgradeBtnDisabled: {
    backgroundColor: colors.bgCardElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  upgradeBtnText: { fontSize: 13, fontWeight: "700", color: colors.bgPrimary },
  upgradeBtnTextDisabled: { color: colors.textMuted },
  upgradeConfirmDesc: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
    lineHeight: 20,
  },
  upgradeConfirmCost: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(232,196,106,0.08)",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(232,196,106,0.2)",
    marginBottom: 20,
  },
  upgradeConfirmCostText: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.gold,
  },

  // ── Modals ──
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(13,31,23,0.85)",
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
    fontFamily: "PlayfairDisplay_700Bold",
    fontSize: 18,
    color: colors.textPrimary,
  },
  modalCloseBtn: { padding: 4 },
  stageDetails: { marginBottom: 20 },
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
  plantedAtText: { fontSize: 11, color: colors.textMuted },
  growthSection: {
    backgroundColor: "rgba(255,255,255,0.02)",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  growthLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  growthLabel: { fontSize: 11, fontWeight: "600", color: colors.textSecondary },
  progressBarTrack: {
    height: 6,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressBarFill: { height: "100%", borderRadius: 3 },
  coordinatesCard: {
    backgroundColor: colors.bgCardElevated,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
    gap: 12,
  },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  infoText: { fontSize: 12, color: colors.textSecondary },
  bold: { fontWeight: "700", color: colors.textPrimary },
  mapBtn: {
    backgroundColor: colors.gold,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 14,
  },
  mapBtnText: { color: colors.bgPrimary, fontSize: 13, fontWeight: "700" },
});
