import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, fonts } from "@/theme/colors";

// Test-only placeholder photography via Unsplash — swap for owned/licensed
// imagery before shipping.
const HERO_IMAGE_URL =
  "https://images.unsplash.com/photo-1542838132-92c53300491e?w=900&q=80";

// Matches the Botanic hero shape: full-bleed photo, dark overlay, large
// centered serif headline, short subtitle, two pill buttons side by side
// (one solid, one outline + icon) — same as "Watch Our Video" / "Call Us Now".
export default function Hero() {
  const router = useRouter();

  return (
    <ImageBackground
      source={{ uri: HERO_IMAGE_URL }}
      style={styles.bg}
      imageStyle={styles.image}
    >
      <View style={styles.overlay}>
        <Text style={styles.title}>
          Every Scan Is A Vote{"\n"}For A Healthier Planet.
        </Text>
        <Text style={styles.subtitle}>
          Photograph any product or receipt and instantly see its carbon{"\n"}
          footprint, with greener alternatives suggested in real time.
        </Text>

        <View style={styles.buttonsRow}>
          <TouchableOpacity
            style={styles.primaryButton}
            activeOpacity={0.85}
            onPress={() => router.push("/scan" as const)}
          >
            <View style={styles.playIcon}>
              <Ionicons name="camera" size={14} color={colors.bgPrimary} />
            </View>
            <Text style={styles.primaryButtonText}>Scan now</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryButton} activeOpacity={0.85}>
            <View style={styles.secondaryIconWrap}>
              <Ionicons
                name="information"
                size={16}
                color={colors.textPrimary}
              />
            </View>
            <View>
              <Text style={styles.secondaryLabel}>How it works</Text>
              <Text style={styles.secondaryValue}>under 2 seconds</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: {
    width: "100%",
  },
  image: {
    resizeMode: "cover",
  },
  overlay: {
    backgroundColor: colors.heroOverlay,
    paddingHorizontal: 24,
    paddingTop: 36,
    paddingBottom: 32,
    alignItems: "center",
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 28,
    color: colors.textPrimary,
    textAlign: "center",
    lineHeight: 36,
    marginBottom: 14,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  buttonsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.bgPrimary,
    paddingVertical: 10,
    paddingHorizontal: 8,
    paddingRight: 18,
    borderRadius: 28,
  },
  playIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  secondaryIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.sage,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryLabel: {
    fontSize: 10,
    color: colors.textSecondary,
  },
  secondaryValue: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textPrimary,
  },
});
