import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  Alert,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { AuthStorage } from "@/services/authStorage";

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

  const handleLogout = async () => {
    const performLogout = async () => {
      await AuthStorage.removeToken();
      router.replace("/login" as any);
    };

    if (Platform.OS === 'web') {
      const confirmLogout = window.confirm("Are you sure you want to log out of EcoScan?");
      if (confirmLogout) {
        await performLogout();
      }
    } else {
      Alert.alert(
        "Logout",
        "Are you sure you want to log out of EcoScan?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Logout",
            style: "destructive",
            onPress: performLogout
          }
        ]
      );
    }
  };

  return (
    <View style={styles.container}>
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
          onPress={handleLogout}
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
});
