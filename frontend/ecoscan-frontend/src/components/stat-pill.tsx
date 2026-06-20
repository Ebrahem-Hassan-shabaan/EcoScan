import { View, Text, StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

type StatPillProps = {
  value: string;
  label: string;
};

export default function StatPill({ value, label }: StatPillProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
  },
  value: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.gold,
  },
  label: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
