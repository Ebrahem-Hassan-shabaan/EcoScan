import { useState, useEffect, useCallback } from "react";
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
import { EcoScanAPI, QuizQuestion, QuizReviewItem, QuizSubmitResult } from "@/services/api";
import { AuthStorage } from "@/services/authStorage";

export default function QuizScreen() {
  const router = useRouter();
  const [userId, setUserId] = useState<number>(1);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizSubmitResult | null>(null);

  const startQuiz = useCallback(async () => {
    try {
      const u = await AuthStorage.getUser();
      const uid = u?.id || 1;
      setUserId(uid);
      const res = await EcoScanAPI.startQuiz(uid);
      setSessionId(res.session_id);
      setQuestions(res.questions);
      setAnswers(new Array(res.questions.length).fill(-1));
    } catch (e: any) {
      Alert.alert("Error", e.message);
      router.back();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { startQuiz(); }, [startQuiz]);

  const handleSelectOption = (optionIndex: number) => {
    if (result) return;
    const newAnswers = [...answers];
    newAnswers[currentQ] = optionIndex;
    setAnswers(newAnswers);
  };

  const handleNext = () => {
    if (currentQ < questions.length - 1) setCurrentQ(currentQ + 1);
  };

  const handlePrev = () => {
    if (currentQ > 0) setCurrentQ(currentQ - 1);
  };

  const handleSubmit = async () => {
    const unanswered = answers.filter((a) => a === -1).length;
    if (unanswered > 0) {
      Alert.alert("Incomplete", `You have ${unanswered} unanswered question(s). Answer all to submit.`);
      return;
    }
    setSubmitting(true);
    try {
      const res = await EcoScanAPI.submitQuiz(userId, sessionId!, answers);
      setResult(res);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewQuestion = (idx: number) => {
    setCurrentQ(idx);
  };

  if (loading) {
    return (
      <View style={s.loadingBox}>
        <ActivityIndicator color={colors.gold} size="large" />
      </View>
    );
  }

  // ─── RESULT + REVIEW SCREEN ─────────────────────────────────────────────
  if (result) {
    const correctCount = result.review.filter((r) => r.correct).length;
    const wrongCount = result.total - correctCount;

    return (
      <SafeAreaView style={s.root} edges={["top", "bottom"]}>
        <View style={s.header}>
          <TouchableOpacity style={s.backBtn} onPress={() => router.push("/advice")}>
            <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={s.headerTitle}>Quiz Results</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          {/* Score Card */}
          <View style={s.resultCard}>
            <View style={[s.resultIconWrap, result.passed ? s.resultPass : s.resultFail]}>
              <Ionicons
                name={result.passed ? "trophy" : "sad-outline"}
                size={36}
                color={result.passed ? colors.gold : colors.textMuted}
              />
            </View>
            <Text style={s.resultTitle}>{result.passed ? "Amazing!" : "Good Effort!"}</Text>
            <Text style={s.resultScore}>
              <Text style={{ color: colors.gold }}>{result.score}</Text>
              <Text style={{ color: colors.textMuted }}>/{result.total}</Text>
            </Text>
            <View style={s.resultStatsRow}>
              <View style={[s.statBadge, { backgroundColor: "rgba(127,176,105,0.1)" }]}>
                <Ionicons name="checkmark-circle" size={14} color={colors.tierA} />
                <Text style={[s.statText, { color: colors.tierA }]}>{correctCount} correct</Text>
              </View>
              {wrongCount > 0 && (
                <View style={[s.statBadge, { backgroundColor: "rgba(217,83,79,0.08)" }]}>
                  <Ionicons name="close-circle" size={14} color="#d9534f" />
                  <Text style={[s.statText, { color: "#d9534f" }]}>{wrongCount} wrong</Text>
                </View>
              )}
            </View>
            {result.coins_awarded > 0 && (
              <View style={s.coinsEarnedBadge}>
                <Ionicons name="star" size={16} color={colors.gold} />
                <Text style={s.coinsEarnedText}>+{result.coins_awarded} Eco Coins</Text>
              </View>
            )}
          </View>

          {/* Review Each Question */}
          <Text style={s.reviewSectionTitle}>Review Your Answers</Text>
          {result.review.map((item, idx) => (
            <TouchableOpacity
              key={idx}
              style={[s.reviewCard, item.correct ? s.reviewCorrect : s.reviewWrong]}
              onPress={() => handleReviewQuestion(idx)}
              activeOpacity={0.85}
            >
              <View style={s.reviewHeader}>
                <View style={s.reviewNum}>
                  <Text style={s.reviewNumText}>{idx + 1}</Text>
                </View>
                <Ionicons
                  name={item.correct ? "checkmark-circle" : "close-circle"}
                  size={20}
                  color={item.correct ? colors.tierA : "#d9534f"}
                />
              </View>
              <Text style={s.reviewQuestion}>{item.question}</Text>

              {/* User's answer */}
              <View style={[s.reviewAnswerRow, item.correct ? s.reviewAnswerCorrect : s.reviewAnswerWrong]}>
                <Text style={s.reviewAnswerLabel}>{item.correct ? "Your answer (correct)" : "Your answer"}</Text>
                <Text style={[s.reviewAnswerText, !item.correct && { color: "#d9534f" }]}>
                  {item.options[item.userAnswer]}
                </Text>
              </View>

              {/* Correct answer if wrong */}
              {!item.correct && (
                <View style={s.reviewCorrectRow}>
                  <Text style={s.reviewAnswerLabel}>Correct answer</Text>
                  <Text style={s.reviewCorrectText}>{item.options[item.correctIndex]}</Text>
                </View>
              )}

              {/* Explanation */}
              {item.explanation ? (
                <View style={s.explanationRow}>
                  <Ionicons name="bulb" size={14} color={colors.gold} />
                  <Text style={s.explanationText}>{item.explanation}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          ))}

          <TouchableOpacity style={s.doneBtn} onPress={() => router.push("/advice")}>
            <Ionicons name="arrow-back" size={16} color={colors.bgPrimary} />
            <Text style={s.doneBtnText}>Back to Advice</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ─── QUIZ QUESTIONS ──────────────────────────────────────────────────────
  const q = questions[currentQ];
  const progress = ((currentQ + 1) / questions.length) * 100;
  const canSubmit = currentQ === questions.length - 1 && answers.every((a) => a !== -1);

  return (
    <SafeAreaView style={s.root} edges={["top", "bottom"]}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Eco Quiz</Text>
        <View style={{ width: 36 }} />
      </View>

      <View style={s.progressTrack}>
        <View style={[s.progressFill, { width: `${progress}%` }]} />
      </View>
      <Text style={s.progressText}>
        Question {currentQ + 1} of {questions.length}
      </Text>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.questionCard}>
          <Text style={s.questionText}>{q?.question}</Text>
          {q?.options.map((option, idx) => {
            const selected = answers[currentQ] === idx;
            return (
              <TouchableOpacity
                key={idx}
                style={[s.optionBtn, selected && s.optionSelected]}
                onPress={() => handleSelectOption(idx)}
                activeOpacity={0.75}
              >
                <View style={[s.radio, selected && s.radioSelected]}>
                  {selected && <View style={s.radioInner} />}
                </View>
                <Text style={[s.optionText, selected && s.optionTextSelected]}>{option}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <View style={s.bottomBar}>
        <TouchableOpacity
          style={[s.navBtn, currentQ === 0 && s.navBtnDisabled]}
          onPress={handlePrev}
          disabled={currentQ === 0}
        >
          <Ionicons name="chevron-back" size={18} color={currentQ === 0 ? colors.textMuted : colors.textPrimary} />
          <Text style={[s.navBtnText, currentQ === 0 && { color: colors.textMuted }]}>Previous</Text>
        </TouchableOpacity>

        {currentQ < questions.length - 1 ? (
          <TouchableOpacity
            style={[s.navBtn, answers[currentQ] === -1 && s.navBtnDisabled]}
            onPress={handleNext}
            disabled={answers[currentQ] === -1}
          >
            <Text style={[s.navBtnText, answers[currentQ] === -1 && { color: colors.textMuted }]}>Next</Text>
            <Ionicons name="chevron-forward" size={18} color={answers[currentQ] === -1 ? colors.textMuted : colors.textPrimary} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[s.submitBtn, !canSubmit && s.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={!canSubmit || submitting}
          >
            {submitting ? (
              <ActivityIndicator color={colors.bgPrimary} size="small" />
            ) : (
              <>
                <Text style={s.submitBtnText}>Submit</Text>
                <Ionicons name="checkmark-circle" size={18} color={colors.bgPrimary} />
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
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
  backBtn: { padding: 8, backgroundColor: colors.bgCard, borderRadius: 18, borderWidth: 1, borderColor: colors.border },
  headerTitle: { fontFamily: "PlayfairDisplay_700Bold", fontSize: 20, color: colors.textPrimary },

  // ─── Progress ──────────────────────────────────────────────────────────
  progressTrack: { height: 4, backgroundColor: colors.border, marginHorizontal: 20, borderRadius: 2, overflow: "hidden", marginTop: 4 },
  progressFill: { height: "100%", backgroundColor: colors.gold, borderRadius: 2 },
  progressText: { fontSize: 11, color: colors.textMuted, fontWeight: "600", textAlign: "center", marginTop: 8, marginBottom: 16 },

  // ─── Question ──────────────────────────────────────────────────────────
  questionCard: { backgroundColor: colors.bgCard, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 20 },
  questionText: { fontSize: 17, fontWeight: "700", color: colors.textPrimary, lineHeight: 24, marginBottom: 20 },
  optionBtn: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.bgCardElevated, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 10 },
  optionSelected: { borderColor: colors.gold, backgroundColor: "rgba(232,196,106,0.06)" },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.textMuted, alignItems: "center", justifyContent: "center" },
  radioSelected: { borderColor: colors.gold },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.gold },
  optionText: { flex: 1, fontSize: 14, color: colors.textSecondary, lineHeight: 20 },
  optionTextSelected: { color: colors.textPrimary, fontWeight: "600" },

  // ─── Bottom Bar ────────────────────────────────────────────────────────
  bottomBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 12, backgroundColor: colors.bgCard, borderTopWidth: 1, borderTopColor: colors.border },
  navBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 10, paddingHorizontal: 12 },
  navBtnDisabled: { opacity: 0.4 },
  navBtnText: { fontSize: 14, fontWeight: "600", color: colors.textPrimary },
  submitBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.sage, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 12 },
  submitBtnDisabled: { opacity: 0.4 },
  submitBtnText: { fontSize: 14, fontWeight: "700", color: colors.bgPrimary },

  // ─── Result ────────────────────────────────────────────────────────────
  resultCard: { backgroundColor: colors.bgCard, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 24, alignItems: "center", marginBottom: 20 },
  resultIconWrap: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  resultPass: { backgroundColor: "rgba(232,196,106,0.12)" },
  resultFail: { backgroundColor: "rgba(217,83,79,0.08)" },
  resultTitle: { fontSize: 22, fontWeight: "700", color: colors.textPrimary, marginBottom: 4 },
  resultScore: { fontSize: 42, fontWeight: "800", marginBottom: 12 },
  resultStatsRow: { flexDirection: "row", gap: 10, marginBottom: 12 },
  statBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  statText: { fontSize: 12, fontWeight: "600" },
  coinsEarnedBadge: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(232,196,106,0.1)", paddingHorizontal: 16, paddingVertical: 8, borderRadius: 14 },
  coinsEarnedText: { fontSize: 14, fontWeight: "700", color: colors.gold },

  // ─── Review ────────────────────────────────────────────────────────────
  reviewSectionTitle: { fontSize: 16, fontWeight: "700", color: colors.textPrimary, marginBottom: 12, paddingHorizontal: 4 },
  reviewCard: { backgroundColor: colors.bgCard, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 12 },
  reviewCorrect: { borderLeftWidth: 3, borderLeftColor: colors.tierA },
  reviewWrong: { borderLeftWidth: 3, borderLeftColor: "#d9534f" },
  reviewHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  reviewNum: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.bgCardElevated, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  reviewNumText: { fontSize: 12, fontWeight: "700", color: colors.textSecondary },
  reviewQuestion: { fontSize: 14, fontWeight: "700", color: colors.textPrimary, marginBottom: 10, lineHeight: 20 },
  reviewAnswerRow: { backgroundColor: colors.bgCardElevated, borderRadius: 10, padding: 10, marginBottom: 6 },
  reviewAnswerCorrect: { borderWidth: 1, borderColor: "rgba(127,176,105,0.3)" },
  reviewAnswerWrong: { borderWidth: 1, borderColor: "rgba(217,83,79,0.3)" },
  reviewAnswerLabel: { fontSize: 10, fontWeight: "600", color: colors.textMuted, marginBottom: 2, textTransform: "uppercase", letterSpacing: 0.5 },
  reviewAnswerText: { fontSize: 13, fontWeight: "600", color: colors.textPrimary },
  reviewCorrectRow: { backgroundColor: "rgba(127,176,105,0.08)", borderRadius: 10, padding: 10, marginBottom: 6, borderWidth: 1, borderColor: "rgba(127,176,105,0.2)" },
  reviewCorrectText: { fontSize: 13, fontWeight: "700", color: colors.tierA },
  explanationRow: { flexDirection: "row", gap: 8, backgroundColor: "rgba(232,196,106,0.06)", borderRadius: 10, padding: 10, alignItems: "flex-start" },
  explanationText: { flex: 1, fontSize: 12, color: colors.textSecondary, lineHeight: 18 },

  doneBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.gold, paddingVertical: 14, borderRadius: 14, marginTop: 8, marginBottom: 20 },
  doneBtnText: { fontSize: 15, fontWeight: "700", color: colors.bgPrimary },
});
