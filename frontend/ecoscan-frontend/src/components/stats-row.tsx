import { View, Text, StyleSheet } from "react-native";
import { colors, fonts } from "@/theme/colors";

const STATS = [
  { value: "2s", label: "Scan to score" },
  { value: "98%", label: "Score accuracy" },
  { value: "200+", label: "Products tracked" },
  { value: "5", label: "Revenue streams" },
];

// Matches the "We Achieved Best From Gardening / 256k+ / 98% / 308+ /
// 20+" closing band: a left-aligned serif headline, then a row of gold
// big-number stats with muted labels underneath. Stacked for phone width.
export default function StatsRow() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>We Achieved Best{"\n"}From Awareness.</Text>
      <View style={styles.row}>
        {STATS.map((stat) => (
          <View key={stat.label} style={styles.item}>
            <Text style={styles.value}>{stat.value}</Text>
            <Text style={styles.label}>{stat.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 44,
    paddingBottom: 8,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 22,
    color: colors.textPrimary,
    lineHeight: 29,
    marginBottom: 24,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  item: {
    minWidth: "46%",
    marginBottom: 18,
  },
  value: {
    fontFamily: fonts.serif,
    fontSize: 24,
    color: colors.gold,
  },
  label: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
