import { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useNavigation } from "expo-router";
import {
  useFonts,
  PlayfairDisplay_700Bold,
  PlayfairDisplay_400Regular,
} from "@expo-google-fonts/playfair-display";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import PageHeader from "@/components/page-header";
import { EcoScanAPI, SquadDetails, ChallengeProgressInfo } from "@/services/api";
import { AuthStorage } from "@/services/authStorage";

const rankColor = (rank: number) => {
  if (rank === 1) return colors.gold;
  if (rank === 2) return colors.sageLight;
  if (rank === 3) return colors.tierC;
  return colors.textMuted;
};

export default function SquadsScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_700Bold,
    PlayfairDisplay_400Regular,
  });

  const [squads, setSquads] = useState<SquadDetails[]>([]);
  const [challengeProgress, setChallengeProgress] = useState<ChallengeProgressInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSquadIndex, setSelectedSquadIndex] = useState(0);
  
  const [squadNameInput, setSquadNameInput] = useState("");
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [addUsernameInput, setAddUsernameInput] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const [userId, setUserId] = useState<number>(1);

  const loadData = async () => {
    try {
      const loggedInUser = await AuthStorage.getUser();
      const activeId = loggedInUser?.id || 1;
      setUserId(activeId);

      const res = await EcoScanAPI.getMySquad(activeId);
      setSquads(res.squads || []);
      
      const challengeRes = await EcoScanAPI.getChallengeProgress(activeId);
      setChallengeProgress(challengeRes);
    } catch (err) {
      console.error("Error loading squads screen data:", err);
    }
  };

  const handleLogChallengeAction = async () => {
    if (!challengeProgress) return;
    setActionLoading(true);
    try {
      const nextProgress = challengeProgress.progress + 1;
      const res = await EcoScanAPI.updateChallengeProgress(userId, nextProgress);
      Alert.alert(
        res.completed ? "Challenge Completed! 🎉" : "Progress Logged!",
        res.completed 
          ? `Fantastic! You completed the challenge and earned +${res.reward_coins} Eco Coins!` 
          : `Progress updated: ${res.progress}/${res.target} items.`
      );
      await loadData();
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to update challenge progress");
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    async function initLoad() {
      setLoading(true);
      await loadData();
      setLoading(false);
    }
    initLoad();

    const unsubscribe = navigation.addListener("focus", () => {
      loadData();
    });
    return unsubscribe;
  }, [navigation]);

  const handleCreateSquad = async () => {
    if (!squadNameInput.trim()) {
      Alert.alert("Error", "Please enter a squad name");
      return;
    }
    setActionLoading(true);
    try {
      const res = await EcoScanAPI.createSquad(userId, squadNameInput.trim());
      if (res.success) {
        setSquadNameInput("");
        await loadData();
        // Select the newly created squad (which will be at the end of the array)
        setSelectedSquadIndex(squads.length);
        Alert.alert("Success", `Squad "${res.squad.name}" created successfully!`);
      }
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to create squad");
    } finally {
      setActionLoading(false);
    }
  };

  const handleJoinSquad = async () => {
    if (!inviteCodeInput.trim()) {
      Alert.alert("Error", "Please enter an invite code");
      return;
    }
    setActionLoading(true);
    try {
      const res = await EcoScanAPI.joinSquad(userId, inviteCodeInput.trim());
      if (res.success) {
        setInviteCodeInput("");
        await loadData();
        setSelectedSquadIndex(squads.length);
        Alert.alert("Success", `Joined squad successfully!`);
      }
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to join squad");
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddMember = async (squadId: number) => {
    if (!addUsernameInput.trim()) {
      Alert.alert("Error", "Please enter a username");
      return;
    }
    setActionLoading(true);
    try {
      const res = await EcoScanAPI.addSquadMember(squadId, addUsernameInput.trim());
      if (res.success) {
        setAddUsernameInput("");
        await loadData();
        Alert.alert("Success", `Added ${res.added_user.name} to the squad!`);
      }
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to add member");
    } finally {
      setActionLoading(false);
    }
  };

  const handleLeaveSquad = async (squadId: number, squadName: string) => {
    Alert.alert(
      "Leave Squad",
      `Are you sure you want to leave "${squadName}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Leave",
          style: "destructive",
          onPress: async () => {
            setActionLoading(true);
            try {
              const res = await EcoScanAPI.leaveSquad(userId, squadId);
              if (res.success) {
                await loadData();
                setSelectedSquadIndex(0);
                Alert.alert("Left Squad", `You have left the squad "${squadName}".`);
              }
            } catch (err: any) {
              Alert.alert("Error", err.message || "Failed to leave squad");
            } finally {
              setActionLoading(false);
            }
          }
        }
      ]
    );
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={colors.gold} size="large" />
      </View>
    );
  }

  const activeSquad = selectedSquadIndex < squads.length ? squads[selectedSquadIndex] : null;
  const isAddingNewSquad = selectedSquadIndex === squads.length;

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Navigation Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.replace("/")}>
            <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Green Squads</Text>
          <View style={{ width: 40 }} />
        </View>

        <PageHeader
          eyebrow="Green squad"
          title="Weekly leaderboard"
          subtitle="Friendly pressure beats willpower. See how your squad stacks up this week."
        />

        {challengeProgress && (
          <View style={styles.challengeCard}>
            <View style={styles.challengeHeader}>
              <View style={styles.challengeTitleRow}>
                <Ionicons name="trophy" size={16} color={colors.gold} style={{ marginRight: 6 }} />
                <Text style={styles.challengeTitle}>WEEKLY CHALLENGE</Text>
              </View>
              <Text style={styles.challengeReward}>+{challengeProgress.reward_coins} Coins</Text>
            </View>

            <Text style={styles.challengeNameText}>{challengeProgress.challenge_name}</Text>
            <Text style={styles.challengeDescText}>{challengeProgress.description}</Text>

            {/* Progress Bar Section */}
            <View style={styles.progressSection}>
              <View style={styles.progressInfoRow}>
                <Text style={styles.progressLabel}>
                  {challengeProgress.completed ? "Completed! 🎉" : "Progress toward goal"}
                </Text>
                <Text style={styles.progressCount}>
                  {challengeProgress.progress} / {challengeProgress.target}
                </Text>
              </View>

              <View style={styles.progressBarTrack}>
                <View 
                  style={[
                    styles.progressBarFill, 
                    { 
                      width: `${challengeProgress.percent_complete}%`,
                      backgroundColor: challengeProgress.completed ? colors.tierA : colors.gold 
                    }
                  ]} 
                />
              </View>
            </View>

            {/* Log Action Button */}
            <TouchableOpacity
              style={[
                styles.challengeActionBtn,
                challengeProgress.completed && styles.challengeActionBtnDisabled
              ]}
              disabled={challengeProgress.completed || actionLoading}
              onPress={handleLogChallengeAction}
              activeOpacity={0.85}
            >
              {actionLoading ? (
                <ActivityIndicator color={colors.bgPrimary} size="small" />
              ) : (
                <>
                  <Ionicons
                    name={challengeProgress.completed ? "checkmark-circle" : (() => {
                      const n = (challengeProgress.challenge_name || '').toLowerCase();
                      if (n.includes('local hero')) return "storefront-outline";
                      if (n.includes('plastic')) return "leaf-outline";
                      if (n.includes('commut')) return "bicycle-outline";
                      if (n.includes('diet')) return "restaurant-outline";
                      if (n.includes('consumer')) return "cube-outline";
                      return "scan-circle-outline";
                    })()}
                    size={16}
                    color={challengeProgress.completed ? colors.tierA : colors.bgPrimary}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={[styles.challengeActionBtnText, challengeProgress.completed && { color: colors.tierA }]}>
                    {challengeProgress.completed
                      ? "✅ Challenge Completed!"
                      : (() => {
                          const n = (challengeProgress.challenge_name || '').toLowerCase();
                          if (n.includes('local hero'))    return "🇪🇬 I scanned an Egyptian product (+1/7)";
                          if (n.includes('plastic'))       return "🍃 I chose a plastic-free item (+1/5)";
                          if (n.includes('commut'))        return "🚴 I used eco-friendly transport today (+1/5)";
                          if (n.includes('diet'))          return "🥗 I had a plant-based meal today (+1/5)";
                          if (n.includes('consumer'))      return "🥤 I used a reusable container today (+1/10)";
                          return `📋 Log action toward "${challengeProgress.challenge_name}" (+1)`;
                        })()
                    }
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Squad Selection Tabs */}
        {squads.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.tabsScroll}
            contentContainerStyle={styles.tabsContainer}
          >
            {squads.map((sq, idx) => (
              <TouchableOpacity
                key={sq.id}
                style={[styles.tabBtn, selectedSquadIndex === idx && styles.tabBtnActive]}
                onPress={() => setSelectedSquadIndex(idx)}
              >
                <Text style={[styles.tabText, selectedSquadIndex === idx && styles.tabTextActive]}>
                  {sq.name}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.tabBtn, styles.addSquadTabBtn, isAddingNewSquad && styles.tabBtnActive]}
              onPress={() => setSelectedSquadIndex(squads.length)}
            >
              <Ionicons name="add" size={16} color={isAddingNewSquad ? colors.bgPrimary : colors.gold} />
              <Text style={[styles.tabText, isAddingNewSquad && styles.tabTextActive, { color: isAddingNewSquad ? colors.bgPrimary : colors.gold }]}>
                Join/Create
              </Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {activeSquad ? (
          /* ================= ACTIVE SQUAD SCREEN ================= */
          <View style={{ paddingHorizontal: 20 }}>
            {/* Squad Info Card */}
            <View style={styles.squadHeaderCard}>
              <Text style={styles.squadTitleText}>{activeSquad.name}</Text>
              <View style={styles.inviteContainer}>
                <Ionicons name="share-social-outline" size={16} color={colors.gold} />
                <Text style={styles.inviteText}>Invite Code: {activeSquad.invite_code}</Text>
              </View>
              <TouchableOpacity
                style={styles.squadChatBtn}
                onPress={async () => {
                  try {
                    const res = await EcoScanAPI.getOrCreateSquadConversation(activeSquad.id, userId);
                    router.push({ pathname: "/chat/[id]", params: { id: res.conversation.id } });
                  } catch (e: any) {
                    Alert.alert("Error", e.message);
                  }
                }}
              >
                <Ionicons name="chatbubbles" size={16} color={colors.bgPrimary} />
                <Text style={styles.squadChatBtnText}>Squad Chat</Text>
              </TouchableOpacity>
            </View>

            {/* Invite New Member */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Invite Member by Username</Text>
              <Text style={styles.cardDesc}>Enter your {"friend's"} exact username to add them to this squad.</Text>
              <View style={styles.inviteFormRow}>
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  placeholder="Friend's username"
                  placeholderTextColor={colors.textMuted}
                  value={addUsernameInput}
                  onChangeText={setAddUsernameInput}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={styles.addMemberBtn}
                  onPress={() => handleAddMember(activeSquad.id)}
                  disabled={actionLoading}
                >
                  <Ionicons name="person-add-outline" size={18} color={colors.bgPrimary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Squad Leaderboard List */}
            <Text style={styles.sectionTitle}>Squad Leaderboard</Text>
            <View style={styles.list}>
              {activeSquad.members.map((member, index) => {
                const rank = index + 1;
                const isCurrentUser = member.id === userId;
                return (
                  <TouchableOpacity
                    key={member.id}
                    style={[
                      styles.row,
                      isCurrentUser && styles.rowHighlighted,
                    ]}
                    onPress={() => {
                      if (isCurrentUser) {
                        router.push("/farm");
                      } else {
                        router.push({
                          pathname: "/farm/[userId]",
                          params: { userId: member.id.toString(), userName: member.name }
                        });
                      }
                    }}
                    activeOpacity={0.7}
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
                      {isCurrentUser ? " (you)" : ""}
                    </Text>
                    <Text style={styles.memberPoints}>{member.eco_coins} pts</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Leave Squad Action */}
            <TouchableOpacity
              style={styles.leaveSquadBtn}
              onPress={() => handleLeaveSquad(activeSquad.id, activeSquad.name)}
              disabled={actionLoading}
            >
              <Ionicons name="log-out-outline" size={16} color="#d9534f" />
              <Text style={styles.leaveSquadText}>Leave Squad</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* ================= JOIN / CREATE FORMS ================= */
          <View style={styles.formContainer}>
            <Text style={styles.noSquadText}>
              {squads.length === 0 
                ? "You are not part of any Green Squad yet. Team up with friends to complete weekly sustainability challenges together!"
                : "Join or create another Green Squad to offset carbon and complete challenges with different circles of friends!"}
            </Text>

            {/* Join Squad Card */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Join a Squad</Text>
              <Text style={styles.cardDesc}>Enter an invite code from your friend to join their squad.</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. ECO-ABCD"
                placeholderTextColor={colors.textMuted}
                value={inviteCodeInput}
                onChangeText={setInviteCodeInput}
                autoCapitalize="characters"
              />
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={handleJoinSquad}
                disabled={actionLoading}
              >
                {actionLoading ? (
                  <ActivityIndicator color={colors.bgPrimary} />
                ) : (
                  <Text style={styles.actionBtnText}>Join Squad</Text>
                )}
              </TouchableOpacity>
            </View>

            {/* Create Squad Card */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Create a Squad</Text>
              <Text style={styles.cardDesc}>Start a new squad and invite friends to join using a code.</Text>
              <TextInput
                style={styles.input}
                placeholder="Squad Name (e.g. Eco Cairo)"
                placeholderTextColor={colors.textMuted}
                value={squadNameInput}
                onChangeText={setSquadNameInput}
              />
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={handleCreateSquad}
                disabled={actionLoading}
              >
                {actionLoading ? (
                  <ActivityIndicator color={colors.bgPrimary} />
                ) : (
                  <Text style={styles.actionBtnText}>Create Squad</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.bgPrimary,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    marginTop: 10,
    paddingHorizontal: 20,
  },
  backBtn: {
    padding: 8,
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: "700",
  },
  challengeCard: {
    backgroundColor: colors.bgCard,
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 20,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  challengeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  challengeTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  challengeTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.gold,
    letterSpacing: 1.2,
  },
  challengeReward: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.gold,
    backgroundColor: "rgba(232, 196, 106, 0.08)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  challengeNameText: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 4,
  },
  challengeDescText: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 16,
  },
  progressSection: {
    marginBottom: 16,
  },
  progressInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.textMuted,
  },
  progressCount: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  progressBarTrack: {
    height: 6,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  challengeActionBtn: {
    backgroundColor: colors.gold,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  challengeActionBtnDisabled: {
    backgroundColor: "rgba(127, 176, 105, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(127, 176, 105, 0.25)",
  },
  challengeActionBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.bgPrimary,
  },
  tabsScroll: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  tabsContainer: {
    flexDirection: "row",
    gap: 10,
    paddingBottom: 4,
  },
  tabBtn: {
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  addSquadTabBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  tabBtnActive: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  tabText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.bgPrimary,
    fontWeight: "700",
  },
  squadHeaderCard: {
    backgroundColor: colors.bgCard,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 24,
    alignItems: "center",
  },
  squadTitleText: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 6,
  },
  inviteContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  inviteText: {
    fontSize: 13,
    color: colors.gold,
    fontWeight: "600",
  },
  squadChatBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.sage,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    marginTop: 12,
  },
  squadChatBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.bgPrimary,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  list: {
    marginBottom: 20,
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
  formContainer: {
    paddingHorizontal: 20,
  },
  noSquadText: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    textAlign: "center",
    marginBottom: 24,
  },
  card: {
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 18,
    marginBottom: 16,
  },
  inviteFormRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  addMemberBtn: {
    backgroundColor: colors.gold,
    height: 48,
    width: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    backgroundColor: colors.bgCardElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    color: colors.textPrimary,
    fontSize: 14,
    marginBottom: 16,
  },
  actionBtn: {
    backgroundColor: colors.gold,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  actionBtnText: {
    color: colors.bgPrimary,
    fontSize: 14,
    fontWeight: "700",
  },
  leaveSquadBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "rgba(217, 83, 79, 0.2)",
    backgroundColor: "rgba(217, 83, 79, 0.05)",
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 10,
    marginBottom: 20,
  },
  leaveSquadText: {
    color: "#d9534f",
    fontSize: 13,
    fontWeight: "700",
  },
});
