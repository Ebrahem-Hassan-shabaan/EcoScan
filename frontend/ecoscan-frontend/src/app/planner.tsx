import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert, Dimensions
} from 'react-native';
import { router, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import BackButton from '@/components/BackButton';
import { AuthStorage } from '@/services/authStorage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const BASE_URL = (() => {
  if (typeof window !== 'undefined') return `http://${window.location.hostname}:4000/api`;
  return 'http://10.0.2.2:4000/api';
})();

type PlanOption = { level: string; description: string; carbon_kg: number; coins: number };
type PlanTask = { id: number; task: string; category: string; options: PlanOption[] };
type Plan = { summary: string; tasks: PlanTask[] };

interface PrePreparedQuestion {
  id: string;
  question: string;
  options: string[];
  priority: number; // Rank/priority (1 is highest importance)
}

const ACTIVITY_CHIPS = [
  '🛒 Shopping', '🍳 Cooking', '🚗 Commuting',
  '💼 Work Day', '🏠 Home Day', '🏋️ Gym/Workout',
  '☕ Cafe/Social', '🌳 Outdoor/Park', '✈️ Traveling'
];

const QUESTIONS_MAP: Record<string, PrePreparedQuestion[]> = {
  '🛒 Shopping': [
    {
      id: 'shop_source',
      question: 'Are you purchasing imported premium grocery goods or opting for local Egyptian alternatives?',
      options: [
        'Mostly imported brands',
        'Mix of local and imported',
        '100% Egyptian local brands (Juhayna, Lamar, Domty)'
      ],
      priority: 1
    },
    {
      id: 'shop_protein',
      question: 'What is the primary protein source on your shopping list today?',
      options: [
        'Red meat (beef/lamb - high footprint)',
        'Poultry/Fish (moderate footprint)',
        'Plant-based proteins (lentils, beans, tofu)'
      ],
      priority: 6
    }
  ],
  '🍳 Cooking': [
    {
      id: 'cook_source',
      question: 'What is your main food source for today\'s meals?',
      options: [
        'Ordering hot food delivery',
        'Cooking fresh meals at home',
        'Reheating pre-cooked food/leftovers'
      ],
      priority: 2
    },
    {
      id: 'cook_energy',
      question: 'What primary energy source is powering your kitchen appliances today?',
      options: [
        'Standard gas stove (fossil fuel)',
        'Electric oven/hob (mixed grid energy)',
        'Microwave/Air fryer (low-energy express)'
      ],
      priority: 7
    }
  ],
  '🚗 Commuting': [
    {
      id: 'transit_mode',
      question: 'What is your primary mode of transit for today\'s travel?',
      options: [
        'Private petrol vehicle (solo)',
        'Private petrol vehicle (carpooling)',
        'Public bus / Cairo Metro',
        'Walking / Cycling / E-scooter'
      ],
      priority: 3
    },
    {
      id: 'transit_dist',
      question: 'What is the approximate round-trip distance of your commute today?',
      options: [
        'Under 5 km (short trip)',
        '5 to 20 km (moderate)',
        'Over 20 km (long commute)'
      ],
      priority: 8
    }
  ],
  '💼 Work Day': [
    {
      id: 'work_setup',
      question: 'What is your physical work setup today?',
      options: [
        'Office space with central heating/AC',
        'Coworking space / shared hub',
        'Working from home (reduced commute)'
      ],
      priority: 4
    },
    {
      id: 'work_lunch',
      question: 'How will you manage lunch and beverages during work hours?',
      options: [
        'Single-use takeaway food/bottles',
        'Dining in at local cafes',
        'Homemade lunch in reusable boxes'
      ],
      priority: 9
    }
  ],
  '🏠 Home Day': [
    {
      id: 'home_ac',
      question: 'How will you manage climate control (AC/Heating) at home today?',
      options: [
        'AC running continuously (< 22°C)',
        'AC set to eco mode (25°C+ / timed)',
        'Natural ventilation / fans only'
      ],
      priority: 5
    },
    {
      id: 'home_wash',
      question: 'Are you planning to run high-load appliances (washing machine, dryer)?',
      options: [
        'Yes, hot water cycles + dryer',
        'Yes, cold water cycles + air dry',
        'No heavy appliance usage today'
      ],
      priority: 10
    }
  ],
  '🏋️ Gym/Workout': [
    {
      id: 'gym_setup',
      question: 'What environment will you use for your workout today?',
      options: [
        'A commercial gym (high lighting/AC)',
        'Local park / outdoor jogging',
        'Home bodyweight exercise'
      ],
      priority: 11
    },
    {
      id: 'gym_water',
      question: 'How will you manage your hydration during the workout?',
      options: [
        'Buying plastic bottled water',
        'Bringing a reusable insulated flask',
        'Using local water dispensers'
      ],
      priority: 12
    }
  ],
  '☕ Cafe/Social': [
    {
      id: 'cafe_venue',
      question: 'What type of social venue are you visiting?',
      options: [
        'International franchise / Fast food',
        'Standard local Cairo cafe',
        'Eco-friendly / Farm-to-table bistro'
      ],
      priority: 13
    },
    {
      id: 'cafe_reusable',
      question: 'Will you be using single-use cups/straws or bringing reusables?',
      options: [
        'Single-use takeaway cups',
        'Dine-in with standard ceramicware',
        'Bringing reusable coffee cup (+ discount)'
      ],
      priority: 14
    }
  ],
  '🌳 Outdoor/Park': [
    {
      id: 'park_venue',
      question: 'What is the nature of your outdoor activity today?',
      options: [
        'Theme park / commercial hub',
        'Strolling Cairo streets / Nile path',
        'Public park / botanical gardens'
      ],
      priority: 15
    },
    {
      id: 'park_pack',
      question: 'How are your snacks and drinks packaged?',
      options: [
        'Pre-packaged chips/soda in plastic',
        'Brought fresh fruits in reusables',
        'Zero-waste picnic layout'
      ],
      priority: 16
    }
  ],
  '✈️ Traveling': [
    {
      id: 'travel_transit',
      question: 'What is your long-distance travel vehicle?',
      options: [
        'Domestic flight',
        'Private road vehicle',
        'Train / Egyptian National Railways'
      ],
      priority: 17
    },
    {
      id: 'travel_eco',
      question: 'What type of accommodation will you stay at?',
      options: [
        'Large commercial luxury hotel',
        'Standard guest house / Airbnb',
        'Certified eco-lodge / green hotel'
      ],
      priority: 18
    }
  ]
};

export default function PlannerScreen() {
  const [step, setStep] = useState<number>(1);
  const [selectedActivities, setSelectedActivities] = useState<string[]>([]);
  const [details, setDetails] = useState('');

  // Active ranked questions for selected activities
  const [rankedQuestions, setRankedQuestions] = useState<PrePreparedQuestion[]>([]);
  const [prePreparedAnswers, setPrePreparedAnswers] = useState<Record<string, string>>({});

  // Dynamic AI Question Step state
  const [dynamicQuestionLoading, setDynamicQuestionLoading] = useState(false);
  const [dynamicQuestion, setDynamicQuestion] = useState<{ question: string; options: string[] } | null>(null);
  const [dynamicAnswer, setDynamicAnswer] = useState('');

  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(false);
  const [taskSelections, setTaskSelections] = useState<Record<number, PlanOption>>({});
  const [completedTaskIds, setCompletedTaskIds] = useState<Record<number, { level: string, coins: number, carbon_saved: number, description: string, message: string }>>({});

  // Challenge integrations
  const [activeChallenge, setActiveChallenge] = useState<{ slug: string; name: string; target: number } | null>(null);
  const [challengeIncrements, setChallengeIncrements] = useState<Record<number, boolean>>({});

  const categoryEmoji: Record<string, string> = {
    food: '🍽️', transport: '🚗', energy: '⚡', shopping: '🛍️'
  };

  const levelColor: Record<string, string> = {
    baseline: colors.tierC, moderate: colors.tierB, best: colors.tierA
  };

  // Load plan and active challenge on mount
  useEffect(() => {
    async function loadSavedPlanAndChallenge() {
      try {
        const challengeRes = await fetch(`${BASE_URL}/challenge/current`);
        if (challengeRes.ok) {
          const challengeData = await challengeRes.json();
          if (challengeData && challengeData.challenge_id) {
            setActiveChallenge({
              slug: challengeData.slug || (challengeData.name.toLowerCase().includes('local') ? 'local-hero' : 'green-commuter'),
              name: challengeData.name,
              target: challengeData.target
            });
          }
        }

        const savedTime = await AsyncStorage.getItem('eco_plan_time');
        if (savedTime) {
          const ageMs = Date.now() - Number(savedTime);
          const limitMs = 24 * 60 * 60 * 1000;
          if (ageMs < limitMs) {
            const savedPlan = await AsyncStorage.getItem('eco_plan_data');
            const savedCompletions = await AsyncStorage.getItem('eco_plan_completions');
            const savedChallengeLogs = await AsyncStorage.getItem('eco_plan_challenge_logs');
            if (savedPlan) {
              setPlan(JSON.parse(savedPlan));
              setStep(5); // Skip to checklist screen
            }
            if (savedCompletions) {
              setCompletedTaskIds(JSON.parse(savedCompletions));
            }
            if (savedChallengeLogs) {
              setChallengeIncrements(JSON.parse(savedChallengeLogs));
            }
          } else {
            await clearLocalPlan();
          }
        }
      } catch (err) {
        console.error('Failed to load saved plan:', err);
      }
    }
    loadSavedPlanAndChallenge();
  }, []);

  const clearLocalPlan = async () => {
    try {
      await AsyncStorage.removeItem('eco_plan_data');
      await AsyncStorage.removeItem('eco_plan_time');
      await AsyncStorage.removeItem('eco_plan_completions');
      await AsyncStorage.removeItem('eco_plan_challenge_logs');
      setPlan(null);
      setCompletedTaskIds({});
      setTaskSelections({});
      setChallengeIncrements({});
      setStep(1);
      setSelectedActivities([]);
      setDetails('');
      setPrePreparedAnswers({});
      setDynamicQuestion(null);
      setDynamicAnswer('');
    } catch (err) {
      console.error(err);
    }
  };

  const toggleActivity = (activity: string) => {
    if (selectedActivities.includes(activity)) {
      setSelectedActivities(selectedActivities.filter(a => a !== activity));
    } else {
      if (selectedActivities.length >= 3) {
        Alert.alert('Limit Reached', 'You can select up to 3 activities for the day.');
        return;
      }
      setSelectedActivities([...selectedActivities, activity]);
    }
  };

  // Prepares the ranked questions list from the selected activities
  const handleTransitionToStep2 = () => {
    if (selectedActivities.length === 0) {
      Alert.alert('Alert', 'Please select at least one activity.');
      return;
    }

    // Gather and sort by priority
    const allQuestions: PrePreparedQuestion[] = [];
    selectedActivities.forEach(act => {
      const qs = QUESTIONS_MAP[act] || [];
      allQuestions.push(...qs);
    });

    const sorted = [...allQuestions].sort((a, b) => a.priority - b.priority);
    setRankedQuestions(sorted);
    setPrePreparedAnswers({});
    setStep(2); // Regular Page 1 (questions 1-3)
  };

  // Navigates to standard page 2 if we have more than 3 questions
  const handlePage1Complete = () => {
    // Make sure standard questions 1 to 3 are answered (up to actual length)
    const page1Count = Math.min(3, rankedQuestions.length);
    for (let i = 0; i < page1Count; i++) {
      const q = rankedQuestions[i];
      if (!prePreparedAnswers[q.question]) {
        Alert.alert('Alert', 'Please answer all questions before proceeding.');
        return;
      }
    }

    if (rankedQuestions.length > 3) {
      setStep(3); // Regular Page 2 (questions 4-6)
    } else {
      fetchDynamicAIQuestion();
    }
  };

  // Queries the backend to fetch one personalized dynamic follow-up question
  const fetchDynamicAIQuestion = async () => {
    // Make sure all questions are answered
    for (const q of rankedQuestions) {
      if (!prePreparedAnswers[q.question]) {
        Alert.alert('Alert', 'Please answer all questions before proceeding.');
        return;
      }
    }

    setDynamicQuestionLoading(true);
    setStep(4); // Dynamic AI Step
    try {
      const res = await fetch(`${BASE_URL}/planner/generate-dynamic-question`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activitySelections: selectedActivities,
          prePreparedAnswers,
          detailsText: details
        })
      });
      const data = await res.json();
      setDynamicQuestion(data);
      setDynamicAnswer('');
    } catch {
      setDynamicQuestion({
        question: "What is your main green goal for this activity today?",
        options: ["Minimize carbon footprint", "Avoid plastic waste", "Support local Egyptian brands", "Save energy & fuel"]
      });
    } finally {
      setDynamicQuestionLoading(false);
    }
  };
  // دالة ذكية ومجانية (بدون API) لتحليل النص وتوليد الخطة بقاموس ضخم جداً (عربي + إنجليزي)
  const generateSmartPlan = () => {
    if (selectedActivities.length === 0 && !details.trim()) {
      Alert.alert('Alert', 'Please select at least one activity or type your plan!');
      return;
    }

    setLoading(true);
    const text = details.toLowerCase();
    const tasks = [];

    const isTopicActive = (chipName: string, keywords: string[]) => {
      const hasChip = selectedActivities.some(a => a.includes(chipName));
      const hasKeyword = keywords.some(kw => text.includes(kw));
      return hasChip || hasKeyword;
    };

    // 0. التصرفات السلبية والنفايات
    if (isTopicActive('None', ['burn', 'plastic', 'trash', 'fire', 'throw', 'rubbish', 'waste', 'litter', 'هولع', 'بلاستيك', 'حرق', 'زبالة', 'ارمي', 'ولع', 'قمامة', 'كيس', 'نار', 'اوساخ', 'مخلفات', 'رمي'])) {
      tasks.push({
        id: Date.now() + 0,
        task: 'Waste Management Alert ⚠️',
        category: 'energy',
        options: [
          { level: 'baseline', description: 'Dispose of waste unsafely (Harmful)', carbon_kg: 10.0, coins: 0 },
          { level: 'best', description: 'Recycle safely & avoid burning', carbon_kg: 0.0, coins: 25 }
        ]
      });
    }

    // 1. الشغل والمواصلات (Work / Commuting)
    if (isTopicActive('Work', ['work', 'office', 'meeting', 'job', 'شغل', 'عمل', 'مكتب', 'اجتماع', 'مدير', 'شركة']) || 
        isTopicActive('Commuting', ['commute', 'drive', 'travel', 'car', 'bus', 'train', 'uber', 'taxi', 'metro', 'ride', 'مواصلات', 'عربية', 'سيارة', 'طريق', 'سفر', 'سواقة', 'اسوق', 'مترو', 'اتوبيس', 'ميكروباص', 'اوبر', 'تاكسي', 'قطار'])) {
      tasks.push({
        id: Date.now() + 1,
        task: 'Eco-Friendly Commute',
        category: 'transport',
        options: [
          { level: 'baseline', description: 'Take private car/taxi (Solo)', carbon_kg: 5.0, coins: 5 },
          { level: 'moderate', description: 'Carpool with others', carbon_kg: 2.5, coins: 10 },
          { level: 'best', description: 'Use Metro/Public Transit/Walk', carbon_kg: 0.5, coins: 20 }
        ]
      });
    }

    // 2. الجيم والتمرين (Gym / Workout)
    if (isTopicActive('Gym', ['gym', 'workout', 'exercise', 'train', 'fitness', 'running', 'run', 'jogging', 'sport', 'lifting', 'جيم', 'تمرين', 'رياضة', 'عضلات', 'تدريب', 'لياقة', 'جري', 'اجري', 'كورة', 'كرة', 'نادي', 'ماتش', 'سباحة'])) {
      tasks.push({
        id: Date.now() + 2,
        task: 'Green Workout',
        category: 'energy',
        options: [
          { level: 'baseline', description: 'Buy a plastic water bottle', carbon_kg: 0.5, coins: 5 },
          { level: 'best', description: 'Bring a reusable insulated flask', carbon_kg: 0.0, coins: 15 }
        ]
      });
    }

    // 3. التسوق والمشتريات (Shopping)
    if (isTopicActive('Shopping', ['shop', 'buy', 'mall', 'grocery', 'supermarket', 'clothes', 'shoes', 'market', 'store', 'تسوق', 'شراء', 'اشتري', 'مول', 'سوبر ماركت', 'بقالة', 'هدوم', 'ملابس', 'جزمة', 'حذاء', 'سوق', 'كارفور', 'محل'])) {
      tasks.push({
        id: Date.now() + 3,
        task: 'Sustainable Shopping',
        category: 'shopping',
        options: [
          { level: 'baseline', description: 'Use multiple store plastic bags', carbon_kg: 0.3, coins: 5 },
          { level: 'best', description: 'Bring reusable cloth bags', carbon_kg: 0.0, coins: 15 }
        ]
      });
    }

    // 4. الطبخ، الأكل، والمطاعم (Cooking / Cafe)
    if (isTopicActive('Cooking', ['cook', 'food', 'eat', 'dinner', 'lunch', 'breakfast', 'meat', 'chicken', 'beef', 'grill', 'طبخ', 'اكل', 'طعام', 'غدا', 'عشا', 'فطار', 'هاكل', 'لحمة', 'فراخ', 'سمك', 'شوي', 'فحم']) || 
        isTopicActive('Cafe', ['cafe', 'coffee', 'restaurant', 'drink', 'tea', 'كافيه', 'قهوة', 'مطعم', 'شاي', 'عصير', 'شرب', 'اشرب'])) {
      tasks.push({
        id: Date.now() + 4,
        task: 'Eco Meal Prep & Dining',
        category: 'food',
        options: [
          { level: 'baseline', description: 'Meat-heavy meal or single-use cups', carbon_kg: 4.0, coins: 5 },
          { level: 'moderate', description: 'Chicken/fish or dine-in ceramic', carbon_kg: 2.0, coins: 10 },
          { level: 'best', description: 'Plant-based meal or reusable cup', carbon_kg: 0.5, coins: 20 }
        ]
      });
    }
    
    // 5. قعدة البيت أو الخروج للحدائق (Home / Outdoor)
    if (isTopicActive('Home', ['home', 'stay', 'sleep', 'rest', 'watch', 'tv', 'بيت', 'منزل', 'نوم', 'هنام', 'قاعد', 'راحة', 'تلفزيون', 'فيلم']) || 
        isTopicActive('Outdoor', ['park', 'walk', 'outside', 'garden', 'friends', 'chill', 'حديقة', 'جنينة', 'خروج', 'مشي', 'بره', 'صحابي', 'فسحة'])) {
      tasks.push({
        id: Date.now() + 5,
        task: 'General Green Habits',
        category: 'energy',
        options: [
          { level: 'baseline', description: 'Leave AC & lights on all day', carbon_kg: 6.0, coins: 5 },
          { level: 'best', description: 'Use natural ventilation & turn off unused lights', carbon_kg: 1.0, coins: 15 }
        ]
      });
    }

    // 6. الخطة الافتراضية لو مفيش أي كلمة اتعرف عليها
    if (tasks.length === 0) {
      tasks.push({
        id: Date.now() + 6,
        task: 'Daily Eco Check',
        category: 'energy',
        options: [
          { level: 'baseline', description: 'Normal energy & water usage', carbon_kg: 6.0, coins: 5 },
          { level: 'best', description: 'Conserve water & electricity today', carbon_kg: 1.0, coins: 15 }
        ]
      });
    }

    const newPlan = {
      summary: `Here is your smart eco-plan based on your inputs! (Offline Mode)`,
      tasks: tasks
    };

    setPlan(newPlan as any);
    AsyncStorage.setItem('eco_plan_data', JSON.stringify(newPlan));
    AsyncStorage.setItem('eco_plan_time', String(Date.now()));
    
    setStep(5);
    setLoading(false);
  };

  const generatePlan = async () => {
    if (!dynamicAnswer) {
      Alert.alert('Alert', 'Please select an option for the final detail question.');
      return;
    }

    setLoading(true);
    try {
      const userObj = await AuthStorage.getUser();
      const userId = userObj ? userObj.id : 1;

      // Combine standard and dynamic follow-ups
      const followUps: Record<string, string> = {};
      rankedQuestions.forEach((q, idx) => {
        followUps[`q${idx + 1}`] = prePreparedAnswers[q.question];
      });
      followUps['q4'] = dynamicAnswer;

      const res = await fetch(`${BASE_URL}/planner/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          activityType: selectedActivities.join(', '),
          details,
          followUps
        })
      });
      const data = await res.json();
      if (data.plan) {
        setPlan(data.plan);
        await AsyncStorage.setItem('eco_plan_data', JSON.stringify(data.plan));
        await AsyncStorage.setItem('eco_plan_time', String(Date.now()));
        setStep(5);
      } else {
        throw new Error('No plan generated');
      }
    } catch {
      Alert.alert('Error', 'Failed to generate plan. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const claimTaskReward = async (taskId: number) => {
    const selectedOpt = taskSelections[taskId];
    if (!selectedOpt || !plan) return;

    const taskObj = plan.tasks.find(t => t.id === taskId);
    if (!taskObj) return;

    const baselineOpt = taskObj.options.find(o => o.level === 'baseline') || taskObj.options[0];
    const carbonSaved = Math.max(0, baselineOpt.carbon_kg - selectedOpt.carbon_kg);

    setLoading(true);
    try {
      const userObj = await AuthStorage.getUser();
      const userId = userObj ? userObj.id : 1;

      const res = await fetch(`${BASE_URL}/planner/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          completedTasks: [{
            taskId,
            selectedLevel: selectedOpt.level,
            coins: selectedOpt.coins,
            carbon_saved_kg: carbonSaved
          }]
        })
      });
      const data = await res.json();
      if (data.success) {
        // Set encouragement message based on level choice
        let alertTitle = '';
        let encouragingMsg = '';
        if (selectedOpt.level === 'best') {
          alertTitle = 'Best Choice! 🏆';
          encouragingMsg = "Outstanding! You're a true green champion today! 🌿";
        } else if (selectedOpt.level === 'moderate') {
          alertTitle = 'Nice Effort! 🚀';
          encouragingMsg = "Nice effort! You've made a greener choice, but there are still opportunities to reduce your footprint further! 🚀";
        } else {
          alertTitle = 'No Worries! 💪';
          encouragingMsg = "That's okay! Even super people make standard decisions sometimes, but try to aim for green alternatives next time! 💪";
        }

        const newCompletions = {
          ...completedTaskIds,
          [taskId]: {
            level: selectedOpt.level,
            coins: selectedOpt.coins,
            carbon_saved: carbonSaved,
            description: selectedOpt.description,
            message: encouragingMsg
          }
        };
        setCompletedTaskIds(newCompletions);
        await AsyncStorage.setItem('eco_plan_completions', JSON.stringify(newCompletions));

        Alert.alert(
          alertTitle,
          `${encouragingMsg}\n\n🎁 Earned +${selectedOpt.coins} Eco Coins!`
        );
      }
    } catch {
      Alert.alert('Error', 'Failed to log task reward.');
    } finally {
      setLoading(false);
    }
  };

  const confirmChallengeProgress = async (taskId: number, actionType: 'eco-commute' | 'green-diet' | 'eco-consumer') => {
    setLoading(true);
    try {
      const userObj = await AuthStorage.getUser();
      const userId = userObj ? userObj.id : 1;

      const res = await fetch(`${BASE_URL}/challenge/confirm-increment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, actionType })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const newIncrements = { ...challengeIncrements, [taskId]: true };
        setChallengeIncrements(newIncrements);
        await AsyncStorage.setItem('eco_plan_challenge_logs', JSON.stringify(newIncrements));

        if (data.completed) {
          Alert.alert('🎉 Challenge Completed!', `Outstanding! You completed the weekly challenge and earned +${data.reward_coins} Eco Coins!`);
        } else {
          Alert.alert('✅ Progress Updated', `Weekly challenge progress logged: ${data.progress}/${data.target}`);
        }
      } else {
        Alert.alert('Info', data.error || 'This activity does not match the active weekly challenge.');
      }
    } catch {
      Alert.alert('Error', 'Failed to log challenge progress.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => {
            if (step === 5) {
              setStep(1);
            } else {
              router.replace('/');
            }
          }} 
          style={{ padding: 8 }}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Eco Planner</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* STEP 1: OPEN QUESTION & CHIPS */}
        {step === 1 && (
          <View>
            <View style={styles.progressBar}><View style={[styles.progressIndicator, { width: '20%' }]} /></View>
            
            <Text style={styles.sectionTitle}>What's your plan today?</Text>
            <Text style={styles.label}>Select up to 3 activities you will perform today:</Text>
            
            <View style={styles.chipsWrap}>
              {ACTIVITY_CHIPS.map(chip => {
                const isSelected = selectedActivities.includes(chip);
                return (
                  <TouchableOpacity
                    key={chip}
                    style={[styles.chip, isSelected && styles.chipActive]}
                    onPress={() => toggleActivity(chip)}
                  >
                    <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>{chip}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Add specific details about your day (optional):</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Cooking for family, going to the local gym in Cairo..."
              placeholderTextColor={colors.textMuted}
              value={details}
              onChangeText={setDetails}
              multiline
            />

           <TouchableOpacity
  style={[styles.navBtn, (selectedActivities.length === 0 && !details.trim()) && styles.btnDisabled]}
  onPress={generateSmartPlan}
  disabled={(selectedActivities.length === 0 && !details.trim()) || loading}
>
  {loading ? (
    <ActivityIndicator color={colors.bgPrimary} />
  ) : (
    <>
      <Text style={styles.navBtnText}>Generate My Plan 🚀</Text>
      <Ionicons name="sparkles" size={18} color={colors.bgPrimary} />
    </>
  )}
</TouchableOpacity>


          </View>
        )}

        {/* STEP 2: PREFERENCES PAGE 1 (Questions 1-3) */}
        {step === 2 && (
          <View>
            <View style={styles.progressBar}><View style={[styles.progressIndicator, { width: '40%' }]} /></View>

            <Text style={styles.sectionTitle}>Preferences (Page 1 of 2)</Text>
            
            {rankedQuestions.slice(0, 3).map((q, idx) => (
              <View key={q.id} style={{ marginBottom: 20 }}>
                <Text style={styles.label}>{idx + 1}. {q.question}</Text>
                <View style={styles.prefCol}>
                  {q.options.map(opt => {
                    const isSelected = prePreparedAnswers[q.question] === opt;
                    return (
                      <TouchableOpacity
                        key={opt}
                        style={[styles.prefBtn, isSelected && styles.prefBtnActive]}
                        onPress={() => setPrePreparedAnswers({ ...prePreparedAnswers, [q.question]: opt })}
                      >
                        <Text style={[styles.prefBtnText, isSelected && styles.prefBtnTextActive]}>{opt}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))}

            <View style={styles.rowButtons}>
              <TouchableOpacity style={styles.backNavBtn} onPress={() => setStep(1)}>
                <Text style={styles.backNavBtnText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.navBtnHalf, styles.goldBg]}
                onPress={handlePage1Complete}
              >
                <Text style={styles.navBtnText}>Next Page</Text>
                <Ionicons name="arrow-forward" size={18} color={colors.bgPrimary} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* STEP 3: PREFERENCES PAGE 2 (Questions 4-6) */}
        {step === 3 && (
          <View>
            <View style={styles.progressBar}><View style={[styles.progressIndicator, { width: '60%' }]} /></View>

            <Text style={styles.sectionTitle}>Preferences (Page 2 of 2)</Text>
            
            {rankedQuestions.slice(3, 6).map((q, idx) => (
              <View key={q.id} style={{ marginBottom: 20 }}>
                <Text style={styles.label}>{idx + 4}. {q.question}</Text>
                <View style={styles.prefCol}>
                  {q.options.map(opt => {
                    const isSelected = prePreparedAnswers[q.question] === opt;
                    return (
                      <TouchableOpacity
                        key={opt}
                        style={[styles.prefBtn, isSelected && styles.prefBtnActive]}
                        onPress={() => setPrePreparedAnswers({ ...prePreparedAnswers, [q.question]: opt })}
                      >
                        <Text style={[styles.prefBtnText, isSelected && styles.prefBtnTextActive]}>{opt}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))}

            <View style={styles.rowButtons}>
              <TouchableOpacity style={styles.backNavBtn} onPress={() => setStep(2)}>
                <Text style={styles.backNavBtnText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.navBtnHalf, styles.goldBg]}
                onPress={fetchDynamicAIQuestion}
              >
                <Text style={styles.navBtnText}>Next (AI Details)</Text>
                <Ionicons name="sparkles" size={16} color={colors.bgPrimary} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* STEP 4: DYNAMIC AI QUESTION */}
        {step === 4 && (
          <View>
            <View style={styles.progressBar}><View style={[styles.progressIndicator, { width: '80%' }]} /></View>

            <Text style={styles.sectionTitle}>Dynamic AI Details</Text>

            {dynamicQuestionLoading ? (
              <View style={styles.loadingStateContainer}>
                <ActivityIndicator color={colors.gold} size="large" />
                <Text style={styles.loadingStateText}>AI Planner is analyzing your activities to formulate a custom follow-up...</Text>
              </View>
            ) : (
              dynamicQuestion && (
                <View>
                  <Text style={styles.label}>{dynamicQuestion.question}</Text>
                  <View style={styles.prefCol}>
                    {dynamicQuestion.options.map(opt => {
                      const isSelected = dynamicAnswer === opt;
                      return (
                        <TouchableOpacity
                          key={opt}
                          style={[styles.prefBtn, isSelected && styles.prefBtnActive]}
                          onPress={() => setDynamicAnswer(opt)}
                        >
                          <Text style={[styles.prefBtnText, isSelected && styles.prefBtnTextActive]}>{opt}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View style={styles.rowButtons}>
                    <TouchableOpacity style={styles.backNavBtn} onPress={() => setStep(rankedQuestions.length > 3 ? 3 : 2)}>
                      <Text style={styles.backNavBtnText}>Back</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[styles.generateBtn, (!dynamicAnswer || loading) && styles.btnDisabled]}
                      onPress={generatePlan}
                      disabled={loading || !dynamicAnswer}
                    >
                      {loading ? (
                        <ActivityIndicator color={colors.bgPrimary} />
                      ) : (
                        <Text style={styles.generateBtnText}>🌱 Generate My Eco Plan</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              )
            )}
          </View>
        )}

        {/* STEP 5: TO-DO CHECKLIST DISPLAY */}
        {step === 5 && plan && (
          <View>
            <View style={styles.activePlanHeader}>
              <Ionicons name="sparkles" size={18} color={colors.gold} />
              <Text style={styles.activePlanTitle}>Today's Eco Checklist</Text>
            </View>
            <Text style={styles.activePlanSubtitle}>This list is active for 24 hours. Complete tasks to dynamically earn coins.</Text>

            <View style={styles.planSummaryRow}>
              <Text style={styles.planSummary}>{plan.summary}</Text>
            </View>

            {plan.tasks.map(task => {
              const isCompleted = !!completedTaskIds[task.id];
              const completedData = completedTaskIds[task.id];

              // Check if task qualifies for weekly challenge confirm increment
              let qualifiesChallengeType: 'eco-commute' | 'green-diet' | 'eco-consumer' | null = null;
              if (activeChallenge && isCompleted) {
                const selectedLevel = completedData.level;
                if (activeChallenge.slug === 'green-commuter' && task.category === 'transport' && selectedLevel === 'best') {
                  qualifiesChallengeType = 'eco-commute';
                } else if (activeChallenge.slug === 'plant-based' && task.category === 'food' && selectedLevel === 'best') {
                  qualifiesChallengeType = 'green-diet';
                } else if (activeChallenge.slug === 'water-saver' && (completedData.description.toLowerCase().includes('reusable') || completedData.description.toLowerCase().includes('flask'))) {
                  qualifiesChallengeType = 'eco-consumer';
                }
              }

              const hasIncrementedChallenge = !!challengeIncrements[task.id];

              return (
                <View key={task.id} style={[styles.taskCard, isCompleted && styles.taskCardCompleted]}>
                  <View style={styles.taskCardHeader}>
                    <Text style={styles.taskTitle}>
                      {categoryEmoji[task.category] || '🌿'} {task.task}
                    </Text>
                    {isCompleted && (
                      <View style={styles.completedBadge}>
                        <Ionicons name="checkmark-circle" size={16} color={colors.tierA} />
                        <Text style={styles.completedBadgeText}>Logged</Text>
                      </View>
                    )}
                  </View>

                  {isCompleted && completedData ? (
                    <View style={[
                      styles.completedSummary,
                      completedData.level === 'best' && styles.completedSummaryBest,
                      completedData.level === 'moderate' && styles.completedSummaryMod,
                      completedData.level === 'baseline' && styles.completedSummaryBase
                    ]}>
                      <Text style={styles.completedDetails}>
                        Level: <Text style={{ color: levelColor[completedData.level], fontWeight: '700' }}>{completedData.level.toUpperCase()}</Text>
                      </Text>
                      <Text style={styles.completedDesc}>{completedData.description}</Text>
                      <Text style={styles.encouragementMsg}>{completedData.message}</Text>
                      <Text style={styles.completedReward}>
                        🎁 Earned +{completedData.coins} Coins ({completedData.carbon_saved.toFixed(2)} kg CO2 saved)
                      </Text>

                      {/* Explicit User Confirmation Trigger for Weekly Challenge */}
                      {qualifiesChallengeType && activeChallenge && (
                        <View style={styles.challengeBox}>
                          {hasIncrementedChallenge ? (
                            <Text style={styles.challengeAppliedText}>
                              🏆 Logged towards weekly challenge '{activeChallenge.name}'
                            </Text>
                          ) : (
                            <TouchableOpacity
                              style={styles.challengeApplyBtn}
                              onPress={() => confirmChallengeProgress(task.id, qualifiesChallengeType!)}
                            >
                              <Ionicons name="trophy" size={14} color={colors.bgPrimary} />
                              <Text style={styles.challengeApplyBtnText}>
                                {qualifiesChallengeType === 'eco-commute' && "🚴 Log eco transit to 'Eco Commuter' (+1/5)"}
                                {qualifiesChallengeType === 'green-diet' && "🥗 Log plant-based meal to 'Green Diet' (+1/5)"}
                                {qualifiesChallengeType === 'eco-consumer' && "🥤 Log reusable package to 'Eco Consumer' (+1/10)"}
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      )}
                    </View>
                  ) : (
                    <View>
                      {task.options.map(opt => {
                        const isSelected = taskSelections[task.id]?.level === opt.level;
                        return (
                          <TouchableOpacity
                            key={opt.level}
                            style={[
                              styles.optionRow,
                              isSelected && { borderColor: levelColor[opt.level], backgroundColor: `${levelColor[opt.level]}12` }
                            ]}
                            onPress={() => setTaskSelections(s => ({ ...s, [task.id]: opt }))}
                          >
                            <View style={styles.optionLeft}>
                              <View style={[styles.optionDot, { backgroundColor: levelColor[opt.level] }]} />
                              <View style={{ flex: 1 }}>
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

                      {taskSelections[task.id] && (
                        <TouchableOpacity
                          style={[styles.claimRewardBtn, loading && styles.btnDisabled]}
                          onPress={() => claimTaskReward(task.id)}
                          disabled={loading}
                        >
                          {loading ? (
                            <ActivityIndicator color={colors.bgPrimary} />
                          ) : (
                            <View style={styles.claimBtnRow}>
                              <Ionicons name="gift-outline" size={16} color={colors.bgPrimary} />
                              <Text style={styles.claimRewardBtnText}>Log Option & Claim Coins</Text>
                            </View>
                          )}
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                </View>
              );
            })}

            <TouchableOpacity style={styles.resetBtn} onPress={clearLocalPlan}>
              <Ionicons name="refresh-outline" size={16} color={colors.textSecondary} />
              <Text style={styles.resetBtnText}>Start New Activity Plan</Text>
            </TouchableOpacity>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgPrimary },
  scroll: { paddingBottom: 60, paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 12 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  progressBar: { width: '100%', height: 4, backgroundColor: colors.border, borderRadius: 2, marginBottom: 20 },
  progressIndicator: { height: 4, backgroundColor: colors.gold, borderRadius: 2 },
  sectionTitle: { fontSize: 19, fontWeight: '800', color: colors.textPrimary, marginBottom: 16 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bgCard },
  chipActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  chipText: { color: colors.textSecondary, fontSize: 13 },
  chipTextActive: { color: colors.bgPrimary, fontWeight: '700' },
  label: { color: colors.textSecondary, fontSize: 13, fontWeight: '600', marginBottom: 8 },
  input: { backgroundColor: colors.bgCard, borderRadius: 12, padding: 12, color: colors.textPrimary, fontSize: 14, borderWidth: 1, borderColor: colors.border, marginBottom: 24, minHeight: 70, textAlignVertical: 'top' },
  prefCol: { gap: 6, marginBottom: 12 },
  prefBtn: { backgroundColor: colors.bgCard, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: colors.border },
  prefBtnActive: { borderColor: colors.gold, backgroundColor: `${colors.gold}12` },
  prefBtnText: { color: colors.textPrimary, fontSize: 13, fontWeight: '500' },
  prefBtnTextActive: { color: colors.gold, fontWeight: '700' },
  rowButtons: { flexDirection: 'row', gap: 10, marginTop: 16, alignItems: 'center' },
  backNavBtn: { paddingVertical: 14, paddingHorizontal: 20, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bgCard, alignItems: 'center', justifyContent: 'center' },
  backNavBtnText: { color: colors.textPrimary, fontWeight: '600', fontSize: 14 },
  navBtn: { flexDirection: 'row', backgroundColor: colors.gold, borderRadius: 14, padding: 14, alignItems: 'center', justifyContent: 'center', gap: 6 },
  navBtnHalf: { flex: 1, flexDirection: 'row', borderRadius: 14, padding: 14, alignItems: 'center', justifyContent: 'center', gap: 6 },
  goldBg: { backgroundColor: colors.gold },
  navBtnText: { color: colors.bgPrimary, fontWeight: '700', fontSize: 14 },
  generateBtn: { flex: 1, backgroundColor: colors.tierA, borderRadius: 14, padding: 14, alignItems: 'center', justifyContent: 'center' },
  generateBtnText: { color: colors.bgPrimary, fontWeight: '700', fontSize: 14 },
  btnDisabled: { opacity: 0.5 },
  
  loadingStateContainer: { padding: 40, alignItems: 'center', gap: 12 },
  loadingStateText: { color: colors.textSecondary, fontSize: 13, textAlign: 'center', lineHeight: 18 },

  activePlanHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, marginBottom: 4 },
  activePlanTitle: { fontSize: 18, fontWeight: '800', color: colors.gold },
  activePlanSubtitle: { fontSize: 12, color: colors.textMuted, marginBottom: 16 },
  planSummaryRow: { backgroundColor: colors.bgCard, borderRadius: 14, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: colors.border },
  planSummary: { color: colors.sageLight, fontSize: 13, lineHeight: 18 },
  taskCard: { backgroundColor: colors.bgCard, borderRadius: 14, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: colors.border },
  taskCardCompleted: { borderColor: colors.border, opacity: 0.8 },
  taskCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  taskTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary, flex: 1, paddingRight: 8 },
  completedBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(127, 176, 105, 0.15)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  completedBadgeText: { fontSize: 11, fontWeight: '700', color: colors.tierA },
  completedSummary: { borderRadius: 10, padding: 12, borderWidth: 1, gap: 4 },
  completedSummaryBest: { backgroundColor: 'rgba(127, 176, 105, 0.12)', borderColor: colors.tierA },
  completedSummaryMod: { backgroundColor: 'rgba(232, 196, 106, 0.12)', borderColor: colors.gold },
  completedSummaryBase: { backgroundColor: 'rgba(217, 118, 74, 0.12)', borderColor: colors.tierC },
  completedDetails: { fontSize: 12, color: colors.textSecondary },
  completedDesc: { fontSize: 13, color: colors.textPrimary, fontStyle: 'italic' },
  encouragementMsg: { fontSize: 12, fontWeight: '600', color: colors.textPrimary, marginVertical: 4 },
  completedReward: { fontSize: 12, fontWeight: '700', color: colors.gold },
  optionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 10, marginBottom: 6 },
  optionLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, flex: 1 },
  optionDot: { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
  optionLevel: { fontSize: 9, fontWeight: '800', color: colors.textMuted, marginBottom: 1 },
  optionDesc: { fontSize: 12, color: colors.textPrimary, marginBottom: 1 },
  optionCarbon: { fontSize: 10, color: colors.textMuted },
  coinBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  coinText: { fontSize: 12, fontWeight: '700' },
  claimRewardBtn: { backgroundColor: colors.gold, borderRadius: 12, padding: 10, alignItems: 'center', marginTop: 10 },
  claimBtnRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  claimRewardBtnText: { color: colors.bgPrimary, fontWeight: '700', fontSize: 13 },
  resetBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginVertical: 20, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  resetBtnText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },

  challengeBox: { marginTop: 10, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 },
  challengeApplyBtn: { backgroundColor: colors.gold, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10 },
  challengeApplyBtnText: { color: colors.bgPrimary, fontSize: 12, fontWeight: '700' },
  challengeAppliedText: { color: colors.tierA, fontSize: 12, fontWeight: '600', textAlign: 'center' }
});
