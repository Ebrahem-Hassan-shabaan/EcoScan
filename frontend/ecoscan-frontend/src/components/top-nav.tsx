import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Alert,
  ScrollView,
  Animated,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { EcoScanAPI, EcoNotification } from "@/services/api";
import { AuthStorage } from "@/services/authStorage";

type TopNavProps = {
  rightAction?: React.ReactNode;
};

const TYPE_ICON: Record<string, { icon: any; color: string; bg: string }> = {
  friend_request: {
    icon: "person-add",
    color: colors.gold,
    bg: "rgba(232,196,106,0.12)",
  },
  friend_accepted: {
    icon: "checkmark-circle",
    color: colors.tierA,
    bg: "rgba(127,176,105,0.12)",
  },
  squad_invite: {
    icon: "people",
    color: colors.sageLight,
    bg: "rgba(168,194,160,0.12)",
  },
  squad_accepted: {
    icon: "trophy",
    color: colors.gold,
    bg: "rgba(232,196,106,0.12)",
  },
};

export default function TopNav({ rightAction }: TopNavProps = {}) {
  const router = useRouter();
  const [userId, setUserId] = useState<number | null>(null);
  const [notifs, setNotifs] = useState<EcoNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  // Load user once
  useEffect(() => {
    AuthStorage.getUser().then((u) => {
      if (u?.id) setUserId(u.id);
    });
  }, []);

  // Poll notifications every 30 seconds
  const fetchNotifs = useCallback(async (uid: number) => {
    try {
      const res = await EcoScanAPI.getNotifications(uid);
      setNotifs(res.notifications);
      setUnread(res.unread_count);
    } catch (_) {}
  }, []);

  useEffect(() => {
    if (!userId) return;
    fetchNotifs(userId);
    const interval = setInterval(() => fetchNotifs(userId), 30000);
    return () => clearInterval(interval);
  }, [userId, fetchNotifs]);

  const handleOpenPanel = async () => {
    setOpen(true);
    if (userId) {
      setLoading(true);
      await fetchNotifs(userId);
      setLoading(false);
    }
  };

  const handleFriendRespond = async (
    notif: EcoNotification,
    action: "accept" | "reject",
  ) => {
    if (!userId) return;
    setActionLoading(notif.id);
    try {
      await EcoScanAPI.respondFriendRequest(userId, notif.id, action);
      await fetchNotifs(userId);
      Alert.alert(
        action === "accept" ? "Friend Added! 🎉" : "Request Declined",
        action === "accept"
          ? `You and ${notif.sender_name} are now friends!`
          : "The request has been declined.",
      );
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleSquadRespond = async (
    notif: EcoNotification,
    action: "accept" | "reject",
  ) => {
    if (!userId) return;
    setActionLoading(notif.id);
    try {
      await EcoScanAPI.respondSquadInvite(userId, notif.id, action);
      await fetchNotifs(userId);
      Alert.alert(
        action === "accept" ? "Joined Squad! 🌿" : "Invite Declined",
        action === "accept"
          ? "You have successfully joined the squad!"
          : "Squad invitation declined.",
      );
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleMarkRead = async (notif: EcoNotification) => {
    if (!userId || notif.status === "read") return;
    await EcoScanAPI.markNotificationRead(userId, notif.id);
    setNotifs((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, status: "read" } : n)),
    );
    setUnread((c) => Math.max(0, c - 1));
  };

  const pendingNotifs = notifs.filter((n) => n.status === "unread");
  const readNotifs = notifs.filter((n) => n.status === "read");

  return (
    <>
      <View style={s.container}>
        <TouchableOpacity
          style={s.brand}
          onPress={() => router.push("/" as any)}
          activeOpacity={0.8}
        >
          <View style={s.logoWrap}>
            <Ionicons name="leaf" size={16} color={colors.bgPrimary} />
          </View>
          <Text style={s.brandText}>EcoScan</Text>
        </TouchableOpacity>

        {rightAction ? (
          <View>{rightAction}</View>
        ) : (
          <TouchableOpacity
            style={s.iconBtn}
            onPress={handleOpenPanel}
            activeOpacity={0.8}
          >
            <Ionicons
              name="notifications"
              size={19}
              color={unread > 0 ? colors.gold : colors.textSecondary}
            />
            {unread > 0 && (
              <View style={s.badge}>
                <Text style={s.badgeText}>{unread > 9 ? "9+" : unread}</Text>
              </View>
            )}
          </TouchableOpacity>
        )}
      </View>

      {/* ─── Notifications Modal ────────────────────────────────────── */}
      <Modal
        visible={open}
        animationType="slide"
        transparent
        onRequestClose={() => setOpen(false)}
      >
        <View style={s.overlay}>
          <View style={s.panel}>
            {/* Header */}
            <View style={s.panelHeader}>
              <View style={s.panelTitleRow}>
                <Ionicons name="notifications" size={18} color={colors.gold} />
                <Text style={s.panelTitle}>Notifications</Text>
                {unread > 0 && (
                  <View style={s.panelBadge}>
                    <Text style={s.panelBadgeText}>{unread} new</Text>
                  </View>
                )}
              </View>
              <TouchableOpacity
                style={s.closeBtn}
                onPress={() => setOpen(false)}
              >
                <Ionicons name="close" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {loading ? (
              <View style={s.loadingBox}>
                <ActivityIndicator color={colors.gold} />
              </View>
            ) : notifs.length === 0 ? (
              <View style={s.emptyBox}>
                <Ionicons
                  name="notifications-off-outline"
                  size={38}
                  color={colors.textMuted}
                />
                <Text style={s.emptyText}>No notifications yet</Text>
                <Text style={s.emptySubText}>
                  Add friends to start seeing activity here
                </Text>
              </View>
            ) : (
              <ScrollView
                style={s.notifScroll}
                showsVerticalScrollIndicator={false}
              >
                {pendingNotifs.length > 0 && (
                  <>
                    <Text style={s.groupLabel}>⚡ New</Text>
                    {pendingNotifs.map((notif) => (
                      <NotifCard
                        key={notif.id}
                        notif={notif}
                        actionLoading={actionLoading}
                        onFriendRespond={handleFriendRespond}
                        onSquadRespond={handleSquadRespond}
                        onMarkRead={handleMarkRead}
                      />
                    ))}
                  </>
                )}
                {readNotifs.length > 0 && (
                  <>
                    <Text style={[s.groupLabel, { color: colors.textMuted }]}>
                      Earlier
                    </Text>
                    {readNotifs.slice(0, 10).map((notif) => (
                      <NotifCard
                        key={notif.id}
                        notif={notif}
                        actionLoading={actionLoading}
                        onFriendRespond={handleFriendRespond}
                        onSquadRespond={handleSquadRespond}
                        onMarkRead={handleMarkRead}
                      />
                    ))}
                  </>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

// ─── Notification Card sub-component ──────────────────────────────────────────
function NotifCard({
  notif,
  actionLoading,
  onFriendRespond,
  onSquadRespond,
  onMarkRead,
}: {
  notif: EcoNotification;
  actionLoading: number | null;
  onFriendRespond: (n: EcoNotification, a: "accept" | "reject") => void;
  onSquadRespond: (n: EcoNotification, a: "accept" | "reject") => void;
  onMarkRead: (n: EcoNotification) => void;
}) {
  const isUnread = notif.status === "unread";
  const meta = TYPE_ICON[notif.type] || TYPE_ICON.friend_request;
  const isLoading = actionLoading === notif.id;
  const isFriendReq = notif.type === "friend_request";
  const isSquadInvite = notif.type === "squad_invite";
  const needsAction = (isFriendReq || isSquadInvite) && isUnread;

  return (
    <TouchableOpacity
      style={[nc.card, isUnread && nc.cardUnread]}
      activeOpacity={needsAction ? 1 : 0.7}
      onPress={() => !needsAction && onMarkRead(notif)}
    >
      <View style={[nc.iconWrap, { backgroundColor: meta.bg }]}>
        <Ionicons name={meta.icon} size={18} color={meta.color} />
      </View>
      <View style={nc.body}>
        <Text style={nc.message}>{notif.message}</Text>
        <Text style={nc.time}>
          {new Date(notif.created_at).toLocaleDateString()}
        </Text>

        {needsAction && isLoading && (
          <ActivityIndicator
            color={colors.gold}
            size="small"
            style={{ marginTop: 8 }}
          />
        )}

        {needsAction && !isLoading && (
          <View style={nc.actionsRow}>
            <TouchableOpacity
              style={nc.acceptBtn}
              onPress={() =>
                isFriendReq
                  ? onFriendRespond(notif, "accept")
                  : onSquadRespond(notif, "accept")
              }
            >
              <Ionicons name="checkmark" size={13} color={colors.bgPrimary} />
              <Text style={nc.acceptText}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={nc.rejectBtn}
              onPress={() =>
                isFriendReq
                  ? onFriendRespond(notif, "reject")
                  : onSquadRespond(notif, "reject")
              }
            >
              <Ionicons name="close" size={13} color="#d9534f" />
              <Text style={nc.rejectText}>Decline</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
      {isUnread && <View style={nc.dot} />}
    </TouchableOpacity>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  logoWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.sage,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: colors.sageLight,
  },
  brandText: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.textPrimary,
    fontFamily: "PlayfairDisplay_700Bold",
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.bgCard,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    position: "relative",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: "#e84d4d",
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: colors.bgPrimary,
  },
  badgeText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "800",
  },
  // Modal
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "flex-end",
  },
  panel: {
    backgroundColor: colors.bgCard,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: colors.border,
    maxHeight: "75%",
    paddingBottom: 24,
  },
  panelHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  panelTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  panelTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  panelBadge: {
    backgroundColor: "#e84d4d",
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  panelBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "800",
  },
  closeBtn: {
    padding: 6,
    backgroundColor: colors.bgCardElevated,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  loadingBox: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyBox: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 8,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  emptySubText: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: "center",
    paddingHorizontal: 32,
  },
  notifScroll: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  groupLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.gold,
    letterSpacing: 1,
    textTransform: "uppercase",
    marginVertical: 10,
    marginLeft: 4,
  },
});

const nc = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: colors.bgCardElevated,
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardUnread: {
    borderColor: `${colors.gold}40`,
    backgroundColor: "rgba(232,196,106,0.04)",
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
  },
  message: {
    fontSize: 13,
    color: colors.textPrimary,
    fontWeight: "600",
    lineHeight: 18,
    marginBottom: 3,
  },
  time: {
    fontSize: 10,
    color: colors.textMuted,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
  },
  acceptBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.sage,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  acceptText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.bgPrimary,
  },
  rejectBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(217,83,79,0.1)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(217,83,79,0.2)",
  },
  rejectText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#d9534f",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#e84d4d",
    marginTop: 4,
  },
});
