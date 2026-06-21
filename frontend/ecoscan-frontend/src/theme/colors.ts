// EcoScan color palette
// Pulled from the Botanic landing page reference: dark forest green base,
// gold/amber accent, soft sage for secondary surfaces.

export const colors = {
  bgPrimary: "#0d1f17",
  bgCard: "#142b21",
  bgCardElevated: "#1b3328",
  bgSection: "#0a1812",

  gold: "#e8c46a",
  goldDark: "#c9a44f",
  sage: "#8fa888",
  sageLight: "#a8c2a0",

  textPrimary: "#f5f3ea",
  textSecondary: "#b8c2ba",
  textMuted: "#76847a",

  tierA: "#7fb069",
  tierB: "#e8c46a",
  tierC: "#d9764a",

  border: "#26392f",
  flame: "#e8893f",

  // overlay used on top of hero photography for text legibility
  heroOverlay: "rgba(13, 31, 23, 0.55)",
};

// Font families — loaded via expo-font in HomeScreen.
// 'PlayfairDisplay_700Bold' mirrors the serif display headline style
// seen in the Botanic reference ("Leafy Beauties For Every Space").
export const fonts = {
  serif: "PlayfairDisplay_700Bold",
  serifRegular: "PlayfairDisplay_400Regular",
};
