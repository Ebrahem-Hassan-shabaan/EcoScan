import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useRouter, type Href } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, fonts } from "@/theme/colors";

type Service = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  route: Href;
  filled?: boolean;
};

const SERVICES: Service[] = [
  {
    icon: "camera-outline",
    title: "Scan",
    description: "Snap a product or receipt for an instant carbon score.",
    route: "/scan" as Href,
    filled: false,
  },
  {
    icon: "sparkles",
    title: "AI Eco Planner",
    description: "Formulate your daily green action checklist with Gemini.",
    route: "/planner" as Href,
  },
  {
    icon: "people",
    title: "Green Squads",
    description: "Weekly challenges with a live leaderboard.",
    route: "/squads" as Href,
  },
  {
    icon: "leaf",
    title: "Virtual Farm",
    description: "Every tree you have earned, planted for real.",
    route: "/farm" as Href,
  },
  {
    icon: "globe-outline",
    title: "Carbon Passport",
    description: "View your total impact and carbon savings breakdown.",
    route: "/passport" as Href,
  },
  {
    icon: "map",
    title: "Eco Journey",
    description: "Complete daily lessons, answer MCQs, and build your Insight Chain.",
    route: "/advice" as Href,
    filled: true,
  },
];

export default function ServiceGrid() {
  const router = useRouter();

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Service We Provide</Text>
      <Text style={styles.sectionSubtitle}>
        Four simple tools that turn everyday purchases into measurable climate
        action.
      </Text>

      <View style={styles.grid}>
        {SERVICES.map((service) => (
          <TouchableOpacity
            key={service.title}
            style={[styles.card, service.filled && styles.cardFilled]}
            activeOpacity={0.85}
            onPress={() => router.push(service.route)}
          >
            <View style={styles.iconWrap}>
              <Ionicons
                name={service.icon}
                size={26}
                color={service.filled ? colors.bgPrimary : colors.gold}
              />
            </View>
            <Text style={styles.cardTitle}>{service.title}</Text>
            <Text style={styles.cardDescription}>{service.description}</Text>
            <View style={styles.learnMoreRow}>
              <Text
                style={[
                  styles.learnMoreText,
                  service.filled && styles.learnMoreTextFilled,
                ]}
              >
                Learn more
              </Text>
              <Ionicons
                name="arrow-forward"
                size={11}
                color={service.filled ? colors.bgPrimary : colors.gold}
              />
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 20,
    paddingTop: 40,
  },
  sectionTitle: {
    fontFamily: fonts.serif,
    fontSize: 24,
    color: colors.textPrimary,
    textAlign: "center",
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 24,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  card: {
    flexBasis: "47%",
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardFilled: {
    backgroundColor: colors.tierA,
    borderColor: colors.tierA,
  },
  iconWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 16,
    marginBottom: 14,
  },
  learnMoreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  learnMoreText: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.gold,
  },
  learnMoreTextFilled: {
    color: colors.bgPrimary,
  },
});
