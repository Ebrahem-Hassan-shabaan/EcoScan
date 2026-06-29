import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Pressable,
  ActivityIndicator,
  Modal,
  Linking,
  Dimensions,
  Alert,
} from "react-native";
import Svg, {
  Polygon,
  Rect,
  Ellipse,
  Defs,
  RadialGradient,
  Stop,
  G,
  Circle,
  Path,
  LinearGradient,
} from "react-native-svg";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useNavigation } from "expo-router";
import {
  useFonts,
  PlayfairDisplay_700Bold,
  PlayfairDisplay_400Regular,
} from "@expo-google-fonts/playfair-display";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { EcoScanAPI, FarmStateResult, PlantedTree } from "@/services/api";
import { AuthStorage } from "@/services/authStorage";

const BASE_URL = (() => {
  if (typeof window !== "undefined")
    return `http://${window.location.hostname}:4000/api`;
  return "http://10.0.2.2:4000/api";
})();

// ─── Grid config ──────────────────────────────────────────────────────────────
const { width: SCREEN_W } = Dimensions.get("window");
const PADDING = 20;
const GRID_COLS = 4;
const GRID_ROWS = 4;
const TW = Math.floor(((SCREEN_W - PADDING * 2) / (GRID_COLS + GRID_ROWS)) * 2);
const TH = Math.floor(TW * 0.5);
const WALL_H = Math.floor(TH * 0.8);
const TREE_W = TW - 4;
const TREE_H = Math.floor(TREE_W * 1.5);
const ISO_CANVAS_W = SCREEN_W - PADDING * 2;
const ORIGIN_X = ISO_CANVAS_W / 2;
const ORIGIN_Y = TREE_H + 4;
const ISO_CANVAS_H = ORIGIN_Y + (GRID_COLS + GRID_ROWS) * (TH / 2) + WALL_H + 8;

function iso(col: number, row: number) {
  return {
    cx: ORIGIN_X + (col - row) * (TW / 2),
    cy: ORIGIN_Y + (col + row) * (TH / 2),
  };
}

// ─── Tile colours ─────────────────────────────────────────────────────────────
const TILE_TOP = "#1e3d2c";
const TILE_LEFT = "#142d1f";
const TILE_RIGHT = "#0e2016";
const TILE_EMPTY_TOP = "#0f1f16";
const TILE_EMPTY_LEFT = "#0a1610";
const TILE_EMPTY_RIGHT = "#07100c";
const TILE_NEXT_TOP = "#1e3028";
const BORDER = "#2d5438";

// ─── Tree catalogues ─────────────────────────────────────────────────────────
const TREE_CATALOGUE = [
  {
    id: "acacia",
    name: "Acacia Tree",
    description: "Hardy desert tree that fixes nitrogen. Great for dry areas.",
    cost: 50,
    icon: "🌿",
    tier: "common",
    charity: "Green Future Egypt",
  },
  {
    id: "olive",
    name: "Olive Tree",
    description: "Ancient Mediterranean tree. Lives for thousands of years.",
    cost: 75,
    icon: "🫒",
    tier: "common",
    charity: "Nile Delta Greening",
  },
  {
    id: "pomegranate",
    name: "Pomegranate Tree",
    description: "Fruit-bearing tree packed with antioxidants and beauty.",
    cost: 100,
    icon: "🍎",
    tier: "common",
    charity: "Sinai Reforestation",
  },
  {
    id: "cedar",
    name: "Cedar of Lebanon",
    description: "Rare and majestic cedar. Symbol of strength and eternity.",
    cost: 250,
    icon: "🌲",
    tier: "rare",
    requiresUpgrade: "rare_seed",
    charity: "Sinai Reforestation",
  },
  {
    id: "baobab",
    name: "Baobab Tree",
    description: "The Tree of Life. Stores thousands of litres of water.",
    cost: 500,
    icon: "🌳",
    tier: "legendary",
    requiresUpgrade: "legendary_seed",
    charity: "Green Future Egypt",
  },
];

// ─── Upgrades catalogue ───────────────────────────────────────────────────────
const UPGRADES = [
  {
    id: "fertiliser",
    name: "Eco Fertiliser",
    description: "Boosts growth speed of all saplings by 20%, cutting 2 days off each stage.",
    icon: "flask-outline" as const,
    coinCost: 50,
    benefit: "+20% growth speed",
    tier: "common",
    tierColor: colors.tierA,
  },
  {
    id: "rain",
    name: "Rain Collector",
    description: "Extends your streak grace period by 1 day. Never lose your streak again.",
    icon: "rainy-outline" as const,
    coinCost: 80,
    benefit: "+1 day streak grace",
    tier: "common",
    tierColor: colors.tierA,
  },
  {
    id: "solar",
    name: "Solar Panel",
    description: "Harnesses the sun's energy to generate 5 bonus Eco Coins per scan.",
    icon: "sunny-outline" as const,
    coinCost: 120,
    benefit: "+5 coins per scan",
    tier: "uncommon",
    tierColor: colors.sage,
  },
  {
    id: "rare_seed",
    name: "Rare Seed Pack",
    description: "Unlocks rare tree species like the Cedar of Lebanon for your farm.",
    icon: "sparkles" as const,
    coinCost: 200,
    benefit: "Rare trees unlocked",
    tier: "rare",
    tierColor: "#b07aff",
  },
  {
    id: "advanced_irrigation",
    name: "Advanced Irrigation",
    description: "A smart drip irrigation system. Boosts growth speed by an additional 30%, stacking with Eco Fertiliser.",
    icon: "water-outline" as const,
    coinCost: 500,
    benefit: "+30% growth speed",
    tier: "rare",
    tierColor: "#b07aff",
  },
  {
    id: "drone_sprayer",
    name: "Smart Drone Sprayer",
    description: "An autonomous eco-drone that automatically completes 1 weekly challenge task for you each week.",
    icon: "hardware-chip-outline" as const,
    coinCost: 1000,
    benefit: "Auto-complete 1 task/week",
    tier: "epic",
    tierColor: "#ff7aaa",
  },
  {
    id: "legendary_seed",
    name: "Legendary Seed Pack",
    description: "Unlocks mythical tree species with unique visual effects on your farm — the Baobab Tree of Life.",
    icon: "diamond-outline" as const,
    coinCost: 1500,
    benefit: "Legendary trees unlocked",
    tier: "legendary",
    tierColor: colors.gold,
  },
  {
    id: "golden_greenhouse",
    name: "Golden Greenhouse",
    description: "A sun-powered glass greenhouse that doubles all base Eco Coins earned from every future scan.",
    icon: "home-outline" as const,
    coinCost: 3000,
    benefit: "2× Eco Coins per scan",
    tier: "legendary",
    tierColor: colors.gold,
  },
];

// ─── SVG Trees ───────────────────────────────────────────────────────────────
function SaplingTree({ w, h }: { w: number; h: number }) {
  const c = "#d4a843";
  return (
    <Svg width={w} height={h} viewBox="0 0 60 90">
      <Defs>
        <RadialGradient id="s1" cx="38%" cy="35%" r="55%">
          <Stop offset="0%" stopColor="#fff" stopOpacity={0.22} />
          <Stop offset="100%" stopColor={c} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx="30" cy="84" rx="13" ry="4" fill="rgba(0,0,0,0.3)" />
      <Rect x="26" y="54" width="8" height="30" rx="3" fill="#5c3d1e" />
      <Rect x="28" y="54" width="3" height="28" rx="1.5" fill="rgba(255,255,255,0.09)" />
      <Ellipse cx="30" cy="44" rx="18" ry="16" fill={c} />
      <Ellipse cx="30" cy="44" rx="18" ry="16" fill="url(#s1)" />
      <Ellipse cx="30" cy="56" rx="15" ry="5" fill="rgba(0,0,0,0.12)" />
    </Svg>
  );
}

function YoungSvg({ w, h }: { w: number; h: number }) {
  const c = "#7dc95e";
  const d = "#4e9a35";
  return (
    <Svg width={w} height={h} viewBox="0 0 60 90">
      <Defs>
        <RadialGradient id="y1" cx="36%" cy="28%" r="54%">
          <Stop offset="0%" stopColor="#fff" stopOpacity={0.2} />
          <Stop offset="100%" stopColor={c} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx="30" cy="85" rx="14" ry="4" fill="rgba(0,0,0,0.3)" />
      <Rect x="25" y="52" width="10" height="33" rx="4" fill="#5c3d1e" />
      <Rect x="27" y="52" width="4" height="31" rx="2" fill="rgba(255,255,255,0.09)" />
      <Ellipse cx="30" cy="56" rx="24" ry="10" fill={d} />
      <Ellipse cx="30" cy="44" rx="20" ry="14" fill={c} />
      <Ellipse cx="30" cy="44" rx="20" ry="14" fill="url(#y1)" />
      <Ellipse cx="30" cy="28" rx="13" ry="12" fill={c} />
      <Ellipse cx="26" cy="22" rx="5" ry="4" fill="rgba(255,255,255,0.18)" />
    </Svg>
  );
}

function MatureSvg({ w, h }: { w: number; h: number }) {
  const c = "#5db848";
  const d = "#3a7a28";
  const m = "#4da038";
  return (
    <Svg width={w} height={h} viewBox="0 0 60 90">
      <Defs>
        <RadialGradient id="m1" cx="33%" cy="20%" r="50%">
          <Stop offset="0%" stopColor="#fff" stopOpacity={0.18} />
          <Stop offset="100%" stopColor={c} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx="30" cy="85" rx="16" ry="4.5" fill="rgba(0,0,0,0.32)" />
      <Rect x="23" y="54" width="14" height="31" rx="5" fill="#4a3010" />
      <Rect x="26" y="54" width="5" height="29" rx="2" fill="rgba(255,255,255,0.07)" />
      <Polygon points="30,58 4,76 56,76" fill={d} />
      <Polygon points="30,44 8,64 52,64" fill={m} />
      <Polygon points="30,28 12,50 48,50" fill={c} />
      <Polygon points="30,28 12,50 48,50" fill="url(#m1)" />
      <Ellipse cx="30" cy="27" rx="9" ry="8" fill={c} />
      <Ellipse cx="26" cy="22" rx="4" ry="3.5" fill="rgba(255,255,255,0.22)" />
    </Svg>
  );
}

// ─── Game-like Sky Header Illustration ────────────────────────────────────────
function FarmSkyHeader() {
  const W = SCREEN_W;
  const H = 130;
  return (
    <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: "flex" }}>
      <Defs>
        <LinearGradient id="sky" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#0b2416" />
          <Stop offset="100%" stopColor="#133024" />
        </LinearGradient>
        <RadialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#f5c842" stopOpacity={0.35} />
          <Stop offset="100%" stopColor="#f5c842" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      {/* Sky BG */}
      <Rect width={W} height={H} fill="url(#sky)" />

      {/* Sun glow */}
      <Circle cx={W * 0.82} cy={42} r={48} fill="url(#sunGlow)" />
      {/* Sun body */}
      <Circle cx={W * 0.82} cy={42} r={22} fill="#f5c842" opacity={0.92} />
      {/* Sun rays */}
      {[0,45,90,135,180,225,270,315].map((angle, i) => {
        const rad = (angle * Math.PI) / 180;
        const x1 = W * 0.82 + Math.cos(rad) * 25;
        const y1 = 42 + Math.sin(rad) * 25;
        const x2 = W * 0.82 + Math.cos(rad) * 34;
        const y2 = 42 + Math.sin(rad) * 34;
        return <Path key={i} d={`M${x1},${y1} L${x2},${y2}`} stroke="#f5c842" strokeWidth="2.5" strokeLinecap="round" opacity={0.7} />;
      })}

      {/* Cloud 1 */}
      <Ellipse cx={W * 0.18} cy={30} rx={32} ry={14} fill="rgba(255,255,255,0.08)" />
      <Ellipse cx={W * 0.25} cy={25} rx={22} ry={12} fill="rgba(255,255,255,0.10)" />
      <Ellipse cx={W * 0.12} cy={32} rx={18} ry={10} fill="rgba(255,255,255,0.07)" />

      {/* Cloud 2 */}
      <Ellipse cx={W * 0.55} cy={20} rx={26} ry={11} fill="rgba(255,255,255,0.06)" />
      <Ellipse cx={W * 0.62} cy={16} rx={16} ry={9} fill="rgba(255,255,255,0.08)" />

      {/* Rolling hills */}
      <Ellipse cx={W * 0.15} cy={H + 20} rx={80} ry={55} fill="#162d1e" />
      <Ellipse cx={W * 0.5} cy={H + 30} rx={120} ry={65} fill="#0e2015" />
      <Ellipse cx={W * 0.85} cy={H + 15} rx={90} ry={50} fill="#162d1e" />

      {/* Tiny decorative trees on hills */}
      {/* left hill tree */}
      <Rect x={W * 0.08} y={H - 30} width={5} height={18} rx={2} fill="#3a2010" />
      <Ellipse cx={W * 0.08 + 2.5} cy={H - 35} rx={10} ry={12} fill="#1e4a20" />
      {/* right hill tree */}
      <Rect x={W * 0.78} y={H - 28} width={5} height={16} rx={2} fill="#3a2010" />
      <Ellipse cx={W * 0.78 + 2.5} cy={H - 33} rx={10} ry={11} fill="#1e4a20" />

      {/* Barn silhouette */}
      {/* Barn body */}
      <Rect x={W * 0.43} y={H - 52} width={46} height={36} rx={2} fill="#1a1208" />
      {/* Barn roof */}
      <Polygon
        points={`${W * 0.40},${H - 52} ${W * 0.43 + 23},${H - 72} ${W * 0.43 + 46 + 4},${H - 52}`}
        fill="#2a1a0c"
      />
      {/* Barn door */}
      <Rect x={W * 0.43 + 17} y={H - 28} width={12} height={12} rx={1} fill="#0a0a06" />
      {/* Barn window */}
      <Rect x={W * 0.43 + 5} y={H - 44} width={8} height={8} rx={1} fill="#0a0a06" />
      <Rect x={W * 0.43 + 33} y={H - 44} width={8} height={8} rx={1} fill="#0a0a06" />

      {/* Stars */}
      {[[W*0.3, 12],[W*0.45, 7],[W*0.6, 18],[W*0.72, 9]].map(([sx, sy], i) => (
        <Circle key={i} cx={sx} cy={sy} r={1.5} fill="#fff" opacity={0.5} />
      ))}
    </Svg>
  );
}

// ─── One iso tile as a single SVG ─────────────────────────────────────────────
type CellData = { tree: PlantedTree | null; isEmpty: boolean; isNext: boolean };

function IsoTileSvg({
  cell,
  cx,
  cy,
}: {
  cell: CellData;
  cx: number;
  cy: number;
}) {
  const top = { x: cx, y: cy - TH / 2 };
  const right = { x: cx + TW / 2, y: cy };
  const bot = { x: cx, y: cy + TH / 2 };
  const left = { x: cx - TW / 2, y: cy };
  const botL = { x: left.x, y: left.y + WALL_H };
  const botB = { x: bot.x, y: bot.y + WALL_H };
  const botR = { x: right.x, y: right.y + WALL_H };

  const topCol = cell.isEmpty ? TILE_EMPTY_TOP : cell.isNext ? TILE_NEXT_TOP : TILE_TOP;
  const leftCol = cell.isEmpty ? TILE_EMPTY_LEFT : TILE_LEFT;
  const rightCol = cell.isEmpty ? TILE_EMPTY_RIGHT : TILE_RIGHT;

  return (
    <G>
      <Polygon
        points={`${left.x},${left.y} ${bot.x},${bot.y} ${botB.x},${botB.y} ${botL.x},${botL.y}`}
        fill={leftCol}
        stroke={BORDER}
        strokeWidth="0.6"
      />
      <Polygon
        points={`${bot.x},${bot.y} ${right.x},${right.y} ${botR.x},${botR.y} ${botB.x},${botB.y}`}
        fill={rightCol}
        stroke={BORDER}
        strokeWidth="0.6"
      />
      <Polygon
        points={`${top.x},${top.y} ${right.x},${right.y} ${bot.x},${bot.y} ${left.x},${left.y}`}
        fill={topCol}
        stroke={BORDER}
        strokeWidth="0.8"
      />
      {cell.isNext && (
        <>
          <Ellipse
            cx={cx}
            cy={cy}
            rx={TW / 3 - 4}
            ry={TH / 3 - 3}
            fill="none"
            stroke={colors.gold}
            strokeWidth="1"
            strokeDasharray="4,3"
          />
          <Rect x={cx - 1} y={cy - TH * 0.14} width={2} height={TH * 0.28} rx={1} fill={colors.gold} opacity={0.45} />
          <Rect x={cx - TH * 0.14} y={cy - 1} width={TH * 0.28} height={2} rx={1} fill={colors.gold} opacity={0.45} />
        </>
      )}
    </G>
  );
}

// ─── Badges ───────────────────────────────────────────────────────────────────
function getBadges(f: FarmStateResult | null) {
  const coins = f?.eco_coins ?? 0,
    trees = f?.trees_planted ?? 0,
    streak = f?.streak ?? 0,
    challenges = f?.challenges_joined ?? 0,
    scanned = f?.total_carbon_scanned ?? 0;
  return [
    { id: "first_scan", name: "First Scan", icon: "camera" as const, color: colors.gold, bgColor: "rgba(232,196,106,0.12)", requirement: "Scan 1 product", unlocked: scanned > 0 },
    { id: "sapling", name: "Sapling Starter", icon: "leaf-outline" as const, color: colors.sageLight, bgColor: "rgba(168,194,160,0.12)", requirement: "Plant 1 tree", unlocked: trees >= 1 },
    { id: "streak7", name: "Green Streak", icon: "flame" as const, color: colors.flame, bgColor: "rgba(232,137,63,0.12)", requirement: "7-day streak", unlocked: streak >= 7 },
    { id: "coins100", name: "Coin Collector", icon: "star" as const, color: colors.gold, bgColor: "rgba(232,196,106,0.12)", requirement: "Earn 100 coins", unlocked: coins >= 100 },
    { id: "forest5", name: "Forest Builder", icon: "partly-sunny" as const, color: colors.tierA, bgColor: "rgba(127,176,105,0.12)", requirement: "Plant 5 trees", unlocked: trees >= 5 },
    { id: "squad3", name: "Squad Leader", icon: "people" as const, color: colors.sage, bgColor: "rgba(143,168,136,0.12)", requirement: "Join 3 challenges", unlocked: challenges >= 3 },
    { id: "streak30", name: "Eco Veteran", icon: "ribbon" as const, color: "#c9a44f", bgColor: "rgba(201,164,79,0.12)", requirement: "30-day streak", unlocked: streak >= 30 },
    { id: "forest10", name: "Carbon Crusher", icon: "earth" as const, color: colors.tierA, bgColor: "rgba(127,176,105,0.12)", requirement: "Plant 10 trees", unlocked: trees >= 10 },
  ];
}

type FarmScreenProps = { viewUserId?: number; viewUserName?: string };

export default function FarmScreen({ viewUserId, viewUserName }: FarmScreenProps) {
  const router = useRouter();
  const navigation = useNavigation();
  const [fontsLoaded] = useFonts({ PlayfairDisplay_700Bold, PlayfairDisplay_400Regular });

  const [farmState, setFarmState] = useState<FarmStateResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<number>(1);

  // Modal states
  const [selectedTree, setSelectedTree] = useState<PlantedTree | null>(null);
  const [treeModalVisible, setTreeModalVisible] = useState(false);
  const [shopModalVisible, setShopModalVisible] = useState(false);
  const [upgradeModal, setUpgradeModal] = useState<(typeof UPGRADES)[0] | null>(null);
  const [purchasingUpgrade, setPurchasingUpgrade] = useState(false);
  const [plantingTree, setPlantingTree] = useState(false);

  const [activeTab, setActiveTab] = useState<"farm" | "badges" | "upgrades">("farm");
  const [farmPage, setFarmPage] = useState(0);
  const isReadOnly = !!viewUserId;

  const fetchFarm = useCallback(async () => {
    try {
      const u = await AuthStorage.getUser();
      const uid = viewUserId || u?.id || 1;
      setCurrentUserId(uid);
      setFarmState(await EcoScanAPI.getFarmState(uid));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [viewUserId]);

  useEffect(() => {
    const t = setTimeout(fetchFarm, 0);
    const unsub = navigation.addListener("focus", fetchFarm);
    return () => { clearTimeout(t); unsub(); };
  }, [navigation, fetchFarm]);

  const handleTreePress = useCallback((tree: PlantedTree) => {
    setSelectedTree(tree);
    setTreeModalVisible(true);
  }, []);

  const handlePlantTree = async (tree: typeof TREE_CATALOGUE[0]) => {
    setPlantingTree(true);
    try {
      const res = await fetch(`${BASE_URL}/farm/plant`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: currentUserId, treeType: tree.name, cost: tree.cost }),
      });
      const data = await res.json();
      if (!res.ok) {
        Alert.alert("Not enough coins", `You need ${tree.cost} Eco Coins to plant this tree.`);
        return;
      }
      setShopModalVisible(false);
      await fetchFarm();
      Alert.alert("🌱 Tree Planted!", `Your ${tree.name} has been planted with ${data.charity}!\nCertificate: ${data.certificate_id}`);
    } catch (e) {
      Alert.alert("Error", "Could not plant tree. Please try again.");
    } finally {
      setPlantingTree(false);
    }
  };

  const handleBuyUpgrade = async (upgrade: typeof UPGRADES[0]) => {
    setPurchasingUpgrade(true);
    try {
      const res = await fetch(`${BASE_URL}/farm/upgrade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: currentUserId, upgradeId: upgrade.id, cost: upgrade.coinCost }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "already_purchased") {
          Alert.alert("Already Owned", "You already have this upgrade!");
        } else {
          Alert.alert("Not enough coins", `You need ${upgrade.coinCost} Eco Coins.`);
        }
        return;
      }
      setUpgradeModal(null);
      await fetchFarm();
      Alert.alert("⚡ Upgrade Purchased!", `${upgrade.name} is now active on your farm!`);
    } catch (e) {
      Alert.alert("Error", "Could not purchase upgrade. Please try again.");
    } finally {
      setPurchasingUpgrade(false);
    }
  };

  if (!fontsLoaded || loading)
    return (
      <View style={s.loadingContainer}>
        <ActivityIndicator color={colors.gold} size="large" />
      </View>
    );

  const ecoCoins = farmState?.eco_coins || 0;
  const treesPlantedCount = farmState?.trees_planted || 0;
  const currentTier = farmState?.tier || "Carbon Heavy";
  const treeList = farmState?.trees || [];
  const ownedUpgrades: string[] = farmState?.upgrades || [];
  const badges = getBadges(farmState);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const TOTAL = GRID_COLS * GRID_ROWS;
  const totalPages = Math.max(1, Math.ceil((treeList.length + 1) / TOTAL));
  const pageStart = farmPage * TOTAL;
  const pageTrees = treeList.slice(pageStart, pageStart + TOTAL);
  const cells: CellData[] = Array.from({ length: TOTAL }, (_, i) => ({
    tree: pageTrees[i] ?? null,
    isNext: farmPage === totalPages - 1 && i === pageTrees.length && pageStart + i === treeList.length,
    isEmpty: !pageTrees[i] && !(farmPage === totalPages - 1 && i === pageTrees.length && pageStart + i === treeList.length),
  }));

  const tilesWithPos = cells
    .map((cell, idx) => {
      const col = idx % GRID_COLS;
      const row = Math.floor(idx / GRID_COLS);
      const { cx, cy } = iso(col, row);
      return { cell, col, row, cx, cy, idx };
    })
    .sort((a, b) => a.col + a.row - (b.col + b.row));

  const availableTrees = TREE_CATALOGUE.filter((t) => {
    if (!t.requiresUpgrade) return true;
    return ownedUpgrades.includes(t.requiresUpgrade);
  });

  const getTierColor = (tier: string) => {
    if (tier === "legendary") return colors.gold;
    if (tier === "epic") return "#ff7aaa";
    if (tier === "rare") return "#b07aff";
    if (tier === "uncommon") return colors.sage;
    return colors.tierA;
  };

  return (
    <SafeAreaView style={s.root} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>

        {/* ── Game-like Sky Header ── */}
        <FarmSkyHeader />

        {/* Header overlay on top of illustration */}
        <View style={s.header}>
          <TouchableOpacity style={s.backBtn} onPress={() => { if (router.canGoBack()) router.back(); else router.replace("/"); }}>
            <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={s.headerTitle} numberOfLines={1}>
            {isReadOnly ? `${viewUserName}'s Farm` : "🌿 Virtual Farm"}
          </Text>
          {!isReadOnly ? (
            <View style={s.coinPill}>
              <Ionicons name="star" size={12} color={colors.bgPrimary} />
              <Text style={s.coinPillText}>{ecoCoins}</Text>
            </View>
          ) : (
            <View style={{ width: 50 }} />
          )}
        </View>

        {isReadOnly && (
          <View style={s.friendProfileCard}>
            <View style={s.friendAvatarRow}>
              <View style={s.friendAvatar}>
                <Text style={s.friendAvatarText}>{(viewUserName || "M").charAt(0).toUpperCase()}</Text>
              </View>
              <View style={s.friendMeta}>
                <Text style={s.friendName}>{viewUserName}</Text>
                <View style={s.friendTierBadge}>
                  <Ionicons name="ribbon" size={12} color={colors.gold} />
                  <Text style={s.friendTierText}>{currentTier}</Text>
                </View>
              </View>
            </View>
            
            <View style={s.friendStatsGrid}>
              <View style={s.friendStatItem}>
                <Ionicons name="leaf" size={16} color={colors.tierA} />
                <Text style={s.friendStatVal}>{treesPlantedCount}</Text>
                <Text style={s.friendStatLbl}>Planted</Text>
              </View>
              <View style={s.friendStatItem}>
                <Ionicons name="earth" size={16} color={colors.sageLight} />
                <Text style={s.friendStatVal}>{farmState?.total_carbon_scanned || 0} kg</Text>
                <Text style={s.friendStatLbl}>CO2 Saved</Text>
              </View>
              <View style={s.friendStatItem}>
                <Ionicons name="trophy" size={16} color={colors.gold} />
                <Text style={s.friendStatVal}>{farmState?.challenges_joined || 0}</Text>
                <Text style={s.friendStatLbl}>Challenges</Text>
              </View>
            </View>
          </View>
        )}

        {/* Stats */}
        <View style={s.summaryRow}>
          {[
            { icon: "partly-sunny" as const, color: colors.tierA, value: treesPlantedCount, label: "Trees" },
            { icon: "star" as const, color: colors.gold, value: ecoCoins, label: "Coins" },
            { icon: "flame" as const, color: colors.flame, value: farmState?.streak || 0, label: "Streak" },
            { icon: "medal" as const, color: colors.sage, value: unlockedCount, label: "Badges" },
          ].map((st, i, arr) => (
            <View key={st.label} style={s.summaryItem}>
              <Ionicons name={st.icon} size={15} color={st.color} style={{ marginBottom: 3 }} />
              <Text style={[s.summaryValue, { color: st.color }]}>{st.value}</Text>
              <Text style={s.summaryLabel}>{st.label}</Text>
              {i < arr.length - 1 && <View style={s.summaryDivider} />}
            </View>
          ))}
        </View>

        {/* Tier */}
        <View style={s.tierCard}>
          <Ionicons name="ribbon-outline" size={14} color={colors.gold} />
          <Text style={s.tierText}>
            Tier: <Text style={s.tierBold}>{currentTier}</Text>
          </Text>
          {ownedUpgrades.length > 0 && (
            <View style={s.activeUpgradesPill}>
              <Ionicons name="flash" size={10} color={colors.bgPrimary} />
              <Text style={s.activeUpgradesText}>{ownedUpgrades.length} upgrades active</Text>
            </View>
          )}
        </View>

        {/* Tabs */}
        <View style={s.tabRow}>
          {(isReadOnly ? (["farm", "badges"] as const) : (["farm", "badges", "upgrades"] as const)).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[s.tabBtn, activeTab === tab && s.tabBtnActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Ionicons
                name={tab === "farm" ? "leaf" : tab === "badges" ? "medal" : "flash"}
                size={13}
                color={activeTab === tab ? colors.bgPrimary : colors.textSecondary}
              />
              <Text style={[s.tabLabel, activeTab === tab && s.tabLabelActive]}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── FARM TAB ── */}
        {activeTab === "farm" && (
          <View style={s.isoSection}>
            <View style={[s.isoCanvas, { height: ISO_CANVAS_H }]}>
              <Svg width={ISO_CANVAS_W} height={ISO_CANVAS_H} style={StyleSheet.absoluteFill}>
                {tilesWithPos.map(({ cell, cx, cy, idx }) => (
                  <IsoTileSvg
                    key={idx}
                    cell={cell}
                    cx={cx}
                    cy={cy}
                  />
                ))}
              </Svg>

              {tilesWithPos.map(({ cell, cx, cy, idx }) => {
                if (!cell.tree && !(cell.isNext && !isReadOnly)) return null;
                return (
                  <Pressable
                    key={`tile-hit-${idx}`}
                    style={[
                      s.tilePressable,
                      {
                        left: cx - TW / 2,
                        top: cy - TH / 2,
                        width: TW,
                        height: TH + WALL_H,
                      },
                    ]}
                    onPress={() => {
                      if (cell.isNext && !isReadOnly) setShopModalVisible(true);
                      else if (cell.tree) handleTreePress(cell.tree);
                    }}
                  />
                );
              })}

              {tilesWithPos.map(({ cell, cx, cy, idx }) => {
                if (!cell.tree) return null;
                const stage = cell.tree.growth_stage || "sapling";
                return (
                  <TouchableOpacity
                    key={`tree-${idx}`}
                    style={[s.treeAbsolute, { left: cx - TREE_W / 2, top: cy - TREE_H, width: TREE_W, height: TREE_H }]}
                    onPress={() => handleTreePress(cell.tree!)}
                    activeOpacity={0.75}
                  >
                    {stage === "mature" ? <MatureSvg w={TREE_W} h={TREE_H} /> : stage === "young" ? <YoungSvg w={TREE_W} h={TREE_H} /> : <SaplingTree w={TREE_W} h={TREE_H} />}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Legend */}
            <View style={s.legend}>
              {[{ color: "#d4a843", label: "Sapling" }, { color: "#7dc95e", label: "Young" }, { color: "#5db848", label: "Mature" }].map((l) => (
                <View key={l.label} style={s.legendItem}>
                  <View style={[s.legendDot, { backgroundColor: l.color }]} />
                  <Text style={[s.legendLabel, { color: l.color }]}>{l.label}</Text>
                </View>
              ))}
            </View>

            {/* Pagination */}
            {totalPages > 1 && (
              <View style={s.pagination}>
                <TouchableOpacity style={[s.pageArrow, farmPage === 0 && s.pageArrowOff]} onPress={() => setFarmPage((p) => Math.max(0, p - 1))} disabled={farmPage === 0}>
                  <Ionicons name="chevron-back" size={16} color={farmPage === 0 ? colors.textMuted : colors.textPrimary} />
                </TouchableOpacity>
                <View style={s.pageDots}>
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <TouchableOpacity key={i} onPress={() => setFarmPage(i)}>
                      <View style={[s.pageDot, i === farmPage && s.pageDotActive]} />
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity style={[s.pageArrow, farmPage === totalPages - 1 && s.pageArrowOff]} onPress={() => setFarmPage((p) => Math.min(totalPages - 1, p + 1))} disabled={farmPage === totalPages - 1}>
                  <Ionicons name="chevron-forward" size={16} color={farmPage === totalPages - 1 ? colors.textMuted : colors.textPrimary} />
                </TouchableOpacity>
              </View>
            )}
            {totalPages > 1 && <Text style={s.pageLabel}>Farm {farmPage + 1} of {totalPages}</Text>}

            {/* Tap hint */}
            {!isReadOnly && (
              <View style={s.tapHintCard}>
                <Ionicons name="add-circle-outline" size={17} color={colors.gold} />
                <Text style={s.tapHintText}>Tap the <Text style={{ color: colors.gold }}>+ slot</Text> to open the tree shop</Text>
              </View>
            )}
          </View>
        )}

        {/* ── BADGES TAB ── */}
        {activeTab === "badges" && (
          <View style={s.badgesSection}>
            <View style={s.badgesHeader}>
              <Text style={s.badgesCount}>{unlockedCount} / {badges.length} earned</Text>
              <View style={s.badgesBar}>
                <View style={[s.badgesBarFill, { width: `${(unlockedCount / badges.length) * 100}%` }]} />
              </View>
            </View>
            <View style={s.badgesGrid}>
              {badges.map((b) => (
                <View key={b.id} style={[s.badgeCard, !b.unlocked && s.badgeCardLocked]}>
                  <View style={[s.badgeIconWrap, { backgroundColor: b.unlocked ? b.bgColor : "rgba(255,255,255,0.02)" }]}>
                    <Ionicons name={b.icon} size={22} color={b.unlocked ? b.color : colors.textMuted} />
                    {!b.unlocked && (
                      <View style={s.lockOverlay}>
                        <Ionicons name="lock-closed" size={9} color={colors.textMuted} />
                      </View>
                    )}
                  </View>
                  <Text style={[s.badgeName, !b.unlocked && { color: colors.textMuted }]}>{b.name}</Text>
                  <Text style={s.badgeReq}>{b.requirement}</Text>
                  {b.unlocked && (
                    <View style={s.earnedPill}>
                      <Ionicons name="checkmark-circle" size={10} color={colors.tierA} />
                      <Text style={s.earnedText}>Earned</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ── UPGRADES TAB ── */}
        {activeTab === "upgrades" && !isReadOnly && (
          <View style={s.upgradesSection}>
            <View style={s.upgradesCoinsRow}>
              <Ionicons name="star" size={14} color={colors.gold} />
              <Text style={s.upgradesCoinsText}>{ecoCoins} Eco Coins available</Text>
            </View>
            {UPGRADES.map((u) => {
              const owned = ownedUpgrades.includes(u.id);
              const canAfford = ecoCoins >= u.coinCost;
              const tierColor = getTierColor(u.tier);
              return (
                <View key={u.id} style={[s.upgradeCard, owned && s.upgradeCardOwned]}>
                  <View style={[s.upgradeIconWrap, { borderColor: `${tierColor}33`, backgroundColor: `${tierColor}15` }]}>
                    <Ionicons name={u.icon} size={22} color={owned ? tierColor : colors.textMuted} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={s.upgradeNameRow}>
                      <Text style={s.upgradeName}>{u.name}</Text>
                      <View style={[s.upgradeTierBadge, { backgroundColor: `${tierColor}20`, borderColor: `${tierColor}50` }]}>
                        <Text style={[s.upgradeTierText, { color: tierColor }]}>{u.tier.toUpperCase()}</Text>
                      </View>
                    </View>
                    <Text style={s.upgradeDesc}>{u.description}</Text>
                    <View style={s.upgradeBenefitRow}>
                      <Ionicons name="flash" size={10} color={tierColor} />
                      <Text style={[s.upgradeBenefit, { color: tierColor }]}>{u.benefit}</Text>
                    </View>
                  </View>
                  {owned ? (
                    <View style={s.ownedBadge}>
                      <Ionicons name="checkmark-circle" size={16} color={tierColor} />
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[s.upgradeBtn, { backgroundColor: canAfford ? colors.gold : colors.bgCardElevated }, !canAfford && s.upgradeBtnOff]}
                      onPress={() => canAfford && setUpgradeModal(u)}
                      disabled={!canAfford}
                    >
                      <Ionicons name="star" size={10} color={canAfford ? colors.bgPrimary : colors.textMuted} />
                      <Text style={[s.upgradeBtnText, !canAfford && { color: colors.textMuted }]}>{u.coinCost}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* ── Tree Shop Modal ── */}
      <Modal animationType="slide" transparent visible={shopModalVisible} onRequestClose={() => setShopModalVisible(false)}>
        <View style={s.overlay}>
          <View style={[s.modalBox, { maxHeight: "80%" }]}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>🌱 Tree Shop</Text>
              <TouchableOpacity onPress={() => setShopModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <Text style={s.shopSubtitle}>Choose a tree to plant on your farm</Text>
            <View style={s.coinRow}>
              <Ionicons name="star" size={14} color={colors.gold} />
              <Text style={s.coinRowText}>{ecoCoins} Eco Coins available</Text>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {availableTrees.map((tree) => {
                const canAfford = ecoCoins >= tree.cost;
                const tierColor = getTierColor(tree.tier);
                return (
                  <View key={tree.id} style={[s.treeShopCard, !canAfford && { opacity: 0.55 }]}>
                    <Text style={s.treeShopIcon}>{tree.icon}</Text>
                    <View style={{ flex: 1 }}>
                      <View style={s.upgradeNameRow}>
                        <Text style={s.treeShopName}>{tree.name}</Text>
                        <View style={[s.upgradeTierBadge, { backgroundColor: `${tierColor}20`, borderColor: `${tierColor}50` }]}>
                          <Text style={[s.upgradeTierText, { color: tierColor }]}>{tree.tier.toUpperCase()}</Text>
                        </View>
                      </View>
                      <Text style={s.treeShopDesc}>{tree.description}</Text>
                      <Text style={s.treeShopCharity}>🤝 {tree.charity}</Text>
                    </View>
                    <TouchableOpacity
                      style={[s.treeShopBtn, !canAfford && s.upgradeBtnOff]}
                      disabled={!canAfford || plantingTree}
                      onPress={() => handlePlantTree(tree)}
                    >
                      {plantingTree ? (
                        <ActivityIndicator size="small" color={colors.bgPrimary} />
                      ) : (
                        <>
                          <Ionicons name="star" size={10} color={canAfford ? colors.bgPrimary : colors.textMuted} />
                          <Text style={[s.upgradeBtnText, !canAfford && { color: colors.textMuted }]}>{tree.cost}</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                );
              })}
              {TREE_CATALOGUE.filter((t) => t.requiresUpgrade && !ownedUpgrades.includes(t.requiresUpgrade)).map((tree) => (
                <View key={tree.id} style={[s.treeShopCard, { opacity: 0.4 }]}>
                  <Text style={s.treeShopIcon}>🔒</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={s.treeShopName}>{tree.name}</Text>
                    <Text style={s.treeShopDesc}>Purchase the required upgrade to unlock this tree.</Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ── Tree Status Modal ── */}
      {selectedTree && (
        <Modal animationType="slide" transparent visible={treeModalVisible} onRequestClose={() => setTreeModalVisible(false)}>
          <View style={s.overlay}>
            <View style={s.modalBox}>
              <View style={s.modalHeader}>
                <Text style={s.modalTitle}>{selectedTree.tree_type}</Text>
                <TouchableOpacity onPress={() => setTreeModalVisible(false)}>
                  <Ionicons name="close" size={22} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>

              {/* Stage + planted date */}
              <View style={s.stageBadgeRow}>
                <Text style={[s.stageBadge, {
                  backgroundColor: selectedTree.growth_stage === "mature" ? "rgba(127,176,105,0.15)" : selectedTree.growth_stage === "young" ? "rgba(143,168,136,0.15)" : "rgba(232,196,106,0.15)",
                  color: selectedTree.growth_stage === "mature" ? colors.tierA : selectedTree.growth_stage === "young" ? colors.sage : colors.gold,
                }]}>
                  {selectedTree.growth_stage.toUpperCase()}
                </Text>
                <Text style={s.plantedAt}>Planted: {new Date(selectedTree.planted_at).toLocaleDateString()}</Text>
              </View>

              {/* Timer section for sapling/young */}
              {selectedTree.growth_stage !== "mature" && (
                <View style={s.timerCard}>
                  <Ionicons name="timer-outline" size={18} color={colors.gold} />
                  <View style={{ marginLeft: 10, flex: 1 }}>
                    <Text style={s.timerTitle}>
                      {selectedTree.growth_stage === "sapling" ? "Growing into Young Tree" : "Growing into Mature Tree"}
                    </Text>
                    <Text style={s.timerValue}>
                      {selectedTree.days_until_next_stage !== undefined && selectedTree.days_until_next_stage > 0
                        ? `${selectedTree.days_until_next_stage} day${selectedTree.days_until_next_stage !== 1 ? "s" : ""} remaining`
                        : "Ready to advance — refresh!"}
                    </Text>
                  </View>
                  <View style={s.timerBadge}>
                    <Ionicons name="leaf" size={14} color={selectedTree.growth_stage === "sapling" ? "#d4a843" : "#7dc95e"} />
                  </View>
                </View>
              )}

              {/* Mature celebration */}
              {selectedTree.growth_stage === "mature" && (
                <View style={[s.timerCard, { borderColor: `${colors.tierA}40` }]}>
                  <Ionicons name="checkmark-circle" size={18} color={colors.tierA} />
                  <Text style={[s.timerTitle, { marginLeft: 10, color: colors.tierA }]}>Fully mature! This tree is thriving 🌳</Text>
                </View>
              )}

              {/* Info rows */}
              <View style={s.coordCard}>
                <View style={s.infoRow}>
                  <Ionicons name="location-outline" size={15} color={colors.gold} />
                  <Text style={s.infoText}>GPS: <Text style={s.bold}>{selectedTree.coordinate_lat}, {selectedTree.coordinate_lng}</Text></Text>
                </View>
                <View style={s.infoRow}>
                  <Ionicons name="ribbon-outline" size={15} color={colors.gold} />
                  <Text style={s.infoText}>Charity: <Text style={s.bold}>{selectedTree.charity_partner}</Text></Text>
                </View>
                <View style={s.infoRow}>
                  <Ionicons name="document-text-outline" size={15} color={colors.gold} />
                  <Text style={s.infoText}>ID: <Text style={s.bold}>{selectedTree.certificate_id}</Text></Text>
                </View>
              </View>

              <TouchableOpacity
                style={s.mapBtn}
                onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${selectedTree.coordinate_lat},${selectedTree.coordinate_lng}`)}
              >
                <Ionicons name="map" size={15} color={colors.bgPrimary} />
                <Text style={s.mapBtnText}>View on Google Maps</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* ── Upgrade Confirm Modal ── */}
      {upgradeModal && (
        <Modal animationType="fade" transparent visible={!!upgradeModal} onRequestClose={() => setUpgradeModal(null)}>
          <View style={s.overlay}>
            <View style={s.modalBox}>
              <View style={s.modalHeader}>
                <Text style={s.modalTitle}>{upgradeModal.name}</Text>
                <TouchableOpacity onPress={() => setUpgradeModal(null)}>
                  <Ionicons name="close" size={22} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>
              <Text style={s.upgradeConfirmDesc}>{upgradeModal.description}</Text>
              <View style={s.upgradeCostRow}>
                <Ionicons name="star" size={15} color={colors.gold} />
                <Text style={s.upgradeCostText}>{upgradeModal.coinCost} Eco Coins</Text>
              </View>
              <TouchableOpacity style={s.mapBtn} onPress={() => handleBuyUpgrade(upgradeModal)} disabled={purchasingUpgrade}>
                {purchasingUpgrade
                  ? <ActivityIndicator color={colors.bgPrimary} />
                  : <>
                    <Ionicons name="flash" size={15} color={colors.bgPrimary} />
                    <Text style={s.mapBtnText}>Confirm Purchase</Text>
                  </>
                }
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setUpgradeModal(null)} style={{ marginTop: 12, alignItems: "center" }}>
                <Text style={{ color: colors.textMuted, fontSize: 13 }}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgPrimary },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.bgPrimary },
  scrollContent: { paddingBottom: 60 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginTop: -64,
    marginBottom: 4,
    zIndex: 10,
  },
  backBtn: {
    padding: 8,
    backgroundColor: "rgba(13,31,23,0.75)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerTitle: {
    fontFamily: "PlayfairDisplay_700Bold",
    fontSize: 17,
    color: colors.textPrimary,
    flex: 1,
    textAlign: "center",
    marginHorizontal: 8,
  },
  coinPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.gold,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  coinPillText: { fontSize: 12, fontWeight: "700", color: colors.bgPrimary },

  summaryRow: {
    flexDirection: "row",
    backgroundColor: colors.bgCard,
    marginHorizontal: 20,
    marginTop: 14,
    borderRadius: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryItem: { flex: 1, alignItems: "center", position: "relative" },
  summaryDivider: { position: "absolute", right: 0, top: 6, height: 28, width: 1, backgroundColor: colors.border },
  summaryValue: { fontSize: 16, fontWeight: "700" },
  summaryLabel: { fontSize: 9, color: colors.textSecondary, marginTop: 2, textTransform: "uppercase", letterSpacing: 0.4 },

  tierCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.bgCard,
    marginHorizontal: 20,
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  tierText: { color: colors.textSecondary, fontSize: 12, flex: 1 },
  tierBold: { color: colors.gold, fontWeight: "700" },
  activeUpgradesPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.sage,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  activeUpgradesText: { fontSize: 9, fontWeight: "700", color: colors.bgPrimary },

  tabRow: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, paddingVertical: 8, borderRadius: 12 },
  tabBtnActive: { backgroundColor: colors.sage },
  tabLabel: { fontSize: 11, fontWeight: "600", color: colors.textSecondary },
  tabLabelActive: { color: colors.bgPrimary },

  isoSection: { paddingHorizontal: PADDING, marginTop: 16 },
  isoCanvas: { position: "relative", width: ISO_CANVAS_W },
  tilePressable: { position: "absolute", zIndex: 1 },
  treeAbsolute: { position: "absolute" },

  legend: { flexDirection: "row", justifyContent: "center", gap: 18, marginTop: 14, marginBottom: 10 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontSize: 11, fontWeight: "600" },

  tapHintCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(232,196,106,0.06)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(232,196,106,0.15)",
    padding: 11,
    marginTop: 4,
  },
  tapHintText: { fontSize: 12, color: colors.textSecondary },

  badgesSection: { paddingHorizontal: 20, marginTop: 18 },
  badgesHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },
  badgesCount: { fontSize: 12, fontWeight: "600", color: colors.textSecondary, minWidth: 86 },
  badgesBar: { flex: 1, height: 5, backgroundColor: colors.border, borderRadius: 3, overflow: "hidden" },
  badgesBarFill: { height: "100%", backgroundColor: colors.tierA, borderRadius: 3 },
  badgesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  badgeCard: { width: "47%", backgroundColor: colors.bgCard, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: colors.border, alignItems: "center" },
  badgeCardLocked: { opacity: 0.5 },
  badgeIconWrap: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", marginBottom: 6, position: "relative" },
  lockOverlay: { position: "absolute", bottom: 0, right: 0, backgroundColor: colors.bgCardElevated, borderRadius: 8, padding: 2, borderWidth: 1, borderColor: colors.border },
  badgeName: { fontSize: 11, fontWeight: "700", color: colors.textPrimary, textAlign: "center", marginBottom: 2 },
  badgeReq: { fontSize: 9, color: colors.textMuted, textAlign: "center" },
  earnedPill: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 5, backgroundColor: "rgba(127,176,105,0.12)", paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8 },
  earnedText: { fontSize: 9, color: colors.tierA, fontWeight: "600" },

  upgradesSection: { paddingHorizontal: 20, marginTop: 18 },
  upgradesCoinsRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 14 },
  upgradesCoinsText: { fontSize: 13, fontWeight: "700", color: colors.gold },
  upgradeCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
    gap: 12,
  },
  upgradeCardOwned: { borderColor: `${colors.tierA}50`, backgroundColor: `${colors.tierA}08` },
  upgradeIconWrap: { width: 48, height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  upgradeNameRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2, flexWrap: "wrap" },
  upgradeName: { fontSize: 13, fontWeight: "700", color: colors.textPrimary },
  upgradeTierBadge: { paddingHorizontal: 5, paddingVertical: 2, borderRadius: 5, borderWidth: 1 },
  upgradeTierText: { fontSize: 8, fontWeight: "800", letterSpacing: 0.5 },
  upgradeDesc: { fontSize: 11, color: colors.textSecondary, lineHeight: 15, marginBottom: 4 },
  upgradeBenefitRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  upgradeBenefit: { fontSize: 10, fontWeight: "600" },
  upgradeBtn: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: colors.gold, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 },
  upgradeBtnOff: { backgroundColor: colors.bgCardElevated, borderWidth: 1, borderColor: colors.border },
  upgradeBtnText: { fontSize: 12, fontWeight: "700", color: colors.bgPrimary },
  ownedBadge: { padding: 4 },
  upgradeConfirmDesc: { fontSize: 13, color: colors.textSecondary, marginBottom: 16, lineHeight: 19 },
  upgradeCostRow: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "rgba(232,196,106,0.08)", padding: 14, borderRadius: 12, marginBottom: 18 },
  upgradeCostText: { fontSize: 15, fontWeight: "700", color: colors.gold },

  overlay: { flex: 1, backgroundColor: "rgba(13,31,23,0.88)", justifyContent: "center", alignItems: "center", padding: 20 },
  modalBox: { backgroundColor: colors.bgCard, borderRadius: 22, borderWidth: 1.5, borderColor: colors.border, padding: 22, width: "100%", maxWidth: 340 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  modalTitle: { fontFamily: "PlayfairDisplay_700Bold", fontSize: 17, color: colors.textPrimary },

  shopSubtitle: { fontSize: 12, color: colors.textSecondary, marginBottom: 10 },
  coinRow: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 14, backgroundColor: "rgba(232,196,106,0.08)", padding: 10, borderRadius: 10 },
  coinRowText: { fontSize: 12, fontWeight: "700", color: colors.gold },
  treeShopCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.bgCardElevated,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  treeShopIcon: { fontSize: 28 },
  treeShopName: { fontSize: 13, fontWeight: "700", color: colors.textPrimary },
  treeShopDesc: { fontSize: 10, color: colors.textSecondary, marginTop: 2, lineHeight: 14 },
  treeShopCharity: { fontSize: 9, color: colors.textMuted, marginTop: 3 },
  treeShopBtn: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: colors.gold, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10 },

  stageBadgeRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  stageBadge: { fontSize: 10, fontWeight: "800", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7, overflow: "hidden" },
  plantedAt: { fontSize: 10, color: colors.textMuted },

  timerCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(232,196,106,0.07)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(232,196,106,0.25)",
    padding: 12,
    marginBottom: 14,
  },
  timerTitle: { fontSize: 11, fontWeight: "700", color: colors.textPrimary, marginBottom: 2 },
  timerValue: { fontSize: 15, fontWeight: "700", color: colors.gold },
  timerBadge: { padding: 6, backgroundColor: "rgba(255,255,255,0.05)", borderRadius: 10 },

  coordCard: { backgroundColor: colors.bgCardElevated, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.border, marginBottom: 16, gap: 10 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  infoText: { fontSize: 11, color: colors.textSecondary, flex: 1 },
  bold: { fontWeight: "700", color: colors.textPrimary },
  mapBtn: { backgroundColor: colors.gold, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 13, borderRadius: 12 },
  mapBtnText: { color: colors.bgPrimary, fontSize: 13, fontWeight: "700" },

  pagination: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 14, marginTop: 14 },
  pageArrow: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.bgCardElevated, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  pageArrowOff: { opacity: 0.3 },
  pageDots: { flexDirection: "row", alignItems: "center", gap: 6 },
  pageDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border },
  pageDotActive: { width: 18, backgroundColor: colors.gold },
  pageLabel: { textAlign: "center", fontSize: 11, color: colors.textMuted, marginTop: 6, marginBottom: 4 },

  friendProfileCard: {
    backgroundColor: colors.bgCard,
    marginHorizontal: 20,
    marginTop: 10,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 16,
  },
  friendAvatarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
  },
  friendAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.bgCardElevated,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.gold,
  },
  friendAvatarText: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.gold,
  },
  friendMeta: {
    flex: 1,
  },
  friendName: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 3,
  },
  friendTierBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  friendTierText: {
    fontSize: 10,
    color: colors.gold,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  friendStatsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: colors.bgCardElevated,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  friendStatItem: {
    flex: 1,
    alignItems: "center",
  },
  friendStatVal: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textPrimary,
    marginTop: 3,
  },
  friendStatLbl: {
    fontSize: 8,
    color: colors.textMuted,
    marginTop: 1,
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
});
