import { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import {
  EcoScanAPI,
  JourneyLesson,
  JourneyProgressResult,
  JourneySubmitResult,
} from "@/services/api";
import { AuthStorage } from "@/services/authStorage";
import { onCoinsChanged } from "@/services/coinEvents";
import {
  CorrectResultModal,
  DayPickerModal,
  LessonInfoModal,
  QuestionModal,
  WrongResultModal,
} from "@/components/journey/JourneyModals";

const TOTAL_DAYS = 30;

export default function AdviceScreen() {
  const router = useRouter();
  const [userId, setUserId] = useState(1);
  const [coins, setCoins] = useState(0);
  const [progress, setProgress] = useState<JourneyProgressResult | null>(null);
  const [lesson, setLesson] = useState<JourneyLesson | null>(null);
  const [result, setResult] = useState<JourneySubmitResult | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [infoVisible, setInfoVisible] = useState(false);
  const [questionVisible, setQuestionVisible] = useState(false);
  const [correctVisible, setCorrectVisible] = useState(false);
  const [wrongVisible, setWrongVisible] = useState(false);
  const [hasAutoOpened, setHasAutoOpened] = useState(false);

  const completed = progress?.lessons_completed || 0;
  const percent = Math.min(100, (completed / TOTAL_DAYS) * 100);
  const availableDay = useMemo(
    () => progress?.days.find((day) => day.status === "available")?.day,
    [progress]
  );

  const loadProgress = useCallback(async (refreshCoins = false) => {
    try {
      const user = await AuthStorage.getUser();
      const uid = user?.id || 1;
      setUserId(uid);
      if (refreshCoins) {
        try {
          const stats = await EcoScanAPI.getUserStats(uid);
          setCoins(stats.user.eco_coins);
        } catch {
          setCoins(user?.eco_coins || 0);
        }
      } else {
        setCoins(user?.eco_coins || 0);
      }
      const nextProgress = await EcoScanAPI.getJourneyProgress(uid);
      setProgress(nextProgress);

      if (!hasAutoOpened && nextProgress.can_open_today) {
        setPickerVisible(true);
        setHasAutoOpened(true);
      }
    } catch (err: any) {
      Alert.alert("Eco Journey", err.message || "Could not load your journey.");
    } finally {
      setLoading(false);
    }
  }, [hasAutoOpened]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadProgress(true);
    }, 0);
    const unsubCoins = onCoinsChanged(() => { loadProgress(true); });
    return () => { clearTimeout(timer); unsubCoins(); };
  }, [loadProgress]);

  const openLesson = async (day: number) => {
    try {
      const nextLesson = await EcoScanAPI.getJourneyLesson(userId, day);
      setLesson(nextLesson);
      setSelectedIndex(null);
      setPickerVisible(false);
      setInfoVisible(true);
    } catch (err: any) {
      Alert.alert("Eco Journey", err.message || "This day is not available yet.");
    }
  };

  const submitAnswer = async () => {
    if (!lesson || selectedIndex === null || submitting) return;
    setSubmitting(true);
    try {
      const answerResult = await EcoScanAPI.submitJourneyAnswer(userId, lesson.day, selectedIndex);
      setResult(answerResult);
      setQuestionVisible(false);
      if (answerResult.correct) {
        try {
          const result = await EcoScanAPI.updateEcoCoins(userId, answerResult.coins_awarded, "award");
          setCoins(result.eco_coins);
        } catch {
          setCoins((value) => value + answerResult.coins_awarded);
        }
        setCorrectVisible(true);
      } else {
        setWrongVisible(true);
      }
    } catch (err: any) {
      Alert.alert("Eco Journey", err.message || "Could not submit your answer.");
    } finally {
      setSubmitting(false);
    }
  };

  const closeResult = async () => {
    setCorrectVisible(false);
    setWrongVisible(false);
    setLesson(null);
    setResult(null);
    await loadProgress();
  };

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
        <Text style={s.headerTitle}>Eco Journey</Text>
        <View style={s.coinBadge}>
          <Ionicons name="star" size={14} color={colors.gold} />
          <Text style={s.coinBadgeText}>{coins}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.howCard}>
          {[
            { icon: "book-outline" as const, label: "Read" },
            { icon: "help-circle-outline" as const, label: "Answer" },
            { icon: "star-outline" as const, label: "Earn coins" },
          ].map((item, index) => (
            <View key={item.label} style={s.stepItem}>
              <View style={s.stepIcon}>
                <Ionicons name={item.icon} size={20} color={colors.gold} />
              </View>
              <Text style={s.stepLabel}>{item.label}</Text>
              {index < 2 && <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />}
            </View>
          ))}
        </View>

        <View style={s.progressCard}>
          <View style={s.cardHeader}>
            <View>
              <Text style={s.cardTitle}>Journey Progress</Text>
              <Text style={s.cardSub}>{completed} / {TOTAL_DAYS} lessons completed</Text>
            </View>
            {availableDay ? (
              <View style={s.todayPill}>
                <Ionicons name="play" size={11} color={colors.bgPrimary} />
                <Text style={s.todayText}>Day {availableDay}</Text>
              </View>
            ) : (
              <View style={s.waitPill}>
                <Ionicons name="time" size={11} color={colors.gold} />
                <Text style={s.waitText}>{completed >= TOTAL_DAYS ? "Complete" : "Tomorrow"}</Text>
              </View>
            )}
          </View>
          <View style={s.progressTrack}>
            <View style={[s.progressFill, { width: `${percent}%` }]} />
          </View>
          <View style={s.milestones}>
            {[7, 15, 30].map((day) => (
              <View key={day} style={[s.milestone, completed >= day && s.milestoneDone]}>
                <Ionicons name={completed >= day ? "checkmark" : "flag-outline"} size={12} color={completed >= day ? colors.bgPrimary : colors.textMuted} />
                <Text style={[s.milestoneText, completed >= day && s.milestoneTextDone]}>Day {day}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={s.chainCard}>
          <View style={s.chainIcon}>
            <Ionicons name="bulb" size={25} color={colors.gold} />
          </View>
          <View style={s.chainCopy}>
            <Text style={s.cardTitle}>Insight Chain</Text>
            <Text style={s.cardSub}>Consecutive correct lesson answers</Text>
          </View>
          <View style={s.chainStats}>
            <Text style={s.chainValue}>{progress?.insight_chain || 0}</Text>
            <Text style={s.chainBest}>Best {progress?.best_insight_chain || 0}</Text>
          </View>
        </View>

        <TouchableOpacity style={s.mapBtn} onPress={() => setPickerVisible(true)} activeOpacity={0.85}>
          <Ionicons name="map" size={18} color={colors.bgPrimary} />
          <Text style={s.mapBtnText}>Open Day Map</Text>
        </TouchableOpacity>
      </ScrollView>

      <DayPickerModal
        visible={pickerVisible}
        days={progress?.days || []}
        onClose={() => setPickerVisible(false)}
        onSelectDay={openLesson}
      />
      <LessonInfoModal
        visible={infoVisible}
        lesson={lesson}
        onClose={() => setInfoVisible(false)}
        onContinue={() => {
          setInfoVisible(false);
          setQuestionVisible(true);
        }}
      />
      <QuestionModal
        visible={questionVisible}
        lesson={lesson}
        selectedIndex={selectedIndex}
        submitting={submitting}
        onSelect={setSelectedIndex}
        onSubmit={submitAnswer}
        onClose={() => setQuestionVisible(false)}
      />
      <CorrectResultModal visible={correctVisible} result={result} onClose={closeResult} />
      <WrongResultModal visible={wrongVisible} result={result} onClose={closeResult} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgPrimary },
  loadingBox: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.bgPrimary },
  scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 48 },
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
  headerTitle: { fontSize: 21, fontWeight: "800", color: colors.textPrimary },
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
  coinBadgeText: { fontSize: 13, fontWeight: "800", color: colors.gold },
  howCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepItem: { flexDirection: "row", alignItems: "center", gap: 7 },
  stepIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(232,196,106,0.1)",
  },
  stepLabel: { color: colors.textPrimary, fontSize: 12, fontWeight: "800" },
  progressCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    marginBottom: 16,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 15 },
  cardTitle: { fontSize: 17, color: colors.textPrimary, fontWeight: "800", marginBottom: 3 },
  cardSub: { fontSize: 12, color: colors.textMuted, lineHeight: 17 },
  todayPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.gold,
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  todayText: { color: colors.bgPrimary, fontSize: 11, fontWeight: "800" },
  waitPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(232,196,106,0.08)",
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  waitText: { color: colors.gold, fontSize: 11, fontWeight: "800" },
  progressTrack: { height: 9, backgroundColor: colors.bgCardElevated, borderRadius: 8, overflow: "hidden", marginBottom: 14 },
  progressFill: { height: "100%", backgroundColor: colors.tierA, borderRadius: 8 },
  milestones: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  milestone: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: colors.bgCardElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  milestoneDone: { backgroundColor: colors.tierA, borderColor: colors.tierA },
  milestoneText: { fontSize: 11, color: colors.textMuted, fontWeight: "800" },
  milestoneTextDone: { color: colors.bgPrimary },
  chainCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(232,196,106,0.18)",
    padding: 18,
    marginBottom: 16,
  },
  chainIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(232,196,106,0.1)",
  },
  chainCopy: { flex: 1 },
  chainStats: { alignItems: "center" },
  chainValue: { fontSize: 30, fontWeight: "900", color: colors.gold },
  chainBest: { fontSize: 11, color: colors.textMuted, fontWeight: "800" },
  mapBtn: {
    backgroundColor: colors.gold,
    borderRadius: 15,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  mapBtnText: { color: colors.bgPrimary, fontSize: 15, fontWeight: "900" },
});
