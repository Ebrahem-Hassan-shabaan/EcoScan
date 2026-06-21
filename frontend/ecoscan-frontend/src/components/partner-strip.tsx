import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

// Matches the gold "logoipsum" partner strip shape from the reference —
// here standing in for data/tech partners EcoScan's docs mention
// (OpenFoodFacts, Ecoinvent, GHG Protocol, etc.) rather than fake brand
// logos, since inventing logo marks would misrepresent real partnerships.
const PARTNERS = [
  "OpenFoodFacts",
  "Ecoinvent",
  "GHG Protocol",
  "AWS Textract",
  "LangChain",
];

export default function PartnerStrip() {
  return (
    <View style={styles.container}>
      {PARTNERS.map((name) => (
        <View key={name} style={styles.item}>
          <Ionicons
            name="checkmark-circle"
            size={13}
            color={colors.bgPrimary}
          />
          <Text style={styles.label}>{name}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.gold,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 14,
    marginTop: 40,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.bgPrimary,
  },
});
