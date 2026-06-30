import { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  Animated,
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
import { EcoScanAPI, FarmStateResult } from "@/services/api";
import { AuthStorage } from "@/services/authStorage";

// ─── Mini iso farm preview (same geometry as farm-screen) ─────────────────────
import Svg, {
  Polygon,
  Ellipse,
  Rect,
  Defs,
  RadialGradient,
  Stop,
  G,
} from "react-native-svg";
import { Dimensions } from "react-native";

const { width: SCREEN_W } = Dimensions.get("window");
const CARD_PAD = 14;
const PREVIEW_W = SCREEN_W - 40 - CARD_PAD * 2;
const MINI_COLS = 4;
const MINI_ROWS = 4;
const MINI_TW = Math.floor((PREVIEW_W / (MINI_COLS + MINI_ROWS)) * 2);
const MINI_TH = Math.floor(MINI_TW * 0.5);
const MINI_WALL_H = Math.floor(MINI_TH * 0.7);
const MINI_TREE_W = MINI_TW - 6;
const MINI_TREE_H = Math.floor(MINI_TREE_W * 1.4);
const MINI_OX = PREVIEW_W / 2;
const MINI_OY = MINI_TREE_H + 4;
const MINI_CANVAS_H =
  MINI_OY + (MINI_COLS + MINI_ROWS) * (MINI_TH / 2) + MINI_WALL_H + 8;

const TILE_TOP = "#1e3d2c";
const TILE_LEFT = "#142d1f";
const TILE_RIGHT = "#0e2016";
const TILE_EMPTY = "#0f1f16";
const BORDER = "#2d5438";

function miniIso(col: number, row: number) {
  return {
    cx: MINI_OX + (col - row) * (MINI_TW / 2),
    cy: MINI_OY + (col + row) * (MINI_TH / 2),
  };
}

function MiniSaplingTree({ w, h }: { w: number; h: number }) {
  const c = "#d4a843";
  return (
    <Svg width={w} height={h} viewBox="0 0 60 90">
      <Defs>
        <RadialGradient id="ps1" cx="38%" cy="35%" r="55%">
          <Stop offset="0%" stopColor="#fff" stopOpacity={0.22} />
          <Stop offset="100%" stopColor={c} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx="30" cy="84" rx="13" ry="4" fill="rgba(0,0,0,0.3)" />
      <Rect x="26" y="54" width="8" height="30" rx="3" fill="#5c3d1e" />
      <Ellipse cx="30" cy="44" rx="18" ry="16" fill={c} />
      <Ellipse cx="30" cy="44" rx="18" ry="16" fill="url(#ps1)" />
    </Svg>
  );
}

function MiniYoungTree({ w, h }: { w: number; h: number }) {
  const c = "#7dc95e",
    d = "#4e9a35";
  return (
    <Svg width={w} height={h} viewBox="0 0 60 90">
      <Defs>
        <RadialGradient id="py1" cx="36%" cy="28%" r="54%">
          <Stop offset="0%" stopColor="#fff" stopOpacity={0.2} />
          <Stop offset="100%" stopColor={c} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx="30" cy="85" rx="14" ry="4" fill="rgba(0,0,0,0.3)" />
      <Rect x="25" y="52" width="10" height="33" rx="4" fill="#5c3d1e" />
      <Ellipse cx="30" cy="56" rx="24" ry="10" fill={d} />
      <Ellipse cx="30" cy="44" rx="20" ry="14" fill={c} />
      <Ellipse cx="30" cy="44" rx="20" ry="14" fill="url(#py1)" />
      <Ellipse cx="30" cy="28" rx="13" ry="12" fill={c} />
    </Svg>
  );
}

function MiniMatureTree({ w, h }: { w: number; h: number }) {
  const c = "#5db848",
    d = "#3a7a28",
    m = "#4da038";
  return (
    <Svg width={w} height={h} viewBox="0 0 60 90">
      <Defs>
        <RadialGradient id="pm1" cx="33%" cy="20%" r="50%">
          <Stop offset="0%" stopColor="#fff" stopOpacity={0.18} />
          <Stop offset="100%" stopColor={c} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx="30" cy="85" rx="16" ry="4.5" fill="rgba(0,0,0,0.32)" />
      <Rect x="23" y="54" width="14" height="31" rx="5" fill="#4a3010" />
      <Polygon points="30,58 4,76 56,76" fill={d} />
      <Polygon points="30,44 8,64 52,64" fill={m} />
      <Polygon points="30,28 12,50 48,50" fill={c} />
      <Polygon points="30,28 12,50 48,50" fill="url(#pm1)" />
      <Ellipse cx="30" cy="27" rx="9" ry="8" fill={c} />
    </Svg>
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
    {
      id: "first_scan",
      name: "First Scan",
      icon: "camera" as const,
      color: colors.gold,
      bgColor: "rgba(232,196,106,0.15)",
      unlocked: scanned > 0,
    },
    {
      id: "sapling",
      name: "Sapling Starter",
      icon: "leaf-outline" as const,
      color: colors.sageLight,
      bgColor: "rgba(168,194,160,0.15)",
      unlocked: trees >= 1,
    },
    {
      id: "streak7",
      name: "Green Streak",
      icon: "flame" as const,
      color: colors.flame,
      bgColor: "rgba(232,137,63,0.15)",
      unlocked: streak >= 7,
    },
    {
      id: "coins100",
      name: "Coin Collector",
      icon: "star" as const,
      color: colors.gold,
      bgColor: "rgba(232,196,106,0.15)",
      unlocked: coins >= 100,
    },
    {
      id: "forest5",
      name: "Forest Builder",
      icon: "partly-sunny" as const,
      color: colors.tierA,
      bgColor: "rgba(127,176,105,0.15)",
      unlocked: trees >= 5,
    },
    {
      id: "squad3",
      name: "Squad Leader",
      icon: "people" as const,
      color: colors.sage,
      bgColor: "rgba(143,168,136,0.15)",
      unlocked: challenges >= 3,
    },
    {
      id: "streak30",
      name: "Eco Veteran",
      icon: "ribbon" as const,
      color: "#c9a44f",
      bgColor: "rgba(201,164,79,0.15)",
      unlocked: streak >= 30,
    },
    {
      id: "forest10",
      name: "Carbon Crusher",
      icon: "earth" as const,
      color: colors.tierA,
      bgColor: "rgba(127,176,105,0.15)",
      unlocked: trees >= 10,
    },
  ];
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function ProfileScreen() {
  const router = useRouter();
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_700Bold,
    PlayfairDisplay_400Regular,
  });
  const [farmState, setFarmState] = useState<FarmStateResult | null>(null);
  const [user, setUser] = useState<{
    id: number;
    name: string;
    email: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [farmPage, setFarmPage] = useState(0); // which 4×4 page
  const [friendsCount, setFriendsCount] = useState(0);

  useEffect(() => {
    (async () => {
      const u = await AuthStorage.getUser();
      setUser(u);
      if (u?.id) {
        try {
          setFarmState(await EcoScanAPI.getFarmState(u.id));
        } catch (_) {}
        try {
          const fr = await EcoScanAPI.getFriends(u.id);
          setFriendsCount(fr.count || 0);
        } catch (_) {}
      }
      setLoading(false);
    })();
  }, []);

  const handleLogout = async () => {
    const doLogout = async () => {
      await AuthStorage.removeToken();
      router.replace("/login" as any);
    };
    if (Platform.OS === "web") {
      if (window.confirm("Log out of EcoScan?")) await doLogout();
    } else {
      Alert.alert("Logout", "Are you sure you want to log out?", [
        { text: "Cancel", style: "cancel" },
        { text: "Logout", style: "destructive", onPress: doLogout },
      ]);
    }
  };

  // ─── Fire ring rotation animation ───────────────────────────────────────────
  const rotate1 = useRef(new Animated.Value(0)).current;
  const rotate2 = useRef(new Animated.Value(0)).current;
  const rotate3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const s = farmState?.streak ?? 0;
    if (s <= 0) return;
    const spin1 = Animated.loop(Animated.timing(rotate1, { toValue: 1, duration: 4000, useNativeDriver: true }));
    const spin2 = Animated.loop(Animated.timing(rotate2, { toValue: 1, duration: 3000, useNativeDriver: true }));
    const spin3 = Animated.loop(Animated.timing(rotate3, { toValue: 1, duration: 5000, useNativeDriver: true }));
    spin1.start();
    spin2.start();
    spin3.start();
    return () => { spin1.stop(); spin2.stop(); spin3.stop(); };
  }, [farmState?.streak]);

  const rot1 = rotate1.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  const rot2 = rotate2.interpolate({ inputRange: [0, 1], outputRange: ["360deg", "0deg"] });
  const rot3 = rotate3.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });

  if (!fontsLoaded || loading)
    return (
      <View style={s.loadingContainer}>
        <ActivityIndicator color={colors.gold} size="large" />
      </View>
    );

  const treeList = farmState?.trees || [];
  const ecoCoins = farmState?.eco_coins || 0;
  const streak = farmState?.streak || 0;
  const tier = farmState?.tier || "Carbon Heavy";

  const hasStreak = (farmState?.streak ?? 0) > 0;

  const badges = getBadges(farmState);
  const earned = badges.filter((b) => b.unlocked);
  const latest3 = earned.slice(-3).reverse();
  const username = user?.email?.split("@")[0] ?? "user";

  // Farm pagination
  const PAGE_SIZE = MINI_COLS * MINI_ROWS; // 16
  const totalPages = Math.max(1, Math.ceil((treeList.length + 1) / PAGE_SIZE));
  const pageStart = farmPage * PAGE_SIZE;
  const pageTrees = treeList.slice(pageStart, pageStart + PAGE_SIZE);
  const cells = Array.from({ length: PAGE_SIZE }, (_, i) => ({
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

  // Sort back-to-front for painter's algorithm
  const tilesWithPos = cells
    .map((cell, idx) => {
      const col = idx % MINI_COLS,
        row = Math.floor(idx / MINI_COLS);
      const { cx, cy } = miniIso(col, row);
      return { cell, col, row, cx, cy, idx };
    })
    .sort((a, b) => a.col + a.row - (b.col + b.row));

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
          <Text style={s.headerTitle}>Profile</Text>
        </View>

        {/* Avatar + Name */}
        <View style={s.avatarSection}>
          <View style={s.avatarRing}>
            {hasStreak && (
              <>
                <Animated.View style={[s.fireGlow1, { transform: [{ rotate: rot1 }] }]} />
                <Animated.View style={[s.fireGlow2, { transform: [{ rotate: rot2 }] }]} />
                <Animated.View style={[s.fireGlow3, { transform: [{ rotate: rot3 }] }]} />
              </>
            )}
            <View style={[s.avatar, hasStreak && s.avatarStreak]}>
              <Text
                style={[
                  s.avatarLetter,
                  hasStreak && s.avatarLetterStreak,
                ]}
              >
                {user?.name?.charAt(0)?.toUpperCase() ?? "B"}
              </Text>
            </View>
            {/* Coin pill overlapping avatar */}
            <View style={s.coinBubble}>
              <Ionicons name="star" size={10} color={colors.bgPrimary} />
              <Text style={s.coinBubbleText}>{ecoCoins}</Text>
            </View>
          </View>
          <Text style={s.userName}>{user?.name ?? "Beshoy"}</Text>
          <Text style={s.userHandle}>@{username}</Text>
          <View style={s.tierPill}>
            <Ionicons name="ribbon" size={11} color={colors.gold} />
            <Text style={s.tierPillText}>{tier}</Text>
          </View>
        </View>

        {/* Quick stats */}
        <View style={s.statsRow}>
          {[
            {
              icon: "partly-sunny" as const,
              color: colors.tierA,
              value: farmState?.trees_planted || 0,
              label: "Trees",
            },
            {
              icon: "flame" as const,
              color: colors.flame,
              value: streak,
              label: "Streak",
            },
            {
              icon: "medal" as const,
              color: colors.sage,
              value: earned.length,
              label: "Badges",
            },
            {
              icon: "leaf-outline" as const,
              color: colors.gold,
              value: farmState?.saplings || 0,
              label: "Saplings",
            },
          ].map((st, i, arr) => (
            <View key={st.label} style={s.statItem}>
              <Ionicons
                name={st.icon}
                size={14}
                color={st.color}
                style={{ marginBottom: 3 }}
              />
              <Text style={[s.statValue, { color: st.color }]}>{st.value}</Text>
              <Text style={s.statLabel}>{st.label}</Text>
              {i < arr.length - 1 && <View style={s.statDivider} />}
            </View>
          ))}
        </View>

        {/* Latest badges */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Latest Badges</Text>
            <TouchableOpacity onPress={() => router.push("/farm" as any)}>
              <Text style={s.sectionLink}>See all</Text>
            </TouchableOpacity>
          </View>

          {latest3.length === 0 ? (
            <View style={s.emptyBadges}>
              <Ionicons
                name="medal-outline"
                size={28}
                color={colors.textMuted}
              />
              <Text style={s.emptyBadgesText}>
                No badges earned yet — start scanning!
              </Text>
            </View>
          ) : (
            <View style={s.badgesRow}>
              {latest3.map((b) => (
                <View key={b.id} style={s.badgeCard}>
                  <View
                    style={[s.badgeIconWrap, { backgroundColor: b.bgColor }]}
                  >
                    <Ionicons name={b.icon} size={22} color={b.color} />
                  </View>
                  <Text style={s.badgeName}>{b.name}</Text>
                  <View style={s.earnedPill}>
                    <Ionicons
                      name="checkmark-circle"
                      size={9}
                      color={colors.tierA}
                    />
                    <Text style={s.earnedText}>Earned</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Virtual Farm */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Virtual Farm</Text>
            <TouchableOpacity onPress={() => router.push("/farm" as any)}>
              <Text style={s.sectionLink}>Open farm</Text>
            </TouchableOpacity>
          </View>

          <View style={s.farmCard}>
            {/* Iso farm canvas */}
            <View style={[s.isoCanvas, { height: MINI_CANVAS_H }]}>
              {/* Tile floor */}
              <Svg
                width={PREVIEW_W}
                height={MINI_CANVAS_H}
                style={StyleSheet.absoluteFill}
              >
                {tilesWithPos.map(({ cell, cx, cy, idx }) => {
                  const top_ = { x: cx, y: cy - MINI_TH / 2 };
                  const right_ = { x: cx + MINI_TW / 2, y: cy };
                  const bot_ = { x: cx, y: cy + MINI_TH / 2 };
                  const left_ = { x: cx - MINI_TW / 2, y: cy };
                  const botL = { x: left_.x, y: left_.y + MINI_WALL_H };
                  const botB = { x: bot_.x, y: bot_.y + MINI_WALL_H };
                  const botR = { x: right_.x, y: right_.y + MINI_WALL_H };
                  const topCol = cell.isEmpty
                    ? TILE_EMPTY
                    : cell.isNext
                      ? "#1e3028"
                      : TILE_TOP;

                  return (
                    <G key={idx}>
                      <Polygon
                        points={`${left_.x},${left_.y} ${bot_.x},${bot_.y} ${botB.x},${botB.y} ${botL.x},${botL.y}`}
                        fill={cell.isEmpty ? "#0a1610" : TILE_LEFT}
                        stroke={BORDER}
                        strokeWidth="0.5"
                      />
                      <Polygon
                        points={`${bot_.x},${bot_.y} ${right_.x},${right_.y} ${botR.x},${botR.y} ${botB.x},${botB.y}`}
                        fill={cell.isEmpty ? "#07100c" : TILE_RIGHT}
                        stroke={BORDER}
                        strokeWidth="0.5"
                      />
                      <Polygon
                        points={`${top_.x},${top_.y} ${right_.x},${right_.y} ${bot_.x},${bot_.y} ${left_.x},${left_.y}`}
                        fill={topCol}
                        stroke={BORDER}
                        strokeWidth="0.7"
                      />
                      {cell.isNext && (
                        <>
                          <Rect
                            x={cx - 1}
                            y={cy - 5}
                            width={2}
                            height={10}
                            rx={1}
                            fill={colors.gold}
                            opacity={0.5}
                          />
                          <Rect
                            x={cx - 5}
                            y={cy - 1}
                            width={10}
                            height={2}
                            rx={1}
                            fill={colors.gold}
                            opacity={0.5}
                          />
                        </>
                      )}
                    </G>
                  );
                })}
              </Svg>

              {/* Trees */}
              {tilesWithPos.map(({ cell, cx, cy, idx }) => {
                if (!cell.tree) return null;
                const stage = cell.tree.growth_stage || "sapling";
                return (
                  <View
                    key={`t-${idx}`}
                    style={[
                      s.treeAbs,
                      {
                        left: cx - MINI_TREE_W / 2,
                        top: cy - MINI_TREE_H,
                        width: MINI_TREE_W,
                        height: MINI_TREE_H,
                      },
                    ]}
                  >
                    {stage === "mature" ? (
                      <MiniMatureTree w={MINI_TREE_W} h={MINI_TREE_H} />
                    ) : stage === "young" ? (
                      <MiniYoungTree w={MINI_TREE_W} h={MINI_TREE_H} />
                    ) : (
                      <MiniSaplingTree w={MINI_TREE_W} h={MINI_TREE_H} />
                    )}
                  </View>
                );
              })}
            </View>

            {/* Pagination */}
            {totalPages > 1 && (
              <View style={s.pagination}>
                <TouchableOpacity
                  style={[s.pageArrow, farmPage === 0 && s.pageArrowDisabled]}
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
                    farmPage === totalPages - 1 && s.pageArrowDisabled,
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

            {/* Page number label */}
            <Text style={s.pageLabel}>
              Farm {farmPage + 1} of {totalPages}
            </Text>
          </View>
        </View>

        {/* Actions */}
        <View style={s.actionsSection}>
          <TouchableOpacity
            style={s.actionRow}
            onPress={() => router.push("/passport" as any)}
          >
            <View style={s.actionIcon}>
              <Ionicons name="globe-outline" size={18} color={colors.gold} />
            </View>
            <Text style={s.actionLabel}>Carbon Passport</Text>
            <Ionicons
              name="chevron-forward"
              size={15}
              color={colors.textMuted}
            />
          </TouchableOpacity>
          <View style={s.actionDivider} />
          <TouchableOpacity
            style={s.actionRow}
            onPress={() => router.push("/friends" as any)}
          >
            <View style={s.actionIcon}>
              <Ionicons name="people" size={18} color={colors.sageLight} />
            </View>
            <Text style={s.actionLabel}>Friends &amp; Social</Text>
            <View style={s.friendsCountBadge}>
              <Text style={s.friendsCountText}>{friendsCount}</Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={15}
              color={colors.textMuted}
            />
          </TouchableOpacity>
          <View style={s.actionDivider} />
          <TouchableOpacity
            style={s.actionRow}
            onPress={() => router.push("/farm" as any)}
          >
            <View style={s.actionIcon}>
              <Ionicons name="leaf" size={18} color={colors.sage} />
            </View>
            <Text style={s.actionLabel}>Virtual Farm</Text>
            <Ionicons
              name="chevron-forward"
              size={15}
              color={colors.textMuted}
            />
          </TouchableOpacity>
          <View style={s.actionDivider} />
          <TouchableOpacity style={s.actionRow} onPress={handleLogout}>
            <View
              style={[
                s.actionIcon,
                { backgroundColor: "rgba(217,118,74,0.10)" },
              ]}
            >
              <Ionicons name="log-out-outline" size={18} color={colors.tierC} />
            </View>
            <Text style={[s.actionLabel, { color: colors.tierC }]}>
              Log Out
            </Text>
            <Ionicons
              name="chevron-forward"
              size={15}
              color={colors.textMuted}
            />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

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
    justifyContent: "center",
    paddingHorizontal: 20,
    marginTop: 10,
    marginBottom: 8,
  },
  backBtn: {
    position: "absolute",
    left: 20,
    padding: 8,
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerTitle: {
    fontFamily: "PlayfairDisplay_700Bold",
    fontSize: 18,
    color: colors.textPrimary,
  },
  avatarSection: {
    alignItems: "center",
    paddingVertical: 24,
    paddingHorizontal: 20,
  },
  avatarRing: { position: "relative", marginBottom: 14 },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.sage,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: colors.gold,
  },
  avatarStreak: {
    borderColor: "#ff6b35",
  },
  flameIconWrap: {
    position: "absolute",
    top: -8,
    right: -8,
    backgroundColor: "rgba(255,107,53,0.15)",
    borderRadius: 14,
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 5,
  },
  avatarLetter: {
    fontFamily: "PlayfairDisplay_700Bold",
    fontSize: 38,
    color: colors.bgPrimary,
  },
  avatarLetterStreak: {
    color: "#fff",
  },
  fireGlow1: {
    position: "absolute",
    top: -5,
    left: -5,
    width: 98,
    height: 98,
    borderRadius: 49,
    borderWidth: 2.5,
    borderColor: "#e63946",
    borderStyle: "dashed",
    backgroundColor: "transparent",
    zIndex: 0,
  },
  fireGlow2: {
    position: "absolute",
    top: -3,
    left: -3,
    width: 94,
    height: 94,
    borderRadius: 47,
    borderWidth: 2.5,
    borderColor: "#ff6b35",
    borderStyle: "dashed",
    backgroundColor: "transparent",
    zIndex: 0,
  },
  fireGlow3: {
    position: "absolute",
    top: -1,
    left: -1,
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2.5,
    borderColor: "#ffb703",
    borderStyle: "dashed",
    backgroundColor: "transparent",
    zIndex: 0,
  },
  coinBubble: {
    position: "absolute",
    bottom: 0,
    right: -4,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.gold,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.bgPrimary,
  },
  coinBubbleText: { fontSize: 11, fontWeight: "700", color: colors.bgPrimary },
  userName: {
    fontFamily: "PlayfairDisplay_700Bold",
    fontSize: 24,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  userHandle: { fontSize: 13, color: colors.textMuted, marginBottom: 10 },
  tierPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(232,196,106,0.10)",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(232,196,106,0.25)",
  },
  tierPillText: { fontSize: 12, fontWeight: "700", color: colors.gold },

  statsRow: {
    flexDirection: "row",
    backgroundColor: colors.bgCard,
    marginHorizontal: 20,
    borderRadius: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 24,
  },
  statItem: { flex: 1, alignItems: "center", position: "relative" },
  statDivider: {
    position: "absolute",
    right: 0,
    top: 4,
    height: 28,
    width: 1,
    backgroundColor: colors.border,
  },
  statValue: { fontSize: 15, fontWeight: "700" },
  statLabel: {
    fontSize: 9,
    color: colors.textSecondary,
    marginTop: 2,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },

  section: { paddingHorizontal: 20, marginBottom: 24 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: {
    fontFamily: "PlayfairDisplay_700Bold",
    fontSize: 17,
    color: colors.textPrimary,
  },
  sectionLink: { fontSize: 12, color: colors.gold, fontWeight: "600" },

  emptyBadges: {
    alignItems: "center",
    paddingVertical: 20,
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  emptyBadgesText: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: "center",
  },

  badgesRow: { flexDirection: "row", gap: 10 },
  badgeCard: {
    flex: 1,
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  badgeIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  badgeName: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.textPrimary,
    textAlign: "center",
    marginBottom: 4,
  },
  earnedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(127,176,105,0.12)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 7,
  },
  earnedText: { fontSize: 9, color: colors.tierA, fontWeight: "600" },

  farmCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    padding: 14,
  },
  isoCanvas: { position: "relative", width: "100%" },
  treeAbs: { position: "absolute" },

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
  pageArrowDisabled: { opacity: 0.3 },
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
    marginTop: 8,
  },

  actionsSection: {
    marginHorizontal: 20,
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    marginBottom: 20,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 12,
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(232,196,106,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  actionLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  actionDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginHorizontal: 16,
  },
  friendsCountBadge: {
    backgroundColor: colors.bgCardElevated,
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 4,
  },
  friendsCountText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.sageLight,
  },
});

