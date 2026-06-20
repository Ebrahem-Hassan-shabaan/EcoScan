import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

type TopNavProps = {
  onNavigate: (section: string) => void;
};

const NAV_LINKS = [
  { label: "Home", key: "home" },
  { label: "How it works", key: "how-it-works" },
  { label: "Features", key: "features" },
  { label: "Contact", key: "contact" },
];

// Mirrors the Botanic reference: logo + wordmark on the left, nav links
// centered, a pill-shaped CTA button on the right. Collapses link labels
// on narrow widths since this also runs in --web at phone sizes.
export default function TopNav({ onNavigate }: TopNavProps) {
  const { width } = useWindowDimensions();
  const isCompact = width < 480;

  return (
    <View style={styles.container}>
      <View style={styles.brand}>
        <Ionicons name="leaf" size={20} color={colors.gold} />
        <Text style={styles.brandText}>EcoScan</Text>
      </View>

      {!isCompact && (
        <View style={styles.links}>
          {NAV_LINKS.map((link) => (
            <TouchableOpacity
              key={link.key}
              onPress={() => onNavigate(link.key)}
            >
              <Text style={styles.linkText}>{link.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <TouchableOpacity
        style={styles.cta}
        activeOpacity={0.85}
        onPress={() => onNavigate("scan")}
      >
        <Text style={styles.ctaText}>Start scanning</Text>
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
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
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
  links: {
    flexDirection: "row",
    gap: 18,
  },
  linkText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: "500",
  },
  cta: {
    backgroundColor: colors.gold,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  ctaText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.bgPrimary,
  },
});
