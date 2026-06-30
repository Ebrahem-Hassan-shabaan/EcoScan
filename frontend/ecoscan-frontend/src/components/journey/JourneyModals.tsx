import { Modal, View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import type { JourneyDay, JourneyLesson, JourneySubmitResult } from "@/services/api";

type DayPickerModalProps = {
  visible: boolean;
  days: JourneyDay[];
  onClose: () => void;
  onSelectDay: (day: number) => void;
};

export function DayPickerModal({ visible, days, onClose, onSelectDay }: DayPickerModalProps) {
  const getIcon = (day: JourneyDay) => {
    if (day.status === "completed") return day.correct ? "checkmark-circle" : "close-circle";
    if (day.status === "available") return "play-circle";
    if (day.status === "waiting") return "time";
    return "lock-closed";
  };

  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
      <View style={s.overlay}>
        <View style={s.card}>
          <View style={s.header}>
            <Text style={s.title}>Day Map</Text>
            <TouchableOpacity style={s.iconBtn} onPress={onClose}>
              <Ionicons name="close" size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <Text style={s.subtitle}>Pick a day, read the lesson, answer the question, earn coins.</Text>
          <ScrollView style={{ maxHeight: 140 }} contentContainerStyle={s.dayGrid} showsVerticalScrollIndicator={false}>
            {days.map((day) => {
              const enabled = day.status === "available";
              return (
                <TouchableOpacity
                  key={day.day}
                  style={[s.dayTile, s[`day_${day.status}`]]}
                  onPress={() => enabled && onSelectDay(day.day)}
                  disabled={!enabled}
                  activeOpacity={0.85}
                >
                  <Text style={s.dayNumber}>{day.day}</Text>
                  <Ionicons
                    name={getIcon(day) as any}
                    size={15}
                    color={day.status === "available" ? colors.bgPrimary : day.status === "completed" ? colors.tierA : colors.textMuted}
                  />
                  {day.status === "waiting" && <Text style={s.waitingText}>Tomorrow</Text>}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function LessonInfoModal({
  visible,
  lesson,
  onClose,
  onContinue,
}: {
  visible: boolean;
  lesson: JourneyLesson | null;
  onClose: () => void;
  onContinue: () => void;
}) {
  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
      <View style={s.overlay}>
        <View style={s.card}>
          <View style={s.header}>
            <Text style={s.kicker}>Day {lesson?.day}</Text>
            <TouchableOpacity style={s.iconBtn} onPress={onClose}>
              <Ionicons name="close" size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <Text style={s.title}>{lesson?.title}</Text>
          <Text style={s.body}>{lesson?.content}</Text>
          <View style={s.rewardRow}>
            <Ionicons name="star" size={15} color={colors.gold} />
            <Text style={s.rewardText}>{lesson?.coin_reward} coins on correct answer</Text>
          </View>
          <TouchableOpacity style={s.primaryBtn} onPress={onContinue}>
            <Text style={s.primaryText}>Continue to Question</Text>
            <Ionicons name="arrow-forward" size={16} color={colors.bgPrimary} />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

export function QuestionModal({
  visible,
  lesson,
  selectedIndex,
  submitting,
  onSelect,
  onSubmit,
  onClose,
}: {
  visible: boolean;
  lesson: JourneyLesson | null;
  selectedIndex: number | null;
  submitting: boolean;
  onSelect: (index: number) => void;
  onSubmit: () => void;
  onClose: () => void;
}) {
  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
      <View style={s.overlay}>
        <View style={s.card}>
          <View style={s.header}>
            <Text style={s.kicker}>Question</Text>
            <TouchableOpacity style={s.iconBtn} onPress={onClose}>
              <Ionicons name="close" size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <Text style={s.question}>{lesson?.question}</Text>
          <View style={s.optionList}>
            {lesson?.options.map((option, index) => (
              <TouchableOpacity
                key={option}
                style={[s.optionBtn, selectedIndex === index && s.optionSelected]}
                onPress={() => onSelect(index)}
              >
                <Text style={[s.optionLetter, selectedIndex === index && s.optionLetterSelected]}>
                  {String.fromCharCode(65 + index)}
                </Text>
                <Text style={s.optionText}>{option}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            style={[s.primaryBtn, selectedIndex === null && s.btnDisabled]}
            onPress={onSubmit}
            disabled={selectedIndex === null || submitting}
          >
            <Text style={s.primaryText}>{submitting ? "Checking..." : "Submit Answer"}</Text>
            <Ionicons name="checkmark" size={16} color={colors.bgPrimary} />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

export function CorrectResultModal({
  visible,
  result,
  onClose,
}: {
  visible: boolean;
  result: JourneySubmitResult | null;
  onClose: () => void;
}) {
  return (
    <ResultShell
      visible={visible}
      icon="sparkles"
      color={colors.gold}
      title="Correct"
      body={result?.explanation || ""}
      footer={`+${result?.coins_awarded || 0} coins. Insight Chain: ${result?.insight_chain || 0}`}
      onClose={onClose}
    />
  );
}

export function WrongResultModal({
  visible,
  result,
  onClose,
}: {
  visible: boolean;
  result: JourneySubmitResult | null;
  onClose: () => void;
}) {
  return (
    <ResultShell
      visible={visible}
      icon="bulb"
      color={colors.sageLight}
      title="Lesson Complete"
      body={`${result?.correct_answer || ""}\n\n${result?.explanation || ""}`}
      footer={result?.encouragement || ""}
      onClose={onClose}
    />
  );
}

function ResultShell({
  visible,
  icon,
  color,
  title,
  body,
  footer,
  onClose,
}: {
  visible: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  title: string;
  body: string;
  footer: string;
  onClose: () => void;
}) {
  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
      <View style={s.overlay}>
        <View style={s.card}>
          <View style={[s.resultIcon, { borderColor: color, backgroundColor: `${color}18` }]}>
            <Ionicons name={icon} size={34} color={color} />
          </View>
          <Text style={s.title}>{title}</Text>
          <Text style={s.body}>{body}</Text>
          <View style={s.rewardRow}>
            <Text style={s.rewardText}>{footer}</Text>
          </View>
          <TouchableOpacity style={s.primaryBtn} onPress={onClose}>
            <Text style={s.primaryText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.72)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 390,
    maxHeight: "88%",
    backgroundColor: colors.bgCard,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 22,
  },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bgCardElevated,
  },
  title: { fontSize: 22, fontWeight: "800", color: colors.textPrimary, marginBottom: 12 },
  subtitle: { fontSize: 12, color: colors.textSecondary, textAlign: "center", marginBottom: 16, lineHeight: 17 },
  kicker: { fontSize: 12, fontWeight: "800", color: colors.gold, textTransform: "uppercase", letterSpacing: 0.5 },
  body: { fontSize: 14, color: colors.textSecondary, lineHeight: 22, marginBottom: 16 },
  dayGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9, paddingBottom: 4 },
  dayTile: {
    width: "17.5%",
    minWidth: 52,
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  day_completed: { backgroundColor: "rgba(127,176,105,0.12)", borderColor: "rgba(127,176,105,0.35)" },
  day_available: { backgroundColor: colors.gold, borderColor: colors.gold },
  day_waiting: { backgroundColor: "rgba(232,196,106,0.06)", borderColor: "rgba(232,196,106,0.22)" },
  day_locked: { backgroundColor: colors.bgCardElevated, borderColor: colors.border, opacity: 0.58 },
  dayNumber: { color: colors.textPrimary, fontSize: 13, fontWeight: "800" },
  waitingText: { color: colors.textMuted, fontSize: 7, fontWeight: "700" },
  rewardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "rgba(232,196,106,0.08)",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  rewardText: { color: colors.gold, fontSize: 13, fontWeight: "700", flex: 1, lineHeight: 18 },
  primaryBtn: {
    backgroundColor: colors.gold,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryText: { color: colors.bgPrimary, fontWeight: "800", fontSize: 14 },
  btnDisabled: { opacity: 0.45 },
  question: { fontSize: 17, color: colors.textPrimary, fontWeight: "800", lineHeight: 24, marginBottom: 16 },
  optionList: { gap: 10, marginBottom: 18 },
  optionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.bgCardElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  optionSelected: { borderColor: colors.gold, backgroundColor: "rgba(232,196,106,0.08)" },
  optionLetter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    textAlign: "center",
    lineHeight: 24,
    color: colors.gold,
    backgroundColor: "rgba(232,196,106,0.1)",
    fontWeight: "800",
  },
  optionLetterSelected: { color: colors.bgPrimary, backgroundColor: colors.gold },
  optionText: { flex: 1, color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  resultIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    marginBottom: 16,
    alignSelf: "center",
  },
});
