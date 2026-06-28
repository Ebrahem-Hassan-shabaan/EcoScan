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
import Svg, {
  Polygon,
  Rect,
  Ellipse,
  Defs,
  RadialGradient,
  Stop,
  G,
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
import PageHeader from "@/components/page-header";
import { EcoScanAPI, FarmStateResult, PlantedTree } from "@/services/api";
import { AuthStorage } from "@/services/authStorage";

// ─── Grid config ──────────────────────────────────────────────────────────────
const { width: SCREEN_W } = Dimensions.get("window");
const PADDING = 20;
const GRID_COLS = 4;
const GRID_ROWS = 4;

// Tile half-widths in the isometric projection
// tw = full tile width, th = full tile height (tw * 0.5 = classic iso ratio)
const TW = Math.floor(((SCREEN_W - PADDING * 2) / (GRID_COLS + GRID_ROWS)) * 2); // ~60
const TH = Math.floor(TW * 0.5); // ~30
const WALL_H = Math.floor(TH * 0.8); // wall depth

// Tree SVG size — square, sits centred on each tile's top face
const TREE_W = TW - 4;
const TREE_H = Math.floor(TREE_W * 1.5);

// Canvas: centre the diamond grid horizontally
const ISO_CANVAS_W = SCREEN_W - PADDING * 2;
// Centre anchor so col=0,row=0 lands at top-centre of the diamond
const ORIGIN_X = ISO_CANVAS_W / 2;
const ORIGIN_Y = TREE_H + 4; // leave room for trees above first row

// Total canvas height
const ISO_CANVAS_H = ORIGIN_Y + (GRID_COLS + GRID_ROWS) * (TH / 2) + WALL_H + 8;

// Project col,row → pixel centre of the top face of that tile
function iso(col: number, row: number) {
  return {
    cx: ORIGIN_X + (col - row) * (TW / 2),
    cy: ORIGIN_Y + (col + row) * (TH / 2),
  };
}

// ─── One iso tile as a single SVG ────────────────────────────────────────────
// All geometry in one SVG so nothing misaligns.
// viewBox origin = top-left of bounding box around the full tile + tree.
//
// Top face: diamond with corners at
//   top    (cx, cy - TH/2)
//   right  (cx + TW/2, cy)
//   bottom (cx, cy + TH/2)
//   left   (cx - TW/2, cy)
//
// Left wall: parallelogram below left half of top face
// Right wall: parallelogram below right half of top face

const TILE_TOP = "#1e3d2c";
const TILE_LEFT = "#142d1f";
const TILE_RIGHT = "#0e2016";
const TILE_EMPTY_TOP = "#0f1f16";
const TILE_EMPTY_LEFT = "#0a1610";
const TILE_EMPTY_RIGHT = "#07100c";
const TILE_NEXT_TOP = "#1e3028";
const BORDER = "#2d5438";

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
      {/* shadow */}
      <Ellipse cx="30" cy="84" rx="13" ry="4" fill="rgba(0,0,0,0.3)" />
      {/* trunk */}
      <Rect x="26" y="54" width="8" height="30" rx="3" fill="#5c3d1e" />
      <Rect
        x="28"
        y="54"
        width="3"
        height="28"
        rx="1.5"
        fill="rgba(255,255,255,0.09)"
      />
      {/* crown */}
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
      <Rect
        x="27"
        y="52"
        width="4"
        height="31"
        rx="2"
        fill="rgba(255,255,255,0.09)"
      />
      {/* bottom tier */}
      <Ellipse cx="30" cy="56" rx="24" ry="10" fill={d} />
      {/* mid tier */}
      <Ellipse cx="30" cy="44" rx="20" ry="14" fill={c} />
      <Ellipse cx="30" cy="44" rx="20" ry="14" fill="url(#y1)" />
      {/* top */}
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
      <Rect
        x="26"
        y="54"
        width="5"
        height="29"
        rx="2"
        fill="rgba(255,255,255,0.07)"
      />
      {/* 3 pine layers */}
      <Polygon points="30,58 4,76 56,76" fill={d} />
      <Polygon points="30,44 8,64 52,64" fill={m} />
      <Polygon points="30,28 12,50 48,50" fill={c} />
      <Polygon points="30,28 12,50 48,50" fill="url(#m1)" />
      {/* peak */}
      <Ellipse cx="30" cy="27" rx="9" ry="8" fill={c} />
      <Ellipse cx="26" cy="22" rx="4" ry="3.5" fill="rgba(255,255,255,0.22)" />
    </Svg>
  );
}

// ─── The full tile: one big SVG with top face + walls + tree ─────────────────
type CellData = { tree: PlantedTree | null; isEmpty: boolean; isNext: boolean };

function IsoTileSvg({
  cell,
  cx,
  cy,
  onPress,
}: {
  cell: CellData;
  cx: number;
  cy: number;
  onPress: () => void;
}) {
  // All coordinates relative to the SVG canvas origin (0,0 = top-left)
  // We draw the tile top face centred at (cx, cy) within the big canvas SVG.
  // Top-face diamond corners:
  const top = { x: cx, y: cy - TH / 2 };
  const right = { x: cx + TW / 2, y: cy };
  const bot = { x: cx, y: cy + TH / 2 };
  const left = { x: cx - TW / 2, y: cy };

  // Wall bottom corners (drop straight down by WALL_H)
  const botL = { x: left.x, y: left.y + WALL_H };
  const botB = { x: bot.x, y: bot.y + WALL_H };
  const botR = { x: right.x, y: right.y + WALL_H };

  const topCol = cell.isEmpty
    ? TILE_EMPTY_TOP
    : cell.isNext
      ? TILE_NEXT_TOP
      : TILE_TOP;
  const leftCol = cell.isEmpty ? TILE_EMPTY_LEFT : TILE_LEFT;
  const rightCol = cell.isEmpty ? TILE_EMPTY_RIGHT : TILE_RIGHT;

  return (
    <G onPress={onPress}>
      {/* Left wall */}
      <Polygon
        points={`${left.x},${left.y} ${bot.x},${bot.y} ${botB.x},${botB.y} ${botL.x},${botL.y}`}
        fill={leftCol}
        stroke={BORDER}
        strokeWidth="0.6"
      />
      {/* Right wall */}
      <Polygon
        points={`${bot.x},${bot.y} ${right.x},${right.y} ${botR.x},${botR.y} ${botB.x},${botB.y}`}
        fill={rightCol}
        stroke={BORDER}
        strokeWidth="0.6"
      />
      {/* Top face — drawn last so it's on top */}
      <Polygon
        points={`${top.x},${top.y} ${right.x},${right.y} ${bot.x},${bot.y} ${left.x},${left.y}`}
        fill={topCol}
        stroke={BORDER}
        strokeWidth="0.8"
      />
      {/* Next slot marker */}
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
          {/* plus icon — small, relative to tile size */}
          <Rect
            x={cx - 1}
            y={cy - TH * 0.14}
            width={2}
            height={TH * 0.28}
            rx={1}
            fill={colors.gold}
            opacity={0.45}
          />
          <Rect
            x={cx - TH * 0.14}
            y={cy - 1}
            width={TH * 0.28}
            height={2}
            rx={1}
            fill={colors.gold}
            opacity={0.45}
          />
        </>
      )}
    </G>
  );
}

// ─── Badges / Upgrades (unchanged) ───────────────────────────────────────────
function getBadges(f: FarmStateResult | null) {
  const coins = f?.eco_coins ?? 0,
    trees = f?.trees_planted ?? 0,
    streak = f?.streak ?? 0,
    challenges = f?.challenges_joined ?? 0,
    scanned = f?.total_carbon_scanned ?? 0;
  return [
    {
      id: "first_scan",
      name: "First Scan",
      icon: "camera" as const,
      color: colors.gold,
      bgColor: "rgba(232,196,106,0.12)",
      requirement: "Scan 1 product",
      unlocked: scanned > 0,
    },
    {
      id: "sapling",
      name: "Sapling Starter",
      icon: "leaf-outline" as const,
      color: colors.sageLight,
      bgColor: "rgba(168,194,160,0.12)",
      requirement: "Plant 1 tree",
      unlocked: trees >= 1,
    },
    {
      id: "streak7",
      name: "Green Streak",
      icon: "flame" as const,
      color: colors.flame,
      bgColor: "rgba(232,137,63,0.12)",
      requirement: "7-day streak",
      unlocked: streak >= 7,
    },
    {
      id: "coins100",
      name: "Coin Collector",
      icon: "star" as const,
      color: colors.gold,
      bgColor: "rgba(232,196,106,0.12)",
      requirement: "Earn 100 coins",
      unlocked: coins >= 100,
    },
    {
      id: "forest5",
      name: "Forest Builder",
      icon: "partly-sunny" as const,
      color: colors.tierA,
      bgColor: "rgba(127,176,105,0.12)",
      requirement: "Plant 5 trees",
      unlocked: trees >= 5,
    },
    {
      id: "squad3",
      name: "Squad Leader",
      icon: "people" as const,
      color: colors.sage,
      bgColor: "rgba(143,168,136,0.12)",
      requirement: "Join 3 challenges",
      unlocked: challenges >= 3,
    },
    {
      id: "streak30",
      name: "Eco Veteran",
      icon: "ribbon" as const,
      color: "#c9a44f",
      bgColor: "rgba(201,164,79,0.12)",
      requirement: "30-day streak",
      unlocked: streak >= 30,
    },
    {
      id: "forest10",
      name: "Carbon Crusher",
      icon: "earth" as const,
      color: colors.tierA,
      bgColor: "rgba(127,176,105,0.12)",
      requirement: "Plant 10 trees",
      unlocked: trees >= 10,
    },
  ];
}

const UPGRADES = [
  {
    id: "fertiliser",
    name: "Eco Fertiliser",
    description: "Boosts growth speed of all saplings by 20%.",
    icon: "flask-outline" as const,
    coinCost: 50,
    benefit: "+20% growth speed",
  },
  {
    id: "solar",
    name: "Solar Panel",
    description: "Generates 5 bonus Eco Coins per scan.",
    icon: "sunny-outline" as const,
    coinCost: 120,
    benefit: "+5 coins per scan",
  },
  {
    id: "rain",
    name: "Rain Collector",
    description: "Extends your streak grace period by 1 day.",
    icon: "rainy-outline" as const,
    coinCost: 80,
    benefit: "+1 day streak grace",
  },
  {
    id: "rare_seed",
    name: "Rare Seed Pack",
    description: "Unlocks rare tree species for your farm.",
    icon: "sparkles" as const,
    coinCost: 200,
    benefit: "Rare tree species",
  },
];

type FarmScreenProps = { viewUserId?: number; viewUserName?: string };

export default function FarmScreen({
  viewUserId,
  viewUserName,
}: FarmScreenProps) {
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
  const [upgradeModal, setUpgradeModal] = useState<(typeof UPGRADES)[0] | null>(
    null,
  );
  const [farmPage, setFarmPage] = useState(0);
  const isReadOnly = !!viewUserId;

  const fetchFarm = async () => {
    try {
      const u = await AuthStorage.getUser();
      setFarmState(await EcoScanAPI.getFarmState(viewUserId || u?.id || 1));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchFarm, 0);
    const unsub = navigation.addListener("focus", fetchFarm);
    return () => {
      clearTimeout(t);
      unsub();
    };
  }, [navigation, viewUserId]);

  const handleTreePress = useCallback((tree: PlantedTree) => {
    setSelectedTree(tree);
    setModalVisible(true);
  }, []);

  if (!fontsLoaded || loading)
    return (
      <View style={s.loadingContainer}>
        <ActivityIndicator color={colors.gold} size="large" />
      </View>
    );

  const saplings = farmState?.saplings || 0;
  const treesPlantedCount = farmState?.trees_planted || 0;
  const currentTier = farmState?.tier || "Carbon Heavy";
  const ecoCoins = farmState?.eco_coins || 0;
  const saplingsNeeded = 5 - (saplings % 5 || 5);
  const coinsNeeded = saplingsNeeded * 10;
  const treeList = farmState?.trees || [];
  const badges = getBadges(farmState);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const TOTAL = GRID_COLS * GRID_ROWS;
  const totalPages = Math.max(1, Math.ceil((treeList.length + 1) / TOTAL));
  const pageStart = farmPage * TOTAL;
  const pageTrees = treeList.slice(pageStart, pageStart + TOTAL);
  const cells: CellData[] = Array.from({ length: TOTAL }, (_, i) => ({
    tree: pageTrees[i] ?? null,
    isNext:
      farmPage === totalPages - 1 &&
      i === pageTrees.length &&
      pageStart + i === treeList.length,
    isEmpty:
      !pageTrees[i] &&
      !(
        farmPage === totalPages - 1 &&
        i === pageTrees.length &&
        pageStart + i === treeList.length
      ),
  }));

  // Pre-compute tile centres and sort back-to-front (painter's algorithm)
  const tilesWithPos = cells
    .map((cell, idx) => {
      const col = idx % GRID_COLS;
      const row = Math.floor(idx / GRID_COLS);
      const { cx, cy } = iso(col, row);
      return { cell, col, row, cx, cy, idx };
    })
    .sort((a, b) => a.col + a.row - (b.col + b.row)); // paint back tiles first

  return (
    <SafeAreaView style={s.root} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={s.headerTitle} numberOfLines={1}>
            {isReadOnly ? `${viewUserName}'s Farm` : "Virtual Farm"}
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

        {!isReadOnly && (
          <PageHeader
            eyebrow="Your impact"
            title="Virtual farm"
            subtitle="Every tree here was planted in your name. Tap any tree to see its real-world record."
          />
        )}

        {/* Stats */}
        <View style={s.summaryRow}>
          {[
            {
              icon: "partly-sunny" as const,
              color: colors.tierA,
              value: treesPlantedCount,
              label: "Trees",
            },
            {
              icon: "leaf-outline" as const,
              color: colors.gold,
              value: saplings,
              label: "Saplings",
            },
            {
              icon: "flame" as const,
              color: colors.flame,
              value: farmState?.streak || 0,
              label: "Streak",
            },
            {
              icon: "ribbon" as const,
              color: colors.sage,
              value: unlockedCount,
              label: "Badges",
            },
          ].map((st, i, arr) => (
            <View key={st.label} style={s.summaryItem}>
              <Ionicons
                name={st.icon}
                size={15}
                color={st.color}
                style={{ marginBottom: 3 }}
              />
              <Text style={[s.summaryValue, { color: st.color }]}>
                {st.value}
              </Text>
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
        </View>

        {/* Tabs */}
        <View style={s.tabRow}>
          {(isReadOnly
            ? (["farm", "badges"] as const)
            : (["farm", "badges", "upgrades"] as const)
          ).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[s.tabBtn, activeTab === tab && s.tabBtnActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Ionicons
                name={
                  tab === "farm" ? "leaf" : tab === "badges" ? "medal" : "flash"
                }
                size={13}
                color={
                  activeTab === tab ? colors.bgPrimary : colors.textSecondary
                }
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
            {/*
              ONE big SVG canvas for all tiles (so polygon geometry is in the same
              coordinate space and painter's algorithm works correctly).
              Trees are rendered as absolute-positioned Views on top.
            */}
            <View style={[s.isoCanvas, { height: ISO_CANVAS_H }]}>
              {/* Tile floor — single SVG */}
              <Svg
                width={ISO_CANVAS_W}
                height={ISO_CANVAS_H}
                style={StyleSheet.absoluteFill}
              >
                {tilesWithPos.map(({ cell, cx, cy, idx }) => (
                  <IsoTileSvg
                    key={idx}
                    cell={cell}
                    cx={cx}
                    cy={cy}
                    onPress={() => cell.tree && handleTreePress(cell.tree)}
                  />
                ))}
              </Svg>

              {/* Trees — absolute Views centred over each tile's top face */}
              {tilesWithPos.map(({ cell, cx, cy, idx }) => {
                if (!cell.tree) return null;
                const stage = cell.tree.growth_stage || "sapling";
                // Centre of tile top face is (cx, cy).
                // Tree bottom should sit at (cy), so top = cy - TREE_H.
                // Horizontally centred at cx.
                return (
                  <TouchableOpacity
                    key={`tree-${idx}`}
                    style={[
                      s.treeAbsolute,
                      {
                        left: cx - TREE_W / 2,
                        top: cy - TREE_H,
                        width: TREE_W,
                        height: TREE_H,
                      },
                    ]}
                    onPress={() => handleTreePress(cell.tree!)}
                    activeOpacity={0.75}
                  >
                    {stage === "mature" ? (
                      <MatureSvg w={TREE_W} h={TREE_H} />
                    ) : stage === "young" ? (
                      <YoungSvg w={TREE_W} h={TREE_H} />
                    ) : (
                      <SaplingTree w={TREE_W} h={TREE_H} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Legend */}
            <View style={s.legend}>
              {[
                { color: "#d4a843", label: "Sapling" },
                { color: "#7dc95e", label: "Young" },
                { color: "#5db848", label: "Mature" },
              ].map((l) => (
                <View key={l.label} style={s.legendItem}>
                  <View style={[s.legendDot, { backgroundColor: l.color }]} />
                  <Text style={[s.legendLabel, { color: l.color }]}>
                    {l.label}
                  </Text>
                </View>
              ))}
            </View>

            {/* Pagination arrows */}
            {totalPages > 1 && (
              <View style={s.pagination}>
                <TouchableOpacity
                  style={[s.pageArrow, farmPage === 0 && s.pageArrowOff]}
                  onPress={() => setFarmPage((p) => Math.max(0, p - 1))}
                  disabled={farmPage === 0}
                >
                  <Ionicons
                    name="chevron-back"
                    size={16}
                    color={
                      farmPage === 0 ? colors.textMuted : colors.textPrimary
                    }
                  />
                </TouchableOpacity>
                <View style={s.pageDots}>
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <TouchableOpacity key={i} onPress={() => setFarmPage(i)}>
                      <View
                        style={[s.pageDot, i === farmPage && s.pageDotActive]}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity
                  style={[
                    s.pageArrow,
                    farmPage === totalPages - 1 && s.pageArrowOff,
                  ]}
                  onPress={() =>
                    setFarmPage((p) => Math.min(totalPages - 1, p + 1))
                  }
                  disabled={farmPage === totalPages - 1}
                >
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={
                      farmPage === totalPages - 1
                        ? colors.textMuted
                        : colors.textPrimary
                    }
                  />
                </TouchableOpacity>
              </View>
            )}
            {totalPages > 1 && (
              <Text style={s.pageLabel}>
                Farm {farmPage + 1} of {totalPages}
              </Text>
            )}

            {!isReadOnly && (
              <View style={s.nextTreeCard}>
                <Ionicons
                  name="time-outline"
                  size={17}
                  color={colors.textMuted}
                />
                <View style={{ marginLeft: 10, flex: 1 }}>
                  <Text style={s.nextTreeTitle}>Next tree</Text>
                  <Text style={s.nextTreeSub}>
                    {coinsNeeded} Eco Coins needed
                  </Text>
                </View>
                <View style={s.progressSmall}>
                  <View
                    style={[
                      s.progressSmallFill,
                      { width: `${((5 - saplingsNeeded) / 5) * 100}%` },
                    ]}
                  />
                </View>
              </View>
            )}
          </View>
        )}

        {/* ── BADGES TAB ── */}
        {activeTab === "badges" && (
          <View style={s.badgesSection}>
            <View style={s.badgesHeader}>
              <Text style={s.badgesCount}>
                {unlockedCount} / {badges.length} earned
              </Text>
              <View style={s.badgesBar}>
                <View
                  style={[
                    s.badgesBarFill,
                    { width: `${(unlockedCount / badges.length) * 100}%` },
                  ]}
                />
              </View>
            </View>
            <View style={s.badgesGrid}>
              {badges.map((b) => (
                <View
                  key={b.id}
                  style={[s.badgeCard, !b.unlocked && s.badgeCardLocked]}
                >
                  <View
                    style={[
                      s.badgeIconWrap,
                      {
                        backgroundColor: b.unlocked
                          ? b.bgColor
                          : "rgba(255,255,255,0.02)",
                      },
                    ]}
                  >
                    <Ionicons
                      name={b.icon}
                      size={22}
                      color={b.unlocked ? b.color : colors.textMuted}
                    />
                    {!b.unlocked && (
                      <View style={s.lockOverlay}>
                        <Ionicons
                          name="lock-closed"
                          size={9}
                          color={colors.textMuted}
                        />
                      </View>
                    )}
                  </View>
                  <Text
                    style={[
                      s.badgeName,
                      !b.unlocked && { color: colors.textMuted },
                    ]}
                  >
                    {b.name}
                  </Text>
                  <Text style={s.badgeReq}>{b.requirement}</Text>
                  {b.unlocked && (
                    <View style={s.earnedPill}>
                      <Ionicons
                        name="checkmark-circle"
                        size={10}
                        color={colors.tierA}
                      />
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
              <Text style={s.upgradesCoinsText}>
                {ecoCoins} Eco Coins available
              </Text>
            </View>
            {UPGRADES.map((u) => {
              const ok = ecoCoins >= u.coinCost;
              return (
                <View key={u.id} style={s.upgradeCard}>
                  <View style={s.upgradeIconWrap}>
                    <Ionicons name={u.icon} size={20} color={colors.gold} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.upgradeName}>{u.name}</Text>
                    <Text style={s.upgradeDesc}>{u.description}</Text>
                    <View style={s.upgradeBenefitRow}>
                      <Ionicons name="flash" size={10} color={colors.tierA} />
                      <Text style={s.upgradeBenefit}>{u.benefit}</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={[s.upgradeBtn, !ok && s.upgradeBtnOff]}
                    onPress={() => ok && setUpgradeModal(u)}
                    disabled={!ok}
                  >
                    <Ionicons
                      name="star"
                      size={10}
                      color={ok ? colors.bgPrimary : colors.textMuted}
                    />
                    <Text
                      style={[
                        s.upgradeBtnText,
                        !ok && { color: colors.textMuted },
                      ]}
                    >
                      {u.coinCost}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Tree detail modal */}
      {selectedTree && (
        <Modal
          animationType="slide"
          transparent
          visible={modalVisible}
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={s.overlay}>
            <View style={s.modalBox}>
              <View style={s.modalHeader}>
                <Text style={s.modalTitle}>{selectedTree.tree_type}</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close" size={22} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>
              <View style={s.stageBadgeRow}>
                <Text
                  style={[
                    s.stageBadge,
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
                <Text style={s.plantedAt}>
                  Planted: {selectedTree.planted_at}
                </Text>
              </View>
              <View style={s.growthBox}>
                <View style={s.growthRow}>
                  <Text style={s.growthLabel}>Growth</Text>
                  <Text style={s.growthLabel}>
                    {selectedTree.growth_coins} / 120 coins
                  </Text>
                </View>
                <View style={s.barTrack}>
                  <View
                    style={[
                      s.barFill,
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
              <View style={s.coordCard}>
                <View style={s.infoRow}>
                  <Ionicons
                    name="location-outline"
                    size={15}
                    color={colors.gold}
                  />
                  <Text style={s.infoText}>
                    GPS:{" "}
                    <Text style={s.bold}>
                      {selectedTree.coordinate_lat},{" "}
                      {selectedTree.coordinate_lng}
                    </Text>
                  </Text>
                </View>
                <View style={s.infoRow}>
                  <Ionicons
                    name="ribbon-outline"
                    size={15}
                    color={colors.gold}
                  />
                  <Text style={s.infoText}>
                    Charity:{" "}
                    <Text style={s.bold}>{selectedTree.charity_partner}</Text>
                  </Text>
                </View>
                <View style={s.infoRow}>
                  <Ionicons
                    name="document-text-outline"
                    size={15}
                    color={colors.gold}
                  />
                  <Text style={s.infoText}>
                    ID:{" "}
                    <Text style={s.bold}>{selectedTree.certificate_id}</Text>
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={s.mapBtn}
                onPress={() =>
                  Linking.openURL(
                    `https://www.google.com/maps/search/?api=1&query=${selectedTree.coordinate_lat},${selectedTree.coordinate_lng}`,
                  )
                }
              >
                <Ionicons name="map" size={15} color={colors.bgPrimary} />
                <Text style={s.mapBtnText}>View on Google Maps</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Upgrade confirm modal */}
      {upgradeModal && (
        <Modal
          animationType="fade"
          transparent
          visible={!!upgradeModal}
          onRequestClose={() => setUpgradeModal(null)}
        >
          <View style={s.overlay}>
            <View style={s.modalBox}>
              <View style={s.modalHeader}>
                <Text style={s.modalTitle}>{upgradeModal.name}</Text>
                <TouchableOpacity onPress={() => setUpgradeModal(null)}>
                  <Ionicons name="close" size={22} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>
              <Text style={s.upgradeConfirmDesc}>
                {upgradeModal.description}
              </Text>
              <View style={s.upgradeCostRow}>
                <Ionicons name="star" size={15} color={colors.gold} />
                <Text style={s.upgradeCostText}>
                  {upgradeModal.coinCost} Eco Coins
                </Text>
              </View>
              <TouchableOpacity
                style={s.mapBtn}
                onPress={() => setUpgradeModal(null)}
              >
                <Ionicons name="flash" size={15} color={colors.bgPrimary} />
                <Text style={s.mapBtnText}>Confirm Purchase</Text>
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
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgPrimary },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.bgPrimary,
  },
  scrollContent: { paddingBottom: 60 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginTop: 10,
    marginBottom: 4,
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
  summaryDivider: {
    position: "absolute",
    right: 0,
    top: 6,
    height: 28,
    width: 1,
    backgroundColor: colors.border,
  },
  summaryValue: { fontSize: 16, fontWeight: "700" },
  summaryLabel: {
    fontSize: 9,
    color: colors.textSecondary,
    marginTop: 2,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },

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
  tierText: { color: colors.textSecondary, fontSize: 12 },
  tierBold: { color: colors.gold, fontWeight: "700" },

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
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 8,
    borderRadius: 12,
  },
  tabBtnActive: { backgroundColor: colors.sage },
  tabLabel: { fontSize: 11, fontWeight: "600", color: colors.textSecondary },
  tabLabelActive: { color: colors.bgPrimary },

  isoSection: { paddingHorizontal: PADDING, marginTop: 16 },
  isoCanvas: { position: "relative", width: ISO_CANVAS_W },
  treeAbsolute: { position: "absolute" },

  legend: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 18,
    marginTop: 14,
    marginBottom: 10,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontSize: 11, fontWeight: "600" },

  nextTreeCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginTop: 4,
  },
  nextTreeTitle: { fontSize: 12, fontWeight: "700", color: colors.textPrimary },
  nextTreeSub: { fontSize: 10, color: colors.textMuted, marginTop: 1 },
  progressSmall: {
    flex: 1,
    height: 5,
    backgroundColor: colors.border,
    borderRadius: 3,
    marginLeft: 12,
    overflow: "hidden",
  },
  progressSmallFill: {
    height: "100%",
    backgroundColor: colors.gold,
    borderRadius: 3,
  },

  badgesSection: { paddingHorizontal: 20, marginTop: 18 },
  badgesHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  badgesCount: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
    minWidth: 86,
  },
  badgesBar: {
    flex: 1,
    height: 5,
    backgroundColor: colors.border,
    borderRadius: 3,
    overflow: "hidden",
  },
  badgesBarFill: {
    height: "100%",
    backgroundColor: colors.tierA,
    borderRadius: 3,
  },
  badgesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  badgeCard: {
    width: "47%",
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  badgeCardLocked: { opacity: 0.5 },
  badgeIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
    position: "relative",
  },
  lockOverlay: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: colors.bgCardElevated,
    borderRadius: 8,
    padding: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeName: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.textPrimary,
    textAlign: "center",
    marginBottom: 2,
  },
  badgeReq: { fontSize: 9, color: colors.textMuted, textAlign: "center" },
  earnedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 5,
    backgroundColor: "rgba(127,176,105,0.12)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  earnedText: { fontSize: 9, color: colors.tierA, fontWeight: "600" },

  upgradesSection: { paddingHorizontal: 20, marginTop: 18 },
  upgradesCoinsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 14,
  },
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
  upgradeIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "rgba(232,196,106,0.10)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(232,196,106,0.2)",
  },
  upgradeName: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 2,
  },
  upgradeDesc: {
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 15,
    marginBottom: 4,
  },
  upgradeBenefitRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  upgradeBenefit: { fontSize: 10, color: colors.tierA, fontWeight: "600" },
  upgradeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.gold,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  upgradeBtnOff: {
    backgroundColor: colors.bgCardElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  upgradeBtnText: { fontSize: 12, fontWeight: "700", color: colors.bgPrimary },
  upgradeConfirmDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 16,
    lineHeight: 19,
  },
  upgradeCostRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(232,196,106,0.08)",
    padding: 14,
    borderRadius: 12,
    marginBottom: 18,
  },
  upgradeCostText: { fontSize: 15, fontWeight: "700", color: colors.gold },

  overlay: {
    flex: 1,
    backgroundColor: "rgba(13,31,23,0.88)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalBox: {
    backgroundColor: colors.bgCard,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 22,
    width: "100%",
    maxWidth: 340,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  modalTitle: {
    fontFamily: "PlayfairDisplay_700Bold",
    fontSize: 17,
    color: colors.textPrimary,
  },
  stageBadgeRow: {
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
    borderRadius: 7,
    overflow: "hidden",
  },
  plantedAt: { fontSize: 10, color: colors.textMuted },
  growthBox: {
    backgroundColor: "rgba(255,255,255,0.02)",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  growthRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 7,
  },
  growthLabel: { fontSize: 10, fontWeight: "600", color: colors.textSecondary },
  barTrack: {
    height: 5,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 3,
    overflow: "hidden",
  },
  barFill: { height: "100%", borderRadius: 3 },
  coordCard: {
    backgroundColor: colors.bgCardElevated,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
    gap: 10,
  },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  infoText: { fontSize: 11, color: colors.textSecondary, flex: 1 },
  bold: { fontWeight: "700", color: colors.textPrimary },
  mapBtn: {
    backgroundColor: colors.gold,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
  },
  mapBtnText: { color: colors.bgPrimary, fontSize: 13, fontWeight: "700" },

  pagination: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    marginTop: 14,
  },
  pageArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.bgCardElevated,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  pageArrowOff: { opacity: 0.3 },
  pageDots: { flexDirection: "row", alignItems: "center", gap: 6 },
  pageDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border,
  },
  pageDotActive: { width: 18, backgroundColor: colors.gold },
  pageLabel: {
    textAlign: "center",
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 6,
    marginBottom: 4,
  },
});
