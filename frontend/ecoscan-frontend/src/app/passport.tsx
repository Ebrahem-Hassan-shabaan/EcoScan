import React, { useState, useEffect } from "react";
import { StyleSheet, Text, View, ScrollView, ActivityIndicator, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { EcoScanAPI, CoachAdviceResult } from "@/services/api";

export default function CarbonPassportScreen() {
  const [data, setData] = useState<CoachAdviceResult | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function fetchPassportData() {
      try {
        const result = await EcoScanAPI.getCoachRecommendations(1);
        setData(result);
      } catch (err) {
        // عدلنا السطر ده عشان يطبع تحذير بسيط بدل ما يوقف الشاشة
        console.log("Backend coach recommendations not found, using default values.");
      } finally {
        setLoading(false);
      }
    }
    fetchPassportData();
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={colors.gold} size="large" />
        <Text style={styles.loadingText}>Generating your Carbon Passport...</Text>
      </View>
    );
  }

  const advice = data?.coach_advice || {
    summary: "Welcome to EcoScan! Start scanning your daily purchases to build up your carbon footprint log.",
    weekly_tip: "For a great start, try scanning local Egyptian vegetables like tomatoes and onions, which have a very low carbon footprint.",
    savings_achievement: "You are embarking on a journey to support local green initiatives in Egypt."
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.replace("/")}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Carbon Passport Card</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* بطاقة جواز السفر الكربوني الفاخرة */}
      <View style={styles.passportCard}>
        <View style={styles.passportHeader}>
          <Ionicons name="globe-outline" size={28} color={colors.gold} />
          <Text style={styles.passportBadge}>MENA REGION</Text>
        </View>

        <Text style={styles.passportTitle}>OFFICIAL CARBON PASSPORT</Text>
        <Text style={styles.userName}>{data?.name || "Green Pioneer"}</Text>

        <View style={styles.passportStats}>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{data?.eco_coins || 0}</Text>
            <Text style={styles.statLbl}>Eco Coins</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{data?.streak || 0}🔥</Text>
            <Text style={styles.statLbl}>Current Streak</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>PASSPORT ID</Text>
          <Text style={styles.metaValue}>EG-{data?.user_id || 1}-2026</Text>
        </View>
      </View>

      {/* قسم نصيحة المدرب الكربوني */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Summary Report</Text>
        <View style={styles.reportBox}>
          <Ionicons name="shield-checkmark" size={20} color={colors.tierA} />
          <Text style={styles.reportText}>{advice.summary}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Weekly Challenge</Text>
        <View style={styles.tipBox}>
          <Ionicons name="bulb-outline" size={20} color={colors.gold} />
          <Text style={styles.tipText}>{advice.weekly_tip}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Green Achievement</Text>
        <View style={styles.achievementBox}>
          <Ionicons name="trophy-outline" size={20} color={colors.tierA} />
          <Text style={styles.achievementText}>{advice.savings_achievement}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgPrimary },
  content: { padding: 20, paddingBottom: 40 },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.bgPrimary },
  loadingText: { color: colors.textSecondary, marginTop: 12, fontSize: 15 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24, marginTop: 10 },
  backBtn: { padding: 8, backgroundColor: colors.bgCard, borderRadius: 20, borderWidth: 1, borderColor: colors.border },
  headerTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: "700" },
  passportCard: { backgroundColor: colors.bgCard, borderRadius: 20, padding: 24, borderWidth: 1.5, borderColor: colors.gold, marginBottom: 28 },
  passportHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  passportBadge: { color: colors.bgPrimary, backgroundColor: colors.gold, fontSize: 11, fontWeight: "700", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  passportTitle: { color: colors.textMuted, fontSize: 12, fontWeight: "700", letterSpacing: 1.5, marginBottom: 8 },
  userName: { color: colors.textPrimary, fontSize: 24, fontWeight: "800", marginBottom: 20 },
  passportStats: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20 },
  statBox: { flex: 1, alignItems: "center", backgroundColor: colors.bgCardElevated, padding: 12, borderRadius: 12, marginHorizontal: 4, borderWidth: 1, borderColor: colors.border },
  statVal: { color: colors.gold, fontSize: 18, fontWeight: "700" },
  statLbl: { color: colors.textSecondary, fontSize: 11, marginTop: 4 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 16 },
  metaRow: { flexDirection: "row", justifyContent: "space-between" },
  metaLabel: { color: colors.textMuted, fontSize: 10, fontWeight: "700" },
  metaValue: { color: colors.textPrimary, fontSize: 12, fontWeight: "600" },
  section: { marginBottom: 20 },
  sectionTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: "700", marginBottom: 8 },
  reportBox: { flexDirection: "row", gap: 10, backgroundColor: colors.bgCard, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  reportText: { flex: 1, color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  tipBox: { flexDirection: "row", gap: 10, backgroundColor: "rgba(232, 196, 106, 0.05)", padding: 14, borderRadius: 12, borderWidth: 1, borderColor: "rgba(232, 196, 106, 0.2)" },
  tipText: { flex: 1, color: colors.gold, fontSize: 13, lineHeight: 18 },
  achievementBox: { flexDirection: "row", gap: 10, backgroundColor: "rgba(127, 176, 105, 0.05)", padding: 14, borderRadius: 12, borderWidth: 1, borderColor: "rgba(127, 176, 105, 0.2)" },
  achievementText: { flex: 1, color: colors.tierA, fontSize: 13, lineHeight: 18 },
});
