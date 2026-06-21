import React, { useState } from "react";
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Linking } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, fonts } from "@/theme/colors";
import { ProductScanResult, ReceiptScanResult } from "@/services/api";

export default function ResultsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const isReceipt = params.mode === "receipt";

  // Parse product scan data or receipt scan data
  const rawData = params.data ? JSON.parse(params.data as string) : null;

  // Single Product fallback if no params provided
  const productData: ProductScanResult = !isReceipt && rawData
    ? rawData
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

  // Receipt details fallback if no params provided
  const receiptData: ReceiptScanResult = isReceipt && rawData
    ? rawData
    : {
        mode: "mock_fallback",
        success: true,
        receipt: {
          merchant_name: "Metro Market Zamalek",
          receipt_date: new Date().toISOString().split('T')[0],
          items: [
            {
              item_name: "Domty Feta Cheese 250g",
              quantity: 1,
              price: 35,
              carbon_kg: 2.2,
              category: "dairy",
              tier: "B",
              alternative: {
                name: "Gebna Areesh (Local Farmer)",
                carbon_kg: 0.8,
                co2_savings: 1.4,
                sponsored: false,
                affiliate_link: ""
              }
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

  // Calculate totals for receipt scanner
  const receiptItems = receiptData.receipt?.items || [];
  const totalReceiptCo2 = receiptItems.reduce((sum, item) => sum + (item.carbon_kg || 0), 0);
  const totalReceiptPrice = receiptItems.reduce((sum, item) => sum + (item.price || 0), 0);

  // Track expanded receipt items (optional details display)
  const [expandedItems, setExpandedItems] = useState<Record<number, boolean>>({});
  const [showCelebration, setShowCelebration] = useState(true);

  const awardedCoins = isReceipt
    ? receiptItems.reduce((sum, item) => sum + (1 + Math.floor(Math.min(5, item.carbon_kg || 2.5))), 0)
    : (1 + Math.floor(Math.min(5, productData.carbon_kg)));

  const toggleExpandItem = (index: number) => {
    setExpandedItems(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.replace("/")}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isReceipt ? "Receipt Scan Results" : "Carbon Scan Result"}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {!isReceipt ? (
        /* ================= SINGLE PRODUCT VIEW ================= */
        <View>
          <View style={styles.card}>
            <Text style={styles.productName}>{productData.product.name}</Text>
            <Text style={styles.categoryText}>Category: {productData.product.category}</Text>

            <View style={styles.carbonBadgeContainer}>
              <Text style={styles.carbonNumber}>{productData.carbon_kg.toFixed(1)}</Text>
              <Text style={styles.carbonUnit}>kg CO2e</Text>
            </View>

            <View style={[styles.tierRow, { borderColor: getTierDetails(productData.tier).color }]}>
              <Ionicons name={getTierDetails(productData.tier).icon as any} size={24} color={getTierDetails(productData.tier).color} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.tierTitle, { color: getTierDetails(productData.tier).color }]}>
                  {getTierDetails(productData.tier).name} (Tier {productData.tier})
                </Text>
                <Text style={styles.tierDesc}>{getTierDetails(productData.tier).desc}</Text>
              </View>
            </View>
          </View>

          <View style={styles.coachSection}>
            <View style={styles.coachHeader}>
              <Ionicons name="sparkles" size={20} color={colors.gold} />
              <Text style={styles.coachTitle}>Eco Twin AI Advice</Text>
            </View>
            <Text style={styles.coachBody}>{productData.eco_twin_advice.advice}</Text>
          </View>

          {productData.eco_twin_advice.alternatives && productData.eco_twin_advice.alternatives.length > 0 && (
            <View style={styles.alternativesSection}>
              <Text style={styles.sectionTitle}>埃及 & Local Swap Recommendations</Text>

              {productData.eco_twin_advice.alternatives.map((alt, idx) => (
                <View key={idx} style={styles.altCard}>
                  <View style={styles.altHeader}>
                    <Text style={styles.altName}>{alt.name}</Text>
                    {alt.sponsored && <Text style={styles.sponsoredBadge}>Local Partner</Text>}
                  </View>

                  <Text style={styles.altSavings}>🌱 Saves {alt.co2_savings.toFixed(1)} kg CO2e</Text>
                  <Text style={styles.altEquiv}>({alt.impact_equivalent})</Text>

                  {alt.affiliate_link ? (
                    <TouchableOpacity
                      style={styles.swapBtn}
                      onPress={() => Linking.openURL(alt.affiliate_link)}
                    >
                      <Text style={styles.swapBtnText}>Buy Egyptian Alternative</Text>
                      <Ionicons name="arrow-forward" size={14} color={colors.bgPrimary} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </View>
      ) : (
        /* ================= RECEIPT VIEW ================= */
        <View>
          {/* Receipt Info Card */}
          <View style={styles.card}>
            <Text style={styles.merchantName}>{receiptData.receipt.merchant_name || "Supermarket"}</Text>
            <Text style={styles.receiptDate}>Date: {receiptData.receipt.receipt_date}</Text>

            <View style={styles.receiptTotalsRow}>
              <View style={styles.totalBox}>
                <Text style={styles.totalVal}>{totalReceiptCo2.toFixed(1)}</Text>
                <Text style={styles.totalLbl}>Total kg CO2e</Text>
              </View>
              <View style={styles.totalBox}>
                <Text style={styles.totalVal}>{receiptItems.length}</Text>
                <Text style={styles.totalLbl}>Items Scanned</Text>
              </View>
              <View style={styles.totalBox}>
                <Text style={styles.totalVal}>EGP {totalReceiptPrice}</Text>
                <Text style={styles.totalLbl}>Total Price</Text>
              </View>
            </View>
            
            <Text style={styles.receiptLoggedDesc}>
              🎉 Scans successfully logged! You earned {receiptItems.length * 3} Eco Coins and updated your streak.
            </Text>
          </View>

          {/* Receipt Items Checklist */}
          <Text style={styles.sectionTitle}>Receipt Breakdown & Swaps</Text>
          <View style={styles.receiptListContainer}>
            {receiptItems.map((item, idx) => {
              const tierInfo = getTierDetails(item.tier);
              const isExpanded = !!expandedItems[idx];
              
              return (
                <View key={idx} style={styles.receiptItemCard}>
                  {/* Main row */}
                  <TouchableOpacity 
                    style={styles.itemMainRow}
                    onPress={() => toggleExpandItem(idx)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.itemMeta}>
                      <Text style={styles.itemNameText}>{item.item_name}</Text>
                      <Text style={styles.itemSubtext}>Qty: {item.quantity} | EGP {item.price}</Text>
                    </View>
                    <View style={styles.itemRight}>
                      <View style={[styles.miniBadge, { backgroundColor: `${tierInfo.color}15` }]}>
                        <Text style={[styles.miniBadgeText, { color: tierInfo.color }]}>
                          {item.carbon_kg.toFixed(1)} kg (Tier {item.tier})
                        </Text>
                      </View>
                      <Ionicons 
                        name={isExpanded ? "chevron-up" : "chevron-down"} 
                        size={18} 
                        color={colors.textSecondary} 
                      />
                    </View>
                  </TouchableOpacity>

                  {/* Alternative swap panel (collapsible) */}
                  {isExpanded && (
                    <View style={styles.swapCollapsePanel}>
                      <View style={styles.divider} />
                      {item.alternative ? (
                        <View style={styles.altDetailBox}>
                          <View style={styles.altHeaderRow}>
                            <View style={styles.leafIconBox}>
                              <Ionicons name="leaf-outline" size={16} color={colors.tierA} />
                            </View>
                            <Text style={styles.altSwapTitle}>Egyptian Alternative Swap</Text>
                          </View>
                          
                          <Text style={styles.altSwapName}>{item.alternative.name}</Text>
                          <Text style={styles.altSavingText}>
                            🌱 Saves <Text style={styles.altSaveBold}>{item.alternative.co2_savings.toFixed(1)} kg CO2e</Text>
                          </Text>
                          
                          {item.alternative.affiliate_link ? (
                            <TouchableOpacity
                              style={styles.altLinkBtn}
                              onPress={() => Linking.openURL(item.alternative!.affiliate_link)}
                            >
                              <Text style={styles.altLinkText}>Order Local Alternative</Text>
                              <Ionicons name="cart-outline" size={14} color={colors.bgPrimary} />
                            </TouchableOpacity>
                          ) : null}
                        </View>
                      ) : (
                        <Text style={styles.noAltText}>No local alternative needed. This item is already eco-friendly!</Text>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* Footer Actions */}
      <View style={styles.footerButtons}>
        {(!isReceipt && productData.tier === "C") && (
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

    {/* Celebration Overlay Modal */}
    {showCelebration && (
      <View style={styles.celebrationOverlay}>
        <View style={styles.celebrationCard}>
          {/* Dynamic floating leaves decoration */}
          <Ionicons name="leaf" size={24} color={colors.tierA} style={[styles.floatingLeaf, { top: 40, left: 30 }]} />
          <Ionicons name="leaf" size={16} color={colors.gold} style={[styles.floatingLeaf, { top: 80, right: 40 }]} />
          <Ionicons name="leaf" size={20} color={colors.tierA} style={[styles.floatingLeaf, { bottom: 120, left: 50 }]} />
          <Ionicons name="leaf" size={18} color={colors.gold} style={[styles.floatingLeaf, { bottom: 60, right: 30 }]} />

          <View style={styles.checkmarkCircle}>
            <Ionicons name="checkmark-circle" size={80} color={colors.tierA} />
          </View>

          <Text style={styles.celebrationTitle}>Emissions Logged!</Text>
          
          <View style={styles.coinsAwardedBadge}>
            <Ionicons name="leaf" size={20} color={colors.gold} style={{ marginRight: 6 }} />
            <Text style={styles.coinsAwardedText}>+{awardedCoins} Eco Coins</Text>
          </View>

          <Text style={styles.celebrationSub}>
            {isReceipt 
              ? `Successfully logged ${receiptItems.length} items to Egypt's Green Initiative.`
              : `Logged to your dynamic carbon passport under Demo User.`
            }
          </Text>

          <TouchableOpacity 
            style={styles.claimBtn}
            onPress={() => setShowCelebration(false)}
            activeOpacity={0.85}
          >
            <Text style={styles.claimBtnText}>Claim Reward</Text>
            <Ionicons name="arrow-forward" size={16} color={colors.bgPrimary} />
          </TouchableOpacity>
        </View>
      </View>
    )}
  </View>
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
  sectionTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: "700", marginBottom: 12, paddingHorizontal: 4 },
  altCard: { backgroundColor: colors.bgCardElevated, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  altHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  altName: { color: colors.textPrimary, fontSize: 15, fontWeight: "700" },
  sponsoredBadge: { color: colors.bgPrimary, backgroundColor: colors.gold, fontSize: 10, fontWeight: "700", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  altSavings: { color: colors.tierA, fontSize: 13, fontWeight: "600", marginBottom: 2 },
  altEquiv: { color: colors.textMuted, fontSize: 12, fontStyle: "italic", marginBottom: 12 },
  swapBtn: { backgroundColor: colors.gold, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, paddingVertical: 10, borderRadius: 8 },
  swapBtnText: { color: colors.bgPrimary, fontWeight: "700", fontSize: 12 },
  
  // Receipt Specific Styling
  merchantName: { color: colors.textPrimary, fontSize: 20, fontWeight: "700", textAlign: "center", marginBottom: 4 },
  receiptDate: { color: colors.textMuted, fontSize: 13, marginBottom: 18 },
  receiptTotalsRow: { flexDirection: "row", justifyContent: "space-between", width: "100%", borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border, paddingVertical: 16, marginVertical: 8 },
  totalBox: { flex: 1, alignItems: "center" },
  totalVal: { fontSize: 18, fontWeight: "700", color: colors.gold },
  totalLbl: { fontSize: 10, color: colors.textSecondary, marginTop: 4 },
  receiptLoggedDesc: { fontSize: 12, color: colors.sageLight, textAlign: "center", lineHeight: 18, marginTop: 12, paddingHorizontal: 10, fontWeight: "600" },
  
  receiptListContainer: { marginBottom: 24 },
  receiptItemCard: { backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border, borderRadius: 16, marginBottom: 10, overflow: "hidden" },
  itemMainRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 14 },
  itemMeta: { flex: 1, marginRight: 12 },
  itemNameText: { fontSize: 14, fontWeight: "700", color: colors.textPrimary, marginBottom: 4 },
  itemSubtext: { fontSize: 11, color: colors.textMuted },
  itemRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  miniBadge: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 8 },
  miniBadgeText: { fontSize: 11, fontWeight: "600" },
  
  swapCollapsePanel: { padding: 14, paddingTop: 0 },
  divider: { height: 1, backgroundColor: colors.border, marginBottom: 12 },
  altDetailBox: { backgroundColor: colors.bgCardElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12 },
  altHeaderRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  leafIconBox: { backgroundColor: `${colors.tierA}15`, width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  altSwapTitle: { fontSize: 12, fontWeight: "700", color: colors.textSecondary },
  altSwapName: { fontSize: 14, fontWeight: "700", color: colors.textPrimary, marginBottom: 4 },
  altSavingText: { fontSize: 12, color: colors.textSecondary, marginBottom: 12 },
  altSaveBold: { color: colors.tierA, fontWeight: "700" },
  altLinkBtn: { backgroundColor: colors.gold, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, paddingVertical: 8, borderRadius: 8 },
  altLinkText: { color: colors.bgPrimary, fontSize: 12, fontWeight: "700" },
  noAltText: { fontSize: 12, color: colors.textMuted, fontStyle: "italic", textAlign: "center" },

  footerButtons: { gap: 12 },
  primaryAction: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8, paddingVertical: 14, borderRadius: 28 },
  actionText: { fontWeight: "700", fontSize: 14 },
  secondaryAction: { borderWidth: 1, borderColor: colors.border, paddingVertical: 14, borderRadius: 28, alignItems: "center" },
  secondaryActionText: { color: colors.textSecondary, fontWeight: "600" },
  
  // Celebration Overlay Styles
  celebrationOverlay: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(13, 31, 23, 0.95)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
    padding: 24,
  },
  celebrationCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: colors.gold,
    padding: 32,
    alignItems: "center",
    width: "100%",
    maxWidth: 340,
    position: "relative",
  },
  floatingLeaf: {
    position: "absolute",
    opacity: 0.3,
  },
  checkmarkCircle: {
    marginBottom: 20,
    shadowColor: colors.tierA,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  celebrationTitle: {
    fontSize: 22,
    fontFamily: fonts.serif,
    color: colors.textPrimary,
    textAlign: "center",
    marginBottom: 12,
  },
  coinsAwardedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(232, 196, 106, 0.12)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(232, 196, 106, 0.3)",
    marginBottom: 16,
  },
  coinsAwardedText: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.gold,
  },
  celebrationSub: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 24,
  },
  claimBtn: {
    backgroundColor: colors.gold,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 14,
    width: "100%",
  },
  claimBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.bgPrimary,
    marginRight: 6,
  },
});
