import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert
} from 'react-native';
import { router, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import BackButton from '@/components/BackButton';

const BASE_URL = (() => {
  if (typeof window !== 'undefined') return `http://${window.location.hostname}:4000/api`;
  return 'http://10.0.2.2:4000/api';
})();

type PlanOption = { level: string; description: string; carbon_kg: number; coins: number };
type PlanTask = { id: number; task: string; category: string; options: PlanOption[] };
type Plan = { summary: string; tasks: PlanTask[] };

const ACTIVITY_CHIPS = ['🛒 Shopping', '🍳 Cooking', '🚗 Commuting', '💼 Work Day', '🏠 Home Day'];

export default function PlannerScreen() {
  const [activity, setActivity] = useState('');
  const [details, setDetails] = useState('');
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(false);
  const [selections, setSelections] = useState<Record<number, PlanOption>>({});
  const [completed, setCompleted] = useState(false);
  const [summaryCard, setSummaryCard] = useState<any>(null);

  const categoryEmoji: Record<string, string> = {
    food: '🍽️', transport: '🚗', energy: '⚡', shopping: '🛍️'
  };

  const levelColor: Record<string, string> = {
    baseline: colors.tierC, moderate: colors.tierB, best: colors.tierA
  };

  const generatePlan = async () => {
    if (!activity) { Alert.alert('Choose an activity first!'); return; }
    setLoading(true);
    setPlan(null);
    setSelections({});
    setCompleted(false);
    setSummaryCard(null);
    try {
      const res = await fetch(`${BASE_URL}/planner/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: 1, activityType: activity.replace(/[^\w\s]/gi, '').trim(), details })
      });
      const data = await res.json();
      if (data.plan) setPlan(data.plan);
    } catch {
      Alert.alert('Error', 'Failed to generate plan. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const completePlan = async () => {
    if (!plan) return;
    const completed = plan.tasks.map(task => {
      const sel = selections[task.id] || task.options[0];
      const best = task.options.find(o => o.level === 'best') || task.options[0];
      return {
        taskId: task.id,
        selectedLevel: sel.level,
        coins: sel.coins,
        carbon_saved_kg: Math.max(0, sel.carbon_kg - (selections[task.id]?.carbon_kg || sel.carbon_kg))
      };
    });

    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/planner/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: 1, completedTasks: completed })
      });
      const data = await res.json();
      if (data.success) {
        setSummaryCard(data.summary_card);
        setCompleted(true);
      }
    } catch {
      Alert.alert('Error', 'Failed to save plan. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        <View style={styles.header}>
          <BackButton />
          <Text style={styles.headerTitle}>Eco Twin Planner</Text>
          <View style={{ width: 60 }} />
        </View>

        <Text style={styles.sectionTitle}>What's your plan today?</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow}>
          {ACTIVITY_CHIPS.map(chip => (
            <TouchableOpacity
              key={chip}
              style={[styles.chip, activity === chip && styles.chipActive]}
              onPress={() => setActivity(chip)}
            >
              <Text style={[styles.chipText, activity === chip && styles.chipTextActive]}>{chip}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.label}>Any specific details? (optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Going to Carrefour, cooking for family..."
          placeholderTextColor={colors.textMuted}
          value={details}
          onChangeText={setDetails}
          multiline
        />

        <TouchableOpacity
          style={[styles.generateBtn, loading && styles.btnDisabled]}
          onPress={generatePlan}
          disabled={loading}
        >
          {loading && !plan
            ? <ActivityIndicator color={colors.bgPrimary} />
            : <Text style={styles.generateBtnText}>🌱 Generate My Eco Plan</Text>
          }
        </TouchableOpacity>

        {/* Summary Card after Completion */}
        {summaryCard && (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryEmoji}>🎉</Text>
            <Text style={styles.summaryMessage}>{summaryCard.message}</Text>
            <Text style={styles.summaryCoins}>+{summaryCard.coins_earned} Eco Coins earned!</Text>
            <TouchableOpacity style={styles.doneBtn} onPress={() => router.replace('/')}>
              <Text style={styles.doneBtnText}>Back to Home</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Plan Tasks */}
        {plan && !completed && (
          <>
            <View style={styles.planSummaryRow}>
              <Text style={styles.planSummary}>{plan.summary}</Text>
            </View>

            {plan.tasks.map(task => (
              <View key={task.id} style={styles.taskCard}>
                <Text style={styles.taskTitle}>
                  {categoryEmoji[task.category] || '🌿'} {task.task}
                </Text>
                {task.options.map(opt => {
                  const isSelected = selections[task.id]?.level === opt.level;
                  return (
                    <TouchableOpacity
                      key={opt.level}
                      style={[styles.optionRow, isSelected && { borderColor: levelColor[opt.level], backgroundColor: `${levelColor[opt.level]}18` }]}
                      onPress={() => setSelections(s => ({ ...s, [task.id]: opt }))}
                    >
                      <View style={styles.optionLeft}>
                        <View style={[styles.optionDot, { backgroundColor: levelColor[opt.level] }]} />
                        <View>
                          <Text style={styles.optionLevel}>{opt.level.toUpperCase()}</Text>
                          <Text style={styles.optionDesc}>{opt.description}</Text>
                          <Text style={styles.optionCarbon}>{opt.carbon_kg} kg CO2e</Text>
                        </View>
                      </View>
                      <View style={[styles.coinBadge, opt.coins > 0 && { backgroundColor: `${colors.gold}22` }]}>
                        <Text style={[styles.coinText, { color: opt.coins > 0 ? colors.gold : colors.textMuted }]}>
                          {opt.coins > 0 ? `+${opt.coins} 🪙` : '0 🪙'}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}

            <TouchableOpacity
              style={[styles.completeBtn, loading && styles.btnDisabled]}
              onPress={completePlan}
              disabled={loading}
            >
              {loading
                ? <ActivityIndicator color={colors.bgPrimary} />
                : <Text style={styles.completeBtnText}>✅ Complete Today's Plan</Text>
              }
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgPrimary },
  scroll: { paddingBottom: 60, paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: colors.textPrimary, marginTop: 8, marginBottom: 14 },
  chipsRow: { marginBottom: 20 },
  chip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: colors.border, marginRight: 10, backgroundColor: colors.bgCard },
  chipActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  chipText: { color: colors.textSecondary, fontSize: 14 },
  chipTextActive: { color: colors.bgPrimary, fontWeight: '700' },
  label: { color: colors.textSecondary, fontSize: 13, marginBottom: 8 },
  input: { backgroundColor: colors.bgCard, borderRadius: 12, padding: 14, color: colors.textPrimary, fontSize: 15, borderWidth: 1, borderColor: colors.border, marginBottom: 20, minHeight: 60, textAlignVertical: 'top' },
  generateBtn: { backgroundColor: colors.tierA, borderRadius: 16, padding: 16, alignItems: 'center', marginBottom: 24 },
  btnDisabled: { opacity: 0.6 },
  generateBtnText: { color: colors.bgPrimary, fontWeight: '700', fontSize: 16 },
  planSummaryRow: { backgroundColor: colors.bgCard, borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: colors.border },
  planSummary: { color: colors.sageLight, fontSize: 14, lineHeight: 20 },
  taskCard: { backgroundColor: colors.bgCard, borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: colors.border },
  taskTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: 14 },
  optionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, marginBottom: 8 },
  optionLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, flex: 1 },
  optionDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  optionLevel: { fontSize: 10, fontWeight: '800', color: colors.textMuted, marginBottom: 2 },
  optionDesc: { fontSize: 13, color: colors.textPrimary, marginBottom: 2 },
  optionCarbon: { fontSize: 11, color: colors.textMuted },
  coinBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  coinText: { fontSize: 13, fontWeight: '700' },
  completeBtn: { backgroundColor: colors.gold, borderRadius: 16, padding: 16, alignItems: 'center', marginTop: 8 },
  completeBtnText: { color: colors.bgPrimary, fontWeight: '700', fontSize: 16 },
  summaryCard: { backgroundColor: colors.bgCard, borderRadius: 20, padding: 24, alignItems: 'center', marginBottom: 24, borderWidth: 1, borderColor: colors.tierA },
  summaryEmoji: { fontSize: 48, marginBottom: 12 },
  summaryMessage: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, textAlign: 'center', marginBottom: 8 },
  summaryCoins: { fontSize: 16, color: colors.gold, fontWeight: '600', marginBottom: 20 },
  doneBtn: { backgroundColor: colors.tierA, borderRadius: 14, paddingHorizontal: 32, paddingVertical: 12 },
  doneBtnText: { color: colors.bgPrimary, fontWeight: '700', fontSize: 15 },
});
