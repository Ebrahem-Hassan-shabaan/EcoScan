import { useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
} from "react-native";
import { Slot, usePathname, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

const { width: SCREEN_W } = Dimensions.get("window");

type TabItem = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconActive: keyof typeof Ionicons.glyphMap;
  route: string;
  isFab?: boolean;
};

const TABS: TabItem[] = [
  { label: "Home", icon: "home-outline", iconActive: "home", route: "/" },
  {
    label: "Search",
    icon: "search-outline",
    iconActive: "search",
    route: "/search",
  },
  {
    label: "Scan",
    icon: "camera-outline",
    iconActive: "camera",
    route: "/scan",
    isFab: true,
  },
  { label: "Farm", icon: "leaf-outline", iconActive: "leaf", route: "/farm" },
  {
    label: "Profile",
    icon: "person-outline",
    iconActive: "person",
    route: "/profile",
  },
];

// Full-screen flows — hide the bar entirely
const HIDE_ON = [
  "/login",
  "/signup",
  "/forgot-password",
  "/scan",
  "/results",
  "/redemption",
];

const TAB_W = SCREEN_W / TABS.length;
const PILL_W = 42;
const FAB_D = 54;
const BAR_H = 62;

// ─── Animated tab icon ────────────────────────────────────────────────────────
function TabIcon({ item, active }: { item: TabItem; active: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.spring(scale, {
      toValue: active ? 1.18 : 1,
      useNativeDriver: true,
      tension: 240,
      friction: 10,
    }).start();
  }, [active]);
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Ionicons
        name={active ? item.iconActive : item.icon}
        size={item.isFab ? 26 : 22}
        color={
          item.isFab
            ? colors.bgPrimary
            : active
              ? colors.bgPrimary
              : colors.textMuted
        }
      />
    </Animated.View>
  );
}

// ─── Sliding active pill ──────────────────────────────────────────────────────
function ActivePill({ index }: { index: number }) {
  const x = useRef(
    new Animated.Value(index * TAB_W + (TAB_W - PILL_W) / 2),
  ).current;
  useEffect(() => {
    Animated.spring(x, {
      toValue: index * TAB_W + (TAB_W - PILL_W) / 2,
      useNativeDriver: true,
      tension: 200,
      friction: 14,
    }).start();
  }, [index]);
  return <Animated.View style={[s.pill, { transform: [{ translateX: x }] }]} />;
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function AppTabs() {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const hide = HIDE_ON.some(
    (r) => pathname === r || pathname.startsWith(r + "/"),
  );

  const activeIndex = TABS.findIndex((t) => {
    if (t.isFab) return false; // FAB never "active"
    if (t.route === "/") return pathname === "/" || pathname === "/index";
    return pathname === t.route || pathname.startsWith(t.route + "/");
  });
  const safeIdx = Math.max(0, activeIndex);
  const showPill = activeIndex !== -1;

  return (
    <View style={s.root}>
      {/* Screen content — leave room for the bar at the bottom */}
      <View
        style={[
          s.screen,
          !hide && { paddingBottom: BAR_H + Math.max(insets.bottom, 8) },
        ]}
      >
        <Slot />
      </View>

      {/* Sticky bottom bar */}
      {!hide && (
        <View
          style={[s.barWrap, { paddingBottom: Math.max(insets.bottom, 6) }]}
        >
          <View style={s.bar}>
            {showPill && <ActivePill index={safeIdx} />}

            {TABS.map((tab, i) => {
              const active = showPill && i === safeIdx;

              if (tab.isFab) {
                return (
                  <TouchableOpacity
                    key={tab.label}
                    style={s.fabSlot}
                    onPress={() => router.push(tab.route as any)}
                    activeOpacity={0.85}
                  >
                    <View style={s.fab}>
                      <TabIcon item={tab} active={true} />
                    </View>
                    <Text style={s.fabLabel}>{tab.label}</Text>
                  </TouchableOpacity>
                );
              }

              return (
                <TouchableOpacity
                  key={tab.label}
                  style={s.tabItem}
                  onPress={() => router.push(tab.route as any)}
                  activeOpacity={0.7}
                >
                  <View style={s.iconWrap}>
                    <TabIcon item={tab} active={active} />
                  </View>
                  <Text style={[s.label, active && s.labelActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgPrimary },
  screen: { flex: 1 },

  barWrap: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.bgCard,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  bar: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: BAR_H,
    position: "relative",
  },

  pill: {
    position: "absolute",
    top: 10,
    width: PILL_W,
    height: 30,
    borderRadius: 18,
    backgroundColor: colors.sage,
    zIndex: 0,
  },

  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 8,
    gap: 2,
    zIndex: 1,
  },
  iconWrap: {
    width: PILL_W,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { fontSize: 9, color: colors.textMuted, fontWeight: "500" },
  labelActive: { color: colors.sageLight, fontWeight: "700" },

  fabSlot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 6,
    gap: 2,
    zIndex: 1,
  },
  fab: {
    width: FAB_D,
    height: FAB_D,
    borderRadius: FAB_D / 2,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
    borderWidth: 3,
    borderColor: colors.bgCard,
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 10,
  },
  fabLabel: { fontSize: 9, color: colors.gold, fontWeight: "700" },
});
