import { View, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

// Lightweight decorative leaf cluster for the hero section — built from
// Ionicons rather than imported photography, so there's no licensing
// concern and no image asset to bundle. Stands in for the "Botanic" plant
// photography in a way that fits EcoScan's actual subject matter.
export default function HeroIllustration() {
  return (
    <View style={styles.container}>
      <View style={styles.circleBg}>
        <Ionicons
          name="leaf"
          size={64}
          color={colors.sageLight}
          style={styles.leafBack}
        />
        <Ionicons
          name="scan"
          size={40}
          color={colors.gold}
          style={styles.scanIcon}
        />
        <Ionicons
          name="leaf"
          size={36}
          color={colors.gold}
          style={styles.leafFront}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 24,
  },
  circleBg: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  leafBack: {
    position: "absolute",
    top: 28,
    left: 32,
    opacity: 0.5,
    transform: [{ rotate: "-20deg" }],
  },
  leafFront: {
    position: "absolute",
    bottom: 30,
    right: 34,
    transform: [{ rotate: "15deg" }],
  },
  scanIcon: {},
});
