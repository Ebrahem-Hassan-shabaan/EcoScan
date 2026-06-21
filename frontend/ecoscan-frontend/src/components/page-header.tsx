import { View, Text, StyleSheet } from "react-native";
import { colors, fonts } from "@/theme/colors";

type PageHeaderProps = {
  eyebrow: string;
  title: string;
  subtitle?: string;
};

// Shared header block for non-hero pages (Farm, Squads, etc.) — keeps the
// eyebrow/serif-title/subtitle pattern consistent across every Lane A
// screen without copy-pasting styles into each file.
export default function PageHeader({
  eyebrow,
  title,
  subtitle,
}: PageHeaderProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 8,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.sageLight,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 24,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
