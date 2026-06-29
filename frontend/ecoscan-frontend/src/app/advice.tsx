import { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Animated,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { EcoScanAPI } from "@/services/api";
import { AuthStorage } from "@/services/authStorage";

function getStreakTier(s: number) {
  if (s >= 30) return { label: "Legend", color: "#FF6B35", icon: "trophy", glow: "#FF6B3540" };
  if (s >= 14) return { label: "Champion", color: "#C0A050", icon: "shield-checkmark", glow: "#C0A05040" };
  if (s >= 7) return { label: "Dedicated", color: colors.sageLight, icon: "medal", glow: "rgba(168,194,160,0.3)" };
  if (s >= 3) return { label: "Getting Started", color: colors.gold, icon: "flame", glow: `${colors.gold}30` };
  return { label: "Newcomer", color: colors.textMuted, icon: "leaf-outline", glow: "transparent" };
}

export default function AdviceScreen() {
  const router = useRouter();
  const [userId, setUserId] = useState<number>(1);
  const [advice, setAdvice] = useState<{ advice: string; tip: string } | null>(null);
  const [collected, setCollected] = useState(false);
  const [streak, setStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [loading, setLoading] = useState(true);
  const [collecting, setCollecting] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const celebOpacity = useRef(new Animated.Value(0)).current;

  const loadAdvice = useCallback(async () => {
    try {
      const u = await AuthStorage.getUser();
      const uid = u?.id || 1;
      setUserId(uid);
      setCoinsEarned(u?.eco_coins || 0);
      const res = await EcoScanAPI.getDailyAdvice(uid);
      setAdvice(res.advice);
      setCollected(res.collected);
      setStreak(res.streak);
      setLongestStreak(res.longest_streak);

      if (res.streak === 0 && !res.collected) {
        setShowCelebration(true);
        Animated.sequence([
          Animated.timing(celebOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.delay(3000),
          Animated.timing(celebOpacity, { toValue: 0, duration: 500, useNativeDriver: true }),
        ]).start(() => setShowCelebration(false));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAdvice(); }, [loadAdvice]);

  const handleCollect = async () => {
    if (collecting) return;
    setCollecting(true);
    try {
      const res = await EcoScanAPI.collectDailyAdvice(userId);
      setCollected(true);
      setStreak(res.streak);
      setCoinsEarned((c) => c + res.coins_earned + res.weekly_bonus + res.monthly_bonus);

      Animated.sequence([
        Animated.timing(bounceAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.timing(bounceAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
      ]).start();

      if (res.weekly_bonus > 0) {
        Alert.alert("🔥 Weekly Streak Bonus!", `You earned +${res.weekly_bonus} bonus Eco Coins for a 7-day streak!`);
      }
      if (res.monthly_bonus > 0) {
        Alert.alert("🏆 Monthly Streak Bonus!", `You earned +${res.monthly_bonus} bonus Eco Coins for a 30-day streak!`);
      }
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setCollecting(false);
    }
  };

  const handleStartQuiz = () => router.push("/quiz");

  const tier = getStreakTier(streak);

  if (loading) {
    return (
      <View style={s.loadingBox}>
        <ActivityIndicator color={colors.gold} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={s.root} edges={["top", "bottom"]}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Daily Eco Advice</Text>
        <View style={s.coinBadge}>
          <Ionicons name="star" size={14} color={colors.gold} />
          <Text style={s.coinBadgeText}>{coinsEarned}</Text>
        </View>
      </View>

      {/* Celebration Overlay */}
      {showCelebration && (
        <Animated.View style={[s.celebOverlay, { opacity: celebOpacity }]}>
          <View style={s.celebContent}>
            <View style={s.celebIconWrap}>
              <Ionicons name="leaf" size={40} color={colors.sage} />
            </View>
            <Text style={s.celebTitle}>Welcome to Daily Advice! 🌱</Text>
            <Text style={s.celebSub}>
              Come back every day for a new eco tip,{"\n"}build your streak, and earn coins!
            </Text>
          </View>
        </Animated.View>
      )}

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Streak Card */}
        <View style={[s.streakCard, { borderColor: tier.color + "40" }]}>
          <View style={s.streakRow}>
            <View style={s.streakItem}>
              <View style={[s.streakIconWrap, { backgroundColor: tier.glow }]}>
                <Ionicons name={tier.icon as any} size={24} color={tier.color} />
              </View>
              <Text style={[s.streakCount, { color: tier.color }]}>{streak}</Text>
              <Text style={s.streakLabel}>day streak</Text>
            </View>
            <View style={s.streakDivider} />
            <View style={s.streakItem}>
              <Ionicons name="trophy" size={22} color={colors.gold} />
              <Text style={s.streakCount}>{longestStreak}</Text>
              <Text style={s.streakLabel}>best streak</Text>
            </View>
          </View>
          <View style={[s.tierBadge, { backgroundColor: tier.glow, borderColor: tier.color + "30" }]}>
            <Ionicons name={tier.icon as any} size={12} color={tier.color} />
            <Text style={[s.tierText, { color: tier.color }]}>{tier.label}</Text>
          </View>
          {streak >= 7 && (
            <View style={s.bonusRow}>
              <Ionicons name="gift" size={14} color={colors.gold} />
              <Text style={s.bonusText}>
                {streak >= 30 ? "🏆 Monthly bonus claimed! Come back tomorrow for more!"
                : streak >= 14 ? "🔥 Champion tier! Keep going for 30-day Legend!"
                : "✅ Weekly bonus unlocked! Next bonus at 14 days"}
              </Text>
            </View>
          )}
          {streak === 1 && (
            <View style={s.firstDayBadge}>
              <Ionicons name="sparkles" size={14} color={colors.gold} />
              <Text style={s.firstDayText}>First day done! Come back tomorrow to keep it going 🔥</Text>
            </View>
          )}
        </View>

        {/* Advice Card */}
        <View style={s.adviceCard}>
          <View style={s.adviceIconWrap}>
            <Ionicons name="leaf" size={28} color={colors.sage} />
          </View>
          <Text style={s.adviceTitle}>Today's Eco Tip</Text>
          <Text style={s.adviceText}>{advice?.advice}</Text>

          {advice?.tip && (
            <View style={s.tipBox}>
              <Ionicons name="bulb" size={14} color={colors.gold} />
              <Text style={s.tipText}>{advice.tip}</Text>
            </View>
          )}

          <Animated.View style={{ transform: [{ scale: bounceAnim }], width: "100%" }}>
            <TouchableOpacity
              style={[s.collectBtn, collected && s.collectBtnDone]}
              onPress={handleCollect}
              disabled={collected || collecting}
              activeOpacity={0.85}
            >
              {collecting ? (
                <ActivityIndicator color={colors.bgPrimary} size="small" />
              ) : collected ? (
                <>
                  <Ionicons name="checkmark-circle" size={18} color={colors.bgPrimary} />
                  <Text style={s.collectBtnText}>Collected +1 Coin</Text>
                </>
              ) : (
                <>
                  <Ionicons name="leaf" size={18} color={colors.bgPrimary} />
                  <Text style={s.collectBtnText}>Collect +1 Eco Coin</Text>
                </>
              )}
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* Quiz Card */}
        <TouchableOpacity style={s.quizCard} onPress={handleStartQuiz} activeOpacity={0.85}>
          <View style={s.quizLeft}>
            <View style={s.quizIconWrap}>
              <Ionicons name="help-circle" size={22} color={colors.gold} />
            </View>
            <View style={s.quizInfo}>
              <Text style={s.quizTitle}>Eco Quiz</Text>
              <Text style={s.quizDesc}>Test your eco knowledge & earn up to 10 coins!</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgPrimary },
  loadingBox: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.bgPrimary },
  scroll: { paddingHorizontal: 20, paddingBottom: 50, paddingTop: 8 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 6,
  },
  backBtn: {
    padding: 8,
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerTitle: {
    fontFamily: "PlayfairDisplay_700Bold",
    fontSize: 20,
    color: colors.textPrimary,
  },
  coinBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(232,196,106,0.12)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(232,196,106,0.2)",
  },
  coinBadgeText: { fontSize: 13, fontWeight: "700", color: colors.gold },

  celebOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 50,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  celebContent: {
    backgroundColor: colors.bgCard,
    borderRadius: 24,
    padding: 32,
    alignItems: "center",
    marginHorizontal: 40,
    borderWidth: 1,
    borderColor: colors.gold + "40",
  },
  celebIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(143,168,136,0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  celebTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.textPrimary,
    textAlign: "center",
    marginBottom: 8,
  },
  celebSub: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },

  streakCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    marginBottom: 20,
    alignItems: "center",
  },
  streakRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 24,
  },
  streakItem: { alignItems: "center", gap: 4 },
  streakIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  streakCount: { fontSize: 32, fontWeight: "800" },
  streakLabel: { fontSize: 11, color: colors.textMuted, fontWeight: "600" },
  streakDivider: { width: 1, height: 44, backgroundColor: colors.border },
  tierBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 10,
  },
  tierText: { fontSize: 11, fontWeight: "700" },
  bonusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 14,
    backgroundColor: "rgba(232,196,106,0.1)",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  bonusText: { fontSize: 12, fontWeight: "600", color: colors.gold, textAlign: "center" },
  firstDayBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 12,
    backgroundColor: "rgba(232,196,106,0.08)",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  firstDayText: { fontSize: 11, color: colors.gold, fontWeight: "600", flex: 1 },

  adviceCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 24,
    alignItems: "center",
    marginBottom: 20,
  },
  adviceIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(143,168,136,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  adviceTitle: { fontSize: 17, fontWeight: "700", color: colors.textPrimary, marginBottom: 12 },
  adviceText: {
    fontSize: 15,
    color: colors.textSecondary,
    lineHeight: 24,
    textAlign: "center",
    marginBottom: 16,
  },
  tipBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "rgba(232,196,106,0.08)",
    padding: 14,
    borderRadius: 14,
    marginBottom: 20,
    width: "100%",
  },
  tipText: { flex: 1, fontSize: 12, color: colors.textSecondary, lineHeight: 18 },
  collectBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.sage,
    paddingVertical: 14,
    borderRadius: 14,
    width: "100%",
  },
  collectBtnDone: { backgroundColor: colors.tierA },
  collectBtnText: { fontSize: 15, fontWeight: "700", color: colors.bgPrimary },

  quizCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  quizLeft: { flexDirection: "row", alignItems: "center", gap: 14, flex: 1 },
  quizIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(232,196,106,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  quizInfo: { flex: 1 },
  quizTitle: { fontSize: 15, fontWeight: "700", color: colors.textPrimary, marginBottom: 2 },
  quizDesc: { fontSize: 11, color: colors.textMuted, lineHeight: 16 },
});
