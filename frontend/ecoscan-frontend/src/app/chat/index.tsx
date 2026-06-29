import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useNavigation } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { EcoScanAPI, Conversation } from "@/services/api";
import { AuthStorage } from "@/services/authStorage";

export default function ChatListScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const [userId, setUserId] = useState<number>(1);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadConversations = useCallback(async () => {
    try {
      const u = await AuthStorage.getUser();
      const uid = u?.id || 1;
      setUserId(uid);
      const res = await EcoScanAPI.getConversations(uid);
      setConversations(res.conversations || []);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const initLoad = useCallback(async () => {
    setLoading(true);
    await loadConversations();
    setLoading(false);
  }, [loadConversations]);

  useEffect(() => {
    initLoad();
    const unsub = navigation.addListener("focus", () => loadConversations());
    return unsub;
  }, [navigation, initLoad, loadConversations]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadConversations();
    setRefreshing(false);
  };

  const formatTime = (dateStr: string | null) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffDays === 0) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return d.toLocaleDateString([], { weekday: "short" });
    return d.toLocaleDateString([], { day: "numeric", month: "short" });
  };

  const getConversationTitle = (conv: Conversation) => {
    if (conv.type === "squad") return conv.squad_name || conv.name || "Squad Chat";
    const other = conv.participants?.find((p) => p.id !== userId);
    return other?.name || "Unknown";
  };

  const getConversationSubtitle = (conv: Conversation) => {
    if (!conv.last_message) return "No messages yet";
    const prefix = conv.last_sender_name ? `${conv.last_sender_name}: ` : "";
    return prefix + conv.last_message;
  };

  if (loading) {
    return (
      <View style={s.loadingBox}>
        <ActivityIndicator color={colors.gold} size="large" />
      </View>
    );
  }

  const directConvs = conversations.filter((c) => c.type === "direct");
  const squadConvs = conversations.filter((c) => c.type === "squad");

  return (
    <SafeAreaView style={s.root} edges={["top", "bottom"]}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Chats</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.gold} />}
      >
        {conversations.length === 0 ? (
          <View style={s.empty}>
            <Ionicons name="chatbubbles-outline" size={44} color={colors.textMuted} />
            <Text style={s.emptyTitle}>No chats yet</Text>
            <Text style={s.emptySubtitle}>
              Start a conversation with a friend by tapping the chat icon on their profile
            </Text>
          </View>
        ) : (
          <>
            {directConvs.length > 0 && (
              <>
                <Text style={s.sectionLabel}>Direct Messages</Text>
                {directConvs.map((conv) => (
                  <TouchableOpacity
                    key={conv.id}
                    style={s.convCard}
                    onPress={() => router.push({ pathname: "/chat/[id]", params: { id: conv.id } })}
                    activeOpacity={0.7}
                  >
                    <View style={s.avatar}>
                      <Text style={s.avatarText}>
                        {getConversationTitle(conv).charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={s.convBody}>
                      <View style={s.convTop}>
                        <Text style={s.convName} numberOfLines={1}>
                          {getConversationTitle(conv)}
                        </Text>
                        <Text style={s.convTime}>{formatTime(conv.last_message_at)}</Text>
                      </View>
                      <View style={s.convBottom}>
                        <Text style={s.convPreview} numberOfLines={1}>
                          {getConversationSubtitle(conv)}
                        </Text>
                        {conv.unread_count > 0 && (
                          <View style={s.unreadBadge}>
                            <Text style={s.unreadText}>
                              {conv.unread_count > 9 ? "9+" : conv.unread_count}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </>
            )}

            {squadConvs.length > 0 && (
              <>
                <Text style={[s.sectionLabel, { marginTop: 16 }]}>Green Squads</Text>
                {squadConvs.map((conv) => (
                  <TouchableOpacity
                    key={conv.id}
                    style={s.convCard}
                    onPress={() => router.push({ pathname: "/chat/[id]", params: { id: conv.id } })}
                    activeOpacity={0.7}
                  >
                    <View style={[s.avatar, { backgroundColor: "rgba(168,194,160,0.15)" }]}>
                      <Ionicons name="people" size={18} color={colors.sageLight} />
                    </View>
                    <View style={s.convBody}>
                      <View style={s.convTop}>
                        <Text style={s.convName} numberOfLines={1}>
                          {getConversationTitle(conv)}
                        </Text>
                        <Text style={s.convTime}>{formatTime(conv.last_message_at)}</Text>
                      </View>
                      <View style={s.convBottom}>
                        <Text style={s.convPreview} numberOfLines={1}>
                          {getConversationSubtitle(conv)}
                        </Text>
                        {conv.unread_count > 0 && (
                          <View style={s.unreadBadge}>
                            <Text style={s.unreadText}>
                              {conv.unread_count > 9 ? "9+" : conv.unread_count}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>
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

  sectionLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 10,
    marginTop: 4,
  },

  convCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 8,
    gap: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.bgCardElevated,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.gold + "40",
  },
  avatarText: { fontSize: 18, fontWeight: "700", color: colors.gold },
  convBody: { flex: 1, gap: 4 },
  convTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  convName: { fontSize: 14, fontWeight: "700", color: colors.textPrimary, flex: 1, marginRight: 8 },
  convTime: { fontSize: 10, color: colors.textMuted },
  convBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  convPreview: { fontSize: 12, color: colors.textSecondary, flex: 1, marginRight: 8 },
  unreadBadge: {
    backgroundColor: colors.gold,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  unreadText: { fontSize: 10, fontWeight: "800", color: colors.bgPrimary },

  empty: { alignItems: "center", paddingVertical: 60, gap: 8 },
  emptyTitle: { fontSize: 15, fontWeight: "700", color: colors.textSecondary },
  emptySubtitle: { fontSize: 12, color: colors.textMuted, textAlign: "center", paddingHorizontal: 24, lineHeight: 18 },
});
