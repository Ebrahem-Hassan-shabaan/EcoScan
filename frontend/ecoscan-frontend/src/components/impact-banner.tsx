import { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { EcoScanAPI, FarmStateResult } from "@/services/api";
import { AuthStorage } from "@/services/authStorage";
import { onCoinsChanged } from "@/services/coinEvents";

import { useNavigation } from "expo-router";

const PLANT_IMAGE = require("../../assets/images/plant-monstera.png");

const CARD_HEIGHT = 270;
const PLANT_OVERFLOW_TOP = 90;

const { width, height } = Dimensions.get("window");
// iPhone Pro Max dimensions: 11 Pro Max (414 x 896), 12-14 Pro Max (428 x 926), 15-16 Pro Max (430 x 932)
const isProMax = height >= 896 && width >= 414;

export default function ImpactBanner() {
  const [farmState, setFarmState] = useState<FarmStateResult | null>(null);
  const [userName, setUserName] = useState("Demo User");
  const [loading, setLoading] = useState(true);
  const navigation = useNavigation();

  const loadData = async () => {
    try {
      const loggedInUser = await AuthStorage.getUser();
      const userId = loggedInUser?.id || 1;

      const farm = await EcoScanAPI.getFarmState(userId);
      setFarmState(farm);

      const user = await EcoScanAPI.getUserStats(userId);
      setUserName(user.user.name);
    } catch (err) {
      console.error("Error loading impact banner stats:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 0);

    const unsubscribe = navigation.addListener("focus", () => {
      loadData();
    });

    const unsubCoins = onCoinsChanged(() => {
      loadData();
    });

    return () => {
      clearTimeout(timer);
      unsubscribe();
      unsubCoins();
    };
  }, [navigation]);

  if (loading) {
    return (
      <View style={[styles.outerWrap, styles.loadingWrap]}>
        <ActivityIndicator color={colors.gold} size="small" />
      </View>
    );
  }

  return (
    <View style={styles.outerWrap}>
      {/* Background card */}
      <View style={styles.card}>
        <View style={styles.contentColumn}>
          {/* Header Tier Info */}
          <View style={styles.topRow}>
            <Ionicons
              name="leaf"
              size={14}
              color={colors.bgPrimary}
              style={{ marginRight: 2 }}
            />
            <Text style={styles.scoreText}>
              {farmState
                ? `Tier ${farmState.total_carbon_scanned <= 20 ? "A" : farmState.total_carbon_scanned <= 50 ? "B" : "C"} — ${farmState.tier}`
                : "Tier A — Green Pioneer"}
            </Text>
          </View>

          {/* Trendy Stats Grid */}
          <View style={styles.statsGrid}>
            {/* Streak stat */}
            <View style={styles.statCard}>
              <View
                style={[
                  styles.iconContainer,
                  { backgroundColor: "rgba(232, 137, 63, 0.15)" },
                ]}
              >
                <Ionicons name="flame" size={15} color={colors.flame} />
              </View>
              <Text style={[styles.statNumber, { color: colors.flame }]}>
                {farmState?.streak || 0}d
              </Text>
              <Text style={styles.statLabel}>Streak</Text>
            </View>

            {/* Eco Coins stat */}
            <View style={styles.statCard}>
              <View
                style={[
                  styles.iconContainer,
                  { backgroundColor: "rgba(232, 196, 106, 0.15)" },
                ]}
              >
                <Ionicons name="leaf" size={15} color={colors.gold} />
              </View>
              <Text style={[styles.statNumber, { color: colors.gold }]}>
                {farmState?.eco_coins || 0}
              </Text>
              <Text style={styles.statLabel}>Eco Coins</Text>
            </View>

            {/* Impact stat */}
            <View style={styles.statCard}>
              <View
                style={[
                  styles.iconContainer,
                  { backgroundColor: "rgba(127, 176, 105, 0.15)" },
                ]}
              >
                <Ionicons name="earth" size={15} color={colors.tierA} />
              </View>
              <Text style={[styles.statNumber, { color: colors.tierA }]}>
                {farmState?.total_carbon_scanned || 0}kg
              </Text>
              <Text style={styles.statLabel}>Impact</Text>
            </View>

            {/* Challenges stat */}
            <View style={styles.statCard}>
              <View
                style={[
                  styles.iconContainer,
                  { backgroundColor: "rgba(127, 176, 105, 0.15)" },
                ]}
              >
                <Ionicons name="trophy" size={15} color={colors.tierA} />
              </View>
              <Text style={[styles.statNumber, { color: colors.tierA }]}>
                {farmState?.challenges_joined || 0}
              </Text>
              <Text style={styles.statLabel}>Challenges</Text>
            </View>
          </View>

          {/* User info at bottom */}
          <View style={styles.clientRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{userName.charAt(0)}</Text>
            </View>

            <View>
              <Text style={styles.clientName}>{userName}</Text>
              <Text style={styles.clientRole}>
                {farmState?.streak
                  ? `${farmState.streak}-day streak`
                  : "Active member"}
              </Text>
            </View>
          </View>
        </View>

        {/* Right side layout spacing for monstera leaf */}
        <View style={styles.rightSpacer} />
      </View>

      {/* Monstera clip mask image */}
      <View style={styles.plantClipMask} pointerEvents="none">
        <Image
          source={PLANT_IMAGE}
          style={styles.plantImage}
          resizeMode="contain"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    marginHorizontal: 20,
    marginTop: 70,
    position: "relative",
  },
  loadingWrap: {
    height: CARD_HEIGHT,
    backgroundColor: colors.bgCard,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    backgroundColor: colors.sage,
    borderRadius: 22,
    paddingHorizontal: 20,
    paddingVertical: isProMax ? 40 : 35,
    minHeight: CARD_HEIGHT,
    flexDirection: "row",
  },
  contentColumn: {
    flex: 1,
    paddingRight: 10,
    zIndex: 2,
    justifyContent: "space-between",
  },
  rightSpacer: {
    width: "30%",
  },
  plantClipMask: {
    position: "absolute",
    right: 0,
    top: -PLANT_OVERFLOW_TOP,
    width: "44%",
    height: CARD_HEIGHT + PLANT_OVERFLOW_TOP + 50,
    overflow: "hidden",
    zIndex: 10,
  },
  plantImage: {
    position: "absolute",
    width: 390,
    height: 420,
    left: -35,
    bottom: -23,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  scoreText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.bgPrimary,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 8,
    columnGap: 4,
    marginVertical: 12,
  },
  statCard: {
    width: "48%",
    backgroundColor: "rgba(13, 31, 23, 0.72)",
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  iconContainer: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  statNumber: {
    fontSize: 15,
    fontWeight: "800",
    marginTop: 2,
  },
  statLabel: {
    fontSize: 8,
    fontWeight: "700",
    color: "rgba(245, 243, 230, 0.65)",
    marginTop: 1,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  clientRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 2,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bgPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.gold,
  },
  clientName: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.bgPrimary,
  },
  clientRole: {
    fontSize: 10,
    color: "rgba(13,31,23,0.7)",
    fontWeight: "500",
    marginTop: 1,
  },
});
