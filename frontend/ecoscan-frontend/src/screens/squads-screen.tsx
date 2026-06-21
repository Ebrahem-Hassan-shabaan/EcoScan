import { View, Text, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useFonts,
  PlayfairDisplay_700Bold,
  PlayfairDisplay_400Regular,
} from "@expo-google-fonts/playfair-display";
import { Ionicons } from "@expo/vector-icons";
import { colors, fonts } from "@/theme/colors";
import PageHeader from "@/components/page-header";

type SquadMember = {
  id: string;
  name: string;
  points: number;
  isCurrentUser?: boolean;
};

const mockMembers: SquadMember[] = [
  { id: "1", name: "Youssef I.", points: 1240 },
  { id: "2", name: "Beshoy F.", points: 1180, isCurrentUser: true },
  { id: "3", name: "Mariam S.", points: 960 },
  { id: "4", name: "Omar K.", points: 740 },
  { id: "5", name: "Layla M.", points: 610 },
];

const rankColor = (rank: number) => {
  if (rank === 1) return colors.gold;
  if (rank === 2) return colors.sageLight;
  if (rank === 3) return colors.tierC;
  return colors.textMuted;
};

export default function SquadsScreen() {
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_700Bold,
    PlayfairDisplay_400Regular,
  });

  if (!fontsLoaded) {
    return <View style={styles.root} />;
  }

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader
          eyebrow="Green squad"
          title="Weekly leaderboard"
          subtitle="Friendly pressure beats willpower. See how your squad stacks up this week."
        />

        <View style={styles.challengeBanner}>
          <Ionicons name="flag" size={18} color={colors.gold} />
          <Text style={styles.challengeBannerText}>
            This week: Plastic-free week — 4/7 days as a squad
          </Text>
        </View>

        <View style={styles.list}>
          {mockMembers.map((member, index) => {
            const rank = index + 1;
            return (
              <View
                key={member.id}
                style={[
                  styles.row,
                  member.isCurrentUser && styles.rowHighlighted,
                ]}
              >
                <View
                  style={[styles.rankBadge, { borderColor: rankColor(rank) }]}
                >
                  <Text style={[styles.rankText, { color: rankColor(rank) }]}>
                    {rank}
                  </Text>
                </View>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{member.name.charAt(0)}</Text>
                </View>
                <Text style={styles.memberName}>
                  {member.name}
                  {member.isCurrentUser ? " (you)" : ""}
                </Text>
                <Text style={styles.memberPoints}>{member.points} pts</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  challengeBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.bgCard,
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 20,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  challengeBannerText: {
    fontSize: 12,
    color: colors.textSecondary,
    flex: 1,
  },
  list: {
    paddingHorizontal: 20,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowHighlighted: {
    borderColor: colors.gold,
  },
  rankBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  rankText: {
    fontSize: 12,
    fontWeight: "700",
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.bgCardElevated,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  avatarText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.gold,
  },
  memberName: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  memberPoints: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.sageLight,
  },
});
