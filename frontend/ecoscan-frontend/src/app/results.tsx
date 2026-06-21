import React from "react";
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Linking } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { ProductScanResult } from "@/services/api";

export default function ResultsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  
  // فك تشفير البيانات الممررة من الكاميرا
  const scanData: ProductScanResult = params.data
    ? JSON.parse(params.data as string)
    : {
        product: { id: null, name: "Sample Item", carbon_kg: 5.2, category: "meat" },
        carbon_kg: 5.2,
        tier: "C",
        eco_twin_advice: {
          advice: "Consider switching to Egyptian legumes to save carbon emissions and support local agriculture.",
          alternatives: [
            {
              name: "Local Egyptian Lentils",
              carbon_kg: 0.9,
              category: "legume",
              co2_savings: 4.3,
              impact_equivalent: "equivalent to driving a Cairo microbus for 2 km less",
              sponsored: true,
              affiliate_link: "https://ecoscan.eg/partner/local-dates",
            }
          ]
        }
      };

  const getTierDetails = (tier: string) => {
    switch (tier) {
      case "A":
        return { name: "Green Pioneer", color: colors.tierA, icon: "leaf", desc: "Excellent! Minimal environmental impact." };
      case "B":
        return { name: "Eco Aware", color: colors.tierB, icon: "analytics", desc: "Moderate emissions. Good, but could be better." };
      default:
        return { name: "Carbon Heavy", color: colors.tierC, icon: "alert-circle", desc: "High emissions! Think about alternative options." };
    }
  };

  const tierInfo = getTierDetails(scanData.tier);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.replace("/")}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Carbon Scan Result</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* 1. بطاقة النتيجة الرئيسية للتقييم الكربوني */}
      <View style={styles.card}>
        <Text style={styles.productName}>{scanData.product.name}</Text>
        <Text style={styles.categoryText}>Category: {scanData.product.category}</Text>

        <View style={styles.carbonBadgeContainer}>
          <Text style={styles.carbonNumber}>{scanData.carbon_kg.toFixed(1)}</Text>
          <Text style={styles.carbonUnit}>kg CO2e</Text>
        </View>

        {/* مؤشر النطاق (A/B/C Tiering Display) */}
        <View style={[styles.tierRow, { borderColor: tierInfo.color }]}>
          <Ionicons name={tierInfo.icon} size={24} color={tierInfo.color} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.tierTitle, { color: tierInfo.color }]}>{tierInfo.name} (Tier {scanData.tier})</Text>
            <Text style={styles.tierDesc}>{tierInfo.desc}</Text>
          </View>
        </View>
      </View>

      {/* 2. قسم المدرب البيئي الذكي (Eco Twin Coach) */}
      <View style={styles.coachSection}>
        <View style={styles.coachHeader}>
          <Ionicons name="sparkles" size={20} color={colors.gold} />
          <Text style={styles.coachTitle}>Eco Twin AI Advice</Text>
        </View>
        <Text style={styles.coachBody}>{scanData.eco_twin_advice.advice}</Text>
      </View>

      {/* 3. قسم البدائل المحلية المستدامة */}
      {scanData.eco_twin_advice.alternatives && scanData.eco_twin_advice.alternatives.length > 0 && (
        <View style={styles.alternativesSection}>
          <Text style={styles.sectionTitle}>埃及 & Local Swap Recommendations</Text>
          
          {scanData.eco_twin_advice.alternatives.map((alt, idx) => (
            <View key={idx} style={styles.altCard}>
              <View style={styles.altHeader}>
                <Text style={styles.altName}>{alt.name}</Text>
                {alt.sponsored && <Text style={styles.sponsoredBadge}>Local Partner</Text>}
              </View>
              
              <Text style={styles.altSavings}>🌱 Saves {alt.co2_savings.toFixed(1)} kg CO2e</Text>
              <Text style={styles.altEquiv}>({alt.impact_equivalent})</Text>

              <TouchableOpacity 
                style={styles.swapBtn}
                onPress={() => Linking.openURL(alt.affiliate_link)}
              >
                <Text style={styles.swapBtnText}>Buy Egyptian Alternative</Text>
                <Ionicons name="arrow-forward" size={14} color={colors.bgPrimary} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {/* 4. أزرار التحكم السفلية */}
      <View style={styles.footerButtons}>
        {scanData.tier === "C" && (
          <TouchableOpacity 
            style={[styles.primaryAction, { backgroundColor: colors.tierC }]}
            onPress={() => router.push("/redemption")}
          >
            <Ionicons name="leaf-outline" size={18} color="#fff" />
            <Text style={[styles.actionText, { color: "#fff" }]}>Offset: Plant 1 Tree now</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity 
          style={styles.secondaryAction}
          onPress={() => router.replace("/")}
        >
          <Text style={styles.secondaryActionText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgPrimary },
  content: { padding: 20, paddingBottom: 40 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24, marginTop: 10 },
  backBtn: { padding: 8, backgroundColor: colors.bgCard, borderRadius: 20, borderWidth: 1, borderColor: colors.border },
  headerTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: "700" },
  card: { backgroundColor: colors.bgCard, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.border, alignItems: "center", marginBottom: 20 },
  productName: { color: colors.textPrimary, fontSize: 22, fontWeight: "700", textAlign: "center", marginBottom: 4 },
  categoryText: { color: colors.textMuted, fontSize: 13, textTransform: "uppercase", marginBottom: 16 },
  carbonBadgeContainer: { width: 140, height: 140, borderRadius: 70, backgroundColor: colors.bgCardElevated, borderWidth: 4, borderColor: colors.border, justifyContent: "center", alignItems: "center", marginBottom: 20 },
  carbonNumber: { color: colors.gold, fontSize: 36, fontWeight: "800" },
  carbonUnit: { color: colors.textSecondary, fontSize: 12, fontWeight: "600" },
  tierRow: { flexDirection: "row", gap: 12, alignItems: "center", borderWidth: 1, borderRadius: 12, padding: 14, backgroundColor: "rgba(255,255,255,0.02)" },
  tierTitle: { fontSize: 15, fontWeight: "700" },
  tierDesc: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  coachSection: { backgroundColor: colors.bgCard, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 20 },
  coachHeader: { flexDirection: "row", gap: 8, alignItems: "center", marginBottom: 8 },
  coachTitle: { color: colors.gold, fontSize: 14, fontWeight: "700" },
  coachBody: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 },
  alternativesSection: { marginBottom: 24 },
  sectionTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: "700", marginBottom: 12 },
  altCard: { backgroundColor: colors.bgCardElevated, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  altHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  altName: { color: colors.textPrimary, fontSize: 15, fontWeight: "700" },
  sponsoredBadge: { color: colors.bgPrimary, backgroundColor: colors.gold, fontSize: 10, fontWeight: "700", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  altSavings: { color: colors.tierA, fontSize: 13, fontWeight: "600", marginBottom: 2 },
  altEquiv: { color: colors.textMuted, fontSize: 12, italic: true, marginBottom: 12 },
  swapBtn: { backgroundColor: colors.gold, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, paddingVertical: 10, borderRadius: 8 },
  swapBtnText: { color: colors.bgPrimary, fontWeight: "700", fontSize: 12 },
  footerButtons: { gap: 12 },
  primaryAction: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8, paddingVertical: 14, borderRadius: 28 },
  actionText: { fontWeight: "700", fontSize: 14 },
  secondaryAction: { borderWidth: 1, borderColor: colors.border, paddingVertical: 14, borderRadius: 28, alignItems: "center" },
  secondaryActionText: { color: colors.textSecondary, fontWeight: "600" }
});
