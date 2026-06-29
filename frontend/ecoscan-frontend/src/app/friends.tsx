import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  useFonts,
  PlayfairDisplay_700Bold,
  PlayfairDisplay_400Regular,
} from "@expo-google-fonts/playfair-display";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { EcoScanAPI, Friend, SquadDetails } from "@/services/api";
import { AuthStorage } from "@/services/authStorage";

export default function FriendsScreen() {
  const router = useRouter();
  const [fontsLoaded] = useFonts({ PlayfairDisplay_700Bold, PlayfairDisplay_400Regular });

  const [userId, setUserId] = useState<number>(1);
  const [myEcoId, setMyEcoId] = useState<string>("ECO-1");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [searchResults, setSearchResults] = useState<Friend[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [sendingRequest, setSendingRequest] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"friends" | "search">("friends");

  // Squad invite modal
  const [squadModal, setSquadModal] = useState<Friend | null>(null);
  const [mySquads, setMySquads] = useState<SquadDetails[]>([]);
  const [invitingSquad, setInvitingSquad] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    try {
      const u = await AuthStorage.getUser();
      const uid = u?.id || 1;
      setUserId(uid);
      setMyEcoId(`ECO-${uid}`);
      const res = await EcoScanAPI.getFriends(uid);
      setFriends(res.friends);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSearch = async () => {
    if (searchQuery.trim().length < 1) return;
    setSearching(true);
    setSearchResults([]);
    try {
      const res = await EcoScanAPI.searchUsers(searchQuery.trim(), userId);
      setSearchResults(res.users);
    } catch (e: any) {
      Alert.alert("Search Error", e.message);
    } finally {
      setSearching(false);
    }
  };

  const handleSendRequest = async (friend: Friend) => {
    setSendingRequest(friend.id);
    try {
      await EcoScanAPI.sendFriendRequest(userId, friend.eco_id);
      Alert.alert("Request Sent! 📬", `Friend request sent to ${friend.name}.\nThey will see it in their notifications.`);
      // Update local state
      setSearchResults((prev) =>
        prev.map((u) => u.id === friend.id ? { ...u, friendship_status: "pending" } : u)
      );
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setSendingRequest(null);
    }
  };

  const handleOpenSquadInvite = async (friend: Friend) => {
    setSquadModal(friend);
    try {
      const res = await EcoScanAPI.getMySquad(userId);
      setMySquads(res.squads || []);
    } catch (_) {
      setMySquads([]);
    }
  };

  const handleSquadInvite = async (squadId: number, squadName: string) => {
    if (!squadModal) return;
    setInvitingSquad(squadId);
    try {
      await EcoScanAPI.sendSquadInvite(userId, squadModal.id, squadId);
      Alert.alert("Invite Sent! 🌿", `${squadModal.name} has been invited to join "${squadName}".`);
      setSquadModal(null);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setInvitingSquad(null);
    }
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={s.loadingBox}>
        <ActivityIndicator color={colors.gold} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={s.root} edges={["top", "bottom"]}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Friends</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Eco ID Card */}
      <View style={s.ecoIdCard}>
        <View style={s.ecoIdLeft}>
          <Ionicons name="person-circle" size={18} color={colors.gold} />
          <View>
            <Text style={s.ecoIdLabel}>Your Eco ID</Text>
            <Text style={s.ecoIdValue}>{myEcoId}</Text>
          </View>
        </View>
        <View style={s.ecoIdHint}>
          <Ionicons name="share-social-outline" size={13} color={colors.textMuted} />
          <Text style={s.ecoIdHintText}>Share this to get friend requests</Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={s.tabs}>
        <TouchableOpacity
          style={[s.tab, activeTab === "friends" && s.tabActive]}
          onPress={() => setActiveTab("friends")}
        >
          <Ionicons name="people" size={14} color={activeTab === "friends" ? colors.bgPrimary : colors.textSecondary} />
          <Text style={[s.tabText, activeTab === "friends" && s.tabTextActive]}>
            Friends ({friends.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.tab, activeTab === "search" && s.tabActive]}
          onPress={() => setActiveTab("search")}
        >
          <Ionicons name="search" size={14} color={activeTab === "search" ? colors.bgPrimary : colors.textSecondary} />
          <Text style={[s.tabText, activeTab === "search" && s.tabTextActive]}>Add Friend</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* ─── FRIENDS TAB ─── */}
        {activeTab === "friends" && (
          <>
            {friends.length === 0 ? (
              <View style={s.empty}>
                <Ionicons name="people-outline" size={44} color={colors.textMuted} />
                <Text style={s.emptyTitle}>No friends yet</Text>
                <Text style={s.emptySubtitle}>Switch to "Add Friend" tab and search by Eco ID to connect with others!</Text>
              </View>
            ) : (
              friends.map((friend) => (
                <View key={friend.id} style={s.friendCard}>
                  <TouchableOpacity
                    style={s.friendInfo}
                    onPress={() =>
                      router.push({
                        pathname: "/farm/[userId]",
                        params: { userId: friend.id.toString(), userName: friend.name },
                      })
                    }
                    activeOpacity={0.75}
                  >
                    <View style={s.avatar}>
                      <Text style={s.avatarText}>{friend.name.charAt(0).toUpperCase()}</Text>
                    </View>
                    <View>
                      <Text style={s.friendName}>{friend.name}</Text>
                      <Text style={s.friendEcoId}>{friend.eco_id}</Text>
                      <View style={s.friendStats}>
                        <View style={s.friendStat}>
                          <Ionicons name="star" size={10} color={colors.gold} />
                          <Text style={s.friendStatText}>{friend.eco_coins} coins</Text>
                        </View>
                        <View style={s.friendStat}>
                          <Ionicons name="flame" size={10} color={colors.flame} />
                          <Text style={s.friendStatText}>{friend.streak} streak</Text>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                  <View style={s.friendActions}>
                    <TouchableOpacity
                      style={s.farmBtn}
                      onPress={() =>
                        router.push({
                          pathname: "/farm/[userId]",
                          params: { userId: friend.id.toString(), userName: friend.name },
                        })
                      }
                    >
                      <Ionicons name="leaf" size={14} color={colors.sage} />
                    </TouchableOpacity>
                      <TouchableOpacity
                      style={s.chatBtn}
                      onPress={async () => {
                        try {
                          const res = await EcoScanAPI.getOrCreateDirectConversation(userId, friend.id);
                          router.push({ pathname: "/chat/[id]", params: { id: res.conversation.id } });
                        } catch (e: any) {
                          Alert.alert("Error", e.message);
                        }
                      }}
                    >
                      <Ionicons name="chatbubble" size={14} color={colors.bgPrimary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={s.squadBtn}
                      onPress={() => handleOpenSquadInvite(friend)}
                    >
                      <Ionicons name="people" size={14} color={colors.bgPrimary} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </>
        )}

        {/* ─── SEARCH / ADD TAB ─── */}
        {activeTab === "search" && (
          <>
            <View style={s.searchSection}>
              <Text style={s.searchHint}>Search by name or Eco ID (e.g. ECO-42)</Text>
              <View style={s.searchRow}>
                <TextInput
                  style={s.searchInput}
                  placeholder="Enter name or ECO-ID..."
                  placeholderTextColor={colors.textMuted}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  onSubmitEditing={handleSearch}
                  returnKeyType="search"
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={s.searchBtn}
                  onPress={handleSearch}
                  disabled={searching}
                >
                  {searching ? (
                    <ActivityIndicator color={colors.bgPrimary} size="small" />
                  ) : (
                    <Ionicons name="search" size={18} color={colors.bgPrimary} />
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {searchResults.length > 0 && (
              <>
                <Text style={s.resultsLabel}>{searchResults.length} result(s) found</Text>
                {searchResults.map((user) => (
                  <View key={user.id} style={s.resultCard}>
                    <View style={s.avatar}>
                      <Text style={s.avatarText}>{user.name.charAt(0).toUpperCase()}</Text>
                    </View>
                    <View style={s.resultInfo}>
                      <Text style={s.friendName}>{user.name}</Text>
                      <Text style={s.friendEcoId}>{user.eco_id}</Text>
                    </View>
                    {user.friendship_status === "accepted" ? (
                      <View style={s.alreadyFriendBadge}>
                        <Ionicons name="checkmark-circle" size={13} color={colors.tierA} />
                        <Text style={s.alreadyFriendText}>Friends</Text>
                      </View>
                    ) : user.friendship_status === "pending" ? (
                      <View style={[s.alreadyFriendBadge, { backgroundColor: "rgba(232,196,106,0.12)" }]}>
                        <Ionicons name="time-outline" size={13} color={colors.gold} />
                        <Text style={[s.alreadyFriendText, { color: colors.gold }]}>Pending</Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={s.addBtn}
                        onPress={() => handleSendRequest(user)}
                        disabled={sendingRequest === user.id}
                      >
                        {sendingRequest === user.id ? (
                          <ActivityIndicator color={colors.bgPrimary} size="small" />
                        ) : (
                          <>
                            <Ionicons name="person-add" size={13} color={colors.bgPrimary} />
                            <Text style={s.addBtnText}>Add</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </>
            )}

            {!searching && searchQuery.length > 0 && searchResults.length === 0 && (
              <View style={s.empty}>
                <Ionicons name="search-outline" size={38} color={colors.textMuted} />
                <Text style={s.emptyTitle}>No users found</Text>
                <Text style={s.emptySubtitle}>Try searching by a different name or Eco ID</Text>
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* ─── Squad Invite Modal ─── */}
      <Modal
        visible={!!squadModal}
        transparent
        animationType="slide"
        onRequestClose={() => setSquadModal(null)}
      >
        <View style={s.modalOverlay}>
          <View style={s.modalBox}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Invite to Squad</Text>
              <TouchableOpacity onPress={() => setSquadModal(null)}>
                <Ionicons name="close" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            {squadModal && (
              <Text style={s.modalSubtitle}>
                Select a squad to invite <Text style={{ color: colors.gold }}>{squadModal.name}</Text>:
              </Text>
            )}
            {mySquads.length === 0 ? (
              <View style={s.empty}>
                <Text style={s.emptySubtitle}>You are not a member of any squad yet.</Text>
              </View>
            ) : (
              mySquads.map((squad) => (
                <TouchableOpacity
                  key={squad.id}
                  style={s.squadRow}
                  onPress={() => handleSquadInvite(squad.id, squad.name)}
                  disabled={invitingSquad === squad.id}
                >
                  <View style={s.squadIcon}>
                    <Ionicons name="leaf" size={16} color={colors.sage} />
                  </View>
                  <Text style={s.squadRowName}>{squad.name}</Text>
                  {invitingSquad === squad.id ? (
                    <ActivityIndicator color={colors.gold} size="small" />
                  ) : (
                    <Ionicons name="send" size={15} color={colors.gold} />
                  )}
                </TouchableOpacity>
              ))
            )}
          </View>
        </View>
      </Modal>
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

  ecoIdCard: {
    backgroundColor: colors.bgCard,
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.gold + "40",
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  ecoIdLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  ecoIdLabel: { fontSize: 9, color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.6 },
  ecoIdValue: { fontSize: 18, fontWeight: "800", color: colors.gold, fontFamily: "PlayfairDisplay_700Bold" },
  ecoIdHint: { flexDirection: "row", alignItems: "center", gap: 4 },
  ecoIdHintText: { fontSize: 9, color: colors.textMuted },

  tabs: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginBottom: 16,
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 9,
    borderRadius: 12,
  },
  tabActive: { backgroundColor: colors.sage },
  tabText: { fontSize: 12, fontWeight: "600", color: colors.textSecondary },
  tabTextActive: { color: colors.bgPrimary },

  friendCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 10,
  },
  friendInfo: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.bgCardElevated,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.gold,
  },
  avatarText: { fontSize: 16, fontWeight: "700", color: colors.gold },
  friendName: { fontSize: 13, fontWeight: "700", color: colors.textPrimary },
  friendEcoId: { fontSize: 10, color: colors.textMuted, marginBottom: 3 },
  friendStats: { flexDirection: "row", gap: 10 },
  friendStat: { flexDirection: "row", alignItems: "center", gap: 3 },
  friendStatText: { fontSize: 10, color: colors.textSecondary },
  friendActions: { flexDirection: "row", gap: 8, alignItems: "center" },
  farmBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "rgba(143,168,136,0.1)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  chatBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  squadBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.sage,
    alignItems: "center",
    justifyContent: "center",
  },

  searchSection: { marginBottom: 16 },
  searchHint: { fontSize: 11, color: colors.textMuted, marginBottom: 8 },
  searchRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  searchInput: {
    flex: 1,
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    color: colors.textPrimary,
    fontSize: 14,
  },
  searchBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  resultsLabel: {
    fontSize: 11,
    color: colors.textMuted,
    marginBottom: 10,
    fontWeight: "600",
  },
  resultCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 8,
    gap: 12,
  },
  resultInfo: { flex: 1 },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.gold,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  addBtnText: { fontSize: 12, fontWeight: "700", color: colors.bgPrimary },
  alreadyFriendBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(127,176,105,0.1)",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
  },
  alreadyFriendText: { fontSize: 11, fontWeight: "600", color: colors.tierA },

  empty: { alignItems: "center", paddingVertical: 40, gap: 8 },
  emptyTitle: { fontSize: 15, fontWeight: "700", color: colors.textSecondary },
  emptySubtitle: { fontSize: 12, color: colors.textMuted, textAlign: "center", paddingHorizontal: 24, lineHeight: 18 },

  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "flex-end" },
  modalBox: {
    backgroundColor: colors.bgCard,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    paddingBottom: 34,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  modalTitle: { fontFamily: "PlayfairDisplay_700Bold", fontSize: 17, color: colors.textPrimary },
  modalSubtitle: { fontSize: 13, color: colors.textSecondary, marginBottom: 16, lineHeight: 18 },
  squadRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.bgCardElevated,
    borderRadius: 13,
    padding: 13,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  squadIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(143,168,136,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  squadRowName: { flex: 1, fontSize: 14, fontWeight: "700", color: colors.textPrimary },
});
