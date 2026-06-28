import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  Modal,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { AuthStorage } from "@/services/authStorage";
import { useState } from "react";

const NAV_LINKS = [
  { label: "Home", route: "/" as const },
  { label: "Scan", route: "/scan" as const },
  { label: "Farm", route: "/farm" as const },
  { label: "Squad", route: "/squads" as const },
];

export default function TopNav() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isCompact = width < 480;
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const performLogout = async () => {
    setShowLogoutModal(false);
    await AuthStorage.removeToken();
    router.replace("/login" as any);
  };

  return (
    <View style={styles.container}>
      {/* Custom Logout Confirmation Modal */}
      <Modal
        transparent
        animationType="fade"
        visible={showLogoutModal}
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <Ionicons name="log-out-outline" size={30} color={colors.tierC} />
            </View>

            <Text style={styles.modalTitle}>Log Out</Text>
            <Text style={styles.modalMessage}>
              Are you sure you want to log out of EcoScan?
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowLogoutModal(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmBtn}
                onPress={performLogout}
              >
                <Ionicons name="log-out-outline" size={16} color={colors.bgPrimary} />
                <Text style={styles.confirmBtnText}>Log Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Nav Bar */}
      <View style={styles.brand}>
        <Ionicons name="leaf" size={20} color={colors.gold} />
        <Text style={styles.brandText}>EcoScan</Text>
      </View>

      {!isCompact && (
        <View style={styles.linkCapsule}>
          {NAV_LINKS.map((link) => (
            <TouchableOpacity
              key={link.label}
              style={styles.linkItem}
              onPress={() => router.push(link.route)}
            >
              <Text style={styles.linkText}>{link.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.rightActions}>
        <TouchableOpacity
          style={styles.searchIconBtn}
          onPress={() => router.push("/search" as const)}
        >
          <Ionicons name="search-outline" size={20} color={colors.gold} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cta}
          activeOpacity={0.85}
          onPress={() => router.push("/scan" as const)}
        >
          <Text style={styles.ctaText}>Scan now</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => setShowLogoutModal(true)}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.gold} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: colors.bgPrimary,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  brandText: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  linkCapsule: {
    flexDirection: "row",
    backgroundColor: colors.bgCard,
    borderRadius: 24,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  linkItem: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  linkText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: "500",
  },
  cta: {
    backgroundColor: colors.gold,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  ctaText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.bgPrimary,
  },
  rightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  searchIconBtn: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  logoutBtn: {
    padding: 8,
    backgroundColor: "rgba(217, 118, 74, 0.12)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.tierC,
    alignItems: "center",
    justifyContent: "center",
  },
  // ── Modal ──────────────────────────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    alignItems: "center",
    justifyContent: "center",
  },
  modalCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    padding: 28,
    width: 320,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
  },
  modalIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(217, 118, 74, 0.12)",
    borderWidth: 1,
    borderColor: colors.tierC,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 8,
  },
  modalMessage: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bgCardElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cancelBtnText: {
    color: colors.textSecondary,
    fontWeight: "600",
    fontSize: 14,
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.tierC,
    flexDirection: "row",
    gap: 6,
  },
  confirmBtnText: {
    color: colors.bgPrimary,
    fontWeight: "700",
    fontSize: 14,
  },
});
