import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { AuthStorage } from "@/services/authStorage";
import { onCoinsChanged } from "@/services/coinEvents";

const BASE_URL = (() => {
  if (typeof window !== "undefined")
    return `http://${window.location.hostname}:4000/api`;
  return "http://10.0.2.2:4000/api";
})();

type ImpactData = {
  user: { id: number; name: string; eco_coins: number; streak: number };
  total_co2_saved_kg: number;
  equivalent: string;
  breakdown: {
    scanner: { co2_kg: number; scan_count: number; top_products: string[] };
    planner: {
      co2_kg: number;
      tasks_completed: number;
      top_choices: { label: string; carbon_saved: number; level: string }[];
    };
    challenges: { co2_kg: number; challenge_names: string[] };
  };
};

const LEVEL_COLOR: Record<string, string> = {
  best: colors.tierA,
  moderate: colors.tierB,
  baseline: colors.tierC,
};
const LEVEL_ICON: Record<string, string> = {
  best: "star",
  moderate: "trending-up",
  baseline: "flag-outline",
};

export default function CarbonPassportScreen() {
  const [data, setData] = useState<ImpactData | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function load() {
      try {
        const userObj = await AuthStorage.getUser();
        const userId = userObj?.id || 1;
        const res = await fetch(`${BASE_URL}/passport/impact?userId=${userId}`);
        if (res.ok) setData(await res.json());
      } catch (err) {
        console.warn("[Passport] fetch failed", err);
      } finally {
        setLoading(false);
      }
    }
    load();
    const unsubCoins = onCoinsChanged(() => {
      load();
    });
    return unsubCoins;
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={colors.gold} size="large" />
        <Text style={styles.loadingText}>Calculating your impact...</Text>
      </View>
    );
  }

  const user = data?.user;
  const total = data?.total_co2_saved_kg ?? 0;
  const eq = data?.equivalent ?? "Keep scanning to grow your impact!";
  const scanner = data?.breakdown?.scanner;
  const planner = data?.breakdown?.planner;
  const challenges = data?.breakdown?.challenges;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.replace("/")}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Carbon Passport</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Passport Card */}
      <View style={styles.passportCard}>
        <View style={styles.passportHeader}>
          <Ionicons name="globe-outline" size={28} color={colors.gold} />
          <Text style={styles.passportBadge}>MENA REGION</Text>
        </View>
        <Text style={styles.passportTitle}>OFFICIAL CARBON PASSPORT</Text>
        <Text style={styles.userName}>{user?.name || "Green Pioneer"}</Text>

        {/* Total CO2 hero number */}
        <View style={styles.heroRow}>
          <View style={styles.heroBadge}>
            <Text style={styles.heroNumber}>{total.toFixed(1)}</Text>
            <Text style={styles.heroUnit}>kg CO2 saved</Text>
          </View>
          <View style={styles.statGroup}>
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{user?.eco_coins ?? 0}</Text>
              <Text style={styles.statLbl}>Eco Coins</Text>
            </View>
            <View style={styles.statBox}>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
              >
                <Text style={styles.statVal}>{user?.streak ?? 0}</Text>
                <Ionicons name="flame" size={14} color={colors.flame} />
              </View>
              <Text style={styles.statLbl}>Streak</Text>
            </View>
          </View>
        </View>

        <View style={styles.divider} />
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>PASSPORT ID</Text>
          <Text style={styles.metaValue}>EG-{user?.id ?? 1}-2026</Text>
        </View>
      </View>

      {/* Equivalent impact */}
      <View style={styles.equivCard}>
        <Ionicons name="earth" size={20} color={colors.gold} />
        <Text style={styles.equivText}>{eq}</Text>
      </View>

      {/* Impact Breakdown Title */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          marginBottom: 14,
        }}
      >
        <Ionicons name="bar-chart" size={18} color={colors.gold} />
        <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>
          Impact Breakdown
        </Text>
      </View>

      {/* Scanner Card */}
      <View style={styles.breakdownCard}>
        <View style={styles.breakdownHeader}>
          <View style={styles.breakdownIconWrap}>
            <Ionicons name="scan" size={18} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.breakdownLabel}>Product Scanner</Text>
            <Text style={styles.breakdownSub}>
              {scanner?.scan_count ?? 0} products scanned
            </Text>
          </View>
          <View style={styles.co2Pill}>
            <Text style={styles.co2PillText}>
              {(scanner?.co2_kg ?? 0).toFixed(1)} kg
            </Text>
          </View>
        </View>
        {scanner?.top_products && scanner.top_products.length > 0 && (
          <View style={styles.itemsList}>
            {scanner.top_products.map((name, i) => (
              <View key={i} style={styles.itemRow}>
                <Ionicons
                  name="checkmark-circle"
                  size={13}
                  color={colors.tierA}
                />
                <Text style={styles.itemText}>{name}</Text>
              </View>
            ))}
          </View>
        )}
        {(!scanner?.top_products || scanner.top_products.length === 0) && (
          <Text style={styles.emptyHint}>
            Start scanning products to see your impact here.
          </Text>
        )}
      </View>

      {/* Planner Card */}
      <View style={styles.breakdownCard}>
        <View style={styles.breakdownHeader}>
          <View style={styles.breakdownIconWrap}>
            <Ionicons name="sparkles" size={18} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.breakdownLabel}>AI Eco Planner</Text>
            <Text style={styles.breakdownSub}>
              {planner?.tasks_completed ?? 0} eco choices logged
            </Text>
          </View>
          <View style={styles.co2Pill}>
            <Text style={styles.co2PillText}>
              {(planner?.co2_kg ?? 0).toFixed(1)} kg
            </Text>
          </View>
        </View>
        {planner?.top_choices && planner.top_choices.length > 0 ? (
          <View style={styles.itemsList}>
            {planner.top_choices.map((c, i) => (
              <View key={i} style={styles.itemRow}>
                <Ionicons
                  name={(LEVEL_ICON[c.level] || "checkmark-circle") as any}
                  size={13}
                  color={LEVEL_COLOR[c.level] || colors.tierA}
                />
                <Text style={styles.itemText}>
                  {c.label}
                  <Text
                    style={[
                      styles.itemSaved,
                      { color: LEVEL_COLOR[c.level] || colors.tierA },
                    ]}
                  >
                    {" "}
                    (saved {c.carbon_saved.toFixed(2)} kg CO2)
                  </Text>
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.emptyHint}>
            Complete planner tasks to track CO2 savings here.
          </Text>
        )}
      </View>

      {/* Challenges Card */}
      <View style={styles.breakdownCard}>
        <View style={styles.breakdownHeader}>
          <View style={styles.breakdownIconWrap}>
            <Ionicons name="trophy" size={18} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.breakdownLabel}>Weekly Challenges</Text>
            <Text style={styles.breakdownSub}>
              {challenges?.challenge_names?.length ?? 0} challenge
              {(challenges?.challenge_names?.length ?? 0) !== 1 ? "s" : ""}{" "}
              joined
            </Text>
          </View>
          <View style={styles.co2Pill}>
            <Text style={styles.co2PillText}>
              {(challenges?.co2_kg ?? 0).toFixed(1)} kg
            </Text>
          </View>
        </View>
        {challenges?.challenge_names &&
        challenges.challenge_names.length > 0 ? (
          <View style={styles.itemsList}>
            {challenges.challenge_names.map((name, i) => (
              <View key={i} style={styles.itemRow}>
                <Ionicons name="medal" size={13} color={colors.gold} />
                <Text style={styles.itemText}>{name}</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.emptyHint}>
            Join weekly challenges to earn bonus impact here.
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgPrimary },
  content: { padding: 20, paddingBottom: 60 },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.bgPrimary,
  },
  loadingText: { color: colors.textSecondary, marginTop: 12, fontSize: 15 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
    marginTop: 10,
  },
  backBtn: {
    padding: 8,
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: "700" },
  passportCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1.5,
    borderColor: colors.gold,
    marginBottom: 16,
  },
  passportHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  passportBadge: {
    color: colors.bgPrimary,
    backgroundColor: colors.gold,
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  passportTitle: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  userName: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 16,
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginBottom: 16,
  },
  heroBadge: {
    backgroundColor: "rgba(127,176,105,0.12)",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(127,176,105,0.3)",
  },
  heroNumber: { color: colors.tierA, fontSize: 32, fontWeight: "900" },
  heroUnit: {
    color: colors.tierA,
    fontSize: 11,
    fontWeight: "600",
    opacity: 0.8,
  },
  statGroup: { flex: 1, gap: 8 },
  statBox: {
    flex: 1,
    alignItems: "center",
    backgroundColor: colors.bgCardElevated,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statVal: { color: colors.gold, fontSize: 16, fontWeight: "700" },
  statLbl: { color: colors.textSecondary, fontSize: 10, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 12 },
  metaRow: { flexDirection: "row", justifyContent: "space-between" },
  metaLabel: { color: colors.textMuted, fontSize: 10, fontWeight: "700" },
  metaValue: { color: colors.textPrimary, fontSize: 12, fontWeight: "600" },
  equivCard: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    backgroundColor: "rgba(232,196,106,0.06)",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(232,196,106,0.2)",
    marginBottom: 24,
  },
  equivText: {
    flex: 1,
    color: colors.gold,
    fontSize: 13,
    lineHeight: 19,
    fontStyle: "italic",
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 14,
  },
  breakdownCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  breakdownHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  breakdownIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(232,196,106,0.12)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(232,196,106,0.2)",
  },
  breakdownLabel: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: "700",
  },
  breakdownSub: { color: colors.textMuted, fontSize: 11, marginTop: 1 },
  co2Pill: {
    backgroundColor: "rgba(127,176,105,0.15)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(127,176,105,0.3)",
  },
  co2PillText: { color: colors.tierA, fontSize: 13, fontWeight: "800" },
  itemsList: {
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
  },
  itemRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  itemText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  itemSaved: { fontSize: 11, fontWeight: "600" },
  emptyHint: {
    color: colors.textMuted,
    fontSize: 12,
    fontStyle: "italic",
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
