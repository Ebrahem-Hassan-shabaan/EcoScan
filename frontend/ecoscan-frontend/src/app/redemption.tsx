import React, { useState, useEffect } from "react";
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Linking } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { EcoScanAPI, DonationResult } from "@/services/api";
import { AuthStorage } from "@/services/authStorage";
import { onCoinsChanged } from "@/services/coinEvents";

export default function RedemptionScreen() {
  const [coins, setCoins] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [donating, setDonating] = useState(false);
  const [donationSuccess, setDonationSuccess] = useState<DonationResult | null>(null);

  const router = useRouter();

  const [userId, setUserId] = useState<number>(1);

  useEffect(() => {
    async function loadCoins() {
      setLoading(true);
      try {
        const loggedInUser = await AuthStorage.getUser();
        const activeId = loggedInUser?.id || 1;
        setUserId(activeId);

        const stats = await EcoScanAPI.getUserStats(activeId);
        setCoins(stats.user.eco_coins);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadCoins();
    const unsubCoins = onCoinsChanged(() => {
      loadCoins();
    });
    return unsubCoins;
  }, []);

  const handleDonate = async (amount: number) => {
    setDonating(true);
    try {
      const result = await EcoScanAPI.donateEcoCoins(userId, amount);
      setDonationSuccess(result);
      setCoins(result.remaining_eco_coins);
    } catch (err: any) {
      alert(err.message || "Failed to complete donation");
    } finally {
      setDonating(false);
    }
  };

  if (loading) {
    return <View style={styles.loadingContainer}><ActivityIndicator color={colors.gold} size="large" /></View>;
  }

  if (donationSuccess) {
    const cert = donationSuccess.certificate;
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.certContent}>
        <View style={styles.certFrame}>
          <Text style={styles.certHeader}>CERTIFICATE OF PLANTING</Text>
          <Ionicons name="ribbon-outline" size={48} color={colors.gold} style={{ alignSelf: "center", marginVertical: 14 }} />

          <Text style={styles.presentedTo}>This certificate is proudly presented to</Text>
          <Text style={styles.recipientName}>{cert.recipient}</Text>

          <Text style={styles.certStatement}>
            for successfully offsetting carbon emissions by planting
          </Text>
          <Text style={styles.treesPlantedCount}>{cert.trees_planted} Native Egyptian Tree(s)</Text>

          <Text style={styles.partnerInfo}>through {cert.charity_partner}</Text>
          <Text style={styles.certDate}>Date: {new Date(cert.issue_date).toLocaleDateString()}</Text>

          <View style={styles.geoBox}>
            <Ionicons name="location-outline" size={16} color={colors.gold} />
            <Text style={styles.geoText}>Coordinates: {cert.coordinates.lat}, {cert.coordinates.lng}</Text>
          </View>

          <TouchableOpacity
            style={styles.mapBtn}
            onPress={() => Linking.openURL(cert.satellite_map_url)}
          >
            <Ionicons name="map-outline" size={14} color={colors.bgPrimary} />
            <Text style={styles.mapBtnText}>View Satellite Location</Text>
          </TouchableOpacity>

          <Text style={styles.certId}>Certificate ID: {cert.certificate_id}</Text>
        </View>

        <TouchableOpacity
          style={styles.doneBtn}
          onPress={() => { setDonationSuccess(null); router.replace("/"); }}
        >
          <Text style={styles.doneBtnText}>Back to Dashboard</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.replace("/")}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Green Forest Redemption</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.coinsCard}>
        <Text style={styles.coinsTitle}>Your Eco Balance</Text>
        <View style={styles.coinsRow}>
          <Ionicons name="leaf" size={24} color={colors.gold} />
          <Text style={styles.coinsNumber}>{coins}</Text>
          <Text style={styles.coinsLabel}>Coins</Text>
        </View>
        <Text style={styles.coinsDesc}>Deduct 25 coins to plant 1 native tree in {"Egypt's"} Green Belt Initiative.</Text>
      </View>

      <Text style={styles.sectionTitle}>Plant a Tree Options</Text>

      {}
      <View style={styles.optionCard}>
        <View style={styles.optionHeader}>
          <Text style={styles.optionName}>Acacia Tree Sapling</Text>
          <Text style={styles.optionCost}>25 Coins</Text>
        </View>
        <Text style={styles.optionDesc}>Planted in Sinai / Al-Amal forest to restore local desert soil.</Text>

        <TouchableOpacity
          style={[styles.donateBtn, coins < 25 && styles.disabledBtn]}
          onPress={() => handleDonate(25)}
          disabled={coins < 25 || donating}
        >
          {donating ? (
            <ActivityIndicator color={colors.bgPrimary} size="small" />
          ) : (
            <>
              <Text style={styles.donateBtnText}>Plant 1 Tree (25 Coins)</Text>
              <Ionicons name="heart" size={14} color={colors.bgPrimary} />
            </>
          )}
        </TouchableOpacity>
      </View>

      {}
      <View style={styles.optionCard}>
        <View style={styles.optionHeader}>
          <Text style={styles.optionName}>Desert Forest Bundle</Text>
          <Text style={styles.optionCost}>75 Coins</Text>
        </View>
        <Text style={styles.optionDesc}>Plants 3 native saplings with localized drip-irrigation infrastructure.</Text>

        <TouchableOpacity
          style={[styles.donateBtn, coins < 75 && styles.disabledBtn]}
          onPress={() => handleDonate(75)}
          disabled={coins < 75 || donating}
        >
          {donating ? (
            <ActivityIndicator color={colors.bgPrimary} size="small" />
          ) : (
            <>
              <Text style={styles.donateBtnText}>Plant 3 Trees (75 Coins)</Text>
              <Ionicons name="heart" size={14} color={colors.bgPrimary} />
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgPrimary },
  content: { padding: 20, paddingBottom: 40 },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.bgPrimary },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24, marginTop: 10 },
  backBtn: { padding: 8, backgroundColor: colors.bgCard, borderRadius: 20, borderWidth: 1, borderColor: colors.border },
  headerTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: "700" },
  coinsCard: { backgroundColor: colors.bgCard, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.border, alignItems: "center", marginBottom: 28 },
  coinsTitle: { color: colors.textSecondary, fontSize: 13, textTransform: "uppercase", fontWeight: "700" },
  coinsRow: { flexDirection: "row", gap: 8, alignItems: "center", marginVertical: 10 },
  coinsNumber: { color: colors.gold, fontSize: 36, fontWeight: "800" },
  coinsLabel: { color: colors.textPrimary, fontSize: 16, fontWeight: "600", alignSelf: "flex-end", marginBottom: 6 },
  coinsDesc: { color: colors.textMuted, fontSize: 12, textAlign: "center", lineHeight: 18 },
  sectionTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: "700", marginBottom: 16 },
  optionCard: { backgroundColor: colors.bgCard, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: colors.border, marginBottom: 16 },
  optionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  optionName: { color: colors.textPrimary, fontSize: 16, fontWeight: "700" },
  optionCost: { color: colors.gold, fontSize: 15, fontWeight: "700" },
  optionDesc: { color: colors.textSecondary, fontSize: 12, marginBottom: 16, lineHeight: 18 },
  donateBtn: { backgroundColor: colors.gold, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, paddingVertical: 12, borderRadius: 24 },
  donateBtnText: { color: colors.bgPrimary, fontWeight: "700", fontSize: 13 },
  disabledBtn: { backgroundColor: colors.border, opacity: 0.5 },

  certContent: { padding: 20, paddingVertical: 40, alignItems: "center" },
  certFrame: { width: "100%", backgroundColor: colors.bgCard, borderWidth: 2, borderColor: colors.gold, borderRadius: 16, padding: 24, alignItems: "center", position: "relative" },
  certHeader: { color: colors.gold, fontSize: 13, fontWeight: "700", letterSpacing: 2 },
  presentedTo: { color: colors.textMuted, fontSize: 11, fontStyle: "italic", marginTop: 10 },
  recipientName: { color: colors.textPrimary, fontSize: 22, fontWeight: "800", marginVertical: 8, textAlign: "center" },
  certStatement: { color: colors.textSecondary, fontSize: 12, textAlign: "center", lineHeight: 18 },
  treesPlantedCount: { color: colors.tierA, fontSize: 16, fontWeight: "700", marginVertical: 10 },
  partnerInfo: { color: colors.textMuted, fontSize: 11 },
  certDate: { color: colors.textMuted, fontSize: 11, marginTop: 4 },
  geoBox: { flexDirection: "row", gap: 6, alignItems: "center", marginTop: 20, padding: 8, backgroundColor: colors.bgCardElevated, borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  geoText: { color: colors.textSecondary, fontSize: 11 },
  mapBtn: { backgroundColor: colors.gold, flexDirection: "row", gap: 6, alignItems: "center", paddingVertical: 10, paddingHorizontal: 16, borderRadius: 20, marginTop: 16 },
  mapBtnText: { color: colors.bgPrimary, fontSize: 12, fontWeight: "700" },
  certId: { color: colors.textMuted, fontSize: 9, position: "absolute", bottom: 10, left: 16 },
  doneBtn: { marginTop: 24, borderWidth: 1, borderColor: colors.border, paddingVertical: 12, paddingHorizontal: 32, borderRadius: 24 },
  doneBtnText: { color: colors.textPrimary, fontWeight: "600" }
});
