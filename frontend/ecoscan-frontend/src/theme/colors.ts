// EcoScan color palette
// Pulled from the Botanic landing page reference: dark forest green base,
// gold/amber accent, soft sage for secondary surfaces.

export const colors = {
  // backgrounds
  bgPrimary: "#0d1f17", // near-black forest green — main app background
  bgCard: "#142b21", // slightly lighter green — card surfaces
  bgCardElevated: "#1b3328", // for cards that need to pop off other cards
  bgSection: "#0a1812", // even darker — alternating section background

  // accents
  gold: "#e8c46a", // primary accent — CTAs, highlights, active states
  goldDark: "#c9a44f", // pressed/darker gold for shadows or borders
  sage: "#8fa888", // muted green accent — secondary icons, inactive states
  sageLight: "#a8c2a0", // lighter sage for icon fills on dark bg

  // text
  textPrimary: "#f5f3ea", // warm off-white — headings
  textSecondary: "#b8c2ba", // muted sage-gray — body/subtext
  textMuted: "#76847a", // even more muted — captions, placeholders

  // carbon score tiers (used later on Results screen, defined here for consistency)
  tierA: "#7fb069", // Green Pioneer
  tierB: "#e8c46a", // Eco Aware
  tierC: "#d9764a", // Carbon Heavy

  // utility
  border: "#26392f",
  flame: "#e8893f", // streak flame color
};
