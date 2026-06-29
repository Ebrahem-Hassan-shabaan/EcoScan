import { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams, useNavigation } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { EcoScanAPI, ChatMessage, Conversation } from "@/services/api";
import { AuthStorage } from "@/services/authStorage";

const EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
const SW = Dimensions.get("window").width;

export default function ChatRoomScreen() {
  const { id } = useLocalSearchParams();
  const conversationId = parseInt(id as string);
  const router = useRouter();
  const navigation = useNavigation();

  const [userId, setUserId] = useState<number>(1);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [longPressedMsg, setLongPressedMsg] = useState<ChatMessage | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [loadMoreLoading, setLoadMoreLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const scrollRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const isGroup = conversation?.type === "squad";

  // Load user + conversation
  useEffect(() => {
    (async () => {
      const u = await AuthStorage.getUser();
      const uid = u?.id || 1;
      setUserId(uid);

      // Determine conversation type
      try {
        const convRes = await EcoScanAPI.getConversations(uid);
        const conv = convRes.conversations?.find((c) => c.id === conversationId);
        if (conv) setConversation(conv);
      } catch (_) {}

      await fetchMessages();
      setLoading(false);
    })();
  }, [conversationId]);

  // Poll for new messages every 10 seconds
  useEffect(() => {
    if (loading) return;
    const interval = setInterval(fetchNewMessages, 10000);
    return () => clearInterval(interval);
  }, [loading, messages.length]);

  const fetchMessages = async (before?: string) => {
    try {
      const res = await EcoScanAPI.getMessages(conversationId, userId, before, 50);
      if (before) {
        setMessages((prev) => [...res.messages, ...prev]);
        setHasMore(res.messages.length === 50);
      } else {
        setMessages(res.messages);
        setHasMore(res.messages.length === 50);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchNewMessages = async () => {
    if (messages.length === 0) return;
    const latestMsg = messages[messages.length - 1];
    try {
      const res = await EcoScanAPI.getMessages(conversationId, userId, undefined, 50);
      const newMsgs = res.messages.filter((m) => new Date(m.created_at) > new Date(latestMsg.created_at));
      if (newMsgs.length > 0) {
        setMessages((prev) => [...prev, ...newMsgs]);
      }
    } catch (_) {}
  };

  const handleLoadMore = async () => {
    if (loadMoreLoading || !hasMore || messages.length === 0) return;
    setLoadMoreLoading(true);
    const oldest = messages[0];
    await fetchMessages(oldest.created_at);
    setLoadMoreLoading(false);
  };

  const handleSend = async () => {
    if (!inputText.trim() || sending) return;
    setSending(true);
    const text = inputText.trim();
    setInputText("");
    const replyId = replyTo?.id;
    setReplyTo(null);
    try {
      const res = await EcoScanAPI.sendMessage(conversationId, userId, text, replyId);
      setMessages((prev) => [...prev, res.message]);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 200);
    } catch (e: any) {
      console.error(e);
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (msg: ChatMessage) => {
    try {
      await EcoScanAPI.deleteMessage(msg.id, userId);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id
            ? { ...m, content: "[deleted]", reply_to: null, reactions: {}, reply_to_message: undefined }
            : m
        )
      );
    } catch (e) {
      console.error(e);
    }
    setShowEmojiPicker(false);
    setLongPressedMsg(null);
    Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start();
  };

  const handleReaction = async (msg: ChatMessage, emoji: string) => {
    try {
      const res = await EcoScanAPI.toggleReaction(msg.id, userId, emoji);
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, reactions: res.reactions } : m))
      );
    } catch (e) {
      console.error(e);
    }
    setShowEmojiPicker(false);
    setLongPressedMsg(null);
    Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start();
  };

  const handleLongPress = (msg: ChatMessage) => {
    setLongPressedMsg(msg);
    setShowEmojiPicker(true);
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
  };

  const handleReply = (msg: ChatMessage) => {
    setReplyTo(msg);
    setLongPressedMsg(null);
    setShowEmojiPicker(false);
    inputRef.current?.focus();
  };

  const cancelReply = () => {
    setReplyTo(null);
  };

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    return d.toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" });
  };

  const isOwn = (msg: ChatMessage) => msg.sender_id === userId;

  const getOtherParticipantName = () => {
    if (isGroup) return conversation?.name || "Squad Chat";
    const other = conversation?.participants?.find((p) => p.id !== userId);
    return other?.name || "Chat";
  };

  const renderDaySeparator = (dateStr: string) => {
    return (
      <View style={s.daySep} key={`day-${dateStr}`}>
        <View style={s.daySepLine} />
        <Text style={s.daySepText}>{formatDate(dateStr)}</Text>
        <View style={s.daySepLine} />
      </View>
    );
  };

  const renderMessage = (msg: ChatMessage, index: number) => {
    const prevMsg = index > 0 ? messages[index - 1] : null;
    const showDaySep =
      !prevMsg ||
      new Date(msg.created_at).toDateString() !== new Date(prevMsg.created_at).toDateString();
    const showSender = isGroup && (!prevMsg || prevMsg.sender_id !== msg.sender_id);
    const reactions = Object.entries(msg.reactions || {});
    const my = isOwn(msg);
    const isDeleted = msg.content === "[deleted]";

    return (
      <View key={msg.id}>
        {showDaySep && renderDaySeparator(msg.created_at)}
        {showSender && !my && !isDeleted && (
          <Text style={[s.senderName, { marginLeft: my ? 0 : 12, marginBottom: 2 }]}>
            {msg.sender_name}
          </Text>
        )}
        <TouchableOpacity
          activeOpacity={0.9}
          onLongPress={() => !isDeleted && handleLongPress(msg)}
          delayLongPress={400}
          disabled={isDeleted}
          style={[s.msgRow, my && s.msgRowOwn]}
        >
          <View style={[s.bubble, my ? s.bubbleOwn : s.bubbleOther, isDeleted && s.bubbleDeleted]}>
            {msg.reply_to_message && !isDeleted && (
              <View style={s.replyPreview}>
                <View style={s.replyLine} />
                <View style={s.replyContent}>
                  <Text style={s.replySender}>{msg.reply_to_message.sender_name}</Text>
                  <Text style={s.replyText} numberOfLines={2}>
                    {msg.reply_to_message.content}
                  </Text>
                </View>
              </View>
            )}
            <Text style={[s.msgText, my && s.msgTextOwn, isDeleted && s.msgDeleted]}>
              {isDeleted ? "This message was deleted" : msg.content}
            </Text>
            <Text style={[s.msgTime, my && s.msgTimeOwn]}>{formatTime(msg.created_at)}</Text>
          </View>
        </TouchableOpacity> 
        {reactions.length > 0 && (
          <View style={[s.reactionsRow, my && s.reactionsRowOwn]}>
            {reactions.map(([uid, emoji]) => (
              <View key={uid} style={s.reactionBadge}>
                <Text style={s.reactionEmoji}>{emoji}</Text>
                {uid === String(userId) && <Text style={s.reactionSelf}>•</Text>}
              </View>
            ))}
          </View>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={s.loadingBox}>
        <ActivityIndicator color={colors.gold} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={s.root} edges={["top", "bottom"]}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={s.headerInfo}>
          <Text style={s.headerTitle} numberOfLines={1}>
            {getOtherParticipantName()}
          </Text>
          {isGroup && (
            <Text style={s.headerSub}>
              {conversation?.participants?.length || 0} members
            </Text>
          )}
        </View>
        <TouchableOpacity
          style={s.infoBtn}
          onPress={() => {
            if (conversation?.type === "squad") router.push("/squads");
          }}
        >
          <Ionicons name={isGroup ? "people" : "information-circle-outline"} size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        <ScrollView
          ref={scrollRef}
          style={s.msgList}
          contentContainerStyle={s.msgListContent}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
          onScroll={({ nativeEvent }) => {
            if (nativeEvent.contentOffset.y <= 10) handleLoadMore();
          }}
          scrollEventThrottle={100}
        >
          {loadMoreLoading && (
            <View style={s.loadMoreBox}>
              <ActivityIndicator color={colors.gold} size="small" />
            </View>
          )}
          {messages.length === 0 ? (
            <View style={s.emptyChat}>
              <Ionicons name="chatbubble-ellipses-outline" size={40} color={colors.textMuted} />
              <Text style={s.emptyChatTitle}>No messages yet</Text>
              <Text style={s.emptyChatSub}>Send a message to start the conversation</Text>
            </View>
          ) : (
            messages.map((msg, idx) => renderMessage(msg, idx))
          )}
        </ScrollView>

        {replyTo && (
          <View style={s.replyBar}>
            <View style={s.replyBarLine} />
            <View style={s.replyBarContent}>
              <Text style={s.replyBarLabel}>
                Replying to <Text style={{ fontWeight: "700" }}>{replyTo.sender_name}</Text>
              </Text>
              <Text style={s.replyBarText} numberOfLines={1}>
                {replyTo.content}
              </Text>
            </View>
            <TouchableOpacity onPress={cancelReply} style={s.replyBarClose}>
              <Ionicons name="close" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
        )}

        <View style={s.inputBar}>
          <TextInput
            ref={inputRef}
            style={s.input}
            placeholder={`Message ${getOtherParticipantName()}...`}
            placeholderTextColor={colors.textMuted}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={2000}
            returnKeyType="send"
            onSubmitEditing={handleSend}
          />
          <TouchableOpacity
            style={[s.sendBtn, (!inputText.trim() || sending) && s.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!inputText.trim() || sending}
          >
            {sending ? (
              <ActivityIndicator color={colors.bgPrimary} size="small" />
            ) : (
              <Ionicons name="send" size={16} color={colors.bgPrimary} />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {showEmojiPicker && (
        <Animated.View style={[s.emojiOverlay, { opacity: fadeAnim }]}>
          <TouchableOpacity
            style={s.emojiBackdrop}
            onPress={() => {
              setShowEmojiPicker(false);
              setLongPressedMsg(null);
              Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start();
            }}
            activeOpacity={1}
          />
          <View style={s.emojiSheet}>
            <View style={s.emojiSheetHandle} />
            <Text style={s.emojiSheetTitle}>
              {longPressedMsg ? `React to ${longPressedMsg.sender_name}'s message` : ""}
            </Text>
            <View style={s.emojiRow}>
              {EMOJIS.map((emoji) => (
                <TouchableOpacity
                  key={emoji}
                  style={s.emojiBtn}
                  onPress={() => longPressedMsg && handleReaction(longPressedMsg, emoji)}
                >
                  <Text style={s.emojiText}>{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {longPressedMsg && (
              <View style={s.actionRow}>
                <TouchableOpacity
                  style={s.replyActionBtn}
                  onPress={() => handleReply(longPressedMsg)}
                >
                  <Ionicons name="arrow-undo" size={16} color={colors.textPrimary} />
                  <Text style={s.replyActionText}>Reply</Text>
                </TouchableOpacity>
                {longPressedMsg.sender_id === userId && (
                  <TouchableOpacity
                    style={s.deleteActionBtn}
                    onPress={() => handleDelete(longPressedMsg)}
                  >
                    <Ionicons name="trash-outline" size={16} color="#d9534f" />
                    <Text style={s.deleteActionText}>Delete</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgPrimary },
  loadingBox: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.bgPrimary },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.bgCard,
  },
  backBtn: {
    padding: 6,
    marginRight: 8,
  },
  headerInfo: { flex: 1 },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  headerSub: {
    fontSize: 11,
    color: colors.textMuted,
  },
  infoBtn: {
    padding: 8,
  },

  msgList: { flex: 1 },
  msgListContent: { paddingHorizontal: 12, paddingVertical: 16, paddingBottom: 8 },

  loadMoreBox: { alignItems: "center", paddingVertical: 10 },

  emptyChat: { alignItems: "center", justifyContent: "center", paddingVertical: 60 },
  emptyChatTitle: { fontSize: 15, fontWeight: "700", color: colors.textSecondary, marginTop: 8 },
  emptyChatSub: { fontSize: 12, color: colors.textMuted, textAlign: "center", marginTop: 4, paddingHorizontal: 40 },

  daySep: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 16,
  },
  daySepLine: { flex: 1, height: 1, backgroundColor: colors.border },
  daySepText: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: "600",
    marginHorizontal: 12,
  },

  msgRow: { marginBottom: 4, alignItems: "flex-start" },
  msgRowOwn: { alignItems: "flex-end" },

  bubble: {
    maxWidth: SW * 0.75,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  bubbleOther: {
    backgroundColor: colors.bgCard,
    borderTopLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bubbleOwn: {
    backgroundColor: colors.sage,
    borderTopRightRadius: 4,
  },
  bubbleDeleted: {
    opacity: 0.5,
    backgroundColor: colors.bgCardElevated,
  },

  replyPreview: {
    flexDirection: "row",
    marginBottom: 6,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.2)",
  },
  replyLine: {
    width: 3,
    backgroundColor: colors.gold,
    borderRadius: 2,
    marginRight: 8,
  },
  replyContent: { flex: 1 },
  replySender: { fontSize: 11, fontWeight: "700", color: colors.gold, marginBottom: 1 },
  replyText: { fontSize: 11, color: colors.textSecondary, },

  msgText: { fontSize: 15, color: colors.textPrimary, lineHeight: 20 },
  msgTextOwn: { color: colors.bgPrimary },
  msgTime: { fontSize: 10, color: colors.textMuted, marginTop: 4, alignSelf: "flex-end" },
  msgTimeOwn: { color: "rgba(255,255,255,0.7)" },
  msgDeleted: {
    fontStyle: "italic",
    color: colors.textMuted,
  },

  senderName: { fontSize: 11, fontWeight: "700", color: colors.sageLight },

  reactionsRow: {
    flexDirection: "row",
    marginTop: -6,
    marginBottom: 6,
    marginLeft: 16,
    gap: 4,
  },
  reactionsRowOwn: { marginLeft: 0, marginRight: 16, justifyContent: "flex-end" },
  reactionBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bgCard,
    borderRadius: 12,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 2,
  },
  reactionEmoji: { fontSize: 14 },
  reactionSelf: { fontSize: 8, color: colors.gold },

  replyBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bgCard,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  replyBarLine: {
    width: 3,
    height: 32,
    backgroundColor: colors.gold,
    borderRadius: 2,
    marginRight: 10,
  },
  replyBarContent: { flex: 1 },
  replyBarLabel: { fontSize: 11, color: colors.textMuted },
  replyBarText: { fontSize: 12, color: colors.textSecondary, marginTop: 1 },
  replyBarClose: { padding: 6 },

  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.bgCard,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: colors.bgCardElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: colors.textPrimary,
    fontSize: 14,
    maxHeight: 100,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: { opacity: 0.4 },

  emojiOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: "flex-end",
    zIndex: 100,
  },
  emojiBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  emojiSheet: {
    backgroundColor: colors.bgCard,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: 34,
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  emojiSheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: "center",
    marginBottom: 12,
  },
  emojiSheetTitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 16,
  },
  emojiRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
    marginBottom: 16,
  },
  emojiBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.bgCardElevated,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  emojiText: { fontSize: 24 },
  replyActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    backgroundColor: colors.bgCardElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  replyActionText: { fontSize: 14, fontWeight: "600", color: colors.textPrimary },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  deleteActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    backgroundColor: "rgba(217,83,79,0.08)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(217,83,79,0.2)",
  },
  deleteActionText: { fontSize: 14, fontWeight: "600", color: "#d9534f" },
});
