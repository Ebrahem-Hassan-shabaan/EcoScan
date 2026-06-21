import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

const NAV_LINKS = [
  { label: "Home", route: "/" as const },
  { label: "Scan", route: "/scan" as const },
  { label: "Farm", route: "/farm" as const },
  { label: "Squad", route: "/squads" as const },
];

// Matches the Botanic reference shape exactly: logo+wordmark on the far
// left, a pill-shaped capsule of nav links in the center, gold rounded
// CTA button on the far right. Not floating/absolute this time — sits
// in normal flow at the very top of the page, like the reference.
export default function TopNav() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isCompact = width < 480;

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

      <TouchableOpacity
        style={styles.cta}
        activeOpacity={0.85}
        onPress={() => router.push("/scan" as const)}
      >
        <Text style={styles.ctaText}>Scan now</Text>
      </TouchableOpacity>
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
});
