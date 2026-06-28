import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

/**
 * TopNav — brand strip only.
 * Navigation lives in the sticky bottom tab bar (app-tabs.tsx).
 * Accepts an optional right action slot for context-specific buttons
 * (e.g. a filter icon on the search screen).
 */
type TopNavProps = {
  rightAction?: React.ReactNode;
};

export default function TopNav({ rightAction }: TopNavProps = {}) {
  const router = useRouter();

  return (
    <View style={s.container}>
      <TouchableOpacity
        style={s.brand}
        onPress={() => router.push("/" as any)}
        activeOpacity={0.8}
      >
        <View style={s.logoWrap}>
          <Ionicons name="leaf" size={16} color={colors.bgPrimary} />
        </View>
        <Text style={s.brandText}>EcoScan</Text>
      </TouchableOpacity>

      {rightAction ? (
        <View>{rightAction}</View>
      ) : (
        // Default: notifications placeholder (non-functional, just visual)
        <TouchableOpacity style={s.iconBtn} onPress={() => {}}>
          <Ionicons
            name="notifications-outline"
            size={20}
            color={colors.textSecondary}
          />
        </TouchableOpacity>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  logoWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.sage,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: colors.sageLight,
  },
  brandText: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.textPrimary,
    fontFamily: "PlayfairDisplay_700Bold",
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.bgCard,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
});
