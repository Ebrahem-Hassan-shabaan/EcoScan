import { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, fonts } from "@/theme/colors";
import { EcoScanAPI } from "@/services/api";
import { AuthStorage } from "@/services/authStorage";
import { emitCoinsChanged } from "@/services/coinEvents";
import {
  DayPickerModal,
  LessonInfoModal,
  QuestionModal,
  CorrectResultModal,
  WrongResultModal,
} from "@/components/journey/JourneyModals";
import type { JourneyLesson, JourneySubmitResult, JourneyDay } from "@/services/api";

export default function Hero() {
  const router = useRouter();

  const [userId, setUserId] = useState(1);
  const [lesson, setLesson] = useState<JourneyLesson | null>(null);
  const [result, setResult] = useState<JourneySubmitResult | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lessonVisible, setLessonVisible] = useState(false);
  const [questionVisible, setQuestionVisible] = useState(false);
  const [correctVisible, setCorrectVisible] = useState(false);
  const [wrongVisible, setWrongVisible] = useState(false);
  const [days, setDays] = useState<JourneyDay[]>([]);
  const [dayPickerVisible, setDayPickerVisible] = useState(false);

  const loadDayMap = useCallback(async () => {
    try {
      const user = await AuthStorage.getUser();
      const uid = user?.id || 1;
      setUserId(uid);

      const progress = await EcoScanAPI.getJourneyProgress(uid);
      setDays(progress.days);
      setDayPickerVisible(true);
    } catch {
      Alert.alert("Error", "Could not load day map.");
    }
  }, []);

  const handleSelectDay = useCallback(async (day: number) => {
    try {
      const user = await AuthStorage.getUser();
      const uid = user?.id || 1;
      const dayLesson = await EcoScanAPI.getJourneyLesson(uid, day);
      setLesson(dayLesson);
      setSelectedIndex(null);
      setDayPickerVisible(false);
      setLessonVisible(true);
    } catch {
      Alert.alert("Error", "Could not load this lesson.");
    }
  }, []);

  const handleReadAnswer = useCallback(() => {
    setLessonVisible(false);
    setQuestionVisible(true);
  }, []);

  const submitAnswer = useCallback(async () => {
    if (!lesson || selectedIndex === null || submitting) return;
    setSubmitting(true);
    try {
      const answerResult = await EcoScanAPI.submitJourneyAnswer(
        userId,
        lesson.day,
        selectedIndex,
      );
      setResult(answerResult);
      setQuestionVisible(false);
      if (answerResult.correct) {
        try {
          await EcoScanAPI.updateEcoCoins(
            userId,
            answerResult.coins_awarded,
            "award",
          );
          emitCoinsChanged();
        } catch {
          /* fallback handled by modal display */
        }
        setCorrectVisible(true);
      } else {
        setWrongVisible(true);
      }
    } catch {
      Alert.alert("Error", "Could not submit your answer.");
    } finally {
      setSubmitting(false);
    }
  }, [lesson, selectedIndex, submitting, userId]);

  const closeResult = useCallback(() => {
    setCorrectVisible(false);
    setWrongVisible(false);
    setLesson(null);
    setResult(null);
  }, []);

  return (
    <ImageBackground
      source={{ uri: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=900&q=80" }}
      style={styles.bg}
      imageStyle={styles.image}
    >
      <View style={styles.overlay}>
        <Text style={styles.title}>
          Every Scan Is A Vote{"\n"}For A Healthier Planet.
        </Text>
        <Text style={styles.subtitle}>
          Photograph any product or receipt and instantly see its carbon{"\n"}
          footprint, with greener alternatives suggested in real time.
        </Text>

        <View style={styles.buttonsRow}>
          <TouchableOpacity
            style={styles.primaryButton}
            activeOpacity={0.85}
            onPress={() => router.push("/scan" as const)}
          >
            <View style={styles.playIcon}>
              <Ionicons name="camera" size={14} color={colors.bgPrimary} />
            </View>
            <Text style={styles.primaryButtonText}>Scan now</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            activeOpacity={0.85}
            onPress={loadDayMap}
          >
            <View style={styles.secondaryIconWrap}>
              <Ionicons name="bulb" size={16} color={colors.textPrimary} />
            </View>
            <View>
              <Text style={styles.secondaryLabel}>Learn & Earn</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      <DayPickerModal
        visible={dayPickerVisible}
        days={days}
        onClose={() => setDayPickerVisible(false)}
        onSelectDay={handleSelectDay}
      />
      <LessonInfoModal
        visible={lessonVisible}
        lesson={lesson}
        onClose={() => setLessonVisible(false)}
        onContinue={handleReadAnswer}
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
      <CorrectResultModal
        visible={correctVisible}
        result={result}
        onClose={closeResult}
      />
      <WrongResultModal
        visible={wrongVisible}
        result={result}
        onClose={closeResult}
      />
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: {
    width: "100%",
  },
  image: {
    resizeMode: "cover",
  },
  overlay: {
    backgroundColor: colors.heroOverlay,
    paddingHorizontal: 24,
    paddingTop: 36,
    paddingBottom: 32,
    alignItems: "center",
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 28,
    color: colors.textPrimary,
    textAlign: "center",
    lineHeight: 36,
    marginBottom: 14,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  buttonsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.bgPrimary,
    paddingVertical: 10,
    paddingHorizontal: 8,
    paddingRight: 18,
    borderRadius: 28,
  },
  playIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  secondaryIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.sage,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textPrimary,
  },
});
