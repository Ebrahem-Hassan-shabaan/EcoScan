import { View, Text, StyleSheet, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

const PLANT_IMAGE = require("../../assets/images/plant-monstera.png");

const CARD_HEIGHT = 270;
const PLANT_OVERFLOW_TOP = 90;

export default function ImpactBanner() {
  return (
    <View style={styles.outerWrap}>
      {/* Main card */}
      <View style={styles.card}>
        <View style={styles.contentColumn}>
          <View style={styles.topRow}>
            <Ionicons name="leaf" size={14} color={colors.gold} />
            <Text style={styles.scoreText}>Tier A — Green Pioneer</Text>
          </View>

          <Text style={styles.body}>
            Our app&apos;s effect on the environment: every scan teaches a small
            lesson, every streak plants a tree. Together, EcoScan users have
            already avoided over 4 tonnes of CO2 this season.
          </Text>

          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Ionicons name="flash" size={11} color={colors.gold} />
              <Text style={styles.badgeText}>Instant score</Text>
            </View>

            <View style={styles.badge}>
              <Ionicons name="leaf" size={11} color={colors.gold} />
              <Text style={styles.badgeText}>Real trees</Text>
            </View>

            <View style={styles.badge}>
              <Ionicons name="location" size={11} color={colors.gold} />
              <Text style={styles.badgeText}>Local data</Text>
            </View>
          </View>

          <View style={styles.clientRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>B</Text>
            </View>

            <View>
              <Text style={styles.clientName}>Beshoy Fomail</Text>
              <Text style={styles.clientRole}>7-day streak</Text>
            </View>
          </View>
        </View>

        {/* Empty lane reserved for plant */}
        <View style={styles.rightSpacer} />
      </View>

      {/* Plant layer */}
      <View style={styles.plantClipMask} pointerEvents="none">
        <Image
          source={PLANT_IMAGE}
          style={styles.plantImage}
          resizeMode="contain"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    marginHorizontal: 20,

    // Creates space for the leaves above
    marginTop: 70,

    position: "relative",
  },

  card: {
    backgroundColor: colors.sage,

    borderRadius: 22,

    padding: 20,

    minHeight: CARD_HEIGHT,

    flexDirection: "row",
  },

  contentColumn: {
    flex: 1,

    paddingRight: 20,

    zIndex: 2,
  },

  rightSpacer: {
    width: "34%",
  },

  /*
   * This acts like a window.
   *
   * - Starts ABOVE the card
   * - Clips the right side
   * - Allows the leaves to appear higher than the card
   */
  plantClipMask: {
    position: "absolute",

    right: 0,

    top: -PLANT_OVERFLOW_TOP,

    width: "44%",

    height: CARD_HEIGHT + PLANT_OVERFLOW_TOP + 50,

    overflow: "hidden",

    zIndex: 10,
  },

  plantImage: {
    position: "absolute",

    width: 390,

    height: 420,

    /*
     * Push left so only part of it appears.
     * Increase magnitude to reveal less.
     */
    left: -35,

    /*
     * Anchor to bottom.
     * Use -10 if you want a tiny bit of pot hidden.
     */
    bottom: -23,
  },

  topRow: {
    flexDirection: "row",

    alignItems: "center",

    gap: 6,

    marginBottom: 12,
  },

  scoreText: {
    fontSize: 12,

    fontWeight: "700",

    color: colors.bgPrimary,
  },

  body: {
    fontSize: 12,

    lineHeight: 19,

    color: colors.bgPrimary,

    marginBottom: 18,
  },

  badgeRow: {
    gap: 8,

    marginBottom: 20,
  },

  badge: {
    flexDirection: "row",

    alignItems: "center",

    gap: 5,

    backgroundColor: colors.bgPrimary,

    paddingVertical: 6,

    paddingHorizontal: 10,

    borderRadius: 16,

    alignSelf: "flex-start",
  },

  badgeText: {
    fontSize: 9,

    fontWeight: "600",

    color: colors.textPrimary,
  },

  clientRow: {
    flexDirection: "row",

    alignItems: "center",

    gap: 10,
  },

  avatar: {
    width: 36,

    height: 36,

    borderRadius: 18,

    backgroundColor: colors.bgPrimary,

    alignItems: "center",

    justifyContent: "center",
  },

  avatarText: {
    fontSize: 14,

    fontWeight: "700",

    color: colors.gold,
  },

  clientName: {
    fontSize: 13,

    fontWeight: "700",

    color: colors.bgPrimary,
  },

  clientRole: {
    fontSize: 10,

    color: "rgba(13,31,23,0.7)",
  },
});
